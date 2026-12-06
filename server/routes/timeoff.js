const express = require('express');
const mongoose = require('mongoose');
const TimeOff = require('../models/TimeOff');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function toDate(text) {
  if (typeof text !== 'string' || !datePattern.test(text)) return null;
  const date = new Date(`${text}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) return null;
  return date;
}

function todayText() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// UC-02: employee submits a time-off request (saved as pending)
router.post('/', requireAuth, requireRole('employee'), async (req, res, next) => {
  try {
    const { startDate, endDate, reason } = req.body || {};

    const start = toDate(startDate);
    const end = toDate(endDate);

    if (!start || !end) {
      return res.status(400).json({ message: 'Enter valid start and end dates.' });
    }

    if (startDate < todayText()) {
      return res.status(400).json({ message: 'Time off cannot start in the past.' });
    }

    if (end < start) {
      return res.status(400).json({ message: 'End date must be on or after the start date.' });
    }

    if (reason !== undefined && (typeof reason !== 'string' || reason.length > 500)) {
      return res.status(400).json({ message: 'Reason must be 500 characters or less.' });
    }

    const overlapping = await TimeOff.exists({
      employee: req.user._id,
      status: { $in: ['pending', 'approved'] },
      startDate: { $lte: end },
      endDate: { $gte: start }
    });

    if (overlapping) {
      return res.status(409).json({ message: 'You already have a request that covers some of these dates.' });
    }

    const request = await TimeOff.create({
      employee: req.user._id,
      startDate: start,
      endDate: end,
      reason: typeof reason === 'string' ? reason.trim() : ''
    });

    res.status(201).json({ message: 'Time-off request submitted. Status: pending.', request });
  } catch (error) {
    next(error);
  }
});

// UC-02: employee sees their own requests and their status
router.get('/mine', requireAuth, requireRole('employee'), async (req, res, next) => {
  try {
    const requests = await TimeOff.find({ employee: req.user._id }).sort({ startDate: -1 });
    res.json({ requests });
  } catch (error) {
    next(error);
  }
});

// UC-03: managers and administrators view pending requests
router.get('/', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    const requests = await TimeOff.find({ status: 'pending' })
      .populate('employee', 'firstName lastName username')
      .sort({ createdAt: 1 });

    res.json({ requests });
  } catch (error) {
    next(error);
  }
});

// UC-03: approve or reject a pending request
router.patch('/:id', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid time-off request ID.' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected.' });
    }

    const request = await TimeOff.findById(id);

    if (!request) {
      return res.status(404).json({ message: 'Time-off request not found.' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'This request has already been reviewed.' });
    }

    request.status = status;
    request.reviewedBy = req.user._id;
    await request.save();
    await request.populate('employee', 'firstName lastName username');

    res.json({ message: `Time-off request ${status}.`, request });
  } catch (error) {
    next(error);
  }
});

module.exports = router;