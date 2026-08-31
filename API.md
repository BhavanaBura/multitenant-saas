# API Reference

Base URL (local dev): `http://localhost:5000/api`

All endpoints except registration and login require:

```
Authorization: Bearer <JWT>
```

The JWT encodes `id`, `organization`, and `role`. The backend always scopes data access to the
organization embedded in the token — it is never taken from the request.

Error responses have the shape `{ "message": "..." }` (validation errors may include multiple
messages joined by commas).

---

## Auth

### `POST /auth/register-organization`
Creates a brand-new organization plan (`free`) and its first Admin user.

Body:
```json
{ "organizationName": "Acme Corp", "adminName": "Jane Doe", "adminEmail": "jane@acme.com", "password": "Password123!" }
```
Response `201`: `{ token, user: {id,name,email,role}, organization: {id,name,slug,plan} }`

### `POST /auth/login`
Body: `{ "email": "...", "password": "...", "organizationSlug": "acme-corp" }` (`organizationSlug`
optional but recommended, since emails are only unique per-organization).
Response `200`: same shape as register.

### `GET /auth/me`
Returns the current user + organization (including plan limits). Requires auth.

---

## Employees — `/employees`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | any | List employees in your organization |
| GET | `/:id` | any | Get one employee |
| POST | `/` | admin | Create employee (enforces `maxEmployees` plan limit). Body: `{ name, email, role, department, title, createLogin, password }` |
| PUT | `/:id` | admin | Update employee |
| DELETE | `/:id` | admin | Remove employee (deactivates linked user login, if any) |

## Projects — `/projects`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | any | List projects (populated with customer + members). Each project includes `riskLevel` (`low`/`medium`/`high`) and `progress` (%). |
| GET | `/:id` | any | Get project + its tasks + a `risk` object: `{ level, score, reasons, progress, overdueCount }` |
| POST | `/` | admin | Create project (enforces `maxProjects` limit). Body: `{ name, description, customer, status, startDate, dueDate, budget, members }` |
| PUT | `/:id` | admin | Update project |
| DELETE | `/:id` | admin | Delete project (cascades: deletes its tasks) |

## Tasks — `/tasks`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/?project=&status=` | any | List tasks. Employees only see tasks assigned to them; admins see all. |
| GET | `/:id` | any | Get one task |
| POST | `/` | any | Create task. Body: `{ project, title, description, assignedTo, status, priority, dueDate }`. Creates a notification for the assignee. |
| PUT | `/:id` | any | Update task. Employees may only change `status` on tasks assigned to them; admins may edit any field. |
| DELETE | `/:id` | admin | Delete task |

## Customers — `/customers`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | any | List customers |
| GET | `/:id` | any | Get one customer |
| POST | `/` | admin | Create customer (enforces `maxCustomers` limit). Body: `{ name, company, email, phone, status, notes }` |
| PUT | `/:id` | admin | Update customer |
| DELETE | `/:id` | admin | Delete customer |

## Audit logs — `/audit-logs`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/?page=&limit=&entityType=&action=` | admin | Paginated audit log for your organization |

## Notifications — `/notifications`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | any | Your notifications + unread count |
| PUT | `/:id/read` | any | Mark one notification read |
| PUT | `/read-all` | any | Mark all your notifications read |

## Dashboard — `/dashboard`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | any | Org-wide counts, tasks-by-status breakdown, last 10 audit log entries, and `taskStats` (completion % + overdue count). Admins additionally receive `projectRisks`, `riskSummary`, `employeeWorkload`, and `overloadedEmployees`. |
| GET | `/ai-insights` | admin | Generates a short AI business summary + 2-3 recommendations from this tenant's own analytics (via Gemini, or a rule-based fallback if `GEMINI_API_KEY` isn't set). Response: `{ summary, recommendations: [...], source: "gemini" \| "fallback" }` |

## Subscription — `/subscription`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/` | any | Current plan, limits, and usage counts |
| PUT | `/` | admin | Change plan. Body: `{ "plan": "free" \| "pro" \| "enterprise" }` |

---

## Plan limits

| Plan | Max employees | Max projects | Max customers |
|---|---|---|---|
| free | 5 | 3 | 10 |
| pro | 50 | 50 | 500 |
| enterprise | unlimited | unlimited | unlimited |

Attempting to create a resource beyond the current plan's limit returns `403` with
`{ message, limit, current }`.

## HTTP status codes used

- `200` OK / `201` Created
- `400` Bad request (missing/invalid fields)
- `401` Not authenticated (missing/invalid/expired token, or wrong credentials)
- `403` Forbidden (wrong role, inactive account/org, or plan limit reached)
- `404` Not found (includes: record belongs to a different organization — tenant isolation makes
  these indistinguishable from "doesn't exist" on purpose)
- `409` Conflict (duplicate email/slug)
- `500` Server error
