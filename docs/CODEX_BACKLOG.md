# Codex Backlog

This backlog tracks the remaining reviewable work for the current React,
TypeScript and Firebase application. Completed remediation is recorded first so
old launch blockers do not remain open by mistake.

## Completed baseline

### SR-01 — Membership-based authorization

- Firestore Rules use `groups/{groupId}/members/{uid}` for membership and role.
- No personal email or fixed owner UID is used for authorization.
- Emulator coverage includes anonymous, non-member, member, admin, owner and
  privilege-escalation cases.

### SR-02 — Membership verification tooling

- `npm run verify:membership -- P102` is read-only.
- The command reports invalid or duplicate membership fields and does not write
  production data.
- Any migration remains a separately approved operation with backup and rollback
  instructions.

### SR-03 — CI and validation gates

- Pull requests run unit tests, typecheck, functions tests, Firestore Rules tests
  and the Vite build.
- Node 20 and Java 21 are documented by the workflow and deployment checklist.

### SR-04 — Netlify baseline headers

- Netlify serves the SPA fallback and baseline frame, MIME, referrer, transport
  and permissions headers.
- A stricter CSP still requires an asset-compatibility review.

### SR-05 — Money and debt invariants

- Persisted money uses whole VND integers.
- Expense, settlement and rent calculations live in pure domain modules.
- Domain and rules tests cover allocation, rounding, edits, locks and invalid
  writes.

## Open backlog

### SR-06 — Calendar production access verification

**Priority:** Critical for the next release

- `npm run verify:calendar -- P102 [uid]` now provides a read-only report for
  membership, private-calendar shape, shared-calendar membership and
  representative entry access.
- Run the command with approved Firebase credentials and attach the report to
  the calendar access PR.
- Compare the deployed rules with the repository before proposing a data repair.
- Keep any production repair or rules deployment behind explicit approval.

### SR-07 — Calendar and report Owner UAT

**Priority:** High

- Verify calendar fallback when private-calendar provisioning is denied.
- Re-enable the Calendar tab only after the production access issue is resolved.
- Verify current and previous report totals against Expenses and Rent.
- Verify retry states and locked-period behavior on desktop and mobile.

### SR-08 — Payments/VietQR completion

**Priority:** High

- Verify account fields, QR payload, copy fallback and payment write permissions.
- Add focused UI and rules cases for missing bank data, invalid amounts and
  locked periods.

### SR-09 — Period snapshot reporting

**Priority:** Medium

- Add a paginated period-summary view for all-time reporting.
- Reuse the existing monthly snapshot shape instead of issuing an unbounded
  expense query.

### SR-10 — Security header review

**Priority:** Medium

- Review whether a CSP is compatible with Firebase Auth, Firestore and QR assets.
- Add a tested policy or report-only policy in a separate PR.
