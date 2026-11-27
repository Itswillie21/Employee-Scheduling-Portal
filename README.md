# Employee Scheduling Portal

Team 13 | ICSI 418Y Software Engineering

## Overview

This project is an employee scheduling portal being developed for our Software Engineering group project. The goal is to provide a central place for managers and employees to manage scheduling-related information.

The application uses React for the frontend, Node.js and Express for the backend, and MongoDB for storing account information.

## Current Progress

Milestone 4 includes the initial application setup and employee account management.

- Manager login and authentication
- Employee account creation
- Viewing employee accounts
- Editing employee information
- Activating and deactivating employee accounts
- Role-based access for managers and employees
- MongoDB integration

Scheduling, employee availability, and time-off management are planned for later development.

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

## Team

- William Taylor
- Enes Tasdibek
- Owen Davis
- Benny Wang
- Joshua Ryan
