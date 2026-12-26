const bcrypt = require('bcryptjs');
const { validationResult } = require('express-validator');
const User = require('../models/User');

// Register a new user
const registerUser = async (req, res) => {
  try {
    // Check validation errors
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
      role,
      organization,
      designation,
    } = req.body;

    // Check whether email already exists
    const existingEmail = await User.findOne({
      email: email.toLowerCase(),
    });

    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    // Check whether university ID already exists
    const existingUniversityId = await User.findOne({
      universityId,
    });

    if (existingUniversityId) {
      return res.status(400).json({
        success: false,
        message: 'This university ID is already registered',
      });
    }

    // Only allow student or organizer registration
    // Admin accounts will be created separately.
    const allowedRoles = ['student', 'organizer'];

    const selectedRole = allowedRoles.includes(role)
      ? role
      : 'student';

    // Hash password before storing it
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Students can be approved by default for now.
    // Organizers require admin verification.
    const verificationStatus =
      selectedRole === 'organizer'
        ? 'pending'
        : 'approved';

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      universityId,
      department,
      phone,
      password: hashedPassword,
      role: selectedRole,
      verificationStatus,
      organization:
        selectedRole === 'organizer'
          ? organization || ''
          : '',
      designation:
        selectedRole === 'organizer'
          ? designation || ''
          : '',
    });

    return res.status(201).json({
      success: true,
      message:
        selectedRole === 'organizer'
          ? 'Registration successful. Your organizer account is awaiting admin verification.'
          : 'Registration successful.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        universityId: user.universityId,
        department: user.department,
        phone: user.phone,
        role: user.role,
        verificationStatus: user.verificationStatus,
        organization: user.organization,
        designation: user.designation,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error during registration',
    });
  }
};
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    // Find the user by email
    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Compare entered password with hashed password in MongoDB
    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Check whether the account is active and allowed to login
    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated',
      });
    }

    if (user.verificationStatus === 'pending') {
      return res.status(403).json({
        success: false,
        message: 'Your account is awaiting administrator verification',
      });
    }

    if (user.verificationStatus === 'rejected') {
      return res.status(403).json({
        success: false,
        message: 'Your account registration was rejected by the administrator',
      });
    }

    if (user.verificationStatus === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended',
      });
    }

    // Create JWT token
    const jwt = require('jsonwebtoken');

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '7d',
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        universityId: user.universityId,
        department: user.department,
        phone: user.phone,
        role: user.role,
        verificationStatus: user.verificationStatus,
        organization: user.organization,
        designation: user.designation,
      },
    });
  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error during login',
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
};