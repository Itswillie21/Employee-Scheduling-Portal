import { useEffect, useState } from 'react';
import './Scheduling.css';

// Shows a stored date as e.g. "Dec 10, 2026" (UTC so it doesn't shift a day)
function showDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

const blankRequest = { startDate: '', endDate: '', reason: '' };

// UC-02: employee form to request time off, plus a list of their requests and status
export function TimeOffRequestForm({ token, request }) {
  const [form, setForm] = useState(blankRequest);
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  // Reload the employee's requests so the newest status shows
  const loadRequests = () => {
    request('/timeoff/mine', { token })
      .then(data => setRequests(data.requests))
      .catch(err => setError(err.message));
  };

  useEffect(() => {
    loadRequests();
  }, [token]);

// Send the request on success clear the form and refresh the list
  const submit = async event => {
    event.preventDefault();
    setMessage('');
    setError('');

    try {
      const data = await request('/timeoff', {
        token,
        method: 'POST',
        body: JSON.stringify(form)
      });
      setForm(blankRequest);
      setMessage(data.message);
      loadRequests();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <h2>Request time off</h2>

      <form onSubmit={submit} className="form">
        <div className="form-grid">
          <label>
            Start date
            <input type="date" required value={form.startDate}
              onChange={event => setForm({ ...form, startDate: event.target.value })} />
          </label>
          <label>
            End date
            <input type="date" required value={form.endDate}
              onChange={event => setForm({ ...form, endDate: event.target.value })} />
          </label>
        </div>
        <label>
          Reason (optional)
          <textarea maxLength="500" value={form.reason}
            onChange={event => setForm({ ...form, reason: event.target.value })} />
        </label>
        <div className="actions">
          <button type="submit">Submit request</button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}

      <h3 className="section-title">My requests</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Start</th><th>End</th><th>Reason</th><th>Status</th></tr>
          </thead>
          <tbody>
            {requests.map(item => (
              <tr key={item._id}>
                <td>{showDate(item.startDate)}</td>
                <td>{showDate(item.endDate)}</td>
                <td>{item.reason || '—'}</td>
                <td><span className={`status ${item.status}`}>{item.status}</span></td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan={4}>No time-off requests yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
// UC-03: manager list of pending requests with Approve / Reject
export function TimeOffReview({ token, request }) {
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    request('/timeoff', { token })
      .then(data => setRequests(data.requests))
      .catch(err => setError(err.message));
  }, [token]);

// Approve or reject one request, then remove it from the pending list
  const review = async (id, status) => {
    setMessage('');
    setError('');

    try {
      const data = await request(`/timeoff/${id}`, {
        token,
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setRequests(requests.filter(item => item._id !== id));
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <h2>Time-off requests</h2>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Employee</th><th>Start</th><th>End</th><th>Reason</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {requests.map(item => (
              <tr key={item._id}>
                <td>{item.employee.firstName} {item.employee.lastName}</td>
                <td>{showDate(item.startDate)}</td>
                <td>{showDate(item.endDate)}</td>
                <td>{item.reason || '—'}</td>
                <td>
                  <div className="actions">
                    <button type="button" onClick={() => review(item._id, 'approved')}>Approve</button>
                    <button type="button" className="danger" onClick={() => review(item._id, 'rejected')}>Reject</button>
                  </div>
                </td>
              </tr>
            ))}
            {requests.length === 0 && (
              <tr><td colSpan={5}>No pending time-off requests.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}