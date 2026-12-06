const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Shift = require('../models/Shift');
const TimeOff = require('../models/TimeOff');
const TimeCard = require('../models/TimeCard');
const { requireAuth, requireRole } = require('../middleware/auth');
const { parseDate, dateText, addDays, workedMinutes, shiftMinutes, hours } = require('../payrollUtils');

const router = express.Router();
router.use(requireAuth, requireRole('administrator'));

async function findEmployee(id) {
  if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) return null;
  return User.findOne({ _id: id, role: 'employee' });
}

// UC-05: payroll admin selects an employee and 14-day pay period.
router.get('/', async (req, res, next) => {
  try {
    const employee = await findEmployee(req.query.employee);
    if (!employee) return res.status(400).json({ message: 'Select a valid employee.' });

    const start = parseDate(req.query.periodStart);
    if (!start) return res.status(400).json({ message: 'Enter a valid pay-period start date.' });
    const endExclusive = addDays(start, 14);
    const endInclusive = addDays(start, 13);

    const [shifts, timeOff, cards] = await Promise.all([
      Shift.find({ employee: employee._id, date: { $gte: start, $lt: endExclusive } })
        .sort({ date: 1, startTime: 1 }).lean(),
      TimeOff.find({ employee: employee._id, status: 'approved',
        startDate: { $lte: endInclusive }, endDate: { $gte: start } })
        .sort({ startDate: 1 }).lean(),
      TimeCard.find({ employee: employee._id, date: { $gte: start, $lt: endExclusive } })
        .sort({ date: 1 }).lean()
    ]);

    const scheduledMinutes = shifts.reduce((sum, shift) => sum + shiftMinutes(shift), 0);
    const workedTotal = cards.reduce((sum, card) => sum + (workedMinutes(card) || 0), 0);
    const breakTotal = cards.reduce((sum, card) => sum + card.breakMinutes, 0);
    const lunchTotal = cards.reduce((sum, card) => sum + card.lunchMinutes, 0);

    return res.json({
      employee: { _id: String(employee._id), firstName: employee.firstName,
        lastName: employee.lastName, username: employee.username, isActive: employee.isActive },
      periodStart: dateText(start), periodEnd: dateText(endInclusive),
      shifts, approvedTimeOff: timeOff, timeCards: cards,
      summary: {
        shiftCount: shifts.length, scheduledHours: hours(scheduledMinutes),
        recordedHours: hours(workedTotal), breakMinutes: breakTotal, lunchMinutes: lunchTotal,
        recordedDays: cards.length
      }
    });
  } catch (error) { next(error); }
});

// UC-05: administrator records actual clock times and breaks for a day.
// Resubmitting the same employee/date updates that record, rather than duplicating hours.
router.put('/timecards', async (req, res, next) => {
  try {
    const { employee: employeeId, date, clockIn, clockOut } = req.body || {};
    const employee = await findEmployee(employeeId);
    if (!employee) return res.status(400).json({ message: 'Select a valid employee.' });
    const day = parseDate(date);
    if (!day) return res.status(400).json({ message: 'Enter a valid time-card date.' });
    const nowUtcDate = parseDate(new Date().toISOString().slice(0, 10));
    if (day > nowUtcDate) return res.status(400).json({ message: 'Actual hours cannot be recorded for a future date.' });

    const breakMinutes = req.body.breakMinutes === '' || req.body.breakMinutes == null
      ? 0 : Number(req.body.breakMinutes);
    const lunchMinutes = req.body.lunchMinutes === '' || req.body.lunchMinutes == null
      ? 0 : Number(req.body.lunchMinutes);
    const netMinutes = workedMinutes({ clockIn, clockOut, breakMinutes, lunchMinutes });
    if (netMinutes === null) {
      return res.status(400).json({ message: 'Enter valid clock times and break/lunch minutes. Clock-out must be later, with time remaining after breaks.' });
    }

    const card = await TimeCard.findOneAndUpdate(
      { employee: employee._id, date: day },
      { $set: { clockIn, clockOut, breakMinutes, lunchMinutes, enteredBy: req.user._id } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return res.json({ message: 'Time card saved.', timeCard: card, recordedHours: hours(netMinutes) });
  } catch (error) { next(error); }
});

module.exports = router;
