# NestKeeper 🏠

Rent and student manager for PG & hostel owners (React + Express + MongoDB).

## Features
- Owner register / login
- Add, edit, delete students: name, mobile, age, joining date, AC / Non-AC, 1-6 seater, room number, monthly rent
- **OTP verification** of the student's mobile number when added (resend supported)
- **Automatic rent reminders by SMS**: first reminder on the due date (1 month after joining), then every 2 days until the owner clicks **Mark paid**
- Mark paid moves the next due date by one month, stops reminders and records the payment
- Student cards (name, mobile, room visible; click to see everything else)
- Messages page (log of every SMS) and a "Send reminder" button
- Dashboard (pending rent, collected this month, due in 7 days) and payment history

## Run it
Start MongoDB, then in two terminals:

```
cd backend
npm install
npm run dev        # http://localhost:3000

cd frontend
npm install
npm run dev        # http://localhost:5173
```

Edit `backend/.env` first (set a long random `JWT_SECRET`).

## SMS
`SMS_PROVIDER=console` prints OTPs and reminders in the backend terminal, so you can test for free.
For real SMS set `SMS_PROVIDER=twilio` and fill `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM`.
Indian numbers (10 digits starting 6-9) are saved as `+91XXXXXXXXXX`. For India you may prefer an Indian
provider (DLT registration is required for commercial SMS there); only `backend/services/sms.js` needs changing.

## Reminder rules (backend/.env)
- `REMIND_EVERY_DAYS=2` repeat gap
- `REMIND_BEFORE_DAYS=0` set to 2 to start reminding 2 days before the due date
- `SCHEDULER_INTERVAL_MINUTES=60` how often the server checks
Only verified, active students get reminders. The server must be running for reminders to go out.

## API (all except auth need `Authorization: Bearer <token>`)
- POST `/api/auth/register`, `/api/auth/login`, GET `/api/auth/me`
- GET/POST `/api/students`, PUT/DELETE `/api/students/:id`
- POST `/api/students/:id/verify-otp`, `/resend-otp`, `/pay`
- GET `/api/payments`, `/api/dashboard`
