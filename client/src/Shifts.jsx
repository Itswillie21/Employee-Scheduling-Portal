import { useEffect, useState } from 'react';
import './Scheduling.css';

function showDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function showAvailability(days) {
  const parts = [];
  for (const d of days) {
    for (const block of d.blocks) {
      parts.push(`${dayNames[d.day]} ${block.start}–${block.end}`);
    }
  }
  if (parts.length === 0) return 'No availability set';
  return parts.join(', ');
}

const blankShift = {
  employee: '',
  date: '',
  startTime: '',
  endTime: '',
  position: '',
  notes: ''
};

export function ShiftManager({ token, request }) {
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [form, setForm] = useState(blankShift);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadShifts = () => {
    request('/shifts', { token })
      .then(data => setShifts(data.shifts))
      .catch(err => setError(err.message));
  };

  useEffect(() => {
    request('/users', { token })
      .then(data => setEmployees(data.users.filter(user => user.role === 'employee' && user.isActive)))
      .catch(err => setError(err.message));
    request('/availability', { token })
      .then(data => setAvailability(data.employees))
      .catch(err => setError(err.message));
    loadShifts();
  }, [token]);

  const selected = availability.find(person => person._id === form.employee);
  const shownShifts = form.employee
    ? shifts.filter(shift => shift.employee._id === form.employee)
    : shifts;

  const save = async event => {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      const data = await request(editId ? `/shifts/${editId}` : '/shifts', {
        token,
        method: editId ? 'PATCH' : 'POST',
        body: JSON.stringify(form)
      });
      setForm({ ...blankShift, employee: form.employee });
      setEditId(null);
      setMessage(data.message);
      loadShifts();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = shift => {
    setForm({
      employee: shift.employee._id,
      date: shift.date.slice(0, 10),
      startTime: shift.startTime,
      endTime: shift.endTime,
      position: shift.position,
      notes: shift.notes || ''
    });
    setEditId(shift._id);
    setMessage('');
    setError('');
  };

  const cancelEdit = () => {
    setForm(blankShift);
    setEditId(null);
    setError('');
  };

  const remove = async shift => {
    if (!window.confirm('Remove this shift?')) return;
    setMessage('');
    setError('');

    try {
      const data = await request(`/shifts/${shift._id}`, { token, method: 'DELETE' });
      setMessage(data.message);
      loadShifts();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <h2>Schedule management</h2>
      <p className="muted">
        Shifts are checked against the employee's availability, approved time off, and existing shifts.
      </p>

      <form onSubmit={save} className="form">
        <h3>{editId ? 'Edit shift' : 'Create shift'}</h3>
        <div className="form-grid">
          <label>
            Employee
            <select required value={form.employee}
              onChange={event => setForm({ ...form, employee: event.target.value })}>
              <option value="">Select an employee</option>
              {employees.map(person => (
                <option key={person._id} value={person._id}>
                  {person.firstName} {person.lastName}
                </option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input type="date" required value={form.date}
              onChange={event => setForm({ ...form, date: event.target.value })} />
          </label>
          <label>
            Start time
            <input type="time" required value={form.startTime}
              onChange={event => setForm({ ...form, startTime: event.target.value })} />
          </label>
          <label>
            End time
            <input type="time" required value={form.endTime}
              onChange={event => setForm({ ...form, endTime: event.target.value })} />
          </label>
          <label>
            Position
            <input required maxLength="80" placeholder="Example: Cashier" value={form.position}
              onChange={event => setForm({ ...form, position: event.target.value })} />
          </label>
          <label>
            Notes (optional)
            <input maxLength="200" value={form.notes}
              onChange={event => setForm({ ...form, notes: event.target.value })} />
          </label>
        </div>
        {selected && (
          <p className="muted">
            {selected.firstName}'s weekly availability: {showAvailability(selected.days)}
          </p>
        )}
        <div className="actions">
          <button type="submit">{editId ? 'Save changes' : 'Create shift'}</button>
          {editId && <button type="button" className="secondary" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}

      <h3 className="section-title">
        {selected ? `Shifts for ${selected.firstName} ${selected.lastName}` : 'All shifts'}
      </h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Date</th><th>Employee</th><th>Time</th><th>Position</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {shownShifts.map(shift => (
              <tr key={shift._id}>
                <td>{showDate(shift.date)}</td>
                <td>{shift.employee.firstName} {shift.employee.lastName}</td>
                <td>{shift.startTime}–{shift.endTime}</td>
                <td>{shift.position}</td>
                <td>
                  <div className="actions">
                    <button type="button" className="secondary" onClick={() => edit(shift)}>Edit</button>
                    <button type="button" className="danger" onClick={() => remove(shift)}>Remove</button>
                  </div>
                </td>
              </tr>
            ))}
            {shownShifts.length === 0 && (
              <tr><td colSpan={5}>No shifts scheduled yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function MyShifts({ token, request }) {
  const [shifts, setShifts] = useState([]);
  const [lastSeen, setLastSeen] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    request('/shifts', { token })
      .then(data => {
        setShifts(data.shifts);
        if (data.shifts.length === 0) return;

        const seenKey = `team13_shifts_seen_${data.shifts[0].employee._id}`;
        const sessionKey = `team13_shifts_session_${token.slice(-16)}`;
        try {
          let before = sessionStorage.getItem(sessionKey);
          if (before === null) {
            before = localStorage.getItem(seenKey) || '';
            sessionStorage.setItem(sessionKey, before);
            localStorage.setItem(seenKey, new Date().toISOString());
          }
          setLastSeen(before);
        } catch {
          setLastSeen('');
        }
      })
      .catch(err => setError(err.message));
  }, [token]);

  const isNew = shift => lastSeen !== null && (lastSeen === '' || shift.updatedAt > lastSeen);
  const newCount = shifts.filter(isNew).length;

  return (
    <section className="panel">
      <h2>My shifts</h2>

      {error && <p className="error" role="alert">{error}</p>}
      {newCount > 0 && (
        <p className="success" role="status">
          You have {newCount} new or updated {newCount === 1 ? 'shift' : 'shifts'}.
        </p>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Date</th><th>Time</th><th>Position</th><th>Notes</th></tr>
          </thead>
          <tbody>
            {shifts.map(shift => (
              <tr key={shift._id}>
                <td>
                  {showDate(shift.date)}
                  {isNew(shift) && <span className="status new">New</span>}
                </td>
                <td>{shift.startTime}–{shift.endTime}</td>
                <td>{shift.position}</td>
                <td>{shift.notes || '—'}</td>
              </tr>
            ))}
            {shifts.length === 0 && (
              <tr><td colSpan={4}>No shifts assigned yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}