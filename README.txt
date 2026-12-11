================================================================================
GANAP — STUDENT CLUB EVENTS & ANNOUNCEMENT HUB
Dashboard Aggregating Campus Organization Activities, Links and Venue Notices
================================================================================

Project Team : Group 6 (BSIT-4B) — Coedy De la Cruz, Maricel Maribojoc,
               Jerwin Nico Quijano
Campus Unit  : Office of Student Affairs & Services (OSAS)
Submission   : Week 4 — Local Handoff & Final Closure (Group6_Week4_Final)
Tech Stack   : React + Vite (frontend/) | Node.js + Express + Mongoose (backend/)
               MongoDB (local or Atlas)


--------------------------------------------------------------------------------
PREREQUISITES
--------------------------------------------------------------------------------
- Node.js (v18+ recommended) and npm
- MongoDB running locally (mongodb://127.0.0.1:27017/ganap) OR a MongoDB Atlas URI


--------------------------------------------------------------------------------
HOW TO RUN ON LOCALHOST (5 STEPS)
--------------------------------------------------------------------------------

1. Start MongoDB
   Make sure your local MongoDB service is running (default port 27017),
   or have your MongoDB Atlas connection string ready.

2. Configure Backend Environment Variables
   Inside the `backend/` folder, copy `.env.example` to `.env` and fill in:
     PORT=5000
     NODE_ENV=development
     MONGODB_URI=mongodb://127.0.0.1:27017/ganap
     CLIENT_ORIGIN=http://localhost:5173
     SESSION_SECRET=<any-long-random-secret-string>
     SEED_ADMIN_EMAIL=<osas-admin-email>
     SEED_ADMIN_PASSWORD=<osas-admin-password>
     SEED_OFFICER_EMAIL=<club-officer-email>
     SEED_OFFICER_PASSWORD=<club-officer-password>

3. Install Dependencies & Seed the Database
   Open a terminal in the project root and run:

     cd backend
     npm install
     npm run seed:auth
     npm run seed:demo

   Then install frontend dependencies:

     cd ../frontend
     npm install

   Notes:
   - `npm run seed:auth` creates/updates the OSAS Admin and Club Officer accounts
     using the `SEED_*` values in `backend/.env`.
   - `npm run seed:demo` populates sample campus organizations, events,
     announcements, and venue notices for immediate testing.

4. Start the Backend API Server (Terminal 1)
     cd backend
     npm run dev
     (or `npm start` to run without nodemon)

   The API will run at: http://localhost:5000
   Health check:        http://localhost:5000/api/health

5. Start the Frontend Web App (Terminal 2)
     cd frontend
     npm run dev

   Open your browser to: http://localhost:5173
   (Vite automatically proxies `/api` requests to http://localhost:5000.)


--------------------------------------------------------------------------------
HOW TO STOP THE APPLICATION
--------------------------------------------------------------------------------
Press Ctrl + C in both the frontend and backend terminals.


--------------------------------------------------------------------------------
ACCESSING ROLES IN THE APP
--------------------------------------------------------------------------------
- Public Student View : Open http://localhost:5173 (no login required)
- Club Officer / OSAS : Sign in using the emails and passwords configured in
                        `backend/.env` and seeded via `npm run seed:auth`.


--------------------------------------------------------------------------------
PROJECT STRUCTURE
--------------------------------------------------------------------------------
frontend/   React 19 + Vite client (public dashboard, officer & OSAS screens)
backend/    Express 5 REST API, Mongoose models, auth sessions, & seed scripts
docs/       Scope, features, business rules, decision log, & implementation plan
README.txt  Localhost setup and handoff guide (this file)


--------------------------------------------------------------------------------
USEFUL COMMANDS
--------------------------------------------------------------------------------
Backend (`cd backend`):
  npm run dev               Start API server with auto-reload (nodemon)
  npm start                 Start API server normally
  npm run seed:auth         Seed OSAS Admin & Club Officer accounts from .env
  npm run seed:demo         Seed sample organizations, events, & notices
  npm run migrate:lifecycle Migrate legacy org published flags (if needed)
  npm test                  Run backend tests

Frontend (`cd frontend`):
  npm run dev               Start local Vite dev server (http://localhost:5173)
  npm run build             Create production build in frontend/dist/
  npm run preview           Preview the production build locally
  npm run lint              Run Oxlint code checks


--------------------------------------------------------------------------------
TROUBLESHOOTING
--------------------------------------------------------------------------------
- Server exits immediately on startup:
  Check that `backend/.env` exists and both `MONGODB_URI` and `SESSION_SECRET`
  are set.
- MongoDB Atlas SRV error (`querySrv ECONNREFUSED`):
  Uncomment `DNS_SERVERS=8.8.8.8,8.8.4.4` in `backend/.env` and restart.
- Login session not persisting:
  Ensure the frontend is accessed at http://localhost:5173 and `CLIENT_ORIGIN`
  in `backend/.env` matches `http://localhost:5173`.
