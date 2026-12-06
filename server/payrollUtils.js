// Dates are stored at UTC midnight so pay-period queries don't depend on server timezone.
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseDate(value) {
  if (typeof value !== 'string' || !datePattern.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

function dateText(date) { return date.toISOString().slice(0, 10); }
function addDays(date, days) { return new Date(date.getTime() + days * 86400000); }
function toMinutes(value) {
  if (typeof value !== 'string' || !timePattern.test(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function workedMinutes({ clockIn, clockOut, breakMinutes, lunchMinutes }) {
  const start = toMinutes(clockIn);
  const end = toMinutes(clockOut);
  if (start === null || end === null || end <= start) return null; // No overnight time cards in this MVP.
  if (![breakMinutes, lunchMinutes].every(n => Number.isInteger(n) && n >= 0 && n <= 1440)) return null;
  const total = end - start - breakMinutes - lunchMinutes;
  return total >= 0 ? total : null;
}

function shiftMinutes(shift) {
  const start = toMinutes(shift.startTime);
  const end = toMinutes(shift.endTime);
  return start !== null && end !== null && end > start ? end - start : 0;
}

function hours(minutes) { return Math.round((minutes / 60) * 100) / 100; }

module.exports = { parseDate, dateText, addDays, toMinutes, workedMinutes, shiftMinutes, hours };
