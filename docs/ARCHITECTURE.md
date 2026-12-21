# Architecture

## Layering (server)

`routes → middleware (auth, validate) → controllers → services → models`

- **Routes** declare paths and attach middleware only.
- **Controllers** translate HTTP ↔ service calls; no business logic.
- **Services** own business rules: ownership scoping, status transitions, event creation, aggregation. They take `userId` as the first argument, so every data access path is user-scoped by construction.
- **Validators** (Zod) define the public contract and strip unknown fields.
- `app.js` exports the Express app without listening, so tests use Supertest without a port.

## Data model

- `User` – unique email, `passwordHash` (`select: false`, removed in `toJSON`).
- `Application` – belongs to a user; indexes on `(userId,status)`, `(userId,appliedDate)`, `(userId,updatedAt)`.
- `ApplicationEvent` – append-only history (`created`, `status_changed`, `updated`). The timeline and "recent activity" are read from here, never synthesized.

## Auth

JWT (HS256, `sub` = user id) in an HTTP-only cookie. The token is never exposed to JavaScript or stored in `localStorage`. On load the SPA calls `GET /auth/me`; any later `401` triggers a client-side sign-out. State-changing requests require `X-Requested-With`, which browsers only send cross-origin after a CORS preflight that only `CLIENT_URL` origins pass.

## Frontend

TanStack Query owns server state (lists, details, timelines, dashboard). Mutations invalidate `['applications']` and `['dashboard']`, so every screen stays consistent after any change. List filters/sort/page live in the URL query string. The server is the source of truth for status rules; `client/src/utils/statusRules.js` mirrors them only for immediate feedback and to hide invalid options.

## Where Phase 2+ plugs in (nothing below is implemented)

| Future module | Seam |
|---|---|
| Gmail ingestion | New `services/gmail/*` + `routes/integrationRoutes.js`; create applications through `applicationService.createApplication(userId, input, { source: 'Email' })` – the `source` enum already has `Email`. Store OAuth tokens in a new `Integration` model (encrypted), separate from login auth. |
| AI classification | A service that calls `applicationService.updateApplication` with a status, producing the same `status_changed` events. Extend `EVENT_TYPES` (e.g. `email_received`) and the timeline icon map. |
| Background sync | Introduce a job runner behind a `services/jobs` interface (Redis/BullMQ later); `server.js` is the only place that boots long-lived processes. |
| Browser extension | Another client of the same REST API using `source: 'Extension'`. |
| Payments | New `Subscription` model + middleware; no coupling to applications. |
