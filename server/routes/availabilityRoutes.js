const express = require('express');
const Availability = require('../models/Availability');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

// Checks the week sent by the employee.
// Returns an error message if something is wrong, or '' if everything is valid.
function findProblem(days) {
  if (!Array.isArray(days)) {
    return 'Availability must be a list of days.';
  }

  const usedDays = [];

  for (const day of days) {
    if (!day || !Number.isInteger(day.day) || day.day < 0 || day.day > 6) {
      return 'Each day must be a number from 0 (Sunday) to 6 (Saturday).';
    }

    const name = dayNames[day.day];

    if (usedDays.includes(day.day)) {
      return `${name} is listed more than once.`;
    }
    usedDays.push(day.day);

    if (!Array.isArray(day.blocks)) {
      return `${name} has invalid times.`;
    }

    for (const block of day.blocks) {
      if (!block || !timePattern.test(block.start) || !timePattern.test(block.end)) {
        return `${name}: times must be in HH:MM format.`;
      }
      if (block.start >= block.end) {
        return `${name}: start time must be before end time.`;
      }
    }

    //Sort blocks by start time, then check that no block starts before the previous one ends
    const sorted = [...day.blocks].sort((a, b) => a.start.localeCompare(b.start));
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].start < sorted[i - 1].end) {
        return `${name}: time blocks overlap.`;
      }
    }
  }

  return '';
}

// Turns database records into a 7-day week: [{ day: 0, blocks: [...] }, ... { day: 6, blocks: [...] }]
function toWeek(records) {
  const week = [];
  for (let day = 0; day < 7; day++) {
    week.push({ day, blocks: [] });
  }

  for (const record of records) {
    week[record.dayOfWeek].blocks.push({ start: record.startTime, end: record.endTime });
  }

  return week;
}

// Gets all availability blocks for the given employees, sorted by day and start time
function findBlocks(employeeIds) {
  return Availability.find({ employee: { $in: employeeIds } }).sort({ dayOfWeek: 1, startTime: 1 });
}

// GET /api/availability/me: employee views their own availability.
// The employee comes from the login token (req.user), so nobody can read another person's availability.
router.get('/me', requireAuth, requireRole('employee'), async (req, res, next) => {
  try {
    const records = await findBlocks([req.user._id]);
    res.json({ days: toWeek(records) });
  } catch (error) { next(error); }
});

// PUT /api/availability/me: employee replaces their whole weekly availability
router.put('/me', requireAuth, requireRole('employee'), async (req, res, next) => {
  try {
    const { days } = req.body || {};

    const problem = findProblem(days);
    if (problem) {
      return res.status(400).json({ message: problem });
    }

    const newRecords = [];
    for (const day of days) {
      for (const block of day.blocks) {
        newRecords.push({
          employee: req.user._id,
          dayOfWeek: day.day,
          startTime: block.start,
          endTime: block.end
        });
      }
    }

    const oldRecords = await Availability.find({ employee: req.user._id });
    const oldIds = oldRecords.map(record => record._id);

    await Availability.insertMany(newRecords);
    await Availability.deleteMany({ _id: { $in: oldIds } });

    const savedRecords = await findBlocks([req.user._id]);
    res.json({ message: 'Availability saved.', days: toWeek(savedRecords) });
  } catch (error) { next(error); }
});


// GET /api/availability: managers and administrators view every active employee's availability
router.get('/', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    const employees = await User.find({ role: 'employee', isActive: true }).sort({ lastName: 1, firstName: 1 });
    const records = await findBlocks(employees.map(employee => employee._id));

    const result = [];
    // Match each employee with their own blocks
    for (const employee of employees) {
      const employeeRecords = records.filter(record => String(record.employee) === String(employee._id));
      result.push({
        _id: String(employee._id),
        firstName: employee.firstName,
        lastName: employee.lastName,
        days: toWeek(employeeRecords)
      });
    }

    res.json({ employees: result });
  } catch (error) { next(error); }
});

module.exports = router;