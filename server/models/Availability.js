const mongoose = require('mongoose');

// 24-hour time in HH:MM format (00:00 to 23:59)
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

/// One record = one recurring weekly time block (matches the M3 ERD AVAILABILITY entity).
// MongoDB adds _id automatically, which is the AvailabilityID.
// No dates are stored, so availability repeats every week until the employee changes it.
const availabilitySchema = new mongoose.Schema({
  // The employee this block belongs to (USER 1:N AVAILABILITY)
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // 0 = Sunday ... 6 = Saturday
  dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
  // Times stored as "HH:MM" text so they compare correctly ("09:00" < "17:00")
  startTime: { type: String, required: true, match: timePattern },
  endTime: { type: String, required: true, match: timePattern }
});

module.exports = mongoose.model('Availability', availabilitySchema);