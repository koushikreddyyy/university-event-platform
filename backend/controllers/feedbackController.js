const Feedback = require('../models/Feedback');
const Registration = require('../models/Registration');

const isValidRating = (value) =>
  Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 5;

const submitFeedback = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can submit event feedback',
      });
    }

    const { registrationId } = req.params;
    const {
      overallRating,
      contentRating,
      organizationRating,
      likedMost,
      improvements,
      suggestions,
    } = req.body || {};

    if (
      !isValidRating(overallRating) ||
      !isValidRating(contentRating) ||
      !isValidRating(organizationRating)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide ratings from 1 to 5 for all categories',
      });
    }

    const registration = await Registration.findById(registrationId);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found',
      });
    }

    if (String(registration.student) !== String(req.user.userId)) {
      return res.status(403).json({
        success: false,
        message: 'You can only submit feedback for your own registrations',
      });
    }

    if (registration.status !== 'registered') {
      return res.status(400).json({
        success: false,
        message: 'Cannot submit feedback for a cancelled registration',
      });
    }

    const existing = await Feedback.findOne({ registration: registration._id });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Feedback has already been submitted for this registration',
      });
    }

    const feedback = await Feedback.create({
      student: req.user.userId,
      event: registration.event,
      registration: registration._id,
      overallRating: Number(overallRating),
      contentRating: Number(contentRating),
      organizationRating: Number(organizationRating),
      likedMost: String(likedMost || '').trim(),
      improvements: String(improvements || '').trim(),
      suggestions: String(suggestions || '').trim(),
    });

    return res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      feedback,
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Feedback has already been submitted for this registration',
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Failed to submit feedback',
    });
  }
};

const getAllFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find({})
      .populate('student', 'name email universityId department')
      .populate('event', 'title eventType date organization')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: feedback.length,
      feedback,
    });
  } catch (error) {
    console.error('Get feedback error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback',
    });
  }
};

module.exports = {
  submitFeedback,
  getAllFeedback,
};
