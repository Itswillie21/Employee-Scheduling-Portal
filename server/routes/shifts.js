const express = require('express');
const mongoose = require('mongoose');
const Shift = require('../models/Shift');
const User = require('../models/User');
const Availability = require('../models/Availability');
const TimeOff = require('../models/TimeOff');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

async function readShift(body) {
  const { employee, date, startTime, endTime, position, notes } = body || {};

  if (!mongoose.Types.ObjectId.isValid(employee)) {
    return { error: 'Select an employee.' };
  }

  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Enter a valid shift date.' };
  }

  const shiftDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(shiftDate.getTime()) || shiftDate.toISOString().slice(0, 10) !== date) {
    return { error: 'Enter a valid shift date.' };
  }

  if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
    return { error: 'Enter valid start and end times.' };
  }

  if (startTime >= endTime) {
    return { error: 'End time must be after start time.' };
  }

  if (typeof position !== 'string' || !position.trim()) {
    return { error: 'Enter the shift position.' };
  }

  const employeeUser = await User.findById(employee);
  if (!employeeUser || !employeeUser.isActive || employeeUser.role !== 'employee') {
    return { error: 'Active employee not found.' };
  }

  return {
    shift: {
      employee,
      date: shiftDate,
      startTime,
      endTime,
      position: position.trim(),
      notes: typeof notes === 'string' ? notes.trim() : ''
    }
  };
}

// UC-04 conflict check. Returns a message if the shift is not allowed, or '' if it is.
// ignoreShiftId lets an edited shift skip comparing against itself.
async function findConflict(shift, ignoreShiftId) {
  const dayOfWeek = shift.date.getUTCDay();

// The shift must fit inside one of the employee's weekly availability blocks (UC-01)
  const available = await Availability.exists({
    employee: shift.employee,
    dayOfWeek,
    startTime: { $lte: shift.startTime },
    endTime: { $gte: shift.endTime }
  });

  if (!available) {
    return `The employee is not available on ${dayNames[dayOfWeek]} from ${shift.startTime} to ${shift.endTime}.`;
  }

// The employee must not have approved time off on that date (UC-03)
  const onTimeOff = await TimeOff.exists({
    employee: shift.employee,
    status: 'approved',
    startDate: { $lte: shift.date },
    endDate: { $gte: shift.date }
  });

  if (onTimeOff) {
    return 'The employee has approved time off on this date.';
  }

// The shift must not overlap another shift for the same employee
  const overlapFilter = {
    employee: shift.employee,
    date: shift.date,
    startTime: { $lt: shift.endTime },
    endTime: { $gt: shift.startTime }
  };

  if (ignoreShiftId) {
    overlapFilter._id = { $ne: ignoreShiftId };
  }

  const overlapping = await Shift.exists(overlapFilter);

  if (overlapping) {
    return 'The employee already has a shift that overlaps this time.';
  }

  return '';
}

// Loads one shift with employee and manager names filled in
function loadShift(id) {
  return Shift.findById(id)
    .populate('employee', 'firstName lastName username')
    .populate('createdBy', 'firstName lastName');
}

// UC-04: managers see all shifts; employees see only their own
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = {};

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

//// UC-04: create a shift after validation and conflict checks
router.post('/', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    const result = await readShift(req.body);
    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    const conflict = await findConflict(result.shift);
    if (conflict) {
      return res.status(409).json({ message: conflict });
    }

    const shift = await Shift.create({ ...result.shift, createdBy: req.user._id });
    const savedShift = await loadShift(shift._id);

    res.status(201).json({ message: 'Shift created.', shift: savedShift });
  } catch (error) {
    next(error);
  }
});

// UC-04: edit a shift; the same validation and conflict checks apply
router.patch('/:id', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid shift ID.' });
    }

    const shift = await Shift.findById(req.params.id);
    if (!shift) {
      return res.status(404).json({ message: 'Shift not found.' });
    }

    const result = await readShift(req.body);
    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    const conflict = await findConflict(result.shift, shift._id);
    if (conflict) {
      return res.status(409).json({ message: conflict });
    }

    Object.assign(shift, result.shift);
    await shift.save();
    const savedShift = await loadShift(shift._id);

    res.json({ message: 'Shift updated.', shift: savedShift });
  } catch (error) {
    next(error);
  }
});

// UC-04: remove a shift
router.delete('/:id', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid shift ID.' });
    }

    const shift = await Shift.findByIdAndDelete(req.params.id);
    if (!shift) {
      return res.status(404).json({ message: 'Shift not found.' });
    }

    res.json({ message: 'Shift removed.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;