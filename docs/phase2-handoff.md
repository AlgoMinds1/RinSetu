# Phase 2 Handoff Notes

## What Phase 2 Can Rely On
1. **Verified Learning Flags (`notes` table):**
   - `eligible_for_learning`, `eligible_for_sentiment`, and `eligible_for_ranking` are `1` **only** when the borrower explicitly confirmed the visit note via `/b/:token`.
   - Mismatched (`corrected`, `denied`, `paid_cash`), `disputed`, and `unconfirmed` notes are guaranteed to have these flags set to `0`.
2. **Service Interfaces:**
   - `ScoringService` in `server/src/services/scoring.ts` (accepts `daysOverdue`, `overdueAmount`, `missedEmis`, `brokenPromisesCount`; excludes religion, caste, gender).
   - `NoteAnalysisService` in `server/src/services/noteAnalysis.ts` (stub ready for FastAPI NLP extraction of `reason`, `promiseDate`, and `sentiment`).
3. **Immutable Audit Trail (`audit_log`):**
   - Every state transition, compliance block, rules change, and payment confirmation is logged with `actor_role`, `action`, `before_json`, and `after_json`.
4. **Regional Coordinates (`pincode_table` + `borrowers`):**
   - 30 Mumbai/Thane/Raigad PINs with `lat`/`lng` and `city`/`state` columns ready for city/state sentiment aggregation.

## Known Gaps for Phase 2
- Real offline IndexedDB sync queue for the Agent PWA (currently a visual offline banner placeholder).
- Live SMS/WhatsApp/Email provider integration replacing `messages_simulated`.
- Live payment gateway webhook signature verification replacing `POST /api/v1/payments/gateway-confirm`.
- Background cron worker replacing on-read `syncBrokenPromises()` and `syncUnconfirmedVerifications()`.
