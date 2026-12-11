# Doctor Appointment Booking

Responsive React + JavaScript frontend and Express + JavaScript API. MongoDB
with Mongoose stores doctor profiles, accounts, and appointments. The frontend
uses Axios for API requests and React Router for navigation. Passwords are
hashed with bcrypt before storage, and JWTs protect authenticated API routes.

## Requirements

- Node.js 20.19+
- npm 10+

## Local setup

1. Copy `.env.example` to `.env`, set a private `JWT_SECRET`, and set
   `MONGODB_URI` (or `MONGO_URI`) to your MongoDB connection string. Configure the MSG91
   `AUTHKEY`, `WIDGET_ID`, and `TOKEN_AUTH` in the server `.env`. Keep `.env`
   private and never commit credentials.
2. Install and start the API:

   ```sh
   npm --prefix services/api install
   npm --prefix services/api run dev
   ```

   The API listens on `http://localhost:4000`. It exposes `GET /api/health`.
3. In a second terminal, install and start the frontend:

   ```sh
   npm --prefix services/web install
   npm --prefix services/web run dev
   ```

   Open the URL printed by Vite (normally `http://localhost:5173`).

At startup, the API connects to MongoDB, creates the required indexes, and
upserts the sample doctor fixtures into the `doctors` collection. Accounts are
stored in `users`; appointments are stored in `appointments`; per-date doctor
schedules are stored in `doctor_availability`. Without
`MONGODB_URI`, local development uses temporary in-memory data. Production
startup requires `MONGODB_URI`.
Existing PostgreSQL records are not automatically migrated to MongoDB.

## Tests and build

```sh
npm --prefix services/api test
npm --prefix services/web run build
```

The backend tests cover signup/login/logout, protected routes and appointment
ownership, input validation, and preventing two active bookings for the same
doctor/date/time. Tests use the in-memory store.

## API

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/dev/msg91/send` | Local test mode | Send a test OTP (requires `MSG91_TEST_MODE=true`) |
| POST | `/api/dev/msg91/verify` | Local test mode | Verify a test OTP without creating an account |
| POST | `/api/auth/signup/start` | Public | Start signup and send OTP |
| POST | `/api/auth/login/start` | Public | Validate password and send OTP |
| POST | `/api/auth/otp/verify` | Public | Verify OTP and receive bearer token |
| POST | `/api/auth/otp/resend` | Public | Resend an OTP within its challenge |
| POST | `/api/auth/logout` | Authenticated | Revoke current in-memory session |
| GET | `/api/auth/me` | Authenticated | Current account |
| GET | `/api/doctors` | Public | Browse; optional `?specialty=` and `?search=` |
| GET | `/api/doctors/:id` | Public | Doctor profile |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | Public | Available booking slots |
| GET | `/api/appointments` | Authenticated | Current user's appointments |
| POST | `/api/appointments` | Authenticated | Book `{ doctorId, date, time }` |
| DELETE | `/api/appointments/:id` | Authenticated | Cancel own appointment |
| GET | `/api/dashboard/doctor/availability?date=YYYY-MM-DD` | Doctor | Read own schedule |
| POST | `/api/dashboard/doctor/availability` | Doctor | Set own date status and breaks |
| GET | `/api/dashboard/receptionist/availability?date=YYYY-MM-DD` | Receptionist | View all doctors' schedules and open slot counts |

## Hospital role accounts

The frontend provides separate interfaces at:

- `/role-select`
- `/login/patient`, `/signup/patient`
- `/login/doctor`, `/signup/doctor`
- `/login/receptionist`, `/signup/receptionist`

Signup and every login require a phone OTP for patient, doctor, and receptionist roles. OTP challenges
expire after five minutes, and successful verification is required before the API issues a JWT. New
accounts are created only after the signup OTP is verified. For existing accounts without a stored phone
number, users enter one at login and it is saved after successful OTP verification.

Doctor signup names must match a doctor directory profile (case-insensitive; an optional `Dr.` prefix is
ignored), and each profile can be linked to one doctor account. Doctors can set a date as available or on
leave and add non-overlapping half-hour breaks between 09:00 and 16:00 for dates from today through the
next 60 days. Saving leave or breaks is rejected if it conflicts with a confirmed appointment. Patients
see leave and break information while booking, and only open appointment slots can be booked.
Receptionists can view each doctor's leave, breaks, and remaining slot count; they cannot edit schedules.

The MSG91 OTP Widget must be configured to match the five-minute challenge lifetime. This app uses
the standard `sendOtp` endpoint, so Mobile Integration is not required. Ordinary SMS OTP does not
require Invisible OTP or Cache Validation. The `AUTHKEY`, `WIDGET_ID`, and `TOKEN_AUTH` values are
read only by the API; they are never sent to the browser. Restart the API after changing `.env`.
If signup returns MSG91 error code `408` (`IPBlocked`), check the widget's IP/security restrictions
and allowlist the API server's public IP if required. If those settings are already off, contact MSG91
support with the code and request time; a localhost API still sends requests from your network's
public IP.

For an isolated manual check, set `MSG91_TEST_MODE=true` in the API `.env`, restart the API, and
open `http://localhost:5173/msg91-test.html`. Enter a phone number to send a real test SMS, then
enter its OTP to verify the complete MSG91 flow without creating an account. This page is disabled
unless test mode is explicitly enabled, the API is not in production, and requests come from the
local machine. It allows one OTP request per minute. Set `MSG91_TEST_MODE=false` after testing.

Role-protected API routes are:

| Method | Path | Required role |
|---|---|---|
| GET | `/api/dashboard/doctor` | `doctor` |
| GET/POST | `/api/dashboard/doctor/availability` | `doctor` |
| GET | `/api/dashboard/receptionist` | `receptionist` |
| GET | `/api/dashboard/receptionist/availability` | `receptionist` |
| GET/POST/DELETE | `/api/appointments*` | `patient` |

MongoDB stores doctor profiles, user accounts, appointments, and doctor
schedules. Doctor fixtures are upserted at startup, so changes to fixture data
update the seeded profiles. Production startup requires both `JWT_SECRET` and
`MONGODB_URI`.
Active bearer tokens are held in memory and are invalidated when the API
process restarts.
