# OpsHub — Multi-Tenant Business Operations SaaS

A production-style, full-stack multi-tenant SaaS for managing employees, projects, tasks and
customers, with strict per-organization data isolation, role-based access control, audit
logging, in-app notifications, and subscription/usage limits.

**Stack:** React + Vite + Tailwind (frontend) · Node.js + Express (backend) · MongoDB + Mongoose
(database) · JWT (auth)

---

## 1. Features

- **Multi-tenancy**: every record (employees, projects, tasks, customers, audit logs,
  notifications) is scoped to an `organization`. Every query in the backend filters by the
  authenticated user's organization (`req.tenantId`) — an organization can never read or modify
  another organization's data, even by guessing an ID directly.
- **Authentication**: JWT-based. Register a new organization (creates the org + its first Admin),
  or log in to an existing one.
- **Authorization**: two roles — `admin` and `employee`.
  - Admins: full CRUD on employees, projects, tasks, customers; can view audit logs; can manage
    the subscription plan.
  - Employees: can view projects/customers, view and update the status of tasks assigned to
    them, and view their own notifications. They cannot create/delete employees, projects, or
    customers.
- **Dashboards**: per-organization stats (employee/project/customer counts, task breakdown by
  status, recent activity feed, task completion % and overdue-task count).
- **Advanced Business Analytics**: the Admin dashboard shows tenant-scoped completion
  percentages, overdue-task counts, a project risk overview, and an employee workload table.
- **Project & Task Risk Detection**: every project gets a simple LOW / MEDIUM / HIGH risk level,
  computed from its overdue tasks, how close (or past) its deadline is, and its progress. Shown
  on the Admin dashboard, the Projects list, and the Project detail page.
- **Employee Workload Management**: each employee's active/overdue task counts and a
  LOW / MEDIUM / HIGH workload level are shown to Admins, with a clear warning banner when one or
  more employees are overloaded.
- **AI Business Insights**: an Admin-only "AI Insights" panel on the dashboard that summarizes
  the tenant's own analytics (and only that tenant's data) into a short summary + 2-3
  recommendations, powered by Google's Gemini API. Falls back to a simple rule-based summary if
  no `GEMINI_API_KEY` is configured, so the feature always works.
- **Employee / Project / Task / Customer management** with a responsive UI.
- **Audit logs**: every create/update/delete and login is recorded per organization, viewable by
  admins.
- **Notifications**: in-app notifications (e.g. "you were assigned a task"), scoped per user.
- **Subscription / usage limits**: three plans (`free`, `pro`, `enterprise`), each with limits on
  employees/projects/customers. Creating a resource beyond the plan's limit is rejected with a
  `403` and a clear message. Admins can change plans from the UI.
- **Responsive UI**: mobile-friendly sidebar/navbar, tables that collapse gracefully on small
  screens.
- **Seed data**: two fully independent demo organizations (see below) to demonstrate tenant
  isolation out of the box.
- **Tests**: Jest + Supertest + an in-memory MongoDB instance, covering auth, tenant isolation
  (cross-org access is always rejected), role-based access, subscription limit enforcement, risk
  calculation, employee workload, and tenant isolation for the new analytics/AI-insights
  endpoints.

---

## 2. Project structure

```
multitenant-saas/
├── backend/
│   ├── server.js                 # entry point
│   ├── src/
│   │   ├── app.js                # express app (routes, middleware)
│   │   ├── config/db.js          # mongoose connection
│   │   ├── models/                # Organization, User, Employee, Project, Task, Customer,
│   │   │                          # AuditLog, Notification
│   │   ├── middleware/            # auth (JWT), role checks, plan-limit checks, audit logger,
│   │   │                          # error handler
│   │   ├── controllers/           # request handlers, all tenant-scoped
│   │   ├── services/              # analyticsService (risk/workload), geminiService (AI insights)
│   │   ├── routes/                # express routers
│   │   └── seed/seed.js           # seeds 2 demo organizations
│   └── tests/                     # jest + supertest tests
└── frontend/
    ├── index.html
    └── src/
        ├── main.jsx, App.jsx
        ├── context/AuthContext.jsx
        ├── services/api.js        # axios instance with JWT interceptor
        ├── components/            # Layout, Sidebar, Navbar, Modal, Badge, AiInsights, etc.
        └── pages/                 # Login, Register, Dashboard, Employees, Projects,
                                    # ProjectDetail, Tasks, Customers, AuditLogs,
                                    # Notifications, Subscription
```

---

## 3. Prerequisites

- Node.js 18+ and npm
- A running MongoDB instance — either:
  - **Local**: install MongoDB Community Server and run `mongod` (default: `mongodb://127.0.0.1:27017`), or
  - **Atlas**: a free MongoDB Atlas cluster connection string

---

## 4. Setup & run locally

### 4.1 Backend

```bash
cd backend
npm install
cp .env.example .env      # already pre-populated with sensible local defaults; edit MONGO_URI
                            # if you're using Atlas instead of a local mongod
npm run seed               # wipes the DB and creates 2 demo organizations (see below)
npm run dev                # starts the API on http://localhost:5000 (nodemon, auto-reload)
```

You should see `MongoDB connected` and `Server running ... on port 5000`.

### 4.2 Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env      # points VITE_API_URL at http://localhost:5000/api by default
npm run dev                 # starts Vite dev server on http://localhost:5173
```

Open http://localhost:5173 in your browser. The login page has one-click buttons to fill in
each demo account.

### 4.3 Running tests (backend)

```bash
cd backend
npm test
```

Tests spin up an isolated in-memory MongoDB instance automatically (via
`mongodb-memory-server`) — no separate database is needed to run them, but the *first* run needs
internet access once to download the MongoDB binary that `mongodb-memory-server` caches locally
(from `fastdl.mongodb.org`). If that download is blocked by your network/firewall, the whole
suite (including the pre-existing tests) can't start — this is a `mongodb-memory-server`
requirement, not specific to any one test file.

### 4.4 Production build (frontend)

```bash
cd frontend
npm run build      # outputs static assets to frontend/dist/
npm run preview    # serve the production build locally to sanity-check it
```

Deploy `frontend/dist/` behind any static host (e.g. Nginx, Vercel, Netlify), and point
`VITE_API_URL` (baked in at build time) at your deployed backend.

---

## 5. Demo organizations (tenant isolation demo)

The seed script (`npm run seed` in `backend/`) creates two entirely separate organizations.
Password for **every** seeded account is `Password123!`.

| Organization | Slug | Plan | Admin login | Employee logins |
|---|---|---|---|---|
| Acme Corp | `acme-corp` | pro | `admin@acme.test` | `ethan@acme.test`, `priya@acme.test` |
| Globex Inc | `globex-inc` | free | `admin@globex.test` | `marcus@globex.test` |

Each organization has its own projects, tasks and customers. Log in as an Acme user, then log
out and log in as a Globex user — you will never see the other organization's data, whether
through the UI or by calling the API directly with a valid token from the other tenant.

**Login note:** since employee emails are only unique *within* an organization, log in with the
`organizationSlug` field filled in (the demo buttons on the login page do this for you) to avoid
ambiguity if two orgs ever share an email.

---

## 6. Environment variables

### backend/.env

| Variable | Description | Default |
|---|---|---|
| `PORT` | API port | `5000` |
| `NODE_ENV` | `development` \| `production` \| `test` | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/multitenant_saas` |
| `JWT_SECRET` | Secret used to sign JWTs — **change this in production** | (placeholder) |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_URL` | Allowed CORS origin | `http://localhost:5173` |
| `GEMINI_API_KEY` | Google Gemini API key, used by the Admin-only "AI Insights" dashboard panel | (optional — falls back to a rule-based summary if unset) |

### frontend/.env

| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend API | `http://localhost:5000/api` |

---

## 7. API documentation

See [`API.md`](./API.md) for the full endpoint reference (auth, employees, projects, tasks,
customers, audit logs, notifications, dashboard, subscription).

---

## 8. Security & multi-tenancy notes

- Every protected route runs through `protect` middleware, which verifies the JWT, loads the
  user, and attaches `req.tenantId = user.organization`. Controllers **always** filter Mongoose
  queries by `organization: req.tenantId` — the tenant id is never taken from the request body,
  query string, or URL params, so a malicious client cannot simply pass a different
  `organization` value to escape its tenant boundary.
- Passwords are hashed with bcrypt before being stored; the password field is excluded from
  queries by default (`select: false`).
- `helmet` sets standard security headers; a global rate limiter throttles abusive traffic;
  CORS is restricted to `CLIENT_URL`.
- Role checks (`authorize('admin')`) run in addition to, not instead of, tenant scoping.

## 9. New: risk scoring & workload rules (plain-English)

These are intentionally simple so they're easy to follow and adjust — see
`backend/src/services/analyticsService.js` for the exact code.

**Project risk (LOW / MEDIUM / HIGH):** a completed project is always LOW risk. For active
projects, points are added for: several overdue tasks (+2 or +3), a deadline that has passed
(+3) or is coming up within 3 days (+2) or 7 days (+1), and low progress (<40%) close to the
deadline (+1). 4+ points = HIGH, 2-3 points = MEDIUM, 0-1 = LOW.

**Employee workload (LOW / MEDIUM / HIGH):** based on how many active (not-done) tasks an
employee has and how many of those are overdue. 8+ active tasks or 3+ overdue = HIGH; 4+ active
tasks or 1+ overdue = MEDIUM; otherwise LOW. Admins see a warning banner whenever any employee is
HIGH.

**AI Insights:** the Admin dashboard's "Generate insights" button sends only this tenant's own
aggregate numbers (counts, completion %, risk summary, and the names of at-risk projects/
overloaded employees — no emails, passwords, or customer data) to Gemini, and shows back a short
summary + up to 3 recommendations. If `GEMINI_API_KEY` isn't set, or the call fails, a
rule-based summary built from the same numbers is shown instead.

## 10. Known limitations / next steps

This is a portfolio-grade reference implementation, not a hardened production deployment. Before
shipping to real customers you'd want to add: refresh tokens, email verification / password
reset, rate limiting per-tenant, file uploads (avatars/attachments), pagination on all list
endpoints, WebSocket-based real-time notifications, and infrastructure such as HTTPS termination,
proper secrets management, and monitoring.
