# Employee Scheduling Portal

Team 13 - ICSI 418Y Software Engineering

Shared starting application for the Employee Scheduling Portal. This part covers login, user accounts, and role permissions. Employee availability, time off requests, scheduling, and administrative review are separate team features that still need to be added.

## Stack

React and Vite (client), Node.js and Express (server), MongoDB Atlas and Mongoose (database).

## Set up MongoDB Atlas

1. Create an Atlas project and a free cluster for the team.
2. In **Database Access**, create a database user with **readWrite** permission for the `employee_scheduling` database.
3. In **Network Access**, allow your current IP address. Each teammate must add their own IP when connecting from a different network.
4. Choose **Connect > Drivers > Node.js**. Copy the connection string. Use `/employee_scheduling` as the database name, before any `?` options. Replace the username and password placeholders with your database credentials.
5. Keep the full connection string private. Do not put passwords or `.env` in GitHub or the Discord chat.

Database passwords containing special characters may need URL encoding. An alphanumeric password avoids that common connection issue.

## Run the application

Node.js and npm are required. Open the extracted folder in VS Code. The two commands below are run from the project root in **Command Prompt terminals**.

1. In `server`, create a file named `.env` by copying `.env.example`. Update:

```env
MONGO_URI=your_real_mongodb_connection_string
JWT_SECRET=your_own_random_secret_at_least_32_characters_long
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
SEED_USERNAME=teammanager
SEED_PASSWORD=your_private_password_at_least_10_characters
SEED_FIRST_NAME=Team
SEED_LAST_NAME=Manager
```

2. Open **Terminal 1** at the project root:

```cmd
cd server
npm install
npm run seed:manager
npm run dev
```

You should see `Created manager account: teammanager` when the seed succeeds. Afterward, remove the `SEED_USERNAME`, `SEED_PASSWORD`, `SEED_FIRST_NAME`, and `SEED_LAST_NAME` lines from your **local** `.env`. You only seed the first manager once. The backend should then show `MongoDB connected` and `Server running on port 5000`. Leave this terminal running.

3. Open **Terminal 2** at the project root:

```cmd
cd client
npm install
npm run dev
```

Open `http://localhost:5173/` in your browser. Log in with the manager username and password you just created.

4. As manager, create an employee, log out, and log back in as that employee. The employee can view their account but cannot access Manage employee accounts. To verify the backend connection, open `http://localhost:5000/api/health`. It should display `"status":"ok"` and `"database":"connected"`.

To create an optional administrator account later, temporarily put new seed credentials in `.env` and run `npm run seed:admin` from `server`. Use a different username from the manager account.

## Account rules

- `employee`: login and personal dashboard. Other feature pages will be added by teammates.
- `manager`: list users, create employees, edit their name/username, and deactivate employee accounts.
- `administrator`: view the user directory. Other administrative features will be added separately.

Manager accounts create employees; there is no public signup page. Passwords are stored as bcrypt hashes, not plain text. The server validates login tokens and roles on protected API routes. Hiding a page in React **does not** replace backend permission checks.

Deactivating an account prevents login but keeps its ID and records available for future references. Only managers can deactivate employees, not other managers or administrators.

## Shared User model

Use `server/models/User.js` for every feature that needs employee accounts. The MongoDB collection is `users`.

| Field | Type | Meaning |
| --- | --- | --- |
| `_id` | ObjectId | Unique user reference for shifts and requests |
| `firstName`, `lastName` | String | User's name |
| `username` | String | Unique login name; lowercase |
| `passwordHash` | String | Hashed password; never sent to the browser |
| `role` | String | `employee`, `manager`, `administrator` |
| `isActive` | Boolean | Whether the account can be used |
| `createdAt`, `updatedAt` | Date | Created/updated times |

Other models should store a reference such as `userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }`. **Do not create separate employee user collections** or copy names into shift/availability records.

## API routes

The React app calls `/api/...` and Vite sends those requests to Express on port 5000. Protected requests need an `Authorization: Bearer <token>` header, which the frontend request helper attaches after login.

| Method | Route | Who can use it | Result |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | Anyone with valid credentials | `{token, user}` |
| GET | `/api/auth/me` | Logged-in user | `{user}` |
| GET | `/api/users` | Manager, administrator | `{users}` |
| GET | `/api/users/:id` | Manager, administrator | `{user}` |
| POST | `/api/users` | Manager | Create an employee |
| PATCH | `/api/users/:id` | Manager | Edit employee name or username |
| DELETE | `/api/users/:id` | Manager | Deactivate employee |
| GET | `/api/health` | Anyone | Backend/DB health |

Employee creation expects `{ "firstName": "...", "lastName": "...", "username": "...", "password": "..." }`. Passwords must be 10–128 characters; usernames are 3–30 characters using letters, numbers, dots, dashes, or underscores.

`requireAuth` and `requireRole` are in `server/middleware/auth.js`. Other team features should use those functions on any routes that need a login or a certain role. Add new routes in their own file under `server/routes/`, then register them in `server/server.js` **above the error handler**. `client/src/App.jsx` marks where new signed-in React pages can be added.

## Working together

- Each teammate clones the same repository and creates their own **local** `server/.env`. Share Atlas project access through the team, but do not post full database connection strings or passwords in Discord.
- Reuse the existing User model and ID field (`_id`). Agree on fields for `Availability`, `TimeOffRequest`, and `Shift` before writing dependent code.
- Use your own Git branch for each feature, then coordinate merges. Keep `node_modules`, `.env`, and build files out of GitHub.
- Test roles and account IDs with another team member's feature, not just in isolation.

This starter does not by itself complete the Milestone 4 requirement for 60% of planned MVP user stories. The full team must integrate and demonstrate the remaining features against the Milestone 2 acceptance criteria.
