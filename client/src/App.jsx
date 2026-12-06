import { useEffect, useState } from 'react';
// UC-01: employee availability editor and manager overview
import { AvailabilityEditor, AvailabilityOverview } from './Availability.jsx';
// UC-04: manager scheduling and employee shift view
import { ShiftManager, MyShifts } from './Shifts.jsx';  
// UC-02/UC-03: employee time-off requests and manager review
import { TimeOffRequestForm, TimeOffReview } from './TimeOff.jsx';
// UC-05: administrator-only review of pay periods and employee time cards
import Payroll from './Payroll.jsx'; 

// All frontend requests go through Vite's /api proxy to the Express server.
// The login token is included on routes that require a signed-in user.
async function request(path, { token, ...options } = {}) {
  let response;

  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });
  } catch {
    throw new Error('Cannot reach the server. Make sure the backend is running.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  return data;
}

const blankEmployee = {
  firstName: '',
  lastName: '',
  username: '',
  password: ''
};

function Accounts({ token, readOnly = false }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(blankEmployee);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Managers and administrators can view users. Only managers can make changes.
  const refresh = async () => {
    try {
      const data = await request('/users', { token });
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    refresh();
  }, [token]);

  // Reuse the same form to create an employee or edit an existing employee.
  const save = async event => {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      const { password, ...details } = form;
      await request(editId ? `/users/${editId}` : '/users', {
        token,
        method: editId ? 'PATCH' : 'POST',
        body: JSON.stringify(editId ? details : { ...details, password })
      });

      setForm(blankEmployee);
      setEditId(null);
      setMessage(editId ? 'Employee updated.' : 'Employee account created.');
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = user => {
    setForm({
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      password: ''
    });
    setEditId(user._id);
    setMessage('');
    setError('');
  };

  // Deactivating preserves the employee ID for future shifts and requests.
  const deactivate = async user => {
    const confirmed = window.confirm(
      `Deactivate ${user.firstName} ${user.lastName}? Their account will be preserved but they cannot log in.`
    );
    if (!confirmed) return;

    setError('');
    setMessage('');
    try {
      await request(`/users/${user._id}`, { token, method: 'DELETE' });
      setMessage('Employee account deactivated.');
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="panel">
      <h2>{readOnly ? 'User directory' : 'Manage employee accounts'}</h2>

      {!readOnly && (
        <form onSubmit={save} className="form">
          <h3>{editId ? 'Edit employee' : 'Create employee'}</h3>
          <div className="form-grid">
            <label>
              First name
              <input required maxLength="80" value={form.firstName}
                onChange={event => setForm({ ...form, firstName: event.target.value })} />
            </label>
            <label>
              Last name
              <input required maxLength="80" value={form.lastName}
                onChange={event => setForm({ ...form, lastName: event.target.value })} />
            </label>
            <label>
              Username
              <input required minLength="3" maxLength="30" pattern="[a-zA-Z0-9._-]+"
                value={form.username}
                onChange={event => setForm({ ...form, username: event.target.value })} />
            </label>
            {!editId && (
              <label>
                Password
                <input type="password" required minLength="10" maxLength="128"
                  value={form.password}
                  onChange={event => setForm({ ...form, password: event.target.value })} />
              </label>
            )}
          </div>
          <div className="actions">
            <button type="submit">{editId ? 'Save changes' : 'Create employee'}</button>
            {editId && (
              <button type="button" className="secondary" onClick={() => {
                setForm(blankEmployee);
                setEditId(null);
                setError('');
              }}>Cancel</button>
            )}
          </div>
        </form>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th><th>Username</th><th>Role</th><th>Status</th>
              {!readOnly && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user._id}>
                <td>{user.firstName} {user.lastName}</td>
                <td>{user.username}</td>
                <td>{user.role}</td>
                <td>{user.isActive ? 'Active' : 'Inactive'}</td>
                {!readOnly && (
                  <td>
                    {user.role === 'employee' && user.isActive && (
                      <div className="actions">
                        <button type="button" className="secondary" onClick={() => edit(user)}>Edit</button>
                        <button type="button" className="danger" onClick={() => deactivate(user)}>Deactivate</button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {!users.length && (
              <tr><td colSpan={readOnly ? 4 : 5}>No user accounts found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function App() {
  // Keep login active for this browser tab, including page refreshes.
  const [token, setToken] = useState(() => sessionStorage.getItem('team13_token') || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [login, setLogin] = useState({ username: '', password: '' });
  const [error, setError] = useState('');

  // Verify a saved token with the backend instead of trusting browser storage.
  useEffect(() => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    request('/auth/me', { token })
      .then(data => { if (active) setUser(data.user); })
      .catch(() => {
        if (!active) return;
        sessionStorage.removeItem('team13_token');
        setToken('');
        setUser(null);
      })
      .finally(() => { if (active) setLoading(false); });

    // Ignore any old request if the user logs out before it finishes.
    return () => { active = false; };
  }, [token]);

  const signIn = async event => {
    event.preventDefault();
    setError('');
    try {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(login)
      });
      sessionStorage.setItem('team13_token', data.token);
      setUser(data.user);
      setToken(data.token);
      setLogin({ username: '', password: '' });
    } catch (err) {
      setError(err.message);
    }
  };

  const signOut = () => {
    sessionStorage.removeItem('team13_token');
    setToken('');
    setUser(null);
  };

  return (
    <main className="container">
      <header className="header">
        <div>
          <h1>Employee Scheduling Portal</h1>
          <p>Team 13 - Software Engineering</p>
        </div>
        {user && (
          <button type="button" className="secondary" onClick={signOut}>Log out</button>
        )}
      </header>

      {loading ? (
        <section className="panel"><p>Loading account...</p></section>
      ) : !user ? (
        <section className="panel login">
          <h2>Log in</h2>
          <form onSubmit={signIn} className="form">
            <label>
              Username
              <input autoComplete="username" required value={login.username}
                onChange={event => setLogin({ ...login, username: event.target.value })} />
            </label>
            <label>
              Password
              <input type="password" autoComplete="current-password" required value={login.password}
                onChange={event => setLogin({ ...login, password: event.target.value })} />
            </label>
            <button type="submit">Log in</button>
            {error && <p className="error" role="alert">{error}</p>}
          </form>
          
        </section>
      ) : (
        <>
          <section className="panel">
            <h2>Welcome, {user.firstName}</h2>
            <p>Role: {user.role}</p>
          </section>

          {/* Team features belong here, after login. Check roles here for the UI,
              and use requireAuth/requireRole on the matching Express routes. */}
          {/* UC-01: employees edit their own availability */}
          {user.role === 'employee' && (//
            <AvailabilityEditor token={token} request={request} />
          )}
          {/* UC-01: managers and administrators view all employees' availability */}
          {(user.role === 'manager' || user.role === 'administrator') && (
            <AvailabilityOverview token={token} request={request} />
          )}
          {/* UC-04: employees see their assigned shifts */}
          {user.role === 'employee' && (
            <MyShifts token={token} request={request} />
          )}
          {/* UC-02: employees submit time off and see request status */}
          {user.role === 'employee' && (
            <TimeOffRequestForm token={token} request={request} />
          )}
          {/* UC-04: managers create, edit, and remove shifts */}
          {user.role === 'manager' && (
            <ShiftManager token={token} request={request} />
          )}
          {/* UC-03: managers approve or reject pending time-off requests */}
          {user.role === 'manager' && (
            <TimeOffReview token={token} request={request} />
          )}
          {user.role === 'administrator' && (
            <Payroll token={token} request={request} />
          )}
          {(user.role === 'manager' || user.role === 'administrator') && (
            <Accounts token={token} readOnly={user.role !== 'manager'} />
          )}
        </>
      )}
    </main>
  );
}
