const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const registerAdmin = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Please check the entered details',
        errors: errors.array(),
      });
    }

    const {
      name,
      email,
      universityId,
      department,
      phone,
      password,
      adminSecret,
    } = req.body;

    // Check the secret on the backend
    if (!adminSecret || adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: 'Invalid admin registration secret',
      });
    }

    // Check whether an admin already exists
    const existingAdmin = await User.findOne({ role: 'admin' });

    if (existingAdmin) {
      return res.status(409).json({
        success: false,
        message: 'An admin account already exists',
      });
    }

    // Check duplicate email
    const existingEmail = await User.findOne({ email });

    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    // Check duplicate university ID
    const existingUniversityId = await User.findOne({ universityId });

    if (existingUniversityId) {
      return res.status(409).json({
        success: false,
        message: 'An account with this university ID already exists',
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await User.create({
      name,
      email,
      universityId,
      department,
      phone,
      password: hashedPassword,
      role: 'admin',
      verificationStatus: 'approved',
    });

    return res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        universityId: admin.universityId,
        department: admin.department,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error('Admin registration error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while creating admin account',
    });
  }
};

module.exports = {
  registerAdmin,
};