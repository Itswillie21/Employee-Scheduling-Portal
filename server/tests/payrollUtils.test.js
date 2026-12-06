const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDate, dateText, addDays, toMinutes, workedMinutes, shiftMinutes, hours } = require('../payrollUtils');

test('accepts real ISO dates and rejects invalid or ambiguous dates', () => {
  assert.equal(dateText(parseDate('2026-12-06')), '2026-12-06');
  assert.equal(dateText(parseDate('2024-02-29')), '2024-02-29');
  for (const bad of ['2026-02-29', '2026-13-01', '2026-12-99', '12/06/2026', '2026-1-1']) {
    assert.equal(parseDate(bad), null, bad);
  }
});

test('14-day period ends on day 13 inclusive', () => {
  const start = parseDate('2026-12-01');
  assert.equal(dateText(addDays(start, 13)), '2026-12-14');
  assert.equal(dateText(addDays(start, 14)), '2026-12-15');
});

test('time validation uses 24-hour clock', () => {
  assert.equal(toMinutes('09:30'), 570);
  assert.equal(toMinutes('23:59'), 1439);
  assert.equal(toMinutes('24:00'), null);
  assert.equal(toMinutes('9:00'), null);
});

test('actual hours subtract breaks and lunches', () => {
  const card = { clockIn: '09:00', clockOut: '17:00', breakMinutes: 15, lunchMinutes: 30 };
  assert.equal(workedMinutes(card), 435);
  assert.equal(hours(workedMinutes(card)), 7.25);
  assert.equal(shiftMinutes({ startTime: '09:00', endTime: '17:00' }), 480);
});

test('invalid, overnight, negative, and excessive breaks are rejected', () => {
  const start = { clockIn: '09:00', clockOut: '17:00', breakMinutes: 0, lunchMinutes: 0 };
  assert.equal(workedMinutes({ ...start, clockOut: '08:00' }), null);
  assert.equal(workedMinutes({ ...start, clockOut: '09:00' }), null);
  assert.equal(workedMinutes({ ...start, breakMinutes: -1 }), null);
  assert.equal(workedMinutes({ ...start, breakMinutes: 500 }), null);
  assert.equal(workedMinutes({ ...start, lunchMinutes: 0.5 }), null);
  assert.equal(workedMinutes({ ...start, clockIn: 'invalid' }), null);
});

test('payroll hour totals round consistently', () => {
  assert.equal(hours(30), 0.5);
  assert.equal(hours(45), 0.75);
  assert.equal(hours(20), 0.33);
});
