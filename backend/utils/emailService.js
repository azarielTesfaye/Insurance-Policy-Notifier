const nodemailer = require('nodemailer');
require('dotenv').config();

// Create transporter
const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
    }
});


const sendRenewalNotification = async (customers) => {
    try {
        const customerList = customers.map(customer =>
            `- ${customer.customerName} - amount ${customer.premium} (Policy: ${customer.policyNo}) - Renewal Date: ${customer.policyDate.toDateString()}`
        ).join('\n');

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.MANAGER_EMAIL,
            subject: 'Insurance Policies Due for Renewal',
            html: `
        <h2>Insurance Policies Due for Renewal</h2>
        <p>The following customers have policies due for renewal:</p>
        <pre>${customerList}</pre>
        <p>Total customers: ${customers.length}</p>
        <p>Please contact them for policy renewal.</p>
      `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Renewal notification sent for ${customers.length} customers`);
    } catch (error) {
        console.error('Error sending email:', error);
    }
};

module.exports = { sendRenewalNotification };