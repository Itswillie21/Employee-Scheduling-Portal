const mongoose = require('mongoose');

// Administrator-entered actual hours; scheduled shifts are kept separately.
const timeCardSchema = new mongoose.Schema({
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: Date, required: true },
  clockIn: { type: String, required: true },
  clockOut: { type: String, required: true },
  breakMinutes: { type: Number, required: true, default: 0, min: 0 },
  lunchMinutes: { type: Number, required: true, default: 0, min: 0 },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

timeCardSchema.index({ employee: 1, date: 1 }, { unique: true });
module.exports = mongoose.model('TimeCard', timeCardSchema);
