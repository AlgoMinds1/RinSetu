# RecoverIQ

RecoverIQ is a unified loan-recovery platform where every overdue account is **one persistent case** shared across field agents, L2/L1 managers, executives, and borrowers. It combines rule-based risk scoring, PIN-matched allocation, GPS/voice field capture, and **Two-Sided Truth** borrower verification on one immutable audit trail.

## Quick Setup (< 5 commands)

### Windows (PowerShell)
```powershell
npm install; npm install --prefix server; npm install --prefix client
Copy-Item .env.example .env
npm run seed
npm run dev
```

### macOS / Linux
```bash
npm install && npm install --prefix server && npm install --prefix client
cp .env.example .env
npm run seed
npm run dev
```

Open `http://localhost:5173` (backend runs on `http://localhost:4000`).

## Demo Accounts (Password: `Password123!`)
| Role | Email | Portal |
|---|---|---|
| L1 Manager (Senior) | `l1@recoveriq.in` | `/l1` |
| L2 Manager (Team Lead) | `l2@recoveriq.in` | `/l2` |
| Field Agent | `agent1@recoveriq.in` | `/agent` |
| Executive (View-only) | `exec@recoveriq.in` | `/executive` |
| Pending User | `pending@recoveriq.in` | `/awaiting-approval` |

Seeded borrower verification links:
- `/b/demo-verify-1` (OTP: `123456`)
- `/b/demo-verify-2` (OTP: `654321`)

## Environment Variables (`.env.example`)
- `PORT` (default `4000`)
- `NODE_ENV` (`development` / `production`)
- `JWT_SECRET` (random secret for signing httpOnly session cookies)
- `CLIENT_ORIGIN` (`http://localhost:5173`)
- `DB_PATH` (`./data/recoveriq.db`)
- `VITE_API_URL` (`/api/v1`)
- `VITE_ENABLE_AI_SUGGESTIONS` (`false` in Phase 1)

## Folder Structure
```text
├── client/          # React + Vite + TypeScript + Tailwind v4 UI
├── server/          # Express + better-sqlite3 + Zod REST API (/api/v1)
├── docs/            # Problem statement, sample_cases.csv, architecture & handoff
└── tests/           # Playwright E2E suite
```

## Scripts
- `npm run dev` — start server and client concurrently
- `npm run seed` — reset and seed SQLite database
- `npm run typecheck` — TypeScript check across server & client
- `npm run lint` — ESLint across server & client
- `npm run build` — production build for server & client
- `npm test --prefix server` — run server unit/integration tests
- `npm run test:e2e` — reset-and-seed + run Playwright E2E suite

## Live Demo Script (Step-by-Step Click Path)
1. **Upload & Score (L1 Manager):** Sign in as `l1@recoveriq.in` -> **Upload CSV** -> upload `/docs/sample_cases.csv` -> **Confirm import** -> **Cases** -> **Score all new**.
2. **Allocate (L2 Manager):** Sign in as `l2@recoveriq.in` -> **Allocation** -> inspect suggested agent -> click **Assign**.
3. **Field Visit & Note (Agent):** Sign in as `agent1@recoveriq.in` -> open case from **Worklist** -> **Check in** (save GPS / PIN centroid) -> **Visit note** (type or use mic, save) -> copy generated `/b/:token` and OTP (also visible in L2 **Messages**).
4. **Two-Sided Truth & Payment (Borrower):** Open `/b/:token` -> enter 6-digit OTP -> choose **Confirm** -> **Proceed to mock payment** -> click **Gateway confirm** twice (1st issues printable receipt; 2nd proves idempotency).
5. **Mismatch & Dispute:** Open `/b/demo-verify-2` (OTP `654321`) -> choose **Correct** -> case pauses -> sign in as `l2@recoveriq.in` -> **Disputes** -> open dispute -> **Resolve** with a reason.
6. **Audit & Executive View:** Sign in as `l1@recoveriq.in` -> **Audit Log** (`/l1/audit`) -> inspect diff drawer & **Export CSV**. Sign in as `exec@recoveriq.in` -> verify updated collection rate & charts.

## Deployment (Vercel + Render)

### 1. Backend on Render
Deploy using the root [`render.yaml`](render.yaml) Blueprint or create a **Web Service** manually:
- **Root Directory:** `server`
- **Build Command:** `npm ci --include=dev && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/v1/health`
- **Environment Variables:**
  - `NODE_ENV=production`
  - `JWT_SECRET=<random-secret>`
  - `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app` (comma-separated if multiple)
  - `DB_PATH=./data/recoveriq.db` (automatically seeds demo data on first boot if empty)

### 2. Frontend on Vercel
Import the repository in Vercel. The root `vercel.json` builds the client and publishes `client/dist` when the project root is the repository. If you set Vercel’s **Root Directory** to `client`, use the included `client/vercel.json`, **Build Command** `npm run build`, and **Output Directory** `dist`.
- **Environment Variables:**
  - Set `VITE_API_URL` to the exact Render API base URL, including `/api/v1` (for example, `https://<your-render-service>.onrender.com/api/v1`). Vercel forwards same-origin `/api/v1` requests to this URL, keeping staff session cookies first-party in mobile Safari.

`client/vercel.json` is included for client-side SPA routing.

## Known Limits (Phase 1)
- **Mock payments:** No real payment gateway; settlement is simulated via `POST /api/v1/payments/gateway-confirm`.
- **Simulated messages:** SMS, WhatsApp, and OTPs are stored in `messages_simulated` and shown in-app rather than dispatched over a telecom provider.
- **Synthetic data:** All borrowers, loan balances, and PIN coordinates are seeded synthetic records.
- **SQLite storage:** Single-file SQLite (`better-sqlite3`) is used for rapid prototype iteration.
- **No real KYC / AI:** Phase 1 uses rule-based scoring and stubbed NLP/AI interfaces.
