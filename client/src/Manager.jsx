
import { useEffect, useState } from 'react';
import './style.css';

function Manager() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function checkLogin() {
  if (localStorage.getItem('demoMode') === 'true') {
    setUser({
      firstName: 'Demo',
      lastName: 'Manager',
      role: 'manager'
    });
    setLoading(false);
    return;
  }

  const token = localStorage.getItem('token');

      if (!token) {
        window.location.href = '/';
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/';
          return;
        }

        if (
          data.user.role !== 'manager' &&
          data.user.role !== 'administrator'
        ) {
          setError('You do not have permission to view this page.');
          setLoading(false);
          return;
        }

        setUser(data.user);
      } catch (error) {
        setError('Unable to connect to the server.');
      }

      setLoading(false);
    }

    checkLogin();
  }, []);

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('demoMode');
    window.location.href = '/';
  }

  if (loading) {
    return <div className="dashboard-message">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="dashboard-message">
        <h2>{error}</h2>
        <button onClick={handleLogout}>Return to Login</button>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Manager Dashboard</h1>
          <p>
            Welcome, {user.firstName} {user.lastName}
          </p>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Log Out
        </button>
      </header>

      <nav className="dashboard-menu">
        <button onClick={() => window.location.href = '/manager'}>
          Dashboard
        </button>

        <button onClick={() => window.location.href = '/manager/shifts'}>
          Create Shifts
        </button>

        <button onClick={() => window.location.href = '/manager/timeoff'}>
          Time-Off Requests
        </button>
      </nav>

      <main className="dashboard-content">
        <h2>Scheduling Overview</h2>
        <p>
          Use the menu above to create employee shifts and review time-off
          requests.
        </p>

        <div className="dashboard-cards">
          <div className="dashboard-card">
            <h3>Shift Management</h3>
            <p>Create and assign shifts to employees.</p>
          </div>

          <div className="dashboard-card">
            <h3>Time-Off Requests</h3>
            <p>Review and approve employee time-off requests.</p>
          </div>

          <div className="dashboard-card">
            <h3>Employee Schedules</h3>
            <p>Manage employee scheduling information.</p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Manager;
