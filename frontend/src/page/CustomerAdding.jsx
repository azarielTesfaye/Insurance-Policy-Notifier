import React, { useState, useEffect } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';

function CustomerAdding() {
    const [customers, setCustomers] = useState([]);
    const [parsedCustomers, setParsedCustomers] = useState([]);
    const [dueCustomers, setDueCustomers] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [uploadMessage, setUploadMessage] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [showDueCustomers, setShowDueCustomers] = useState(false);

    const [formData, setFormData] = useState({
        customerName: '',
        policyDate: '',
        policyNo: '',
        premium: '',
        email: '',
        phone: ''
    });

    const [editFormData, setEditFormData] = useState({
        customerName: '',
        policyDate: '',
        policyNo: '',
        premium: '',
        email: '',
        phone: ''
    });

    const [searchQuery, setSearchQuery] = useState('');
    // Fetch all customers on component mount
    useEffect(() => {
        fetchCustomers();
        fetchDueCustomers();
    }, []);

    // Add customer manually
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await axios.post('/api/customers/add', formData);
            alert('Customer added successfully!');
            setFormData({
                customerName: '',
                policyDate: '',
                policyNo: '',
                premium: '',
                email: '',
                phone: ''
            });
            fetchCustomers();
            fetchDueCustomers();
        } catch (error) {
            alert('Error adding customer: ' + (error.response?.data?.error || error.message));
        }
    };

    // Edit customer
    const handleEdit = (customer) => {
        setEditingId(customer._id);
        setEditFormData({
            customerName: customer.customerName,
            policyDate: customer.policyDate.split('T')[0], // Format for date input
            policyNo: customer.policyNo,
            premium: customer.premium,
            email: customer.email || '',
            phone: customer.phone || ''
        });
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await axios.put(`/api/customers/${editingId}`, editFormData);
            alert('Customer updated successfully!');
            setEditingId(null);
            fetchCustomers();
            fetchDueCustomers();
        } catch (error) {
            alert('Error updating customer: ' + (error.response?.data?.error || error.message));
        }
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setEditFormData({
            customerName: '',
            policyDate: '',
            policyNo: '',
            premium: '',
            email: '',
            phone: ''
        });
    };

    // Delete customer
    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this customer?')) {
            try {
                await axios.delete(`/api/customers/${id}`);
                alert('Customer deleted successfully!');
                fetchCustomers();
                fetchDueCustomers();
            } catch (error) {
                alert('Error deleting customer: ' + (error.response?.data?.error || error.message));
            }
        }
    };

    // Fetch due customers
    const fetchDueCustomers = async () => {
        try {
            const response = await axios.get('/api/customers/due-renewal');
            setDueCustomers(response.data);
        } catch (error) {
            console.error('Error fetching due customers:', error);
        }
    };

    // Parse Excel file in the frontend (preview)
    const handleFileUpload = async (e) => {
        e.preventDefault();
        const fileInput = document.getElementById('excel-file');
        const file = fileInput.files[0];

        if (!file) {
            alert('Please select a file');
            return;
        }

        setIsUploading(true);
        setUploadMessage('');

        try {
            const data = await readExcelFile(file);
            console.log('Raw Excel data:', data);
            const parsedData = parseExcelData(data);
            console.log('Parsed customers:', parsedData);

            setParsedCustomers(parsedData);
            setUploadMessage(`${parsedData.length} customers parsed successfully. Review and click "Add Customers" to save.`);
        } catch (error) {
            console.error('Error parsing file:', error);
            setUploadMessage('Error parsing file: ' + error.message);
        } finally {
            setIsUploading(false);
        }
    };

    // Read Excel file
    const readExcelFile = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                    resolve(jsonData);
                } catch (error) {
                    reject(error);
                }
            };

            reader.onerror = (error) => reject(error);
            reader.readAsArrayBuffer(file);
        });
    };

    // Parse Excel data
    const parseExcelData = (data) => {
        const parsedCustomers = [];
        let headerRowIndex = -1;

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (Array.isArray(row) && row.length > 0) {
                const firstCell = String(row[0]).toUpperCase().trim();
                if (firstCell === 'S/N' || firstCell === 'S.N') {
                    headerRowIndex = i;
                    break;
                }
            }
        }

        if (headerRowIndex === -1) {
            for (let i = 0; i < data.length; i++) {
                const row = data[i];
                if (Array.isArray(row) && row.length >= 4) {
                    if (String(row[1]).toUpperCase().includes('CUSTOMER') &&
                        String(row[2]).toUpperCase().includes('POLICY')) {
                        headerRowIndex = i;
                        break;
                    }
                }
            }
        }

        if (headerRowIndex === -1) {
            throw new Error('Could not find header row in Excel file');
        }

        for (let i = headerRowIndex + 1; i < data.length; i++) {
            const row = data[i];
            if (!Array.isArray(row) || row.length < 4) continue;

            const customerName = String(row[1] || '').trim();
            if (!customerName ||
                customerName === 'CUSTOMER NAME' ||
                customerName === 'AWASH INSURANCE S.C' ||
                customerName === 'METTU BRANCH' ||
                customerName.includes('REGISTRATION')) {
                continue;
            }

            const serialNumber = parseInt(row[0]) || (parsedCustomers.length + 1);
            const policyDateValue = row[2];
            const policyNo = String(row[3] || '').trim();
            const premiumValue = row[4];

            if (!customerName || !policyNo) continue;

            const policyDate = parseDateString(policyDateValue);
            if (!policyDate || isNaN(policyDate.getTime())) {
                console.warn(`Skipping row ${i}: Invalid date format - ${policyDateValue}`);
                continue;
            }

            let premium = 0;
            if (typeof premiumValue === 'string') {
                premium = parseFloat(premiumValue.replace(/,/g, '')) || 0;
            } else if (typeof premiumValue === 'number') {
                premium = premiumValue;
            }

            const customer = {
                serialNumber: serialNumber,
                customerName: customerName,
                policyDate: policyDate,
                policyNo: policyNo,
                premium: premium,
                tempId: Date.now() + Math.random() + i
            };

            parsedCustomers.push(customer);
        }

        return parsedCustomers;
    };
    const filteredCustomers = customers.filter(customer =>
        customer.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        customer.policyNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (customer.email?.toLowerCase().includes(searchQuery.toLowerCase()) || '') ||
        (customer.phone?.toLowerCase().includes(searchQuery.toLowerCase()) || '')
    );

    // Helper function to parse date strings
    const parseDateString = (dateStr) => {
        if (!dateStr) return null;

        if (typeof dateStr === 'number') {
            const excelEpoch = new Date(1900, 0, 1);
            excelEpoch.setDate(excelEpoch.getDate() + dateStr - 2);
            return excelEpoch;
        }

        const str = String(dateStr).trim();

        if (str.includes('/')) {
            if (str.includes('-')) {
                const [startDateStr] = str.split('-');
                return parseDateString(startDateStr.trim());
            }

            const parts = str.split('/');
            if (parts.length === 3) {
                const day = parseInt(parts[0]);
                const month = parseInt(parts[1]) - 1;
                let year = parseInt(parts[2]);

                if (year < 100) {
                    year = 2000 + year;
                }

                return new Date(year, month, day);
            }
        }

        if (str.includes('-')) {
            const datePart = str.split(' ')[0];
            const date = new Date(datePart);
            return isNaN(date.getTime()) ? null : date;
        }

        const date = new Date(str);
        return isNaN(date.getTime()) ? null : date;
    };

    // Save parsed customers to database
    const handleSaveParsedCustomers = async () => {
        if (parsedCustomers.length === 0) {
            alert('No customers to save');
            return;
        }

        setIsSaving(true);
        try {
            const response = await axios.post('/api/customers/add-multiple', {
                customers: parsedCustomers
            });

            alert(`${response.data.customers.length} customers added successfully!`);
            setParsedCustomers([]);
            setUploadMessage('');
            fetchCustomers();
            fetchDueCustomers();
        } catch (error) {
            alert('Error saving customers: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsSaving(false);
        }
    };

    // Fetch all customers from database
    const fetchCustomers = async () => {
        try {
            const response = await axios.get('/api/customers');
            setCustomers(response.data);
        } catch (error) {
            console.error('Error fetching customers:', error);
        }
    };

    // Format date for display
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-ET', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    };

    // Format currency
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-ET', {
            style: 'currency',
            currency: 'ETB',
            minimumFractionDigits: 2
        }).format(amount);
    };

    // Calculate days until renewal
    const getDaysUntilRenewal = (policyDate) => {
        const policy = new Date(policyDate);
        const today = new Date();
        const nextRenewal = new Date(policy);
        nextRenewal.setFullYear(today.getFullYear());

        // If the renewal date has already passed this year, set it for next year
        if (nextRenewal < today) {
            nextRenewal.setFullYear(today.getFullYear() + 1);
        }

        const diffTime = nextRenewal - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    };

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">Insurance Policy Management</h1>
                    <p className="text-lg text-gray-600">Awash Insurance S.C - Mettu Branch</p>
                </div>

                <div className="flex flex-col lg:flex-row w-full gap-10">
                    {/* Left Column - Forms */}
                    <div className="lg:w-2/5 space-y-8">
                        {/* Manual Customer Entry Section */}
                        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <h2 className="text-2xl font-semibold text-gray-800 mb-6">Add Customer Manually</h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <input
                                    type="text"
                                    placeholder="Customer Name"
                                    value={formData.customerName}
                                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                                <input
                                    type="date"
                                    value={formData.policyDate}
                                    onChange={(e) => setFormData({ ...formData, policyDate: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                                <input
                                    type="text"
                                    placeholder="Policy Number"
                                    value={formData.policyNo}
                                    onChange={(e) => setFormData({ ...formData, policyNo: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                                <input
                                    type="number"
                                    placeholder="Premium Amount"
                                    value={formData.premium}
                                    onChange={(e) => setFormData({ ...formData, premium: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                                <input
                                    type="email"
                                    placeholder="Email (Optional)"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <input
                                    type="tel"
                                    placeholder="Phone (Optional)"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                                <button
                                    type="submit"
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition duration-200"
                                >
                                    Add Customer
                                </button>
                            </form>
                        </section>

                        {/* Excel Upload Section */}
                        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <h2 className="text-2xl font-semibold text-gray-800 mb-6">Upload Customer List (Excel)</h2>
                            <form onSubmit={handleFileUpload} className="space-y-4">
                                <input
                                    id="excel-file"
                                    type="file"
                                    accept=".xlsx, .xls, .csv"
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={isUploading}
                                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-3 px-4 rounded-lg transition duration-200"
                                >
                                    {isUploading ? 'Parsing Excel...' : 'Parse Excel File'}
                                </button>
                            </form>

                            {uploadMessage && (
                                <div className={`mt-4 p-4 rounded-lg ${uploadMessage.includes('Error')
                                    ? 'bg-red-50 border border-red-200 text-red-700'
                                    : 'bg-green-50 border border-green-200 text-green-700'
                                    }`}>
                                    {uploadMessage}
                                </div>
                            )}

                            {parsedCustomers.length > 0 && (
                                <div className="mt-6 p-6 border-2 border-dashed border-blue-300 rounded-lg bg-blue-50">
                                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                                        <h3 className="text-xl font-semibold text-gray-800">
                                            Preview Parsed Customers ({parsedCustomers.length} customers)
                                        </h3>
                                        <button
                                            onClick={handleSaveParsedCustomers}
                                            disabled={isSaving}
                                            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-2 px-6 rounded-lg transition duration-200 whitespace-nowrap"
                                        >
                                            {isSaving ? 'Saving...' : 'Add Customers to Database'}
                                        </button>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="min-w-full bg-white rounded-lg overflow-hidden shadow-sm">
                                            <thead className="bg-blue-600 text-white">
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">S/N</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Customer Name</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Policy Date</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Policy No</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Premium</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200">
                                                {parsedCustomers.map((customer, index) => (
                                                    <tr key={customer.tempId || index} className="hover:bg-gray-50">
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.serialNumber}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.customerName}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(customer.policyDate)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{customer.policyNo}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{formatCurrency(customer.premium)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Right Column - Database and Due Customers */}
                    <div className="lg:w-3/5 space-y-8">
                        {/* Due Customers Section */}
                        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                                <h2 className="text-2xl font-semibold text-gray-800">
                                    Due for Renewal ({dueCustomers.length} customers)
                                </h2>
                                <div className="flex gap-2">
                                    <button
                                        onClick={fetchDueCustomers}
                                        className="bg-amber-600 hover:bg-amber-700 text-white font-medium py-2 px-4 rounded-lg transition duration-200"
                                    >
                                        Refresh
                                    </button>
                                    <button
                                        onClick={() => setShowDueCustomers(!showDueCustomers)}
                                        className="bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-lg transition duration-200"
                                    >
                                        {showDueCustomers ? 'Hide' : 'Show'} Due Customers
                                    </button>
                                </div>
                            </div>

                            {showDueCustomers && (
                                dueCustomers.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full bg-white rounded-lg overflow-hidden shadow-sm">
                                            <thead className="bg-amber-600 text-white">
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Customer Name</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Policy Date</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Policy No</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Premium</th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Days Until Renewal</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200">
                                                {dueCustomers.map((customer) => (
                                                    <tr key={customer._id} className="hover:bg-amber-50">
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{customer.customerName}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(customer.policyDate)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{customer.policyNo}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{formatCurrency(customer.premium)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-amber-600">
                                                            {getDaysUntilRenewal(customer.policyDate)} days
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <p className="text-gray-500 text-lg">No customers due for renewal in the next year.</p>
                                    </div>
                                )
                            )}
                        </section>

                        {/* Customer Database Section */}
                        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                           
                            
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                                 <h2 className="text-2xl font-semibold text-gray-800">
                            Customer Database ({filteredCustomers.length} customers)
                                    </h2>
                                    <div className="flex gap-2 w-full sm:w-auto">
                                        <input
                                            type="text"
                                            placeholder="Search by name, policy no, email, or phone"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full sm:w-64 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                        <button
                                            onClick={fetchCustomers}
                                            className="bg-cyan-600 hover:bg-cyan-700 text-white font-medium py-2 px-6 rounded-lg transition duration-200 whitespace-nowrap"
                                        >
                                            Refresh List
                                        </button>
                                    </div>
                                </div>
                            {filteredCustomers.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full bg-white rounded-lg overflow-hidden shadow-sm">
                                        <thead className="bg-blue-600 text-white">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">S/N</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Customer Name</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Policy Date</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Policy No</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Premium</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Added Date</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-200">
                                            {filteredCustomers.map((customer) => (
                                                <tr key={customer._id} className="hover:bg-gray-50 even:bg-gray-50">
                                                    {editingId === customer._id ? (
                                                        // Edit Mode
                                                        <>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.serialNumber}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                <input
                                                                    type="text"
                                                                    value={editFormData.customerName}
                                                                    onChange={(e) => setEditFormData({ ...editFormData, customerName: e.target.value })}
                                                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                                                />
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                <input
                                                                    type="date"
                                                                    value={editFormData.policyDate}
                                                                    onChange={(e) => setEditFormData({ ...editFormData, policyDate: e.target.value })}
                                                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                                                />
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                <input
                                                                    type="text"
                                                                    value={editFormData.policyNo}
                                                                    onChange={(e) => setEditFormData({ ...editFormData, policyNo: e.target.value })}
                                                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm font-mono"
                                                                />
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                <input
                                                                    type="number"
                                                                    value={editFormData.premium}
                                                                    onChange={(e) => setEditFormData({ ...editFormData, premium: e.target.value })}
                                                                    className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                                                                />
                                                            </td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(customer.createdAt)}</td>
                                                            <td className="px-6 py-4 flex gap-2 whitespace-nowrap">
                                                                <button
                                                                    onClick={handleEditSubmit}
                                                                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm"
                                                                >
                                                                    Save
                                                                </button>
                                                                <button
                                                                    onClick={handleCancelEdit}
                                                                    className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </td>
                                                        </>
                                                    ) : (
                                                        // View Mode
                                                        <>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.serialNumber}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{customer.customerName}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(customer.policyDate)}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{customer.policyNo}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">{formatCurrency(customer.premium)}</td>
                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatDate(customer.createdAt)}</td>
                                                            <td className="px-6 py-4 flex gap-2 whitespace-nowrap">
                                                                <button
                                                                    onClick={() => handleEdit(customer)}
                                                                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDelete(customer._id)}
                                                                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </td>
                                                        </>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-gray-500 text-lg">No customers in database. Add customers manually or upload an Excel file.</p>
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CustomerAdding;