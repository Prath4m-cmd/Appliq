# Appliq

**Your Intelligent Job Search Companion.**

Appliq helps job seekers organize, track, and manage their job applications in one place. It brings application tracking, recruitment progress, activity history, and private resume management together in a single responsive platform.

The project is built with a React frontend and a Node.js/Express backend, using MongoDB for application data, Redis for OTP verification support, and Cloudinary for private resume storage.

## Features

- **Authentication** – user registration with email OTP verification, login, logout, persistent sessions using HTTP-only cookies, and protected routes.
- **Dashboard** – application totals, per-status counts, status distribution, activity overview, recent applications, recent activity, and quick access to application management.
- **Applications** – desktop table and mobile card views, search, status filters, sorting, pagination, and create / edit / delete actions.
- **Application details** – company and role information, job URL, notes, job description, current status, and an activity timeline based on application events.
- **Resume attachment** – attach a resume from the Resume Vault to an application, change the selected resume, or remove the attachment.
- **Pipeline (Kanban)** – track applications through Applied → Under Review → Assessment → Interview → Offer → Rejected. Move applications using drag-and-drop or the available move menu; status changes are validated and recorded.
- **Resume Vault** – upload PDF and DOCX resumes, assign display names, preview and download files, and delete resumes when they are not attached to an application.
- **Sidebar navigation** – Dashboard, Applications, Pipeline, Resume Vault, and Settings.
- **Settings** – account information and available account actions.

## Technology stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, JavaScript, Tailwind CSS v4, React Router, Axios, TanStack Query, Lucide React, Recharts |
| Backend | Node.js (ES modules), Express 5, MongoDB, Mongoose, JWT, bcrypt, Zod, Helmet, CORS, express-rate-limit |
| Authentication and verification | HTTP-only cookies, email OTP, Nodemailer, Gmail SMTP, Upstash Redis |
| File storage | Cloudinary (private/authenticated resume assets) |
| Tooling and testing | npm workspaces, Git, `node:test`, Supertest, mongodb-memory-server, Vitest, Testing Library |

## Folder structure

```text
Appliq/
├── client/                       React application (Vite)
│   └── src/
│       ├── components/
│       │   ├── applications/     Application forms and timeline
│       │   ├── common/            Shared UI components
│       │   └── layout/            Sidebar and application layout
│       ├── context/               Authentication and toast contexts
│       ├── hooks/                 TanStack Query hooks
│       ├── layouts/               App and authentication layouts
│       ├── pages/                 Login, Register, Dashboard, Applications,
│       │                           Application Details, Pipeline,
│       │                           Resume Vault, Settings
│       ├── services/              Axios client and API service modules
│       ├── utils/                 Constants, formatting, status rules
│       └── test/                  UI tests and test utilities
├── server/
│   ├── src/
│   │   ├── config/                Environment and database configuration
│   │   ├── controllers/           HTTP request handlers
│   │   ├── services/              Authentication, applications, resumes, etc.
│   │   ├── models/                User, Application, ApplicationEvent, Resume
│   │   ├── validators/             Request validation
│   │   ├── middleware/             Authentication, validation, CSRF, rate limit,
│   │   │                           and error handling
│   │   ├── routes/                 API route modules
│   │   ├── utils/                  Shared rules and helpers
│   │   ├── app.js                  Express application
│   │   └── server.js               Database connection and server startup
│   ├── tests/
│   └── .env.example
├── docs/                          Architecture, MongoDB Atlas, and testing docs
├── package.json                   npm workspaces and root scripts
└── README.md
```

## Prerequisites

- Node.js **20 or later**
- npm 10 or later
- MongoDB database (MongoDB Atlas is supported)
- Upstash Redis account for OTP storage
- Gmail SMTP credentials for sending verification emails
- Cloudinary account for resume file storage
- Git

## Installation

```bash
git clone https://github.com/Prath4m-cmd/Appliq.git
cd Appliq
npm install
```

The root npm workspace installation installs the client and server dependencies.

## Environment setup

Copy the backend example environment file:

```bash
cp server/.env.example server/.env
```

On Windows PowerShell, you can use:

```powershell
Copy-Item server/.env.example server/.env
```

Configure the environment values required by the backend. The exact variable names are defined in `server/.env.example` and validated by the server configuration.

| Configuration | Purpose |
|---|---|
| `PORT` | Backend API port (default is commonly `5000`) |
| `NODE_ENV` | Runtime environment |
| `MONGO_URI` | MongoDB connection string |
| `CLIENT_URL` | Allowed frontend origin(s) |
| `JWT_SECRET` | Secret used to sign authentication tokens |
| `SESSION_DAYS` | Authentication session lifetime, if configured |
| `COOKIE_SAMESITE` | Cookie SameSite policy, if configured |
| `AUTH_RATE_LIMIT_MAX` | Authentication rate limit, if configured |
| Upstash Redis credentials | Redis REST connection used for email OTP verification |
| Gmail SMTP credentials | SMTP configuration used to send verification OTP emails |
| Cloudinary credentials | Cloudinary account configuration for private resume uploads and deletion |

Do not commit `.env` files or expose database passwords, JWT secrets, Redis tokens, Gmail credentials, or Cloudinary secrets. Use restricted credentials for production rather than account-wide/root API keys.

The frontend uses `/api` as its development API base by default. If you need to configure a separate API origin, check `client/.env.example` and the frontend API client configuration.

## Database configuration

1. Create a MongoDB database and database user.
2. Allow your development IP address in the MongoDB network access settings.
3. Add the connection string to `MONGO_URI` in `server/.env`.
4. Start the backend and confirm that the database connection succeeds.

See [docs/MONGODB_ATLAS.md](docs/MONGODB_ATLAS.md) for the repository's MongoDB Atlas setup notes.

## Running the application

Start both the frontend and backend from the project root:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev:server
npm run dev:client
```

Open the local frontend URL printed by Vite (typically **http://localhost:5173**).

In development, Vite proxies API requests to the backend so the frontend can communicate with the API.

### Production build

```bash
npm run build
npm start
```

The production deployment must serve the frontend build and route API requests to the backend. Configure cookie security, allowed frontend origins, and HTTPS appropriately for the deployment environment.

## Application workflow

1. Register with your name and email address.
2. Request an email verification OTP and enter it manually in the registration form.
3. After successful verification, set your password and complete registration.
4. Log in to access the dashboard.
5. Add job applications and update their status as the recruitment process progresses.
6. Open an application to review its details, activity timeline, notes, and attached resume.
7. Upload and manage resumes in the Resume Vault, then attach the appropriate resume to an application.

## API overview

The API base path is `/api`. Requests and responses use JSON except for multipart resume uploads. Protected endpoints require a valid authenticated session.

All non-GET requests must include the CSRF header:

```http
X-Requested-With: XMLHttpRequest
```

The bundled Axios client is configured to send this header and include credentials.

### Authentication

The authentication flow includes:

- Registration details submitted from the registration form.
- Email OTP generation and delivery through Gmail SMTP.
- OTP verification using Redis-backed verification data.
- Password creation and account registration after successful verification.
- Login and logout using an HTTP-only authentication cookie.
- Session lookup for the currently authenticated user.

Refer to the backend route and controller files for the exact authentication endpoint paths and request schemas.

### Applications

All application endpoints require authentication and are scoped to the signed-in user.

| Method & path | Description |
|---|---|
| `GET /applications` | List applications; supports pagination, search, status filtering, and sorting. |
| `GET /applications/:id` | Retrieve one application owned by the signed-in user. |
| `POST /applications` | Create an application. Company and role are required; other fields include location, employment type, status, applied date, job URL, job description, notes, and optional `resumeId`. |
| `PUT /applications/:id` | Update application fields, including status and attached resume. |
| `DELETE /applications/:id` | Delete an application and its associated activity history. |
| `GET /applications/:id/events` | Retrieve the application's activity timeline. |

### Resume Vault

All resume endpoints require authentication. Resume records and files are associated with the signed-in user.

| Method & path | Description |
|---|---|
| `GET /resumes` | List the signed-in user's resume metadata. |
| `POST /resumes` | Upload a PDF or DOCX resume using multipart form data (`resume` and `displayName`). |
| `GET /resumes/:id/access` | Generate temporary access details for preview or download. |
| `DELETE /resumes/:id` | Delete a resume if it is not currently attached to an application. |

Resume files are stored as private/authenticated Cloudinary assets. MongoDB stores the resume metadata and asset reference. Temporary access URLs are generated when a user requests access; they should not be treated as permanent public links.

### Dashboard

| Method & path | Description |
|---|---|
| `GET /dashboard/stats` | Retrieve dashboard totals, status counts, and activity statistics. |
| `GET /dashboard/recent` | Retrieve recent applications and activity. |

Also available: `GET /health` for the backend health check.

For exact response schemas, validation rules, and any additional routes, refer to the backend route, validator, and service files.

## Security notes

- Passwords are hashed before storage.
- Authentication uses signed JWTs in HTTP-only cookies.
- Protected routes require authentication.
- Email verification uses OTPs with Redis-backed storage.
- Authentication and sensitive routes use rate limiting where configured.
- Request bodies and parameters are validated by the backend.
- CSRF protection checks the custom `X-Requested-With` header for non-GET requests.
- CORS is configured with allowed origins and credentials.
- Application and resume access is scoped to the authenticated user.
- Resume files use private/authenticated Cloudinary delivery.
- Resume deletion is blocked when the resume is attached to an application.
- Never expose environment secrets or temporary resume access URLs in logs or public repositories.

## Testing

The repository includes backend and frontend test tooling. Run the available test scripts from the project root:

```bash
npm test -w server
npm run test:unit -w server
npm run test:integration -w server
npm test -w client
```

The integration tests may require `mongodb-memory-server` to download a MongoDB binary. See [docs/TESTING.md](docs/TESTING.md) for the repository's testing instructions and manual verification checklist.

## Current scope and limitations

- Gmail is currently used for sending registration verification emails; automatic inbox reading and job-application extraction are not implemented.
- AI-powered resume analysis, job matching, and job-description analysis are not implemented yet.
- Automatic email-based application status updates are not implemented.
- A default-resume selection feature is not implemented yet.
- Admin dashboard functionality is not implemented yet.
- Payments, job-board scraping, and background automation are not currently part of the implemented feature set.

## Roadmap

Potential future improvements include:

1. **Default resume selection** – mark one resume as the default and preselect it when creating an application.
2. **Resume organization** – categories, tags, and resume usage history.
3. **Gmail integration** – connect a mailbox with appropriate permissions and identify job-related messages.
4. **AI-powered features** – job description analysis, resume/job matching, and application insights.
5. **Automation** – detect application-related email updates and assist with status tracking.
6. **Admin dashboard** – administrative visibility and management tools.

## Author

**Prathmesh Nandawdekar**

- GitHub: [Prath4m-cmd](https://github.com/Prath4m-cmd)

---

**Appliq – Organize your job search. Track your progress. Stay ahead.**
