const express = require('express');

const protect = require('../middleware/authMiddleware');

const {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getEventRegistrations,
} = require('../controllers/registrationController');

const { submitFeedback } = require('../controllers/feedbackController');

const router = express.Router();


// ============================================================
// STUDENT REGISTRATION
// ============================================================

router.post(
  '/:eventId',
  protect,
  registerForEvent
);


// ============================================================
// CANCEL REGISTRATION
// ============================================================

router.delete(
  '/:eventId',
  protect,
  cancelRegistration
);


// ============================================================
// MY REGISTRATIONS
// ============================================================

router.get(
  '/my',
  protect,
  getMyRegistrations
);


// ============================================================
// EVENT REGISTRATIONS
// ============================================================

router.get(
  '/event/:eventId',
  protect,
  getEventRegistrations
);

// ============================================================
// EVENT FEEDBACK
// ============================================================

router.post(
  '/:registrationId/feedback',
  protect,
  submitFeedback
);


module.exports = router;