# PlanLock

**Change accountability for AI-assisted software development.**

[![MERN](https://img.shields.io/badge/stack-MERN-118c4f)](https://github.com/Pranavkundle/PlanLock)
[![Code0](https://img.shields.io/badge/AI-Code0%20VS%20Code-d4a017)](https://marketplace.visualstudio.com/items?itemName=frigga.code0)

PlanLock is a full-stack MERN app for a practical problem in AI-assisted work: people (and agents) change files that were never approved.

An engineer declares **which files** a change may touch. A human reviewer **approves** that plan. After implementation, the author reports the files they actually changed. PlanLock **detects scope drift**, blocks completion until extra files are explained, and stores **verification evidence**.

It does **not** claim the code is correct or secure. It records whether the implementation stayed inside approved scope and whether the required evidence was written down.

Built for the **Frigga Cloud Software Developer Intern** assessment.  
Repository: https://github.com/Pranavkundle/PlanLock

---

## Problem

When coding agents move fast, the written plan disappears. Reviewers see a large diff with no agreed file list. “Done” becomes a merge, not a check that the change stayed in bounds.

PlanLock makes one loop auditable:

**intent → human approval → actual files → drift check → evidence → verified**

That matches how Code0 is meant to be used: understand, plan, approve, then change — and independently verify AI output.

---

## Features

| Priority | Feature | What you will see |
|---|---|---|
| P0 | Authentication | JWT login; roles `engineer` and `reviewer` |
| P0 | Change plans | Title, goal, risk, repos, planned files, tasks — stored in MongoDB |
| P0 | Approval workflow | Submit, approve, request changes, reject. Authors cannot review their own plan (403) |
| P0 | Scope drift | Planned vs actual paths; extra files block verification |
| P0 | Verification | Test outcomes + optional Code0 usage notes |
| P1 | Audit timeline | Every important action is logged |
| P1 | Change receipt | Printable report with an explicit disclaimer |
| P1 | Dashboard | Live counts from MongoDB aggregations (not hardcoded) |
| P2 | PDF export | Not in this MVP — print the receipt page |

---

## Screenshots

### Sign in

Demo accounts are seeded (`engineer@planlock.dev` / `reviewer@planlock.dev`).

![Sign in](docs/03-login.png)

### Create a plan (declare scope first)

![New change plan](docs/05-new-plan.png)

### Dashboard

![Dashboard](docs/01-dashboard.png)

### Scope drift (central feature)

Approved files are on the left. An extra file (`server/src/utils/tokenCache.js`) is on the right. The red banner blocks `verified` until the author acknowledges it.

![Scope drift detected](docs/02-scope-drift.png)

### Change receipt

Snapshot of people, drift status, file lists, and evidence. Disclaimer: this is scope and evidence, not a security certification.

![Change receipt](docs/04-receipt.png)

---

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB, Mongoose |
| API | Node.js, Express.js |
| Auth | JWT, bcrypt |
| Frontend | React 18, Vite, React Router |
| Tests | Node.js test runner (`node:test`) |

---

## Architecture

```
React (Vite :5173)
        │  REST + JWT  (Vite proxies /api)
        ▼
Express (:5000)
        │
        ├── models: User, Plan, Task, Verification, AuditEvent
        ├── services/workflow.js     legal status transitions
        └── services/scopeDrift.js   planned vs actual files
                │
                ▼
            MongoDB
```

### Status machine

```
draft → in_review → approved → in_progress → pending_verification → verified
              ↘ changes_requested (author edits, then submit again)
              ↘ rejected (terminal)
```

Illegal skips (for example `draft → verified`) return **409**.

### Scope drift

- Paths are normalized (`\` → `/`, de-duplicated, compared case-insensitively).
- **Drift** = files in *actual* that were not in *planned* → status `detected` → verify is **409**.
- Planned files that were not touched are **warnings only**.
- After a written acknowledgment, status becomes `acknowledged` and a reviewer may verify.
- Paths are **declared by the author**, not imported from git. That is an intentional MVP limit.

---

## Project layout

```
├── client/                 React app
│   └── src/pages/          Login, Dashboard, PlanNew, PlanDetail, Receipt
├── server/
│   ├── src/models/
│   ├── src/controllers/
│   ├── src/services/       workflow.js, scopeDrift.js
│   └── tests/
├── docs/                   Screenshots
├── CODE0.md                Code0 session log (required by the brief)
└── README.md
```

---

## Setup and run

**Requirements:** Node.js 18+, MongoDB (local or Atlas).

```bash
git clone https://github.com/Pranavkundle/PlanLock.git
cd PlanLock
npm install
npm run install:all
cp server/.env.example server/.env
```

In `server/.env` set `MONGODB_URI` and `JWT_SECRET`.

```bash
npm run seed
npm run dev
```

| | |
|---|---|
| App | http://localhost:5173 |
| API health | http://localhost:5000/api/health |

| Email | Password | Role |
|---|---|---|
| engineer@planlock.dev | password123 | engineer |
| reviewer@planlock.dev | password123 | reviewer |

### Tests

```bash
npm test
```

Unit tests always run (path normalization, drift, illegal transitions).

API workflow tests (self-review 403, drift blocks verify, acknowledge then verify):

```powershell
cd server
$env:RUN_API_TESTS=1
$env:MONGODB_URI="mongodb://127.0.0.1:27017/planlock_test"
$env:JWT_SECRET="test-secret-planlock"
npm test
```

---

## Demo (about 5 minutes)

1. Sign in as **engineer**. Create a plan with two planned files. Submit for review.
2. Sign out. Sign in as **reviewer**. Approve (you cannot approve a plan you authored).
3. As engineer: start implementation. Report actual files **plus one extra path**.
4. Red banner: **scope drift**. Submit verification evidence.
5. As reviewer, **Mark verified** fails (409) until drift is acknowledged.
6. Engineer acknowledges the extra file with a note. Reviewer marks verified.
7. Open **Change receipt**.

---

## AI development — Code0

The brief requires [CodeZero (Code0)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) in **Visual Studio Code** (Cursor’s marketplace does not list it).

Full session notes: **[CODE0.md](./CODE0.md)**

| # | What I asked Code0 | What I checked myself | Outcome |
|---|---|---|---|
| 1 | Claude vs OpenRouter after `Not logged in · Please run /login` | Claude CLI was not signed in; OpenRouter free tier connected | All later chats used **OpenRouter + Code-Zero** |
| 2 | Which file lists legal plan transitions? Can `draft` jump to `verified`? | `server/src/services/workflow.js` — `canTransition` / `assertTransition` | Skip is illegal; 409 on bad moves |
| 3 | Extra files vs missing planned files | `computeScopeDrift` in `scopeDrift.js` + unit tests | Extra → `detected`; missing → warning only |
| 4 | Can the author approve or verify their own plan? | `reviewPlan` and `verifyPlan` in `planController.js` | **403** on self-review |
| 5 | What blocks `POST /plans/:id/verify`? | Same controller: no evidence, or `drift.status === "detected"` | **409** until acknowledged |

Code0 was used in explore mode. Every answer was read against the source. No unreviewed generated patch was merged.

---

## API (JWT on all `/api/plans` and `/api/dashboard` routes)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | |
| GET | `/api/auth/me` | |
| GET, POST | `/api/plans` | |
| POST | `/api/plans/:id/submit` | draft → in_review |
| POST | `/api/plans/:id/review` | approve / changes_requested / reject |
| POST | `/api/plans/:id/start` | approved → in_progress |
| PUT | `/api/plans/:id/actual-files` | recomputes drift |
| POST | `/api/plans/:id/drift/acknowledge` | |
| POST | `/api/plans/:id/verifications` | evidence |
| POST | `/api/plans/:id/verify` | reviewer only |
| GET | `/api/plans/:id/receipt` | |
| GET | `/api/dashboard/stats` | aggregations |

Errors: `400` validation, `401` auth, `403` forbidden (including self-review), `404`, `409` illegal state.

---

## Known limitations

- Actual files are self-reported (no git hook).
- No GitHub OAuth, email, or Slack.
- PDF export is not implemented; print the receipt.
- Role is chosen at registration.
- One reviewer action per plan (last reviewer wins).

---

## Author

**Pranav Kundle** — Software Developer Intern assessment for Frigga Cloud.

This project is an assessment submission. It is not affiliated with Frigga Cloud products (CodeZero, Vörr, Shankh, and others).
