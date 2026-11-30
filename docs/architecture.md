# RecoverIQ Architecture (Phase 1)

## System Overview
RecoverIQ is a single-record loan-recovery platform. Every overdue account maps 1:1 to a `cases` row in SQLite, accessed through role-specific portals over a REST API (`/api/v1`) authenticated by httpOnly JWT cookies.

```mermaid
flowchart LR
  Client["React + Vite + Tailwind Client"] -->|"/api/v1 (JWT httpOnly Cookie)"| API["Express + Zod API"]
  API --> SM["State Machine & Services"]
  SM --> DB[("SQLite (better-sqlite3)")]
  SM -.->|"Phase 2 Stub"| AI["FastAPI ML/NLP Service"]
```

## Case Status Machine
All status transitions are enforced in `server/src/services/stateMachine.ts`:

```mermaid
stateDiagram-v2
  [*] --> new
  new --> scored
  scored --> assigned
  scored --> paid
  assigned --> visited
  visited --> noted
  noted --> verified
  noted --> unconfirmed
  noted --> paused
  verified --> promised
  verified --> paid
  paused --> assigned
  paused --> escalated
  promised --> paid
  promised --> escalated
  escalated --> assigned
  escalated --> closed
  paid --> closed
```

## Two-Sided Truth Verification Flow
```mermaid
sequenceDiagram
  participant A as Field Agent
  participant S as RecoverIQ Server
  participant B as Borrower (/b/:token)
  participant M as L2/L1 Manager
  A->>S: Save visit note
  S->>B: Generate token + simulated OTP
  B->>S: Verify OTP + Respond
  alt Confirm
    S->>S: Note eligible_for_learning = true
  else Correct / Deny / I paid cash
    S->>M: Case paused + Dispute created (flags = false)
  end
```

## Role & Permission Matrix
| Role | Cases | Allocation & Disputes | Users & Rules | Audit Log | Write Access |
|---|---|---|---|---|---|
| `agent` | Own assigned only | None | None | None | Own check-ins, notes, links |
| `l2_manager` | All (phone masked on list) | Assign, Promises, Disputes | Read rules | None | Operational queues |
| `l1_manager` | All | All | Approve users, edit rules, escalations | Read & CSV export | Full operational |
| `executive` | Read-only (masked) | None | None | None | **Zero write routes** |
| `borrower` | Own tokenised case only | None | None | None | OTP, 1 verification response, promise/payment |
| `pending`/`rejected` | None | None | None | None | None (blocked at login) |

## Phase 2 Extension Points
- `server/src/services/scoring.ts`: `ScoringService` interface ready to swap rule-based scoring for ML model inference.
- `server/src/services/noteAnalysis.ts`: `NoteAnalysisService` stub returning `null` for reason, promise date, and sentiment extraction.
- `client/src/pages/shared/CaseDetailPage.tsx`: AI suggestion slot gated by `VITE_ENABLE_AI_SUGGESTIONS`.
