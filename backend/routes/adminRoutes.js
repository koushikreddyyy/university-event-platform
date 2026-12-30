const express = require('express');
const { body } = require('express-validator');

const protect = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');

const {
  getPendingOrganizers,
  verifyOrganizer,
  getPendingEvents,
  getAllEvents,
  verifyEvent,
  getPendingAchievements,
  verifyAchievement,
  getCreditPolicy,
  updateCreditPolicy,
  deleteCreditPolicy,
  getAllUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  deleteUser,
  getDashboardStats,
  exportCSV,
  migrateExistingData,
} = require('../controllers/adminController');

const {
  getAllFeedback,
} = require('../controllers/feedbackController');

const {
  registerAdmin,
} = require('../controllers/adminAuthController');

const router = express.Router();

// ============================================================
// ADMIN DASHBOARD STATISTICS
// ============================================================

router.get(
  '/stats',
  protect,
  adminOnly,
  getDashboardStats
);


// ============================================================
// ADMIN REGISTRATION
// ============================================================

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
      .withMessage(
        'Password must be at least 6 characters'
      ),

    body('adminSecret')
      .notEmpty()
      .withMessage(
        'Admin registration secret is required'
      ),
  ],
  registerAdmin
);


// ============================================================
// ORGANIZER MANAGEMENT
// ============================================================

router.get(
  '/organizers/pending',
  protect,
  adminOnly,
  getPendingOrganizers
);

router.patch(
  '/organizers/verify',
  protect,
  adminOnly,
  verifyOrganizer
);


// ============================================================
// EVENT MANAGEMENT
// ============================================================

router.get(
  '/events/pending',
  protect,
  adminOnly,
  getPendingEvents
);

// Get all events for Admin Event Oversight
router.get(
  '/events',
  protect,
  adminOnly,
  getAllEvents
);

router.patch(
  '/events/verify',
  protect,
  adminOnly,
  verifyEvent
);



// ============================================================
// ACHIEVEMENT MANAGEMENT
// ============================================================

// Get achievements waiting for verification
router.get(
  '/achievements',
  protect,
  adminOnly,
  getPendingAchievements
);


// Approve or reject an achievement
router.patch(
  '/achievements/verify',
  protect,
  adminOnly,
  verifyAchievement
);
// Approve or reject achievement using ID in URL
router.put(
  '/achievements/:id',
  protect,
  adminOnly,
  verifyAchievement
);
router.get(
  '/credit-policy',
  protect,
  adminOnly,
  getCreditPolicy
);

router.put(
  '/credit-policy',
  protect,
  adminOnly,
  updateCreditPolicy
);

router.delete(
  '/credit-policy/:id',
  protect,
  adminOnly,
  deleteCreditPolicy
);
// User management — admin only
router.get('/users', protect, adminOnly, getAllUsers);

router.post('/users', protect, adminOnly, createUser);

router.put('/users/:id', protect, adminOnly, updateUser);

router.put(
  '/users/:id/toggle-status',
  protect,
  adminOnly,
  toggleUserStatus
);
// TEMPORARY DATABASE MIGRATION
router.post(
  '/migrate-existing-data',
  protect,
  adminOnly,
  migrateExistingData
);

// Feedback monitor — admin only
router.get('/feedback', protect, adminOnly, getAllFeedback);

// CSV export — admin only
router.get('/export-csv', protect, adminOnly, exportCSV);

router.delete('/users/:id', protect, adminOnly, deleteUser);

module.exports = router;