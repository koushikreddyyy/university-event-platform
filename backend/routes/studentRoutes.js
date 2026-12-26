const express = require('express');
const protect = require('../middleware/authMiddleware');

const {
  getStudentPerformance,
  getStudentAchievements,
} = require('../controllers/studentController');

const router = express.Router();

router.use(protect);

router.get('/performance', getStudentPerformance);
router.get('/achievements', getStudentAchievements);

module.exports = router;