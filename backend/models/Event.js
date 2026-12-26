const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    eventType: {
      type: String,
      required: true,
      enum: [
        'Hackathon',
        'Workshop',
        'Seminar',
        'Webinar',
        'Competition',
        'Cultural',
        'Sports',
        'Technical',
        'Guest Lecture',
        'Club Activity',
        'Conference',
        'Training',
        'Other',
      ],
    },

    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    organization: {
      type: String,
      required: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
    },
    
    semester: {
  type: String,
  required: true,
  trim: true,
},

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
    },

    vacancies: {
      type: Number,
      required: true,
      min: 0,
    },

    registrationDeadline: {
      type: Date,
      required: true,
    },

    fee: {
      type: Number,
      default: 0,
      min: 0,
    },

    paymentRequired: {
      type: Boolean,
      default: false,
    },

    upiId: {
      type: String,
      trim: true,
      default: '',
    },

    paymentInstructions: {
      type: String,
      trim: true,
      default: '',
    },

    ueCredits: {
      type: Number,
      default: 0,
      min: 0,
    },

    eeCredits: {
      type: Number,
      default: 0,
      min: 0,
    },

    certificateGroup: {
      type: String,
      enum: ['Group 1', 'Group 2', 'Group 3', 'None'],
      default: 'None',
    },

    eligibility: {
      type: String,
      trim: true,
      default: '',
    },

    contact: {
      type: String,
      trim: true,
      default: '',
    },

    brochureUrl: {
      type: String,
      trim: true,
      default: '',
    },

    rulesUrl: {
      type: String,
      trim: true,
      default: '',
    },

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
    },

    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);
// An event can award either UE or EE credits, never both.
eventSchema.pre('validate', function () {
  if (this.ueCredits > 0 && this.eeCredits > 0) {
    this.invalidate(
      'eeCredits',
      'An event can award either UE or EE credits, not both'
    );
  }
});

module.exports = mongoose.model('Event', eventSchema);