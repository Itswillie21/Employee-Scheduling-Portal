
import { useState } from 'react';
import Manager from './Manager';
import CreateShifts from './CreateShifts';
import TimeOffRequests from './TimeOffRequests';
import './style.css';

function App() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const path = window.location.pathname;

  if (path === '/manager') {
    return <Manager />;
  }

  if (path === '/manager/shifts') {
    return <CreateShifts />;
  }
  if (path === '/manager/timeoff') {
  return <TimeOffRequests />;
}

  async function handleLogin(event) {
    event.preventDefault();
    setError('');

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Login failed.');
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      if (
        data.user.role === 'manager' ||
        data.user.role === 'administrator'
      ) {
        window.location.href = '/manager';
      } else {
        setError('You are logged in, but this page is for managers.');
      }
    } catch (error) {
      setError('Unable to connect to the server.');
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Employee Scheduling Portal</h1>
        <p>Please log in to continue.</p>

        <form onSubmit={handleLogin}>
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit">Log In</button>
          <button
  type="button"
  onClick={() => {
    localStorage.setItem('demoMode', 'true');
    window.location.href = '/manager';
  }}
>
  Demo Manager Login
</button>
        </form>

        {error && <p className="error-message">{error}</p>}
      </div>
    </div>
  );
}

export default App;
