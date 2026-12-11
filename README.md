# Employee Scheduling Portal

Team 13 | ICSI 418Y Software Engineering

## Overview

This project is an employee scheduling portal being developed for our Software Engineering group project. The goal is to provide a central place for managers and employees to manage scheduling-related information.

The application uses React for the frontend, Node.js and Express for the backend, and MongoDB for storing accounts, availability, time-off requests, shifts, and time cards.

## Current Progress

The final version builds employee availability, time-off requests, schedule management, and payroll administration on top of the base code for the initial application setup and employee account management.

### Base Code

- Manager login and authentication
- Employee account creation, viewing, and editing
- Activating and deactivating employee accounts
- Role-based access for employees, managers, and administrators
- MongoDB integration

### Employee Availability (UC-01)

- Employees can view and update their recurring weekly availability
- Availability stays the same until the employee changes it
- Managers and administrators can view every active employee's availability
- Changes are validated and a confirmation is shown when saved

### Time-Off Requests and Approvals (UC-02 and UC-03)

- Employees can submit time-off requests, which are saved with a Pending status
- Employees can see the status of their requests (Pending, Approved, or Rejected)
- Invalid dates, past dates, and overlapping requests are rejected with an error message
- Managers can review pending requests and approve or reject them

### Schedule Management (UC-04)

- Managers can create, edit, and remove employee shifts
- Selecting an employee shows their weekly availability and their shifts
- Each shift is checked against the employee's availability, approved time off, and existing shifts before it is saved
- Employees can view their assigned shifts, with new or updated shifts marked as New

### Payroll Administration (UC-05)

- Administrator accounts can select an employee and select 14-day pay periods.
- The report retrieves scheduled shifts and approved time off from the existing database records.
- Scheduled hours are calculated separately from **actual recorded hours**, which are entered through time cards.
- Administrators can add/update a daily time card with clock in/out times and break/lunch durations. Duplicate employee/date entries update instead of double counting.
- CSV export includes the selected employee, pay period, shifts, approved time off, time cards and hour totals.
- The optional hourly rate field shows a gross pay estimate, not wages paid or an actual paycheck.
- Both payroll endpoints require an active logged in administrator, verified on the server.

## Running the Project

Install the dependencies in both the `client` and `server` folders using `npm install`.

Copy `server/.env.example` to `server/.env` and fill in the values below. Keep `.env` private; do not put credentials in GitHub. Database users and IP access must already be configured in Atlas.

### Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB Atlas connection string, e.g. `mongodb+srv://<db-user>:<db-password>@<cluster-host>/<database-name>` |
| `JWT_SECRET` | Yes | Random secret of at least 32 characters |
| `PORT` | No | Backend port (default `5000`) |
| `CLIENT_ORIGIN` | No | Frontend address (default `http://localhost:5173`) |
| `SEED_USERNAME`, `SEED_PASSWORD` | Only for seeding | Username and password (at least 10 characters) for the first manager or administrator |
| `SEED_FIRST_NAME`, `SEED_LAST_NAME` | No | Name for the seeded account |

Start the backend from the `server` folder:

```bash
npm run dev
```

Start the frontend from the `client` folder:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

On macOS, if the backend fails with `EADDRINUSE` on port 5000, turn off AirPlay Receiver in System Settings → General → AirDrop & Handoff.

### User Roles

| Role | Can do |
|---|---|
| Employee | Update weekly availability, request time off and see its status, view assigned shifts |
| Manager | Create, edit, and deactivate employee accounts; view availability; approve or reject time off; create, edit, and remove shifts |
| Administrator | View users and availability; review pay periods, record time cards, and export payroll CSV |

### Sample Data and a Core Workflow

1. From `server`, set `SEED_USERNAME` and `SEED_PASSWORD` in `.env` and run `npm run seed:manager`. Change them and run `npm run seed:admin` for an administrator. Remove the seed values from `.env` afterward. This is a local setup script, not a public registration endpoint.
2. Log in as the manager and create an employee account.
3. Log in as the employee, set availability (e.g. Monday 09:00–17:00), and request a future day off.
4. Log in as the manager, approve the request, and create a shift on Monday 09:00–13:00. A shift outside the availability or on the approved day off is blocked.
5. Log in as the employee to see the new shift and the Approved request.
6. Log in as the administrator, open Payroll administration, select the employee and pay period, save a time card, and download the CSV.

## Team

- William Taylor
- Enes Tasdibek
- Owen Davis
- Benny Wang
- Joshua Ryan
