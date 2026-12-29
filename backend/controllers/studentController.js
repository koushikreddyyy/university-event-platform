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

    const normalizeSemester = (value) =>
      typeof value === 'string' ? value.trim().toLowerCase() : '';

    const parseSemesterRank = (value) => {
      const match = String(value || '').match(/\d+/);
      return match ? parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
    };

    const sortSemesters = (a, b) => {
      const rankDiff = parseSemesterRank(a) - parseSemesterRank(b);
      if (rankDiff !== 0) return rankDiff;
      return String(a || '').localeCompare(String(b || ''));
    };

    // Retrieve all configured semester credit policies.
    const rawPolicies = await CreditPolicy.find({});
    const policies = [...rawPolicies].sort((a, b) =>
      sortSemesters(a.semester, b.semester)
    );

    // Retrieve all achievements belonging to the student.
    const allAchievements = await Achievement.find({
      student: studentId,
    });

    // Only approved achievements contribute to earned totals.
    const approvedAchievements = allAchievements.filter(
      (achievement) => achievement.verificationStatus === 'approved'
    );

    // Collect all unique semesters from policies and approved achievements.
    const semesterLabelMap = new Map();
    for (const p of policies) {
      const key = normalizeSemester(p.semester);
      if (key && !semesterLabelMap.has(key)) {
        semesterLabelMap.set(key, p.semester.trim());
      }
    }
    for (const a of approvedAchievements) {
      const key = normalizeSemester(a.semester);
      if (key && !semesterLabelMap.has(key)) {
        semesterLabelMap.set(key, a.semester.trim());
      }
    }

    const allSemesters = Array.from(semesterLabelMap.values()).sort(
      sortSemesters
    );

    // Determine which semester policy to summarize.
    const requestedSemester =
      typeof req.query.semester === 'string' && req.query.semester.trim()
        ? req.query.semester.trim()
        : null;
    const requestedKey = normalizeSemester(requestedSemester);

    const activePolicy = requestedSemester
      ? policies.find((p) => normalizeSemester(p.semester) === requestedKey) ||
        null
      : policies[policies.length - 1] || null;

    const selectedSemester =
      requestedSemester ||
      activePolicy?.semester ||
      allSemesters[allSemesters.length - 1] ||
      null;
    const selectedKey = normalizeSemester(selectedSemester);

    // Calculate verified UE and EE credits (overall and by semester).
    let totalUECredits = 0;
    let totalEECredits = 0;
    const creditsBySemester = new Map();

    // Count verified certificates in each group.
    const certificateCounts = {
      'Group 1': 0,
      'Group 2': 0,
      'Group 3': 0,
    };

    for (const achievement of approvedAchievements) {
      const creditsValue = Number(achievement.credits) || 0;
      const semKey = normalizeSemester(achievement.semester);

      if (!creditsBySemester.has(semKey)) {
        creditsBySemester.set(semKey, { ue: 0, ee: 0 });
      }
      const semTotals = creditsBySemester.get(semKey);

      if (achievement.creditType === 'UE') {
        totalUECredits += creditsValue;
        semTotals.ue += creditsValue;
      }

      if (achievement.creditType === 'EE') {
        totalEECredits += creditsValue;
        semTotals.ee += creditsValue;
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

    const buildSemesterSummary = (semesterLabel) => {
      const key = normalizeSemester(semesterLabel);
      const policy =
        policies.find((p) => normalizeSemester(p.semester) === key) || null;
      const earned = creditsBySemester.get(key) || { ue: 0, ee: 0 };
      const earnedUE = earned.ue;
      const earnedEE = earned.ee;
      const earnedTotal = earnedUE + earnedEE;

      if (!policy) {
        return {
          semester: semesterLabel,
          configured: false,
          maxCredits: 0,
          ueLimit: 0,
          eeLimit: 0,
          earnedUECredits: earnedUE,
          earnedEECredits: earnedEE,
          earnedEventCredits: earnedTotal,
          remainingUECredits: 0,
          remainingEECredits: 0,
          remainingEventCredits: 0,
          limitReached: false,
        };
      }

      const maxCredits = Number(policy.maxCredits) || 0;
      const ueLimit = Number(policy.ueLimit) || 0;
      const eeLimit = Number(policy.eeLimit) || 0;
      const remainingTotal = Math.max(0, maxCredits - earnedTotal);
      const remainingUE = Math.max(
        0,
        Math.min(ueLimit - earnedUE, remainingTotal)
      );
      const remainingEE = Math.max(
        0,
        Math.min(eeLimit - earnedEE, remainingTotal)
      );

      return {
        semester: policy.semester.trim(),
        configured: true,
        maxCredits,
        ueLimit,
        eeLimit,
        earnedUECredits: earnedUE,
        earnedEECredits: earnedEE,
        earnedEventCredits: earnedTotal,
        remainingUECredits: remainingUE,
        remainingEECredits: remainingEE,
        remainingEventCredits: remainingTotal,
        limitReached: maxCredits > 0 ? earnedTotal >= maxCredits : earnedTotal > 0,
      };
    };

    const semesterSummaries = allSemesters.map(buildSemesterSummary);

    const activeSummary = selectedSemester
      ? semesterSummaries.find(
          (s) => normalizeSemester(s.semester) === selectedKey
        ) || buildSemesterSummary(selectedSemester)
      : {
          semester: 'Not Configured',
          configured: false,
          maxCredits: 0,
          ueLimit: 0,
          eeLimit: 0,
          earnedUECredits: 0,
          earnedEECredits: 0,
          earnedEventCredits: 0,
          remainingUECredits: 0,
          remainingEECredits: 0,
          remainingEventCredits: 0,
          limitReached: false,
        };

    const semesterCreditPolicy = {
      ...activeSummary,
      availablePolicies: policies.map((p) => ({
        semester: p.semester,
        maxCredits: Number(p.maxCredits) || 0,
        ueLimit: Number(p.ueLimit) || 0,
        eeLimit: Number(p.eeLimit) || 0,
      })),
      semesterSummaries,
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