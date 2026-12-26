const Achievement = require('../models/Achievement');
const Registration = require('../models/Registration');
const CreditPolicy = require('../models/CreditPolicy');

// Get the logged-in student's achievements.
const getStudentAchievements = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can view their achievements',
      });
    }

    const achievements = await Achievement.find({
      student: req.user.userId,
    })
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: achievements.length,
      achievements,
    });
  } catch (error) {
    console.error('Get student achievements error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve achievements',
    });
  }
};

// Get the logged-in student's performance summary.
const getStudentPerformance = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({
        success: false,
        message: 'Only students can view their performance',
      });
    }

    const studentId = req.user.userId;

    // Retrieve the university-wide semester credit policy.
    // Create a default policy only if one does not exist.
    let creditPolicy = await CreditPolicy.findOne({
      policyKey: 'university',
    });

    if (!creditPolicy) {
      creditPolicy = await CreditPolicy.create({
        policyKey: 'university',
        semester: 'Current Semester',
        maxCredits: 25,
        academicCredits: 19,
      });
    }

    // Retrieve all achievements belonging to the student.
    const allAchievements = await Achievement.find({
      student: studentId,
    });

    // Only approved achievements contribute to earned totals.
    const approvedAchievements = allAchievements.filter(
      (achievement) => achievement.verificationStatus === 'approved'
    );

    // Calculate verified UE and EE credits.
    let totalUECredits = 0;
    let totalEECredits = 0;

    // Count verified certificates in each group.
    const certificateCounts = {
      'Group 1': 0,
      'Group 2': 0,
      'Group 3': 0,
    };

    for (const achievement of approvedAchievements) {
      if (achievement.creditType === 'UE') {
        totalUECredits += achievement.credits || 0;
      }

      if (achievement.creditType === 'EE') {
        totalEECredits += achievement.credits || 0;
      }

      if (
        achievement.certificateGroup &&
        Object.prototype.hasOwnProperty.call(
          certificateCounts,
          achievement.certificateGroup
        )
      ) {
        certificateCounts[achievement.certificateGroup] += 1;
      }
    }

    // Calculate remaining credits under the semester policy.
    const totalEventCredits = totalUECredits + totalEECredits;

    const remainingEventCredits = Math.max(
      0,
      creditPolicy.maxCredits -
        creditPolicy.academicCredits -
        totalEventCredits
    );

    const semesterCreditPolicy = {
      semester: creditPolicy.semester,
      maxCredits: creditPolicy.maxCredits,
      academicCredits: creditPolicy.academicCredits,
      earnedEventCredits: totalEventCredits,
      remainingEventCredits,
      limitReached:
        creditPolicy.academicCredits + totalEventCredits >=
        creditPolicy.maxCredits,
    };

    // Retrieve the student's active registrations and associated events.
    const registrations = await Registration.find({
      student: studentId,
      status: 'registered',
    }).populate(
      'event',
      'title eventType date venue ueCredits eeCredits certificateGroup status'
    );

    const now = new Date();

    const upcomingEvents = [];
    const pastRegisteredEvents = [];

    for (const registration of registrations) {
      const event = registration.event;

      // Ignore registrations whose events no longer exist.
      if (!event) {
        continue;
      }

      // Ignore events that were rejected or cancelled.
      if (['rejected', 'cancelled'].includes(event.status)) {
        continue;
      }

      const eventDetails = {
        registrationId: registration._id,
        eventId: event._id,
        title: event.title,
        eventType: event.eventType,
        date: event.date,
        venue: event.venue,
        status: event.status,
      };

      if (new Date(event.date) >= now) {
        upcomingEvents.push(eventDetails);
      } else {
        // A past registration does not prove attendance.
        // Therefore, it does not automatically earn credits.
        pastRegisteredEvents.push(eventDetails);
      }
    }

    // Count only valid, active registrations.
    const validRegistrations = registrations.filter(
      (registration) =>
        registration.event &&
        !['rejected', 'cancelled'].includes(registration.event.status)
    );

    return res.status(200).json({
      success: true,

      // Verified academic event credits.
      credits: {
        totalUECredits,
        totalEECredits,
        totalCredits: totalUECredits + totalEECredits,
      },

      // University-configured semester credit limits.
      semesterCreditPolicy,

      // Verified certificate counts.
      certificates: certificateCounts,

      // Achievement verification summary.
      achievements: {
        total: allAchievements.length,

        approved: allAchievements.filter(
          (item) => item.verificationStatus === 'approved'
        ).length,

        pending: allAchievements.filter(
          (item) => item.verificationStatus === 'pending'
        ).length,

        rejected: allAchievements.filter(
          (item) => item.verificationStatus === 'rejected'
        ).length,
      },

      // Student registration summary.
      events: {
        currentlyRegistered: validRegistrations.length,
        upcomingCount: upcomingEvents.length,
        pastRegisteredCount: pastRegisteredEvents.length,
        upcoming: upcomingEvents,
        pastRegistered: pastRegisteredEvents,
      },

      message:
        'Performance totals include approved achievements only. Past registrations do not confirm attendance.',
    });
  } catch (error) {
    console.error('Get student performance error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to calculate student performance',
    });
  }
};

module.exports = {
  getStudentPerformance,
  getStudentAchievements,
};