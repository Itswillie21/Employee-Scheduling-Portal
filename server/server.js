require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');
const { requireAuth, requireRole } = require('./middleware/auth');

// Start one Express app for every feature. Other team routes will be mounted here.
const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));

// Keep account field names consistent with the User model and the frontend.
const usernamePattern = /^[a-z0-9._-]{3,30}$/;
const validName = value => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 80;
const publicUser = user => ({
  _id: String(user._id),
  firstName: user.firstName,
  lastName: user.lastName,
  username: user.username,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt
});
const validObjectId = id => /^[a-f0-9]{24}$/i.test(id || '');

// Reports whether MongoDB is actually connected.
app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'database unavailable',
    database: connected ? 'connected' : 'disconnected'
  });
});

// Username/password login. Only an active account can receive a login token.
app.post('/api/auth/login', async (req, res, next) => {
  try {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = req.body?.password;
    if (!username || typeof password !== 'string') return res.status(400).json({ message: 'Enter a username and password.' });
    const user = await User.findOne({ username }).select('+passwordHash');
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Incorrect username or password.' });
    }
    const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '8h' });
    return res.json({ token, user: publicUser(user) });
  } catch (error) { next(error); }
});

// Every page refresh checks that the saved login still belongs to an active user.
app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

app.get('/api/users', requireAuth, requireRole('manager', 'administrator'), async (_req, res, next) => {
  try {
    const users = await User.find().sort({ lastName: 1, firstName: 1 });
    res.json({ users: users.map(publicUser) });
  } catch (error) { next(error); }
});

app.get('/api/users/:id', requireAuth, requireRole('manager', 'administrator'), async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID.' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
});

// Managers create employee accounts. Roles cannot be chosen from this request.
app.post('/api/users', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    const { firstName, lastName, password } = req.body || {};
    const username = String(req.body?.username || '').trim().toLowerCase();
    if (!validName(firstName) || !validName(lastName) || !usernamePattern.test(username)) {
      return res.status(400).json({ message: 'Enter valid names and a username (3–30 letters, numbers, dots, underscores, or dashes).' });
    }
    if (typeof password !== 'string' || password.length < 10 || password.length > 128) {
      return res.status(400).json({ message: 'Password must be 10–128 characters.' });
    }
    const user = await User.create({
      firstName: firstName.trim(), lastName: lastName.trim(), username,
      passwordHash: await bcrypt.hash(password, 12), role: 'employee'
    });
    res.status(201).json({ user: publicUser(user) });
  } catch (error) { next(error); }
});

// Managers can edit employee details, but cannot change roles here.
app.patch('/api/users/:id', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID.' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role !== 'employee') return res.status(403).json({ message: 'Only employee accounts can be edited here.' });
    const allowed = ['firstName', 'lastName', 'username'];
    if (!Object.keys(req.body || {}).length || Object.keys(req.body).some(k => !allowed.includes(k))) {
      return res.status(400).json({ message: 'Only first name, last name, and username can be updated.' });
    }
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        const value = String(req.body[field]).trim();
        if (field === 'username' ? !usernamePattern.test(value.toLowerCase()) : !validName(value)) {
          return res.status(400).json({ message: `Invalid ${field}.` });
        }
        user[field] = field === 'username' ? value.toLowerCase() : value;
      }
    }
    await user.save();
    res.json({ user: publicUser(user) });
  } catch (error) { next(error); }
});

// Keep old employee IDs so future shift and time off records stay linked.
app.delete('/api/users/:id', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    if (!validObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid user ID.' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.role !== 'employee') return res.status(403).json({ message: 'Only employee accounts can be deactivated.' });
    user.isActive = false;
    await user.save();
    res.json({ message: 'Employee account deactivated.', user: publicUser(user) });
  } catch (error) { next(error); }
});

// Teammates: register your own routes above this error handler, for example:
// app.use('/api/availability', require('./routes/availabilityRoutes'));
// Protect each route with requireAuth and requireRole as needed.

// UC-01: availability routes (employee view/update, manager view)
app.use('/api/availability', require('./routes/availabilityRoutes'));
// UC-04: shift scheduling routes (manager create/edit/remove, employee view)
app.use('/api/shifts', require('./routes/shifts')); 
// UC-02/UC-03: time-off routes (employee request, manager approve/reject)
// UC-05: administrator payroll review and actual time-card recording
app.use('/api/payroll', require('./routes/payroll'));
app.use('/api/timeoff', require('./routes/timeoff'));   

app.use((error, _req, res, _next) => {
  if (error?.code === 11000) return res.status(409).json({ message: 'That username is already taken.' });
  if (error instanceof mongoose.Error.ValidationError) return res.status(400).json({ message: error.message });
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON request.' });
  console.error(error);
  return res.status(500).json({ message: 'Server error. Please try again.' });
});

async function main() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set MONGO_URI and a JWT_SECRET of at least 32 characters in server/.env.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

if (require.main === module) {
  main().catch(error => { console.error('Startup failed:', error.message); process.exit(1); });
}
module.exports = app;
