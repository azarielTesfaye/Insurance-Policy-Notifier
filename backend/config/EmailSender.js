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

exports.sendEmail = async (to, content) => {
    try {
        // Create HTML version from plain text
        const htmlContent = content.replace(/\n/g, '<br>');

        // Extract OTP code from content if present
        const otpMatch = content.match(/\b\d{6}\b/);
        const otpCode = otpMatch ? otpMatch[0] : null;

        // Extract reset URL if present
        const urlMatch = content.match(/https?:\/\/[^\s]+/);
        const resetUrl = urlMatch ? urlMatch[0] : null;

        let emailSubject, emailHtml;

        if (otpCode) {
            // OTP Verification Email
            emailSubject = 'Your Baraton Digital NFC Card Verification Code';
            emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Verification - Baraton Digital NFC Card</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f7f9fc; color: #333; line-height: 1.6; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; }
    .header { background: linear-gradient(135deg, #1a56db 0%, #1e429f 100%); padding: 30px 20px; text-align: center; }
    .logo { color: #fff; font-size: 28px; font-weight: bold; }
    .tagline { color: #e0e7ff; font-size: 14px; margin-top: 5px; }
    .content { padding: 40px 30px; }
    .otp-code { display: inline-block; background: #f3f4f6; color: #1f2937; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px 30px; border-radius: 8px; border: 1px dashed #d1d5db; }
    .footer { background: #f9fafb; padding: 25px 30px; text-align: center; font-size: 13px; color: #6b7280; border-top: 1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">BARATON DIGITAL NFC CARD</div>
      <div class="tagline">Smart Identity, Smart Access</div>
    </div>
    <div class="content">
      <p>Hello,</p>
      <p>Thank you for using Baraton Digital NFC Card. Use the verification code below to complete your registration process. This code will expire in 10 minutes.</p>
      <div style="text-align:center; margin:30px 0;">
        <div class="otp-code">${otpCode}</div>
      </div>
      <p style="text-align:center; font-size:14px; color:#6b7280;">
        For security reasons, do not share this code with anyone. If you didn’t request this, ignore this email.
      </p>
    </div>
    <div class="footer">
      <div>Baraton Digital NFC Card Support</div>
      <div>Addis Ababa, Ethiopia</div>
      <div style="margin-top:20px;">&copy; ${new Date().getFullYear()} Baraton Digital NFC Card. All rights reserved.</div>
    </div>
  </div>
</body>
</html>`;
        } else if (resetUrl) {
            // Password Reset Email
            emailSubject = 'Reset Your Baraton Digital NFC Card Password';
            emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset - Baraton Digital NFC Card</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background:#f7f9fc; color:#333; }
    .container { max-width:600px; margin:0 auto; background:#fff; }
    .header { background: linear-gradient(135deg, #1a56db 0%, #1e429f 100%); padding:30px 20px; text-align:center; }
    .logo { color:#fff; font-size:28px; font-weight:bold; }
    .tagline { color:#e0e7ff; font-size:14px; margin-top:5px; }
    .content { padding:40px 30px; text-align:center; }
    .button { background:#1a56db; color:#fff; padding:14px 30px; border-radius:6px; text-decoration:none; font-weight:600; }
    .footer { background:#f9fafb; padding:25px 30px; text-align:center; font-size:13px; color:#6b7280; border-top:1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">BARATON DIGITAL NFC CARD</div>
      <div class="tagline">Smart Identity, Smart Access</div>
    </div>
    <div class="content">
      <p>Need to reset your password?</p>
      <p>We received a request to reset your Baraton Digital NFC Card account password. Click below to reset:</p>
      <a href="${resetUrl}" class="button">Reset Password</a>
      <p style="margin-top:20px; font-size:14px; color:#6b7280;">
        If you didn’t request a password reset, ignore this email.<br>
        Or copy and paste this link:<br>
        <a href="${resetUrl}">${resetUrl}</a>
      </p>
    </div>
    <div class="footer">
      <div>Baraton Digital NFC Card Support</div>
      <div>Addis Ababa, Ethiopia</div>
      <div style="margin-top:20px;">&copy; ${new Date().getFullYear()} Baraton Digital NFC Card. All rights reserved.</div>
    </div>
  </div>
</body>
</html>`;
        } else {
            // Generic Email
            emailSubject = 'Message from Baraton Digital NFC Card';
            emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Notification - Baraton Digital NFC Card</title>
  <style>
    body { font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background:#f7f9fc; color:#333; }
    .container { max-width:600px; margin:0 auto; background:#fff; }
    .header { background:linear-gradient(135deg, #1a56db 0%, #1e429f 100%); padding:30px 20px; text-align:center; }
    .logo { color:#fff; font-size:28px; font-weight:bold; }
    .tagline { color:#e0e7ff; font-size:14px; margin-top:5px; }
    .content { padding:40px 30px; }
    .footer { background:#f9fafb; padding:25px 30px; text-align:center; font-size:13px; color:#6b7280; border-top:1px solid #e5e7eb; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">BARATON DIGITAL NFC CARD</div>
      <div class="tagline">Smart Identity, Smart Access</div>
    </div>
    <div class="content">
      <p>Hello,</p>
      <p>${htmlContent}</p>
    </div>
    <div class="footer">
      <div>Baraton Digital NFC Card Support</div>
      <div>support@baratondigital.com • +251 XXX XXX XXX</div>
      <div>Addis Ababa, Ethiopia</div>
      <div style="margin-top:20px;">&copy; ${new Date().getFullYear()} Baraton Digital NFC Card. All rights reserved.</div>
    </div>
  </div>
</body>
</html>`;
        }

        const mailOptions = {
            from: process.env.EMAIL_FROM || 'Baraton Digital NFC Card <no-reply@baratondigital.com>',
            to,
            subject: emailSubject,
            text: content,
            html: emailHtml
        };

        await transporter.sendMail(mailOptions);
        console.log(`Email sent to ${to} with subject "${emailSubject}"`);

    } catch (error) {
        console.error('Email sending error:', error.message);
        throw new Error('Failed to send email');
    }
};
