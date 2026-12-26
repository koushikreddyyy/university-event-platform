const { validationResult } = require('express-validator');

const Achievement = require('../models/Achievement');
const User = require('../models/User');
const Event = require('../models/Event');
const Registration = require('../models/Registration');


// ============================================================
// SUBMIT PREVIOUS ACHIEVEMENT
// Student submits an achievement earned before UniEvent Hub.
// ============================================================

const submitAchievement = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Please check the achievement details',
        errors: errors.array(),
      });
    }

    const student = await User.findById(req.user.userId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found',
      });
    }

    if (student.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can submit achievements',
      });
    }

    const {
      eventName,
      organizer,
      eventDate,
      semester,
      creditType,
      credits,
      certificateGroup,
      proofUrl,
    } = req.body;

    // Validate semester.
    if (
      typeof semester !== 'string' ||
      !semester.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Please select the semester in which this achievement was earned',
      });
    }

    // Validate credit type.
    const finalCreditType = creditType || 'None';

    if (!['UE', 'EE', 'None'].includes(finalCreditType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid credit type',
      });
    }

    // Validate certificate group.
    const finalCertificateGroup = certificateGroup || 'None';

    if (
      !['Group 1', 'Group 2', 'Group 3', 'None'].includes(
        finalCertificateGroup
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid certificate group',
      });
    }

    // Credit and certificate classifications cannot coexist.
    if (
      finalCreditType !== 'None' &&
      finalCertificateGroup !== 'None'
    ) {
      return res.status(400).json({
        success: false,
        message:
          'An achievement cannot have both academic credits and a certificate group',
      });
    }

    const finalCredits =
      finalCreditType !== 'None'
        ? Number(credits)
        : 0;

    if (
      finalCreditType !== 'None' &&
      (
        !Number.isFinite(finalCredits) ||
        finalCredits <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Credits must be greater than zero for UE or EE achievements',
      });
    }

    if (
      finalCreditType === 'None' &&
      Number(credits) > 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Credits must be zero when no credit type is selected',
      });
    }

    if (
      !eventName ||
      !eventName.trim() ||
      !organizer ||
      !organizer.trim() ||
      !eventDate
    ) {
      return res.status(400).json({
        success: false,
        message: 'Event name, organizer and event date are required',
      });
    }

    const parsedEventDate = new Date(eventDate);

    if (Number.isNaN(parsedEventDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid event date',
      });
    }
        // Prevent duplicate previous achievement submissions.
    const existingPreviousClaims = await Achievement.find({
      student: student._id,
      claimType: 'previous_achievement',
      semester: semester.trim(),
      eventDate: parsedEventDate,
    });

    const duplicateClaim = existingPreviousClaims.some((claim) => {
      return (
        claim.eventName.trim().toLowerCase() ===
          eventName.trim().toLowerCase() &&
        claim.organizer.trim().toLowerCase() ===
          organizer.trim().toLowerCase()
      );
    });

    if (duplicateClaim) {
      return res.status(409).json({
        success: false,
        message:
          'You have already submitted this achievement for this semester',
      });
    }

        // Proof is mandatory for previous achievements.
    if (
      typeof proofUrl !== 'string' ||
      !proofUrl.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Certificate or supporting proof is required',
      });
    }

    const achievement = await Achievement.create({
      student: student._id,

      claimType: 'previous_achievement',
      event: null,
      semester: semester.trim(),

      eventName: eventName.trim(),
      organizer: organizer.trim(),
      eventDate: parsedEventDate,

      creditType: finalCreditType,
      credits: finalCredits,

      certificateGroup: finalCertificateGroup,
      proofUrl: proofUrl.trim(),

      verificationStatus: 'pending',
    });

    return res.status(201).json({
      success: true,
      message:
        'Previous achievement submitted successfully and is awaiting verification',
      achievement,
    });

  } catch (error) {
    console.error('Submit previous achievement error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while submitting previous achievement',
    });
  }
};


// ============================================================
// SUBMIT EVENT COMPLETION
// Student submits proof after completing a registered event.
// ============================================================

const submitEventCompletion = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Please check the submission details',
        errors: errors.array(),
      });
    }

    const student = await User.findById(req.user.userId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found',
      });
    }

    if (student.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can submit event completion claims',
      });
    }

    const { eventId, proofUrl } = req.body;

    if (
      typeof eventId !== 'string' ||
      !eventId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Event ID is required',
      });
    }

    if (
      typeof proofUrl !== 'string' ||
      !proofUrl.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Certificate or supporting proof is required',
      });
    }

    // Find the event.
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    // Only approved events can receive completion claims.
    if (event.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'This event is not approved',
      });
    }

    // Event must have already taken place.
    if (new Date(event.date) > new Date()) {
      return res.status(400).json({
        success: false,
        message:
          'You can submit completion proof only after the event has taken place',
      });
    }

    // Verify that the student actually registered.
    const registration = await Registration.findOne({
      student: student._id,
      event: event._id,
      status: 'registered',
    });

    if (!registration) {
      return res.status(403).json({
        success: false,
        message:
          'You must have an active registration for this event to submit completion proof',
      });
    }

    // Prevent duplicate claims.
    const existingClaim = await Achievement.findOne({
      student: student._id,
      event: event._id,
    });

    if (existingClaim) {
      return res.status(409).json({
        success: false,
        message:
          'You have already submitted a completion claim for this event',
      });
    }

    // Determine credit category and amount from the event.
    // Students cannot supply or modify these values.
    const ueCredits = Number(event.ueCredits) || 0;
    const eeCredits = Number(event.eeCredits) || 0;

    if (ueCredits > 0 && eeCredits > 0) {
      return res.status(400).json({
        success: false,
        message:
          'This event has an invalid credit configuration. Please contact the administrator.',
      });
    }

    let creditType = 'None';
    let credits = 0;

    if (ueCredits > 0) {
      creditType = 'UE';
      credits = ueCredits;
    } else if (eeCredits > 0) {
      creditType = 'EE';
      credits = eeCredits;
    }

    const certificateGroup = event.certificateGroup || 'None';

    if (
      creditType !== 'None' &&
      certificateGroup !== 'None'
    ) {
      return res.status(400).json({
        success: false,
        message:
          'This event has conflicting credit and certificate classifications. Please contact the administrator.',
      });
    }

    if (
      !event.semester ||
      !event.semester.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          'The event semester is missing. Please contact the administrator.',
      });
    }

    // Create a pending completion claim.
    const achievement = await Achievement.create({
      student: student._id,

      claimType: 'event_completion',
      event: event._id,
      semester: event.semester.trim(),

      eventName: event.title,
      organizer: event.organization,
      eventDate: event.date,

      creditType,
      credits,

      certificateGroup,
      proofUrl: proofUrl.trim(),

      verificationStatus: 'pending',
    });

    return res.status(201).json({
      success: true,
      message:
        'Event completion proof submitted successfully and is awaiting admin verification',
      achievement,
    });

  } catch (error) {
    // Handles duplicate claims if two requests arrive simultaneously.
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          'You have already submitted a completion claim for this event',
      });
    }

    console.error('Submit event completion error:', error);

    return res.status(500).json({
      success: false,
      message:
        'Server error while submitting event completion proof',
    });
  }
};


// ============================================================
// GET MY ACHIEVEMENTS
// Student views all submitted achievements and claims.
// ============================================================

const getMyAchievements = async (req, res) => {
  try {
    const student = await User.findById(req.user.userId);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student account not found',
      });
    }

    if (student.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can view their achievements',
      });
    }

    const achievements = await Achievement.find({
      student: student._id,
    })
      .populate('verifiedBy', 'name email universityId')
      .populate('event', 'title date semester')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: achievements.length,
      achievements,
    });

  } catch (error) {
    console.error('Get my achievements error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while fetching achievements',
    });
  }
};


module.exports = {
  submitAchievement,
  submitEventCompletion,
  getMyAchievements,
};