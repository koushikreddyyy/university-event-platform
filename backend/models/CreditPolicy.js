const mongoose = require('mongoose');

const creditPolicySchema = new mongoose.Schema(
  {
    semester: {
      type: String,
      required: true,
      trim: true,
    },

    maxCredits: {
      type: Number,
      required: true,
      min: 0,
    },

    ueLimit: {
      type: Number,
      required: true,
      min: 0,
    },

    eeLimit: {
      type: Number,
      required: true,
      min: 0,
    },
    approvalVersion: {
  type: Number,
  default: 0,
},
  },
  {
    timestamps: true,
  }
);

// Each semester can have only one credit policy.
creditPolicySchema.index(
  { semester: 1 },
  { unique: true }
);

// UE and EE limits together cannot exceed the total limit.
creditPolicySchema.pre('validate', function () {
  if (
    this.ueLimit + this.eeLimit >
    this.maxCredits
  ) {
    this.invalidate(
      'ueLimit',
      'Combined UE and EE limits cannot exceed maximum credits'
    );
  }
});

module.exports = mongoose.model(
  'CreditPolicy',
  creditPolicySchema
);