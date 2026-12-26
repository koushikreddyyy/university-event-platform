const express = require('express');

const protect = require('../middleware/authMiddleware');

const {
  submitAchievement,
  submitEventCompletion,
  getMyAchievements,
} = require('../controllers/achievementController');

const router = express.Router();


// ============================================================
// PREVIOUS ACHIEVEMENTS
// ============================================================

// Submit a previously earned achievement.
router.post(
  '/',
  protect,
  submitAchievement
);


// ============================================================
// EVENT COMPLETION
// ============================================================

// Submit proof for an event completed after registration.
router.post(
  '/event-completion',
  protect,
  submitEventCompletion
);


// ============================================================
// STUDENT ACHIEVEMENTS
// ============================================================

// Get all achievements submitted by the logged-in student.
router.get(
  '/my',
  protect,
  getMyAchievements
);


module.exports = router;