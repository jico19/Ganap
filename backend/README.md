# Ganap backend

Official product description: **Student Club Events & Announcement Hub: Dashboard Aggregating Campus Organization Activities, Links and Venue Notices**

Express 5 API with Mongoose for MongoDB.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and set `MONGODB_URI`, `SESSION_SECRET`, and the four `SEED_*` values.
3. `npm run seed:auth`
4. `npm run dev`

The server exits on startup if `MONGODB_URI` or `SESSION_SECRET` is missing.

## Scripts

- `npm run dev`: start with nodemon for local development.
- `npm start`: start without a watcher.
- `npm run seed:auth`: create or update the demo OSAS and officer accounts from the `SEED_*` values in `.env`.
- `npm run seed:demo`: load clearly labeled placeholder organizations, events, announcements, and notices for demonstration.
- `npm run migrate:lifecycle`: convert legacy `published` organization flags to lifecycle `status` values. Run once before using Phase 3 code with existing data.
- `npm test`: run the built-in Node test files.

## Layout

- `src/app.js`: Express app, JSON parsing, CORS, session cookie, routes, and error middleware.
- `src/server.js`: database connection, HTTP listener, and graceful shutdown.
- `src/config/`: environment values and the Mongoose connection.
- `src/models/`: Mongoose schemas.
- `src/routes/`: API routers mounted under `/api`.
- `src/middleware/`: authentication guard and centralized error responses.
- `scripts/`: one-off setup scripts.

## Endpoints

- `GET /api/health`: returns API status and the current database connection state.
- `POST /api/auth/login`: accepts email and password, starts a session.
- `POST /api/auth/logout`: destroys the session.
- `GET /api/auth/me`: returns the signed-in user with `organizationId`, requires login.
- `GET /api/management`: role-specific management screen with organization context, requires login.
- `GET /api/public/organizations`: lists published organization profiles.
- `GET /api/public/organizations/:id`: returns a published profile, or `404`.
- `GET /api/public/dashboard`: lists published, eligible events, announcements, notices, and organizations. Accepts `q`, `organizationId`, `category`, `startFrom`, and `startTo`.
- `GET /api/public/events/:id`, `/announcements/:id`, `/notices/:id`: returns a published, eligible detail, or `404`.
- `GET /api/organizations`: lists organization names and lifecycle status, OSAS only.
- `POST /api/organizations`: creates an organization name with `draft` status, OSAS only.
- `PATCH /api/organizations/:id/profile`: saves description and labeled links; pending records are read-only for officers, and editing a published record returns it to `pending`.
- `PATCH /api/organizations/:id/status`: changes lifecycle status with role-based transition checks.
- `PATCH /api/organizations/:id`: updates an organization name, OSAS only.
- `GET /api/content/events`, `/announcements`, `/notices`: lists records in scope for the signed-in user.
- `POST /api/content/events`, `/announcements`, `/notices`: creates a draft record with client/server validation.
- `PATCH /api/content/:type/:id`: edits a record; edits to published events/announcements return them to `pending`.
- `PATCH /api/content/:type/:id/status`: applies role-based lifecycle transitions; notices allow OSAS direct publish.
- `PATCH /api/content/events/:id/cancelled`: marks an event cancelled or not cancelled.
- `GET /api/users`: lists officer accounts and assignments, OSAS only.
- `PATCH /api/users/:id`: updates an officer's `organizationId` or `active` status, OSAS only.

To add an endpoint, create a router in `src/routes/` and mount it in `src/routes/index.js`. Express 5 forwards rejected async handlers to `src/middleware/errors.js` automatically.

## Authentication

Sessions use the `ganap.sid` cookie with httpOnly, SameSite=Lax, Secure in production, and an eight-hour lifetime. Session documents are stored in the `sessions` collection of the configured database through connect-mongo. Passwords are hashed with Node's scrypt. The seed script only writes accounts from environment variables, so no credentials are committed.

## DNS

`DNS_SERVERS` overrides the DNS servers used by Node. It is only needed when an Atlas `mongodb+srv://` URI fails with `querySrv ECONNREFUSED` because the local resolver refuses SRV lookups. Remove it if your normal resolver works.

## CORS

`CLIENT_ORIGIN` sets the allowed origin. When it is unset, the API reflects the request origin. Cookie requests are sent with credentials. The Vite frontend runs on `http://localhost:5173` by default and proxies `/api` to this server.

## Documentation

- `../AGENTS.md`: project overview and working agreement.
- `../Week  1 - Scope & Requirements.md`: original scope baseline.
- `../docs/decision-log.md`: decisions that amend the baseline.
- `../docs/features.md`: functional requirements.
- `../docs/rules.md`: business rules.
- `../docs/implementation-order.md`: phased implementation plan.
- `../frontend/README.md`: frontend setup and scripts.
