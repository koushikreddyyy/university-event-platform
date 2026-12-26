const express = require('express');
const { body } = require('express-validator');

const protect = require('../middleware/authMiddleware');

const {
  createEvent,
  getApprovedEvents,
  getMyEvents,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');

const router = express.Router();

// ============================================================
// PUBLIC / STUDENT
// Get administrator-approved events
// ============================================================

router.get('/approved', getApprovedEvents);

// ============================================================
// ORGANIZER
// Get events created by logged-in organizer
// ============================================================

router.get('/my-events', protect, getMyEvents);

// ============================================================
// ORGANIZER
// Create event
// ============================================================

router.post(
  '/',
  protect,
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Event title is required'),

    body('description')
      .trim()
      .notEmpty()
      .withMessage('Event description is required'),

    body('eventType')
      .notEmpty()
      .withMessage('Event type is required'),

    body('date')
      .notEmpty()
      .withMessage('Event date is required'),

    body('venue')
      .trim()
      .notEmpty()
      .withMessage('Event venue is required'),

    body('capacity')
      .isInt({ min: 1 })
      .withMessage('Capacity must be at least 1'),

    body('registrationDeadline')
      .notEmpty()
      .withMessage('Registration deadline is required'),
  ],
  createEvent
);

// ============================================================
// ORGANIZER / ADMIN
// Update an existing event
// ============================================================

router.put('/:id', protect, updateEvent);

// ============================================================
// ORGANIZER / ADMIN
// Delete an event
// ============================================================

router.delete('/:id', protect, deleteEvent);

module.exports = router;
