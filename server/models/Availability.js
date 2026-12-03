
const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema({
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  schedule: [{
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6
    },

    startTime: {
      type: String,
      required: true
    },

    endTime: {
      type: String,
      required: true
    }
  }],

  effectiveDate: {
    type: Date,
    required: true
  },

  repeatsBiweekly: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Availability', availabilitySchema);
