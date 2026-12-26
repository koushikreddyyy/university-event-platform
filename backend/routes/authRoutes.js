const express = require('express');
const { body } = require('express-validator');

const {
  registerUser,
  loginUser,
} = require('../controllers/authController');

const router = express.Router();

// POST /api/auth/register
router.post(
  '/register',

  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required'),

    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email'),

    body('universityId')
      .trim()
      .notEmpty()
      .withMessage('University ID is required'),

    body('department')
      .trim()
      .notEmpty()
      .withMessage('Department is required'),

    body('phone')
      .trim()
      .notEmpty()
      .withMessage('Phone number is required'),

    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),

    body('role')
      .optional()
      .isIn(['student', 'organizer'])
      .withMessage('Invalid registration role'),
  ],

  registerUser
);
router.post(
  '/login',
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid email'),

    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ],
  loginUser
);

module.exports = router;