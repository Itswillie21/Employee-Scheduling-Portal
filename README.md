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

Administrative review (UC-05) is planned for later development.

## Running the Project

Install the dependencies in both the `client` and `server` folders using `npm install`.

Create a `.env` file inside `server` using `.env.example` as a reference. A MongoDB connection string and JWT secret are required.

Start the backend from the `server` folder:

```bash
npm run dev
```

Start the frontend from the `client` folder:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

The first manager account can be created using the seeding script provided in the server.

On macOS, if the backend fails with `EADDRINUSE` on port 5000, turn off AirPlay Receiver in System Settings → General → AirDrop & Handoff.

## Team

- William Taylor
- Enes Tasdibek
- Owen Davis
- Benny Wang
- Joshua Ryan