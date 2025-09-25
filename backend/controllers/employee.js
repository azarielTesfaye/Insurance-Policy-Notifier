// employee.js (in controllers folder)
const User = require('../models/User');
const Company = require('../models/Company');
const QRCode = require('qrcode');




// Get employee details
exports.getEmployee = async (req, res) => {
    try {
        const { companyId, employeeId } = req.params;

        // Verify company exists
        const company = await Company.findById(companyId);
        if (!company) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        // Get employee
        const employee = await User.findOne({
            _id: employeeId,
            company: companyId
        }).select('-password -__v');

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Employee not found'
            });
        }

        res.status(200).json({
            success: true,
            employee
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update the createEmployee and updateEmployee functions
exports.createEmployee = async (req, res) => {
    try {
        const { companyId } = req.params;
        let employeeData = JSON.parse(req.body.data);

        // Verify company exists and subscription is active
        const company = await Company.findById(companyId);
        if (!company) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        // Check employee limit
        const employeeCount = await User.countDocuments({ company: companyId });
        if (employeeCount >= company.settings.maxEmployees) {
            return res.status(400).json({
                success: false,
                message: `Company employee limit reached (${company.settings.maxEmployees})`
            });
        }


        // Handle image upload
        if (req.file) {
            employeeData.personalInfo.image = `/uploads/${req.file.filename}`;
        }

        // Create employee
        const employee = new User({
            ...employeeData,
            role: 'employee',
            company: companyId,
            password: '123456',
            // profileUrl,
            // qrCode,
            expiresAt: company.expiresAt
        });

        const emp = await employee.save();

        const profileUrl = `https://baratonnfc.com/employee/${emp._id}/get-contact`;

        // Generate QR code
        const qrCode = await QRCode.toDataURL(profileUrl);

        emp.qrCode = qrCode;
        emp.profileUrl = profileUrl;
        await emp.save();

        res.status(201).json({
            success: true,
            employee: {
                _id: employee._id,
                firstName: employee.personalInfo.firstName,
                lastName: employee.personalInfo.lastName,
                email: employee.email,
                profileUrl: emp.profileUrl,
                qrCode: emp.qrCode,
                image: employee.personalInfo.image
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            console.log(error);
            return res.status(400).json({
                success: false,
                message: 'Email already exists'
            });
        }
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update employee
exports.updateEmployee = async (req, res) => {
    try {
        const { companyId, employeeId } = req.params;

        const updateData = JSON.parse(req.body.data);



        // Verify company exists
        const company = await Company.findById(companyId);
        if (!company) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        // Verify employee exists and belongs to company
        const employee = await User.findOne({
            _id: employeeId,
            company: companyId
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Employee not found'
            });
        }

        // Handle image upload
        if (req.file) {
            updateData.personalInfo = updateData.personalInfo || {};
            updateData.personalInfo.image = `/uploads/${req.file.filename}`;
        }

        // Ensure links is properly formatted if it exists
        if (updateData.contactInfo && updateData.contactInfo.links) {
            updateData.contactInfo.links = updateData.contactInfo.links.map(link => ({
                type: link.type,
                url: link.url
            }));
        }

        const updatedEmployee = await User.findByIdAndUpdate(
            employeeId,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select('-password -__v');

        res.status(200).json({
            success: true,
            employee: updatedEmployee
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Delete employee
exports.deleteEmployee = async (req, res) => {
    try {
        const { companyId, employeeId } = req.params;

        // Verify company exists
        const company = await Company.findById(companyId);
        if (!company) {
            return res.status(404).json({
                success: false,
                message: 'Company not found'
            });
        }

        // Verify employee exists and belongs to company
        const employee = await User.findOne({
            _id: employeeId,
            company: companyId
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: 'Employee not found'
            });
        }

        // Delete employee
        await User.findByIdAndDelete(employeeId);

        res.status(200).json({
            success: true,
            message: 'Employee deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};