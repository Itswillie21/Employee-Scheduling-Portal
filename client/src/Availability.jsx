import { useEffect, useState } from 'react';
import './Availability.css';

const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Builds a week with 7 days and no time blocks (used before data loads)
function emptyWeek() {
  const week = [];
  for (let day = 0; day < 7; day++) {
    week.push({ day, blocks: [] });
  }
  return week;
}

// Makes a full copy of the week. React only updates the screen when it gets a new object,
// so we copy, change the copy, then save it with setDays.
function copyWeek(days) {
  return days.map(d => ({
    day: d.day,
    blocks: d.blocks.map(b => ({ start: b.start, end: b.end }))
  }));
}

// Turns blocks into text for the manager table, e.g. "09:00–12:00, 13:00–17:00"
function showBlocks(blocks) {
  if (blocks.length === 0) return 'Unavailable';
  return blocks.map(b => `${b.start}–${b.end}`).join(', ');
}

// Employee view: see and update their own recurring weekly availability
export function AvailabilityEditor({ token, request }) {
  const [days, setDays] = useState(emptyWeek());
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Load the saved availability when the page opens
  useEffect(() => {
    request('/availability/me', { token })
      .then(data => setDays(data.days))
      .catch(err => setError(err.message));
  }, [token]);

  const updateDays = newDays => {
    setDays(newDays);
    setMessage('');
    setError('');
  };

  const addBlock = day => {
    const newDays = copyWeek(days);
    newDays[day].blocks.push({ start: '09:00', end: '17:00' });
    updateDays(newDays);
  };

  const removeBlock = (day, index) => {
    const newDays = copyWeek(days);
    newDays[day].blocks.splice(index, 1);
    updateDays(newDays);
  };

  const changeTime = (day, index, field, value) => {
    const newDays = copyWeek(days);
    newDays[day].blocks[index][field] = value;
    updateDays(newDays);
  };

  const save = async event => {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      const data = await request('/availability/me', {
        token,
        method: 'PUT',
        body: JSON.stringify({ days })
      });
      setDays(data.days);
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <h2>My weekly availability</h2>
      <p className="muted">This repeats every week until you change it.</p>

      <form onSubmit={save} className="form">
        {days.map(d => (
          <div key={d.day} className="availability-day">
            <strong>{dayNames[d.day]}</strong>

            <div>
              {d.blocks.length === 0 && <span className="muted">Unavailable</span>}

              {d.blocks.map((block, index) => (
                <div key={index} className="availability-block">
                  <input type="time" required value={block.start}
                    onChange={event => changeTime(d.day, index, 'start', event.target.value)} />
                  <span>to</span>
                  <input type="time" required value={block.end}
                    onChange={event => changeTime(d.day, index, 'end', event.target.value)} />
                  <button type="button" className="secondary" onClick={() => removeBlock(d.day, index)}>
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <button type="button" className="secondary" onClick={() => addBlock(d.day)}>
              Add time
            </button>
          </div>
        ))}

        <div className="actions">
          <button type="submit">Save availability</button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
    </section>
  );
}

export function AvailabilityOverview({ token, request }) {
  const [employees, setEmployees] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    request('/availability', { token })
      .then(data => setEmployees(data.employees))
      .catch(err => setError(err.message));
  }, [token]);

  return (
    <section className="panel">
      <h2>Employee availability</h2>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Employee</th>
              {dayNames.map(name => <th key={name}>{name.slice(0, 3)}</th>)}
            </tr>
          </thead>
          <tbody>
            {employees.map(employee => (
              <tr key={employee._id}>
                <td>{employee.firstName} {employee.lastName}</td>
                {employee.days.map(d => (
                  <td key={d.day}>{showBlocks(d.blocks)}</td>
                ))}
              </tr>
            ))}
            {employees.length === 0 && (
              <tr><td colSpan={8}>No active employees found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}