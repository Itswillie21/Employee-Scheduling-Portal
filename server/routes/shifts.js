
const express = require('express');
const mongoose = require('mongoose');
const Shift = require('../models/Shift');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Employees see their own shifts.
// Managers and administrators can see all shifts.
router.get('/', requireAuth, async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role === 'employee') {
      filter.employee = req.user._id;
    }

    const shifts = await Shift.find(filter)
      .populate('employee', 'firstName lastName username')
      .populate('createdBy', 'firstName lastName')
      .sort({ date: 1, startTime: 1 });

    res.json({ shifts });
  } catch (error) {
    next(error);
  }
});

// Managers and administrators create shifts.
router.post('/', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    const {
      employee,
      date,
      startTime,
      endTime,
      position,
      notes
    } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(employee)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Enter a valid shift date.' });
    }

    const shiftDate = new Date(`${date}T00:00:00.000Z`);

    if (Number.isNaN(shiftDate.getTime()) ||
        shiftDate.toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ message: 'Enter a valid shift date.' });
    }

    const validTime = time => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

    if (!validTime(startTime) || !validTime(endTime)) {
      return res.status(400).json({ message: 'Enter valid start and end times.' });
    }

    if (startTime >= endTime) {
      return res.status(400).json({ message: 'End time must be after start time.' });
    }

    if (typeof position !== 'string' || !position.trim()) {
      return res.status(400).json({ message: 'Enter the shift position.' });
    }

    const employeeUser = await User.findById(employee);

    if (!employeeUser || !employeeUser.isActive || employeeUser.role !== 'employee') {
      return res.status(404).json({ message: 'Active employee not found.' });
    }

    const shift = await Shift.create({
      employee,
      date: shiftDate,
      startTime,
      endTime,
      position: position.trim(),
      notes: typeof notes === 'string' ? notes.trim() : '',
      createdBy: req.user._id
    });

    const savedShift = await Shift.findById(shift._id)
      .populate('employee', 'firstName lastName username')
      .populate('createdBy', 'firstName lastName');

    res.status(201).json({ shift: savedShift });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
