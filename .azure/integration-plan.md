# Integration hand-off checklist

## Services
- Essential: API `services/api` — `npm --prefix services/api run dev`, port `4000`, health `GET /api/health`.
- Essential: web `services/web` — `npm --prefix services/web run dev`, build `npm --prefix services/web run build`; Vite proxies `/api` to port 4000.
- API seam: `services/web/src/api.js`; no mock client or mock datasets are present.
- Backend models: `services/api/src/models.js`.

## API route inventory
- `GET /api/health` — public health check
- `POST /api/auth/signup/start`, `POST /api/auth/login/start` — start authentication and send OTP
- `POST /api/auth/otp/verify`, `POST /api/auth/otp/resend` — verify or resend OTP
- `POST /api/auth/logout`, `GET /api/auth/me` — authenticated session actions
- `GET /api/doctors`, `GET /api/doctors/:id`, `GET /api/doctors/:id/slots?date=YYYY-MM-DD` — directory/profile/availability
- `GET /api/appointments`, `POST /api/appointments`, `DELETE /api/appointments/:id` — authenticated appointment actions

## Database
- MongoDB persistence uses Mongoose and the `MONGODB_URI` setting in `.env`.
- Doctor fixtures are upserted into MongoDB at startup; users and appointments are stored in their own collections.
- Existing PostgreSQL data is not automatically migrated.
