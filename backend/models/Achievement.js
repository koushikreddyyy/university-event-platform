const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    // Student who owns this achievement
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Distinguishes the two claim workflows
    claimType: {
      type: String,
      enum: ['event_completion', 'previous_achievement'],
      default: 'previous_achievement',
      required: true,
    },

    // Linked event for event-completion claims
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      default: null,
    },

    // Semester in which credits were earned
    semester: {
      type: String,
      required: true,
      trim: true,
    },

    // Achievement details
    eventName: {
      type: String,
      required: true,
      trim: true,
    },

    organizer: {
      type: String,
      required: true,
      trim: true,
    },

    eventDate: {
      type: Date,
      required: true,
    },

    // Academic credit classification
    creditType: {
      type: String,
      enum: ['UE', 'EE', 'None'],
      default: 'None',
    },

    credits: {
      type: Number,
      min: 0,
      default: 0,
    },

    // Non-curricular certificate classification
    certificateGroup: {
      type: String,
      enum: ['Group 1', 'Group 2', 'Group 3', 'None'],
      default: 'None',
    },

    // Proof submitted by student
    proofUrl: {
      type: String,
      trim: true,
      default: '',
    },

    // Admin verification
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent the same student from submitting the same event twice.
achievementSchema.index(
  { student: 1, event: 1 },
  {
    unique: true,
    partialFilterExpression: {
      event: { $type: 'objectId' },
    },
  }
);

module.exports = mongoose.model(
  'Achievement',
  achievementSchema
);