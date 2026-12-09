# TruckLink backend

The backend validates the shared access code used by the frontend. It can run as
a local HTTP server or as Vercel serverless functions.

## Local development

From the repository root, `npm run dev` starts the frontend on port 3000 and
the backend on port 4000. The backend uses `1234` as a development-only default.
Set `LOGIN_CODE` to override it.

Run backend tests with:

```bash
npm --prefix backend test
```

## Deployment

Configure these environment variables in the backend deployment:

- `LOGIN_CODE`: required in production; use a private value.
- `FRONTEND_ORIGIN`: exact public frontend origin, such as
  `https://your-site.example`. The default is the current TruckLink frontend
  deployment.
- `PORT`: optional local server port; defaults to `4000`.

The frontend must also have `ADMIN_SESSION_SECRET` set to a private value of at
least 32 characters and `BACKEND_API_URL` set to this backend's origin if it
differs from the configured default.

The access-code login is shared by all admins and is not a substitute for
individual accounts, role-based access, or persistent rate limiting.
