import { useEffect, useState } from 'react';
import './Payroll.css';

const anchor = Date.UTC(2026, 0, 5); // Monday at the start of a two-week pay period.
const dayMs = 86400000;
function isoDate(value) { return new Date(value).toISOString().slice(0, 10); }
function changeDays(date, days) { return isoDate(Date.parse(`${date}T00:00:00Z`) + days * dayMs); }
function thisPayPeriod() {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const block = Math.floor((todayUtc - anchor) / (14 * dayMs));
  return isoDate(anchor + block * 14 * dayMs);
}
function showDate(date) {
  return new Date(date).toLocaleDateString(undefined, { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' });
}
function numericHours(value) { return Number(value || 0).toFixed(2); }

// Avoid spreadsheet formula execution when exporting user-entered names or notes.
function csvCell(value) {
  const str = String(value ?? '');
  const safe = /^[\s]*[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replaceAll('"', '""')}"`;
}
function exportCsv(report) {
  const rows = [
    ['Employee', `${report.employee.firstName} ${report.employee.lastName}`],
    ['Pay period', `${report.periodStart} through ${report.periodEnd}`],
    [], ['Scheduled shifts'], ['Date', 'Start', 'End', 'Position', 'Scheduled hours', 'Notes'],
    ...report.shifts.map(shift => [shift.date.slice(0, 10), shift.startTime, shift.endTime,
      shift.position, ((Number(shift.endTime.slice(0, 2))*60+Number(shift.endTime.slice(3))) -
      (Number(shift.startTime.slice(0, 2))*60+Number(shift.startTime.slice(3)))) / 60, shift.notes || '']),
    [], ['Approved time off'], ['Start', 'End', 'Reason'],
    ...report.approvedTimeOff.map(entry => [entry.startDate.slice(0, 10), entry.endDate.slice(0, 10), entry.reason || '']),
    [], ['Recorded time cards'], ['Date', 'Clock in', 'Clock out', 'Break minutes', 'Lunch minutes', 'Worked hours'],
    ...report.timeCards.map(card => [card.date.slice(0, 10), card.clockIn, card.clockOut,
      card.breakMinutes, card.lunchMinutes,
      ((Number(card.clockOut.slice(0, 2))*60+Number(card.clockOut.slice(3))) -
       (Number(card.clockIn.slice(0, 2))*60+Number(card.clockIn.slice(3))) - card.breakMinutes - card.lunchMinutes) / 60]),
    [], ['Totals'], ['Scheduled hours', report.summary.scheduledHours],
    ['Actual recorded hours', report.summary.recordedHours],
    ['Break minutes', report.summary.breakMinutes], ['Lunch minutes', report.summary.lunchMinutes]
  ];
  const csv = '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `payroll-${report.employee.username}-${report.periodStart}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

const emptyCard = { date: '', clockIn: '09:00', clockOut: '17:00', breakMinutes: 0, lunchMinutes: 30 };

export default function Payroll({ token, request }) {
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState('');
  const [periodStart, setPeriodStart] = useState(thisPayPeriod);
  const [report, setReport] = useState(null);
  const [card, setCard] = useState(emptyCard);
  const [hourlyRate, setHourlyRate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [refreshId, setRefreshId] = useState(0);

  useEffect(() => {
    let active = true;
    request('/users', { token }).then(data => {
      if (!active) return;
      const people = data.users.filter(user => user.role === 'employee');
      setEmployees(people);
      setEmployeeId(existing => existing || people[0]?._id || '');
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    const today = isoDate(Date.now());
    setCard({ ...emptyCard, date: today >= periodStart && today <= changeDays(periodStart, 13) ? today : periodStart });
  }, [periodStart, employeeId]);

  useEffect(() => {
    if (!employeeId) { setReport(null); return; }
    let active = true;
    setLoading(true);
    setError('');
    setReport(null);
    request(`/payroll?employee=${encodeURIComponent(employeeId)}&periodStart=${periodStart}`, { token })
      .then(data => { if (active) setReport(data); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token, employeeId, periodStart, refreshId]);

  async function saveCard(event) {
    event.preventDefault();
    setError(''); setMessage('');
    try {
      const response = await request('/payroll/timecards', {
        token, method: 'PUT', body: JSON.stringify({ employee: employeeId, ...card })
      });
      setMessage(`${response.message} Actual hours: ${numericHours(response.recordedHours)}.`);
      setRefreshId(value => value + 1);
    } catch (err) { setError(err.message); }
  }

  return (
    <section className="panel" aria-labelledby="payroll-title">
      <h2 id="payroll-title">Payroll administration</h2>
      <p className="muted">Administrator-only review of employee schedules, approved time off, and recorded hours. Select a 14-day period (adjust the start date to match your payroll calendar).</p>
      <div className="payroll-controls">
        <label>Employee
          <select value={employeeId} onChange={event => { setEmployeeId(event.target.value); setMessage(''); }}>
            {!employees.length && <option value="">No employees found</option>}
            {employees.map(person => <option key={person._id} value={person._id}>
              {person.firstName} {person.lastName}{person.isActive ? '' : ' (inactive)'}
            </option>)}
          </select>
        </label>
        <div className="payroll-period" role="group" aria-label="Pay period navigation">
          <label>Period start<input type="date" value={periodStart} onChange={event => { if (event.target.value) { setPeriodStart(event.target.value); setMessage(''); } }} /></label>
          <button type="button" className="secondary" onClick={() => { setPeriodStart(changeDays(periodStart, -14)); setMessage(''); }}>Previous</button>
          <span><strong>{showDate(`${periodStart}T00:00:00Z`)}</strong> – <strong>{showDate(`${changeDays(periodStart, 13)}T00:00:00Z`)}</strong></span>
          <button type="button" className="secondary" onClick={() => { setPeriodStart(changeDays(periodStart, 14)); setMessage(''); }}>Next</button>
        </div>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
      {loading && <p>Loading records from the database...</p>}
      {!employeeId && !loading && <p>No employee accounts available for review.</p>}

      {report && !loading && <>
        <p className="success" role="status">Records loaded from MongoDB for the selected employee and pay period.</p>
        <div className="payroll-summary">
          <div><span>Scheduled shifts</span><strong>{report.summary.shiftCount}</strong></div>
          <div><span>Scheduled hours</span><strong>{numericHours(report.summary.scheduledHours)}</strong></div>
          <div><span>Recorded hours worked</span><strong>{numericHours(report.summary.recordedHours)}</strong></div>
          <div><span>Break / lunch</span><strong>{report.summary.breakMinutes} / {report.summary.lunchMinutes} min</strong></div>
        </div>

        <h3>Scheduled shifts</h3>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Time</th><th>Position</th><th>Notes</th></tr></thead>
          <tbody>{report.shifts.map(shift => <tr key={shift._id}><td>{showDate(shift.date)}</td><td>{shift.startTime}–{shift.endTime}</td><td>{shift.position}</td><td>{shift.notes || '—'}</td></tr>)}
            {!report.shifts.length && <tr><td colSpan="4">No shifts scheduled in this period.</td></tr>}
          </tbody></table></div>

        <h3>Approved time off</h3>
        <div className="table-wrap"><table><thead><tr><th>Start</th><th>End</th><th>Reason</th><th>Status</th></tr></thead>
          <tbody>{report.approvedTimeOff.map(entry => <tr key={entry._id}><td>{showDate(entry.startDate)}</td><td>{showDate(entry.endDate)}</td><td>{entry.reason || '—'}</td><td>Approved</td></tr>)}
            {!report.approvedTimeOff.length && <tr><td colSpan="4">No approved time off overlapping this period.</td></tr>}
          </tbody></table></div>

        <h3>Actual time cards</h3>
        <p className="muted">Actual hours come from time cards entered by an administrator, not from scheduled shifts. Breaks and lunches are subtracted from worked hours.</p>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Clock in–out</th><th>Break</th><th>Lunch</th><th>Worked hours</th><th>Action</th></tr></thead>
          <tbody>{report.timeCards.map(entry => <tr key={entry._id}>
            <td>{showDate(entry.date)}</td><td>{entry.clockIn}–{entry.clockOut}</td>
            <td>{entry.breakMinutes} min</td><td>{entry.lunchMinutes} min</td>
            <td>{numericHours(((Number(entry.clockOut.slice(0, 2))*60+Number(entry.clockOut.slice(3))) - (Number(entry.clockIn.slice(0, 2))*60+Number(entry.clockIn.slice(3))) - entry.breakMinutes - entry.lunchMinutes) / 60)}</td>
            <td><button type="button" className="secondary" onClick={() => setCard({ date: entry.date.slice(0, 10), clockIn: entry.clockIn, clockOut: entry.clockOut, breakMinutes: entry.breakMinutes, lunchMinutes: entry.lunchMinutes })}>Edit</button></td>
          </tr>)}
          {!report.timeCards.length && <tr><td colSpan="6">No actual time cards have been recorded for this period.</td></tr>}
          </tbody></table></div>

        <form onSubmit={saveCard} className="form payroll-timecard">
          <h3>Record or update actual hours</h3>
          <div className="payroll-fields">
            <label>Date<input required type="date" min={periodStart} max={changeDays(periodStart, 13)} value={card.date} onChange={event => setCard({ ...card, date: event.target.value })}/></label>
            <label>Clock in<input required type="time" value={card.clockIn} onChange={event => setCard({ ...card, clockIn: event.target.value })}/></label>
            <label>Clock out<input required type="time" value={card.clockOut} onChange={event => setCard({ ...card, clockOut: event.target.value })}/></label>
            <label>Break (minutes)<input required min="0" max="1440" step="1" type="number" value={card.breakMinutes} onChange={event => setCard({ ...card, breakMinutes: Number(event.target.value) })}/></label>
            <label>Lunch (minutes)<input required min="0" max="1440" step="1" type="number" value={card.lunchMinutes} onChange={event => setCard({ ...card, lunchMinutes: Number(event.target.value) })}/></label>
          </div>
          <div className="actions"><button type="submit">Save time card</button><button type="button" className="secondary" onClick={() => setCard({ ...emptyCard, date: periodStart })}>Clear</button></div>
        </form>

        <div className="payroll-footer">
          <label>Hourly rate for estimate ($)
            <input type="number" min="0" step="0.01" placeholder="Optional" value={hourlyRate} onChange={event => setHourlyRate(event.target.value)} />
          </label>
          {hourlyRate !== '' && Number(hourlyRate) >= 0 && <p><strong>Estimated gross pay (recorded hours only): ${(report.summary.recordedHours * Number(hourlyRate)).toFixed(2)}</strong><br/><span className="muted">Illustrative calculation, not a paycheck or proof of hours worked.</span></p>}
          <button type="button" onClick={() => exportCsv(report)}>Download payroll CSV</button>
        </div>
      </>}
    </section>
  );
}
