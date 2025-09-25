const express = require('express');
const multer = require('multer');
const xlsx = require('xlsx');
const Customer = require('../models/Customer');
const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });

// Add customer manually
router.post('/add', async (req, res) => {
    try {
        const customer = new Customer(req.body);
        console.log(req.body)
        await customer.save();
        res.status(201).json({ message: 'Customer added successfully', customer });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Add multiple customers at once
router.post('/add-multiple', async (req, res) => {
    try {
        const customers = req.body.customers;

        // Validate customers array
        if (!Array.isArray(customers) || customers.length === 0) {
            return res.status(400).json({ error: 'No customers provided' });
        }

        const savedCustomers = await Customer.insertMany(customers, { ordered: false });
        res.json({
            message: `${savedCustomers.length} customers added successfully`,
            customers: savedCustomers
        });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Parse Excel file (preview only - doesn't save to database)
router.post('/parse-excel', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const workbook = xlsx.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

        const parsedCustomers = [];
        let validRowCount = 0;

        for (let item of data) {
            // Skip header rows and empty rows
            if (!item['CUSTOMER NAME'] ||
                item['CUSTOMER NAME'] === 'CUSTOMER NAME' ||
                item['CUSTOMER NAME'] === 'AWASH INSURANCE S.C' ||
                item['CUSTOMER NAME'] === 'METTU BRANCH' ||
                item['CUSTOMER NAME'] === 'REGISTRATION FROM JULY1/2025 TO---') {
                continue;
            }

            // Skip rows that are clearly headers or metadata
            if (typeof item['CUSTOMER NAME'] !== 'string' || item['CUSTOMER NAME'].trim() === '') {
                continue;
            }

            // Handle policy date conversion
            let policyDate = null;
            const policyDateValue = item['POLICY DATE'];

            if (policyDateValue instanceof Date) {
                policyDate = policyDateValue;
            } else if (typeof policyDateValue === 'string') {
                // Handle date ranges (e.g., "02/07/25-01/07/26")
                if (policyDateValue.includes('-')) {
                    const [startDateStr] = policyDateValue.split('-');
                    policyDate = parseDateString(startDateStr.trim());
                } else {
                    policyDate = parseDateString(policyDateValue);
                }
            } else if (policyDateValue instanceof Date) {
                policyDate = policyDateValue;
            }

            // Skip if we still don't have a valid date
            if (!policyDate || isNaN(policyDate.getTime())) {
                console.warn(`Skipping row: Invalid date format - ${policyDateValue}`);
                continue;
            }

            // Handle premium conversion
            let premiumValue = 0;
            if (typeof item['PREMIUM'] === 'string') {
                // Remove commas and convert to number
                premiumValue = parseFloat(item['PREMIUM'].replace(/,/g, '')) || 0;
            } else if (typeof item['PREMIUM'] === 'number') {
                premiumValue = item['PREMIUM'];
            }

            const customer = {
                serialNumber: item['S/N'] || item['S.N'] || (validRowCount + 1),
                customerName: item['CUSTOMER NAME'].trim(),
                policyDate: policyDate,
                policyNo: String(item['POLICY NO'] || '').trim(),
                premium: premiumValue,
                // Add temporary ID for frontend tracking
                tempId: Date.now() + Math.random() + validRowCount
            };

            // Only add if we have required fields
            if (customer.customerName && customer.policyNo) {
                parsedCustomers.push(customer);
                validRowCount++;
            }
        }

        // Helper function to parse date strings
        function parseDateString(dateStr) {
            if (!dateStr) return null;

            // Handle formats like "14/07/2025", "18/8/2025"
            if (dateStr.includes('/')) {
                const parts = dateStr.split('/');
                if (parts.length === 3) {
                    const day = parseInt(parts[0]);
                    const month = parseInt(parts[1]) - 1; // Months are 0-indexed
                    let year = parseInt(parts[2]);

                    // Handle 2-digit years
                    if (year < 100) {
                        year = 2000 + year;
                    }

                    return new Date(year, month, day);
                }
            }

            // Handle ISO format and other date strings
            const date = new Date(dateStr);
            return isNaN(date.getTime()) ? null : date;
        }

        res.json({
            message: `${parsedCustomers.length} customers parsed successfully`,
            customers: parsedCustomers,
            totalRows: data.length
        });
    } catch (error) {
        console.error('Error parsing Excel:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get all customers
router.get('/', async (req, res) => {
    try {
        const customers = await Customer.find().sort({ policyDate: 1 });
        res.json(customers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});


// Edit customer
router.put('/:id', async (req, res) => {
    try {
        const customer = await Customer.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!customer) {
            return res.status(404).json({ error: 'Customer not found' });
        }

        res.json({ message: 'Customer updated successfully', customer });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Delete customer
router.delete('/:id', async (req, res) => {
    try {
        const customer = await Customer.findByIdAndDelete(req.params.id);

        if (!customer) {
            return res.status(404).json({ error: 'Customer not found' });
        }

        res.json({ message: 'Customer deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});
// Get customers due for renewal
router.get('/due-renewal', async (req, res) => {
    try {
        const oneYearFromNow = new Date();
        oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);

        const dueCustomers = await Customer.find({
            policyDate: {
                $lte: oneYearFromNow,
                $gte: new Date()
            }
        });

        res.json(dueCustomers);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;