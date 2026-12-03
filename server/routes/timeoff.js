
const express = require('express');
const mongoose = require('mongoose');
const TimeOff = require('../models/TimeOff');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Managers and administrators can view pending time-off requests.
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

// Managers and administrators can approve or reject a request.
router.patch('/:id', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid time-off request ID.' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        message: 'Status must be approved or rejected.'
      });
    }

    const request = await TimeOff.findById(id);

    if (!request) {
      return res.status(404).json({ message: 'Time-off request not found.' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({
        message: 'This request has already been reviewed.'
      });
    }

    request.status = status;
    request.reviewedBy = req.user._id;

    await request.save();

    await request.populate('employee', 'firstName lastName username');

    res.json({
      message: `Time-off request ${status}.`,
      request
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
