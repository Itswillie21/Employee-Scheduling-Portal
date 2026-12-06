# Employee Scheduling Portal

Team 13 | ICSI 418Y Software Engineering

## Overview

This project is an employee scheduling portal being developed for our Software Engineering group project. The goal is to provide a central place for managers and employees to manage scheduling-related information.

The application uses React for the frontend, Node.js and Express for the backend, and MongoDB for storing accounts, availability, time-off requests, and shifts.

## Current Progress

Milestone 4 builds employee availability, time-off requests, and schedule management on top of the base code for the initial application setup and employee account management.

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
- CSV export includes the selected employee, pay period, shifts, approved time off, time cards and hour totals
- The optional hourly rate field shows an gross pay estimate, not wages paid or an actual paycheck.
- Both payroll endpoints require an active logged in administrator, verified on the server.


## Running the Project

Install the dependencies in both the `client` and `server` folders using `npm install`.

Copy `server/.env.example` to `server/.env` and enter the database connection string and a JWT secret of at least 32 characters. Keep `.env` private; do not put credentials in GitHub. Database users and IP access must already be configured in Atlas.

Start the backend from the `server` folder:

```bash
npm run dev
```

Start the frontend from the `client` folder:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

Create a manager account (one-time setup) using `npm run seed:manager` from `server` (requires the configured seed credentials in `.env` as used by `server/scripts/seedAccount.js`). An administrator can be created by running `npm run seed:admin`, with `SEED_USERNAME`, `SEED_PASSWORD`, and optional `SEED_FIRST_NAME` / `SEED_LAST_NAME` in `.env`. Check `seedAccount.js` for the exact expected values. This is a local setup script, not a public registration endpoint.



## Team

- William Taylor
- Enes Tasdibek
- Owen Davis
- Benny Wang
- Joshua Ryan