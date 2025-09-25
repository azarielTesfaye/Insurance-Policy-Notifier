const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');


exports.checkstatus = (req, res) => {
    res.json({ status: 'Authenticated', user: req.user });
};
// Helper function to generate and save QR code
const generateQRCode = async (userId, profileUrl) => {
    try {
        // Create uploads directory if it doesn't exist
        const uploadsDir = path.join(__dirname, '../uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }

        // Generate QR code
        const qrCodePath = path.join(uploadsDir, `qr-${userId}.png`);
        await QRCode.toFile(qrCodePath, profileUrl, {
            color: {
                dark: '#000000',  // Black dots
                light: '#ffffff' // Transparent background
            },
            width: 300,
            margin: 2
        });

        // Return the relative path to be stored in DB
        return `/uploads/qr-${userId}.png`;
    } catch (err) {
        console.error('Error generating QR code:', err);
        throw err;
    }
};

// Signup
exports.signup = async (req, res) => {
    try {
        const { email, password, role, company, personalInfo, professionalInfo, contactInfo } = req.body;

        // Validate required fields
        if (!email || !password || !role) {
            return res.status(400).json({ message: 'Email, password, and role are required' });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'Email already in use' });
        }

        // Create profile URL
        const profileUrl = `${req.protocol}://${req.get('host')}/profile/${email.split('@')[0]}`;

        // Create new user
        const user = new User({
            email,
            password,
            role,
            company,
            personalInfo,
            professionalInfo,
            contactInfo,
            profileUrl
        });

        // Generate and save QR code
        const qrCodePath = await generateQRCode(user._id, profileUrl);
        user.qrCode = qrCodePath;

        // Save user to database
        const userRegistered = await user.save();

        // Remove password from response
        const { password: _, ...userWithoutPassword } = userRegistered.toObject();

        res.status(201).json({
            user: userWithoutPassword,
            message: 'User created successfully'
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({ message: 'Email already exists' });
        }
        res.status(500).json({ message: error.message });
    }
};

// Login
exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.isActive === false) {
            return res.status(401).json({ message: 'User is deactivated' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const { password: _, ...userWithoutPassword } = user.toObject();

        const token = jwt.sign(
            {
                _id: user._id,
                role: user.role,
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res
            .cookie("access_token", token, {
                httpOnly: true,
                secure: true,
                sameSite: 'Strict',
                maxAge: 10 * 60 * 60 * 1000 
            })
            .status(200)
            .json(userWithoutPassword);
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Get current user
exports.getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json(user);
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Update user
// In your user controller
exports.updateUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const updateData = req.body;

        // Verify user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update the user
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select('-password -__v');

        res.status(200).json({
            success: true,
            user: updatedUser
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
// Change password
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user._id;

        // Validate input
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current and new password are required' });
        }

        // Find user
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Verify current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        // Update password
        user.password = newPassword;
        await user.save();

        res.status(200).json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Logout
exports.logout = async (req, res) => {
    res.clearCookie('access_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'Strict'
    });
    res.status(200).json({ message: 'Logged out successfully' });
};

// Get all users (admin only)
exports.getAllUsers = async (req, res) => {
    try {
        if (req.user.role !== 'platform_owner' && req.user.role !== 'company_admin') {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        let query = {};
        if (req.user.role === 'company_admin') {
            query = { company: req.user.company };
        }

        const users = await User.find(query).select('-password');
        res.status(200).json(users);
    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Get user by ID
exports.getUserById = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Authorization check
        if (req.user.role === 'company_admin' && user.company.toString() !== req.user.company.toString()) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error('Get user by ID error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Delete user (admin only)
exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Prevent self-deletion
        if (req.user._id.toString() === id) {
            return res.status(400).json({ message: 'You cannot delete your own account' });
        }

        // Find user to delete
        const userToDelete = await User.findById(id);
        if (!userToDelete) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Authorization check
        if (req.user.role === 'company_admin' &&
            userToDelete.company.toString() !== req.user.company.toString()) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        // Delete user
        await User.findByIdAndDelete(id);

        // Delete QR code file if exists
        if (userToDelete.qrCode) {
            const qrCodePath = path.join(__dirname, '..', userToDelete.qrCode);
            if (fs.existsSync(qrCodePath)) {
                fs.unlinkSync(qrCodePath);
            }
        }

        res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Regenerate QR code
exports.regenerateQRCode = async (req, res) => {
    try {
        const { id } = req.params;

        // Find user
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Authorization check
        if (req.user.role === 'company_admin' &&
            user.company.toString() !== req.user.company.toString()) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        // Delete old QR code if exists
        if (user.qrCode) {
            const oldQrCodePath = path.join(__dirname, '..', user.qrCode);
            if (fs.existsSync(oldQrCodePath)) {
                fs.unlinkSync(oldQrCodePath);
            }
        }

        // Generate new QR code
        const qrCodePath = await generateQRCode(user._id, user.profileUrl);
        user.qrCode = qrCodePath;
        await user.save();

        res.status(200).json({
            message: 'QR code regenerated successfully',
            qrCodeUrl: qrCodePath
        });
    } catch (error) {
        console.error('Regenerate QR code error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};