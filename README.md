## Current Progress

Milestone 4 builds employee availability (UC-01) on top of the base code for the initial application setup and employee account management.

### Base Code

- Manager login and authentication
- Employee account creation, viewing, and editing
- Activating and deactivating employee accounts
- Role-based access for managers and employees
- MongoDB integration

### Employee Availability (UC-01)

- Employees can view and update their recurring weekly availability
- Availability stays the same until the employee changes it
- Managers and administrators can view every active employee's availability
- Changes are validated and a confirmation is shown when saved

Each availability record is one weekly time block:

| Field | Description |
|---|---|
| `employee` | The user's `_id` |
| `dayOfWeek` | 0 = Sunday ... 6 = Saturday |
| `startTime` | Start time, `"HH:MM"` |
| `endTime` | End time, `"HH:MM"` |

Scheduling and time-off management are planned for later development.