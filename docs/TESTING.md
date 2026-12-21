# Testing

## Automated suites

| Suite | Command | Needs |
|---|---|---|
| API unit + HTTP-without-DB (validators, rules, models, auth/CSRF/CORS/headers) | `npm run test:unit -w server` | nothing |
| API integration (real MongoDB, all 14 backend scenarios) | `npm run test:integration -w server` | MongoDB binary download **or** `TEST_MONGO_URI` |
| UI smoke tests (jsdom + fake API) | `npm test -w client` | nothing |

## Mapping to the Phase 1 checklist

| # | Scenario | Where covered |
|---|---|---|
| 1 | Registration | integration (`1`, `1b`, `1c`), unit validators |
| 2 | Login | integration (`2`), UI (login flow) |
| 3 | Invalid credentials | integration (`3`), UI |
| 4 | Protected routes | **unit/http (no DB)**, integration (`4`), UI redirect |
| 5 | Create application | integration (`5`, `5b`), UI form |
| 6 | Retrieve | integration (`6`) |
| 7 | Update | integration (`7+9+10`) |
| 8 | Delete | integration (`8`), UI confirm dialog |
| 9 | Status change | integration (`7+9+10`, `9b`, `9c`), UI pipeline |
| 10 | Timeline events | integration (`5`, `7+9+10`, `9b`) |
| 11 | Dashboard stats | integration (`11`), UI dashboard |
| 12 | Search & filters | integration (`12`), UI |
| 13 | Pagination | integration (`13`) |
| 14 | User data isolation | integration (`14` block) |
| 15 | Responsive frontend | manual (below); layout uses responsive Tailwind breakpoints |

## Manual checklist (browser)

1. Register, reload the page → still signed in. Log out → `/dashboard` redirects to `/login`.
2. Dashboard with no data shows empty states (not zeros-only charts).
3. Add 8+ applications with different statuses; confirm the dashboard counts match.
4. Applications: search, each status filter, each sort, paging; refresh keeps filters.
5. Edit and delete (confirm dialog appears; cancel leaves data intact).
6. Details page: timeline shows created / status changed / updated entries.
7. Pipeline: drag a card, confirm; use "Move to…"; try dragging a Rejected card to Interview (blocked with a message).
8. Resize to ~375 px: sidebar becomes a drawer; Applications switches to cards; Pipeline scrolls horizontally; dialogs become bottom sheets.
9. Two browsers / two accounts: neither sees the other's data.
