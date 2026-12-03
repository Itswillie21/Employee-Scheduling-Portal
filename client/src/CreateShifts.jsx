
import { useEffect, useState } from 'react';
import './style.css';

function CreateShifts() {
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [position, setPosition] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');

  const token = localStorage.getItem('token');

  useEffect(() => {
   async function loadEmployees() {
  if (localStorage.getItem('demoMode') === 'true') {
    setEmployees([
      {
        _id: 'demo-employee-1',
        firstName: 'Alex',
        lastName: 'Employee',
        role: 'employee',
        isActive: true
      }
    ]);
    return;
  }

  try {
        const response = await fetch('http://localhost:5000/api/users', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (response.ok) {
          const employeeList = data.users.filter(
            (user) => user.role === 'employee' && user.isActive
          );

          setEmployees(employeeList);
        } else {
          setMessage(data.message || 'Could not load employees.');
        }
      } catch (error) {
        setMessage('Unable to connect to the server.');
      }
    }

    loadEmployees();
  }, [token]);

  async function handleCreateShift(event) {
    event.preventDefault();
    setMessage('');
    if (localStorage.getItem('demoMode') === 'true') {
  setMessage('Demo: Shift created successfully.');
  return;
}

    try {
      const response = await fetch('http://localhost:5000/api/shifts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          employee,
          date,
          startTime,
          endTime,
          position,
          notes
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Could not create shift.');
        return;
      }

      setMessage('Shift created successfully.');

      setEmployee('');
      setDate('');
      setStartTime('');
      setEndTime('');
      setPosition('');
      setNotes('');
    } catch (error) {
      setMessage('Unable to connect to the server.');
    }
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Create Employee Shift</h1>
          <p>Assign a shift to an employee.</p>
        </div>

        <button
          className="logout-button"
          onClick={() => window.location.href = '/manager'}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="dashboard-content">
        <div className="form-card">
          <h2>Shift Details</h2>

          <form onSubmit={handleCreateShift}>
            <label htmlFor="employee">Employee</label>
            <select
              id="employee"
              value={employee}
              onChange={(event) => setEmployee(event.target.value)}
              required
            >
              <option value="">Select an employee</option>

              {employees.map((person) => (
                <option key={person._id} value={person._id}>
                  {person.firstName} {person.lastName}
                </option>
              ))}
            </select>

            <label htmlFor="shift-date">Date</label>
            <input
              id="shift-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />

            <label htmlFor="start-time">Start Time</label>
            <input
              id="start-time"
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              required
            />

            <label htmlFor="end-time">End Time</label>
            <input
              id="end-time"
              type="time"
              value={endTime}
              onChange={(event) => setEndTime(event.target.value)}
              required
            />

            <label htmlFor="position">Position</label>
            <input
              id="position"
              type="text"
              value={position}
              onChange={(event) => setPosition(event.target.value)}
              placeholder="Example: Cashier"
              required
            />

            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional shift notes"
            />

            <button type="submit">Create Shift</button>
          </form>

          {message && <p className="form-message">{message}</p>}
        </div>
      </main>
    </div>
  );
}

export default CreateShifts;
