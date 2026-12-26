const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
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
    registration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Registration',
      required: true,
      unique: true,
    },
    overallRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    contentRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    organizationRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    likedMost: {
      type: String,
      trim: true,
      default: '',
    },
    improvements: {
      type: String,
      trim: true,
      default: '',
    },
    suggestions: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
