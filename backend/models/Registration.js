const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },

    status: {
      type: String,
      enum: ['registered', 'cancelled'],
      default: 'registered',
    },

    registeredAt: {
      type: Date,
      default: Date.now,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);


// A student cannot have two registrations
// for the same event.
registrationSchema.index(
  { student: 1, event: 1 },
  { unique: true }
);


module.exports = mongoose.model(
  'Registration',
  registrationSchema
);