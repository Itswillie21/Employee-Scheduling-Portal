
import { useEffect, useState } from 'react';
import './style.css';

function TimeOffRequests() {
  const [requests, setRequests] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem('token');

  useEffect(() => {
    async function loadRequests() {
  if (localStorage.getItem('demoMode') === 'true') {
    setRequests([
      {
        _id: 'demo-request-1',
        employee: {
          firstName: 'Alex',
          lastName: 'Employee'
        },
        startDate: '2026-12-15',
        endDate: '2026-12-17',
        reason: 'Family event'
      }
    ]);
    setLoading(false);
    return;
  }

  try {
        const response = await fetch('http://localhost:5000/api/timeoff', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message || 'Could not load time-off requests.');
          setLoading(false);
          return;
        }

        setRequests(data.requests);
      } catch (error) {
        setMessage('Unable to connect to the server.');
      }

      setLoading(false);
    }

    loadRequests();
  }, [token]);

  async function reviewRequest(id, status) {
    setMessage('');
    if (localStorage.getItem('demoMode') === 'true') {
  setRequests((previousRequests) =>
    previousRequests.filter((request) => request._id !== id)
  );

  setMessage(`Demo: Request ${status}.`);
  return;
}

    try {
      const response = await fetch(`http://localhost:5000/api/timeoff/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Could not update request.');
        return;
      }

      setRequests((previousRequests) =>
        previousRequests.filter((request) => request._id !== id)
      );

      setMessage(data.message);
    } catch (error) {
      setMessage('Unable to connect to the server.');
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString();
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Time-Off Requests</h1>
          <p>Review employee time-off requests.</p>
        </div>

        <button
          className="logout-button"
          onClick={() => window.location.href = '/manager'}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="dashboard-content">
        <h2>Pending Requests</h2>

        {loading && <p>Loading requests...</p>}

        {!loading && requests.length === 0 && (
          <p>There are no pending time-off requests.</p>
        )}

        <div className="timeoff-list">
          {requests.map((request) => (
            <div className="timeoff-card" key={request._id}>
              <h3>
                {request.employee.firstName} {request.employee.lastName}
              </h3>

              <p>
                <strong>Start Date:</strong> {formatDate(request.startDate)}
              </p>

              <p>
                <strong>End Date:</strong> {formatDate(request.endDate)}
              </p>

              <p>
                <strong>Reason:</strong> {request.reason || 'No reason provided'}
              </p>

              <div className="timeoff-actions">
                <button
                  className="approve-button"
                  onClick={() => reviewRequest(request._id, 'approved')}
                >
                  Approve
                </button>

                <button
                  className="reject-button"
                  onClick={() => reviewRequest(request._id, 'rejected')}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>

        {message && <p className="form-message">{message}</p>}
      </main>
    </div>
  );
}

export default TimeOffRequests;
