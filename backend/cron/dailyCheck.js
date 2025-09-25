const cron = require('node-cron');
const Customer = require('../models/Customer');
const { sendRenewalNotification } = require('../utils/emailService');
const moment = require('moment');

// Run every day at 6:00 AM
cron.schedule('0 6 * * *', async () => {
    try {
        console.log('Running daily check for policy renewals...');

        const today = moment();

        // Find customers whose policyDate month/day matches today
        const dueCustomers = await Customer.find(
            {
                $expr: {
                    $and: [
                        { $eq: [{ $dayOfMonth: "$policyDate" }, today.date()] },
                        { $eq: [{ $month: "$policyDate" }, today.month() + 1] }
                    ]
                }
            }
        );

        // (Optional) Make sure at least 1 year has passed
        const filteredCustomers = dueCustomers.filter(c =>
            today.diff(moment(c.policyDate), 'years') >= 1
        );

        if (filteredCustomers.length > 0) {
            await sendRenewalNotification(filteredCustomers);
            console.log(`Sent renewals to ${filteredCustomers.length} customers`);
        } else {
            console.log('No customers due for renewal today');
        }
    } catch (error) {
        console.error('Error in daily check:', error);
    }
});

console.log('Cron job scheduled for daily policy renewal check at 6:00 AM');
