# ApplyTrack

**Your Intelligent Job Search Companion.**

ApplyTrack helps job seekers organize, track and analyze their job applications. This repository contains **Phase 1**: a secure, responsive application-tracking MVP with a properly structured backend and database. Gmail integration, AI features, email automation and payments are intentionally **not** part of this phase; the architecture leaves clean seams for them (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

## Features

- **Authentication** – register, login, logout, persistent session via an HTTP-only cookie, protected routes, login/register rate limiting.
- **Dashboard** – totals and per-status counts, status distribution chart, 30-day activity chart, recent applications, recent activity, quick add. All numbers come from the database; empty states when you have no data.
- **Applications** – table (desktop) / card (mobile) view, search, status filters, sorting, pagination, add / edit / delete (with confirmation). Filters live in the URL, so they survive refresh and can be bookmarked.
- **Application details** – all fields, job URL, notes, job description and an activity timeline built from real events.
- **Pipeline (Kanban)** – Applied → Under Review → Assessment → Interview → Offer → Rejected. Drag-and-drop **or** a "Move to…" menu (works on touch). Every move is validated, confirmed, saved to the backend and logged.
- **Settings** – profile, account information, logout, and a clearly marked *coming soon* Gmail card (nothing is connected).

## Technology stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, JavaScript, Tailwind CSS v4, React Router, Axios, TanStack Query, Lucide, Recharts |
| Backend | Node.js (ESM), Express 5, MongoDB + Mongoose, JWT (HTTP-only cookie), bcrypt, Zod, Helmet, CORS, express-rate-limit |
| Tooling | npm workspaces, Git, `node:test` + Supertest + mongodb-memory-server (API), Vitest + Testing Library (UI) |

## Folder structure

```
ApplyTrack/
├── client/                 React app (Vite)
│   └── src/
│       ├── components/{common,dashboard,applications,layout}/
│       ├── context/        AuthContext, ToastContext
│       ├── hooks/          TanStack Query hooks
│       ├── layouts/        AppLayout, AuthLayout
│       ├── pages/          Login, Register, Dashboard, Applications, ApplicationDetails, Pipeline, Settings
│       ├── services/       Axios instance + API modules
│       ├── utils/          constants, formatting, status rules
│       └── test/           UI smoke tests + fake API
├── server/
│   ├── src/
│   │   ├── config/         env validation, DB connection
│   │   ├── controllers/    thin HTTP handlers
│   │   ├── services/       business logic (auth, applications, dashboard, tokens)
│   │   ├── models/         User, Application, ApplicationEvent
│   │   ├── validators/     Zod schemas
│   │   ├── middleware/     auth, validate, csrf, rate limit, error handler
│   │   ├── routes/         route modules
│   │   ├── utils/          rules, helpers
│   │   ├── app.js          Express app (no listen) – used by tests
│   │   └── server.js       connects to MongoDB and listens
│   ├── tests/{unit,integration}/
│   └── .env.example
├── docs/                   ARCHITECTURE.md, MONGODB_ATLAS.md, TESTING.md
├── package.json            npm workspaces + root scripts
└── README.md
```

## Prerequisites

- Node.js **20+** and npm 10+
- A MongoDB database (MongoDB Atlas free tier is fine – see [docs/MONGODB_ATLAS.md](docs/MONGODB_ATLAS.md))
- Git

## Installation

```bash
git clone <your-repo-url> ApplyTrack
cd ApplyTrack
npm install          # installs client + server (workspaces)
```

## Environment setup

```bash
cp server/.env.example server/.env
```

Then edit `server/.env`:

| Variable | Required | Description |
|---|---|---|
| `PORT` | no (5000) | API port |
| `NODE_ENV` | no (development) | `development` / `production` / `test` |
| `MONGO_URI` | **yes** | Atlas connection string |
| `CLIENT_URL` | no | Allowed browser origin(s), comma-separated, no trailing slash. Default `http://localhost:5173` |
| `JWT_SECRET` | **yes** | ≥ 32 random chars. Generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `SESSION_DAYS` | no (7) | Session/cookie lifetime |
| `COOKIE_SAMESITE` | no (lax) | `lax`/`strict`/`none`. Use `none` only when client and API are on different *sites* (requires HTTPS) |
| `AUTH_RATE_LIMIT_MAX` | no (20) | Login/register attempts per IP per 15 min |

The server refuses to start with a clear message if required values are missing or weak. **Never commit `.env`** (it is git-ignored). The client needs no env vars in development; see `client/.env.example` for the optional ones.

## Database configuration

1. Create an Atlas cluster, database user, and allow your IP – step-by-step in [docs/MONGODB_ATLAS.md](docs/MONGODB_ATLAS.md).
2. Put the connection string (with your database name, e.g. `/applytrack`) in `MONGO_URI`.
3. Collections and indexes are created automatically on first run.

## Running

```bash
npm run dev            # API on :5000 and client on :5173 together
# or separately
npm run dev:server
npm run dev:client
```

Open **http://localhost:5173**. In development Vite proxies `/api` to the server, so the auth cookie is same-origin.

Production-style:

```bash
npm run build          # builds client/dist
NODE_ENV=production npm start   # API only; serve client/dist from any static host / reverse proxy
```

Deploy notes: serve the client and API under the same site (e.g. `app.example.com` + `api.example.com`, or one domain with `/api` proxied). If they are on different sites set `COOKIE_SAMESITE=none`, serve both over HTTPS, set `CLIENT_URL` to the client origin, and set `VITE_API_URL` at client build time.

## API documentation

Base path `/api`. JSON in, JSON out. Auth is via the HTTP-only `applytrack_token` cookie.
**All non-GET requests must send `X-Requested-With: XMLHttpRequest`** (the bundled Axios client does this) – a CSRF guard.

Responses:

```jsonc
{ "success": true,  "data": { ... }, "pagination": { ... } }               // pagination only on lists
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [{ "field": "email", "message": "…" }] } }
```

### Authentication

| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /auth/register` | `{ name, email, password }` (password 8–72 chars, a letter and a number) | `201` `{ user }` + cookie | `400` validation, `409` email taken, `429` |
| `POST /auth/login` | `{ email, password }` | `200` `{ user }` + cookie | `400`, `401` invalid credentials, `429` |
| `POST /auth/logout` | – | `200`, cookie cleared | – |
| `GET /auth/me` | – | `200` `{ user }` | `401` |

### Applications (all require auth; every query is scoped to the signed-in user)

| Method & path | Notes |
|---|---|
| `GET /applications` | Query: `page` (1), `limit` (10, max 200), `q` (searches company/role/location), `status` (one or comma-separated), `sortBy` (`updatedAt` \| `createdAt` \| `appliedDate` \| `company` \| `role` \| `status`), `sortOrder` (`asc`/`desc`). Returns `data: [...]` + `pagination: { page, limit, total, totalPages }` |
| `GET /applications/:id` | `{ application }` – `404` if missing **or owned by someone else** |
| `POST /applications` | `company`, `role` required. Optional: `location`, `employmentType`, `status`, `appliedDate`, `jobUrl` (http/https), `jobDescription`, `notes`. `201`. Creates a `created` event |
| `PUT /applications/:id` | Any subset of the same fields (≥ 1). Status changes are validated; creates `status_changed` and/or `updated` events |
| `DELETE /applications/:id` | Deletes the application and its events |
| `GET /applications/:id/events` | `{ events }` newest first |

Status rules: any active status can move to any other; `Rejected` / `Withdrawn` can only be reopened as `Applied` (`409 INVALID_STATUS_TRANSITION` otherwise). Setting the current status again is a no-op.

### Dashboard

| Method & path | Returns |
|---|---|
| `GET /dashboard/stats` | `{ total, counts: { applied, underReview, assessment, interview, offer, rejected, withdrawn }, byStatus: [{status,count}], activity: [{date,count}] × 30 days (UTC) }` |
| `GET /dashboard/recent` | `{ applications: [5 newest], activity: [8 latest events with application summary] }` |

Also: `GET /health` → `{ success: true, data: { status: "ok" } }`.

## Security notes

bcrypt (12 rounds) password hashing · HTTP-only cookie with `SameSite` and `Secure` (auto-on in production) · JWT pinned to HS256 · Helmet · CORS allow-list with credentials · CSRF custom-header guard · Zod validation on every body/query/param (unknown fields stripped → no mass assignment; typed values → no NoSQL operator injection) · regex-escaped search · http/https-only job URLs · rate-limited login/register · uniform "invalid email or password" and equalized timing · ownership enforced in every query (other users' records return 404) · no stack traces in production · 100 kB body limit.

## Testing

```bash
npm test -w server                   # API: unit + integration
npm run test:unit -w server          # no database needed
npm run test:integration -w server   # needs to download/run MongoDB (see below)
npm test -w client                   # UI smoke tests (fake API, no server needed)
```

The integration suite (`server/tests/integration/api.test.js`) runs the full API against a real MongoDB: registration, login, invalid credentials, protected routes, CRUD, status changes, timeline events, dashboard stats, search/filter, pagination and cross-user isolation. By default it uses `mongodb-memory-server`, which downloads a `mongod` binary on first run (needs access to `fastdl.mongodb.org`). Or point it at a **disposable** database: `TEST_MONGO_URI=mongodb://localhost:27017/applytrack_test npm run test:integration -w server` (the database is wiped).

See [docs/TESTING.md](docs/TESTING.md) for what has and hasn't been verified, and the manual checklist.

## Current limitations

- No Gmail, AI, email automation, payments, job-board scraping or background jobs (Phase 1 scope).
- No password reset, email verification or profile editing yet; the Settings profile is read-only.
- Dashboard activity buckets use UTC days.
- Search is a case-insensitive regex over three fields – fine for personal-scale data; add a text index when needed.
- The Kanban board loads up to 200 applications and shows Withdrawn ones on the Applications page only.
- Multi-document writes (update + event) are not transactional because standalone MongoDB/Atlas M0 do not guarantee transactions in every setup; a failed event write after a successful update is possible but unlikely.
- Client bundle is a single ~850 kB chunk (no route-level code splitting yet).

## Roadmap

1. **Phase 2 – Gmail**: Google OAuth (separate from login), read-only Gmail scope, email ingestion into `source: "Email"` applications.
2. **Phase 3 – AI**: classify emails, extract company/role/status, auto-update statuses (the `ApplicationEvent` log already records who/what changed).
3. **Phase 4 – Assistant & insights**: job-search assistant, funnel analytics, reminders.
4. Browser extension (`source: "Extension"`), password reset / email verification, billing.
