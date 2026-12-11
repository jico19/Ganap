# Ganap frontend

Official product description: **Student Club Events & Announcement Hub: Dashboard Aggregating Campus Organization Activities, Links and Venue Notices**

React + Vite prototype for the public dashboard and management screens.

## Requirements

- Node.js with npm
- Backend API running on `http://localhost:5000` for authenticated screens

## Setup

```bash
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` by default and proxies `/api` to the backend at `http://localhost:5000`.

## Scripts

- `npm run dev`: start the Vite dev server with HMR.
- `npm run build`: create a production build in `dist/`.
- `npm run preview`: preview the production build locally.
- `npm run lint`: run Oxlint.

## Documentation

- `../AGENTS.md`: project overview and working agreement.
- `../Week  1 - Scope & Requirements.md`: original scope baseline.
- `../docs/decision-log.md`: decisions that amend the baseline.
- `../docs/features.md`: functional requirements.
- `../docs/rules.md`: business rules.
- `../docs/implementation-order.md`: phased implementation plan.
- `../backend/README.md`: API setup and environment variables.
