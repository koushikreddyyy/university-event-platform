const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Event = require('../models/Event');
const Achievement = require('../models/Achievement');
const CreditPolicy = require('../models/CreditPolicy');
const mongoose = require('mongoose');

// ============================================================
// ADMIN: GET ALL EVENTS
// ============================================================

const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find({})
      .populate('organizer', 'name email organization')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Get all events error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch all events',
    });
  }
};

// ============================================================
// GET PENDING ORGANIZERS
// ============================================================

const getPendingOrganizers = async (req, res) => {
  try {
    const organizers = await User.find({
      role: 'organizer',
      verificationStatus: 'pending',
    })
      .select('-password')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: organizers.length,
      organizers,
    });
  } catch (error) {
    console.error('Get pending organizers error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while fetching pending organizers',
    });
  }
};


// ============================================================
// APPROVE / REJECT ORGANIZER
// ============================================================

const verifyOrganizer = async (req, res) => {
  try {
    const { userId, action } = req.body;

    if (!userId || !action) {
      return res.status(400).json({
        success: false,
        message: 'User ID and action are required',
      });
    }

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification action',
      });
    }

    const organizer = await User.findById(userId);

    if (!organizer) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (organizer.role !== 'organizer') {
      return res.status(400).json({
        success: false,
        message: 'This user is not an organizer',
      });
    }

    organizer.verificationStatus =
      action === 'approve' ? 'approved' : 'rejected';

    await organizer.save();

    return res.status(200).json({
      success: true,
      message:
        action === 'approve'
          ? 'Organizer approved successfully'
          : 'Organizer rejected successfully',

      user: {
        id: organizer._id,
        name: organizer.name,
        email: organizer.email,
        role: organizer.role,
        verificationStatus: organizer.verificationStatus,
      },
    });
  } catch (error) {
    console.error('Organizer verification error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while verifying organizer',
    });
  }
};


// ============================================================
// GET PENDING EVENTS
// ============================================================

const getPendingEvents = async (req, res) => {
  try {
    const events = await Event.find({
      status: 'pending',
    })
      .populate('organizer', 'name email organization')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error('Get pending events error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while fetching pending events',
    });
  }
};


// ============================================================
// APPROVE / REJECT EVENT
// ============================================================

const verifyEvent = async (req, res) => {
  try {
    const { eventId, action, rejectionReason } = req.body;

    if (!eventId || !action) {
      return res.status(400).json({
        success: false,
        message: 'Event ID and action are required',
      });
    }

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event verification action',
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found',
      });
    }

    if (event.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'This event has already been processed',
      });
    }

    if (action === 'approve') {
      event.status = 'approved';
      event.rejectionReason = '';
    } else {
      event.status = 'rejected';
      event.rejectionReason =
        rejectionReason?.trim() || 'Event rejected by administrator';
    }

    await event.save();

    return res.status(200).json({
      success: true,
      message:
        action === 'approve'
          ? 'Event approved successfully'
          : 'Event rejected successfully',
      event,
    });
  } catch (error) {
    console.error('Event verification error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while verifying event',
    });
  }
};
// ============================================================
// GET PENDING ACHIEVEMENTS
// ============================================================

const getPendingAchievements = async (req, res) => {
  try {
    const achievements = await Achievement.find({
      verificationStatus: 'pending',
    })
      .populate(
        'student',
        'name email universityId department'
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: achievements.length,
      achievements,
    });
  } catch (error) {
    console.error(
      'Get pending achievements error:',
      error
    );

    return res.status(500).json({
      success: false,
      message:
        'Server error while fetching pending achievements',
    });
  }
};


// ============================================================
// VERIFY ACHIEVEMENT
// Admin approves or rejects an achievement
// ============================================================

// ============================================================
// VERIFY ACHIEVEMENT
// ============================================================

const verifyAchievement = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const achievementId =
      req.params.id ||
      req.body.achievementId ||
      req.body.id;

    const { status, rejectionReason } = req.body;

    if (!achievementId) {
      return res.status(400).json({
        success: false,
        message: 'Achievement ID is required',
      });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be approved or rejected',
      });
    }

    if (
      status === 'rejected' &&
      (!rejectionReason || !rejectionReason.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required',
      });
    }

    let result;

    await session.withTransaction(async () => {
      // 1. Find the achievement inside the transaction.
      const achievement = await Achievement.findById(
        achievementId
      ).session(session);

      if (!achievement) {
        const error = new Error('Achievement not found');
        error.statusCode = 404;
        throw error;
      }

      if (achievement.verificationStatus !== 'pending') {
        const error = new Error(
          'This achievement has already been reviewed'
        );
        error.statusCode = 409;
        throw error;
      }

      // 2. Rejection: update status without awarding credits.
      if (status === 'rejected') {
        achievement.verificationStatus = 'rejected';
        achievement.rejectionReason = rejectionReason.trim();
        achievement.verifiedBy = req.user.userId;
        achievement.verifiedAt = new Date();

        await achievement.save({ session });

        result = {
          success: true,
          message: 'Achievement rejected successfully',
        };

        return;
      }

      // 3. Certificate-only achievements do not consume credits.
      if (
        achievement.creditType === 'None' ||
        achievement.credits === 0
      ) {
        achievement.verificationStatus = 'approved';
        achievement.rejectionReason = '';
        achievement.verifiedBy = req.user.userId;
        achievement.verifiedAt = new Date();

        await achievement.save({ session });

        result = {
          success: true,
          message: 'Achievement approved successfully',
          awardedCredits: 0,
          semester: achievement.semester,
        };

        return;
      }

      // 4. Validate credit information.
      if (
        !['UE', 'EE'].includes(achievement.creditType) ||
        !Number.isFinite(achievement.credits) ||
        achievement.credits <= 0
      ) {
        const error = new Error(
          'Invalid achievement credit information'
        );
        error.statusCode = 400;
        throw error;
      }

      if (!achievement.semester) {
        const error = new Error(
          'Achievement semester is missing'
        );
        error.statusCode = 400;
        throw error;
      }

      // 5. Lock the semester policy document.
      // Concurrent approvals for this semester will conflict
      // and MongoDB will retry the transaction.
      const policy = await CreditPolicy.findOneAndUpdate(
        { semester: achievement.semester },
        { $inc: { approvalVersion: 1 } },
        {
          new: true,
          session,
        }
      );

      if (!policy) {
        const error = new Error(
          `Credit policy not configured for ${achievement.semester}`
        );
        error.statusCode = 400;
        throw error;
      }

      // 6. Calculate already-approved credits for this student
      // and semester, excluding the current achievement.
      const totals = await Achievement.aggregate([
        {
          $match: {
            student: achievement.student,
            semester: achievement.semester,
            verificationStatus: 'approved',
            creditType: { $in: ['UE', 'EE'] },
            _id: { $ne: achievement._id },
          },
        },
        {
          $group: {
            _id: '$creditType',
            total: { $sum: '$credits' },
          },
        },
      ]).session(session);

      let currentUE = 0;
      let currentEE = 0;

      totals.forEach((item) => {
        if (item._id === 'UE') {
          currentUE = item.total;
        }

        if (item._id === 'EE') {
          currentEE = item.total;
        }
      });

      // 7. Calculate the totals after this approval.
      const newUE =
        currentUE +
        (achievement.creditType === 'UE'
          ? achievement.credits
          : 0);

      const newEE =
        currentEE +
        (achievement.creditType === 'EE'
          ? achievement.credits
          : 0);

      const newTotal = newUE + newEE;

      // 8. Enforce semester-specific limits.
      if (newUE > policy.ueLimit) {
        const error = new Error(
          `UE credit limit exceeded. Current: ${currentUE}, Requested: ${achievement.creditType === 'UE' ? achievement.credits : 0}, Limit: ${policy.ueLimit}`
        );
        error.statusCode = 400;
        throw error;
      }

      if (newEE > policy.eeLimit) {
        const error = new Error(
          `EE credit limit exceeded. Current: ${currentEE}, Requested: ${achievement.creditType === 'EE' ? achievement.credits : 0}, Limit: ${policy.eeLimit}`
        );
        error.statusCode = 400;
        throw error;
      }

      if (newTotal > policy.maxCredits) {
        const error = new Error(
          `Maximum semester credits exceeded. Current: ${currentUE + currentEE}, Requested: ${achievement.credits}, Limit: ${policy.maxCredits}`
        );
        error.statusCode = 400;
        throw error;
      }

      // 9. Approve only after all checks pass.
      achievement.verificationStatus = 'approved';
      achievement.rejectionReason = '';
      achievement.verifiedBy = req.user.userId;
      achievement.verifiedAt = new Date();

      await achievement.save({ session });

      result = {
        success: true,
        message: 'Achievement approved and credits awarded successfully',
        awardedCredits: achievement.credits,
        creditType: achievement.creditType,
        semester: achievement.semester,
        semesterTotals: {
          UE: newUE,
          EE: newEE,
          total: newTotal,
        },
        limits: {
          UE: policy.ueLimit,
          EE: policy.eeLimit,
          maximum: policy.maxCredits,
        },
      };
    });

    return res.status(200).json(result);

  } catch (error) {
    // Provide a clear, actionable message if MongoDB is standalone (no replica set).
    if (
      error &&
      (error.code === 20 ||
        (error.message && error.message.toLowerCase().includes('replica set')))
    ) {
      return res.status(503).json({
        success: false,
        message:
          'Achievement approval transactions require MongoDB Atlas or a replica set.',
      });
    }

    console.error('Achievement verification error:', error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message || 'Failed to verify achievement',
    });

  } finally {
    await session.endSession();
  }
};
// GET: Retrieve the university-wide credit policy
// ============================================================
// GET ALL SEMESTER CREDIT POLICIES
// ============================================================

const parseSemesterRank = (value) => {
  const match = String(value || '').match(/\d+/);
  return match ? parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
};

const getCreditPolicy = async (req, res) => {
  try {
    const rawPolicies = await CreditPolicy.find({});
    const policies = [...rawPolicies].sort((a, b) => {
      const rankDiff =
        parseSemesterRank(a.semester) - parseSemesterRank(b.semester);
      if (rankDiff !== 0) return rankDiff;
      return String(a.semester || '').localeCompare(String(b.semester || ''));
    });

    return res.status(200).json({
      success: true,
      count: policies.length,
      policies,
    });

  } catch (error) {
    console.error('Get credit policies error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve credit policies',
    });
  }
};


// ============================================================
// CREATE OR UPDATE A SEMESTER CREDIT POLICY
// ============================================================

const parseNonNegativeNumber = (value) => {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
    return NaN;
  }
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : NaN;
};

const updateCreditPolicy = async (req, res) => {
  try {
    const {
      semester,
      maxCredits: rawMaxCredits,
      ueLimit: rawUeLimit,
      eeLimit: rawEeLimit,
    } = req.body;

    const maxCredits = parseNonNegativeNumber(rawMaxCredits);
    const ueLimit = parseNonNegativeNumber(rawUeLimit);
    const eeLimit = parseNonNegativeNumber(rawEeLimit);

    if (
      typeof semester !== 'string' ||
      !semester.trim() ||
      !Number.isFinite(maxCredits) ||
      !Number.isFinite(ueLimit) ||
      !Number.isFinite(eeLimit)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid semester and non-negative credit limits',
      });
    }

    if (ueLimit + eeLimit > maxCredits) {
      return res.status(400).json({
        success: false,
        message: 'Combined UE and EE limits cannot exceed maximum credits',
      });
    }

    const normalizedSemester = semester.trim();

    const policy = await CreditPolicy.findOneAndUpdate(
      { semester: normalizedSemester },
      {
        $set: {
          semester: normalizedSemester,
          maxCredits,
          ueLimit,
          eeLimit,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Semester credit policy saved successfully',
      policy,
    });

  } catch (error) {
    console.error('Update credit policy error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A policy for this semester already exists',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to update credit policy',
    });
  }
};

// ============================================================
// DELETE A SEMESTER CREDIT POLICY
// ============================================================

const deleteCreditPolicy = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid credit policy ID',
      });
    }

    const deleted = await CreditPolicy.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Credit policy not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: `Credit policy for ${deleted.semester} removed successfully`,
      deletedPolicy: {
        _id: deleted._id,
        semester: deleted.semester,
      },
    });
  } catch (error) {
    console.error('Delete credit policy error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to delete credit policy',
    });
  }
};
// ============================================================
// ADMIN: GET ALL USERS
// ============================================================
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error('Get all users error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
    });
  }
};

// ============================================================
// ADMIN: CREATE USER
// ============================================================
const createUser = async (req, res) => {
  try {
    const {
      name,
      email,
      universityId,
      department,
      phone,
      password,
      role,
      organization,
      designation,
    } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !universityId?.trim() ||
      !department?.trim() ||
      !phone?.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required user details',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUniversityId = universityId.trim();

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { universityId: normalizedUniversityId },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email or university ID already exists',
      });
    }

    const allowedRoles = ['student', 'organizer', 'admin'];

    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user role',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      universityId: normalizedUniversityId,
      department: department.trim(),
      phone: phone.trim(),
      password: hashedPassword,
      role: role || 'student',
      organization: organization?.trim() || '',
      designation: designation?.trim() || '',
      verificationStatus:
        role === 'organizer' ? 'pending' : 'approved',
      isActive: true,
    });

    const safeUser = user.toObject();
    delete safeUser.password;

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      user: safeUser,
    });
  } catch (error) {
    console.error('Create user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to create user',
    });
  }
};

// ============================================================
// ADMIN: UPDATE USER
// ============================================================
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const allowedFields = [
      'name',
      'email',
      'universityId',
      'department',
      'phone',
      'role',
      'organization',
      'designation',
      'verificationStatus',
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          typeof req.body[field] === 'string'
            ? req.body[field].trim()
            : req.body[field];
      }
    }

    if (updates.email) {
      updates.email = updates.email.toLowerCase();
    }

    if (
      updates.role &&
      !['student', 'organizer', 'admin'].includes(updates.role)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user role',
      });
    }

    if (
      updates.verificationStatus &&
      !['pending', 'approved', 'rejected', 'suspended'].includes(
        updates.verificationStatus
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification status',
      });
    }

    const user = await User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    console.error('Update user error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email or university ID already exists',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to update user',
    });
  }
};

// ============================================================
// ADMIN: ACTIVATE / DEACTIVATE USER
// ============================================================
const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (String(user._id) === String(req.user.userId)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account',
      });
    }

    // Existing users without an isActive value are treated as active.
    user.isActive = user.isActive === false ? true : false;

    await user.save();

    const safeUser = user.toObject();
    delete safeUser.password;

    return res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user: safeUser,
    });
  } catch (error) {
    console.error('Toggle user status error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to update user status',
    });
  }
};

// ============================================================
// ADMIN: DELETE USER
// ============================================================
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (String(id) === String(req.user.userId)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    await User.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to delete user',
    });
  }
};
// ============================================================
// ADMIN: DASHBOARD STATISTICS
// ============================================================

const getDashboardStats = async (req, res) => {
  try {
    // Total users
    const totalUsers = await User.countDocuments();

    // Students
    const totalStudents = await User.countDocuments({
      role: 'student',
    });

    // Organizers
    const totalOrganizers = await User.countDocuments({
      role: 'organizer',
    });

    // Pending organizers
    const pendingOrganizers = await User.countDocuments({
      role: 'organizer',
      verificationStatus: 'pending',
    });

    // Approved organizers
    const approvedOrganizers = await User.countDocuments({
      role: 'organizer',
      verificationStatus: 'approved',
    });

    // Total events
    const totalEvents = await Event.countDocuments();

    // Approved events
    const approvedEvents = await Event.countDocuments({
      status: 'approved',
    });

    // Pending events
    const pendingEvents = await Event.countDocuments({
      status: 'pending',
    });

    // Rejected events
    const rejectedEvents = await Event.countDocuments({
      status: 'rejected',
    });

    // Total achievements
    const totalAchievements = await Achievement.countDocuments();

    // Pending achievements
    const pendingAchievements = await Achievement.countDocuments({
      verificationStatus: 'pending',
    });

    // Approved achievements
    const approvedAchievements = await Achievement.countDocuments({
      verificationStatus: 'approved',
    });

    return res.status(200).json({
      success: true,

      stats: {
        totalUsers,
        totalStudents,
        totalOrganizers,
        pendingOrganizers,
        approvedOrganizers,

        totalEvents,
        approvedEvents,
        pendingEvents,
        rejectedEvents,

        totalAchievements,
        pendingAchievements,
        approvedAchievements,
      },
    });

  } catch (error) {
    console.error('Dashboard statistics error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics',
    });
  }
};
// ============================================================
// TEMPORARY: MIGRATE EXISTING DATABASE RECORDS
// ============================================================

const migrateExistingData = async (req, res) => {
  try {
    const db = require('mongoose').connection.db;
    // Ensure each achievement name matches exactly one approved record.
const aiWorkshopCount = await db
  .collection('achievements')
  .countDocuments({
    eventName: 'AI Workshop',
    verificationStatus: 'approved',
  });

const eventhackCount = await db
  .collection('achievements')
  .countDocuments({
    eventName: 'eventhack',
    verificationStatus: 'approved',
  });

if (aiWorkshopCount !== 1 || eventhackCount !== 1) {
  return res.status(409).json({
    success: false,
    message: 'Migration stopped: achievement records are missing or duplicated.',
    aiWorkshopCount,
    eventhackCount,
  });
}

    // 1. Migrate AI Workshop achievement
    const firstAchievement = await db
      .collection('achievements')
      .updateOne(
        {
          eventName: 'AI Workshop',
          verificationStatus: 'approved',
        },
        {
          $set: {
            semester: '2nd Semester',
            claimType: 'previous_achievement',
          },
        }
      );

    // 2. Migrate eventhack achievement
    const secondAchievement = await db
      .collection('achievements')
      .updateOne(
        {
          eventName: 'eventhack',
          verificationStatus: 'approved',
        },
        {
          $set: {
            semester: '3rd Semester',
            claimType: 'previous_achievement',
          },
        }
      );

    // 3. Archive the old credit policy before removing it.
    const oldPolicy = await db
      .collection('creditpolicies')
      .findOne({ policyKey: 'university' });

    let policyArchived = false;

    if (oldPolicy) {
      await db
        .collection('creditpolicyarchives')
        .updateOne(
          { _id: oldPolicy._id },
          { $setOnInsert: oldPolicy },
          { upsert: true }
        );

      policyArchived = true;

      await db
        .collection('creditpolicies')
        .deleteOne({ _id: oldPolicy._id });
    }

    // 4. Remove the obsolete unique index.
    const indexes = await db
      .collection('creditpolicies')
      .indexes();

    const oldIndexExists = indexes.some(
      (index) => index.name === 'policyKey_1'
    );

    if (oldIndexExists) {
      await db
        .collection('creditpolicies')
        .dropIndex('policyKey_1');
    }

    return res.status(200).json({
      success: true,
      message: 'Existing data migration completed',

      migratedAchievements: {
        aiWorkshop: firstAchievement.modifiedCount,
        eventhack: secondAchievement.modifiedCount,
      },

      oldPolicyArchived: policyArchived,
      obsoletePolicyIndexRemoved: oldIndexExists,
    });

  } catch (error) {
    console.error('Database migration error:', error);

    return res.status(500).json({
      success: false,
      message: 'Database migration failed',
      error: error.message,
    });
  }
};
// ============================================================
// ADMIN: EXPORT EVENTS CSV
// ============================================================

const escapeCsvCell = (value) => {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
};

const exportCSV = async (req, res) => {
  try {
    const events = await Event.find({})
      .populate('organizer', 'name email organization')
      .sort({ createdAt: -1 });

    const headers = [
      'Title',
      'Type',
      'Organization',
      'Organizer Name',
      'Semester',
      'Date',
      'Venue',
      'Status',
      'Capacity',
      'Vacancies',
      'UE Credits',
      'EE Credits',
      'Certificate Group',
      'Fee',
    ];

    const rows = [
      headers.map(escapeCsvCell).join(','),
      ...events.map((event) =>
        [
          event.title,
          event.eventType,
          event.organization,
          event.organizer?.name || '',
          event.semester,
          event.date ? new Date(event.date).toISOString().split('T')[0] : '',
          event.venue,
          event.status,
          event.capacity,
          event.vacancies,
          event.ueCredits,
          event.eeCredits,
          event.certificateGroup,
          event.fee,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="unievent-hub-data.csv"'
    );
    return res.status(200).send(rows.join('\n'));
  } catch (error) {
    console.error('Export CSV error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to export CSV data',
    });
  }
};

module.exports = {
  getPendingOrganizers,
  verifyOrganizer,
  getPendingEvents,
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
  getAllEvents,
  exportCSV,
  migrateExistingData,
};