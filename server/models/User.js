const mongoose = require('mongoose');

// Other models should reference User._id with mongoose.Schema.Types.ObjectId.
// Do not duplicate employee names or passwords in shift/availability records.


const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, trim: true, lowercase: true },


  // Passwords are never stored or returned as plain text.

  
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['employee', 'manager', 'administrator'], default: 'employee', required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
