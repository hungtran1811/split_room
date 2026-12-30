# Split Room — Development Roadmap

## Current baseline

Split Room is a Vite + React 19 + TypeScript application using Firebase Auth,
Cloud Firestore and a PWA shell. The fixed operating group is `P102`.

The current product surface includes Dashboard, Expenses, Payments/VietQR,
Reports, Calendar, Rent and an owner-only Admin page. Firestore Rules are kept
in the repository and membership documents under
`groups/{groupId}/members/{uid}` are the authorization source of truth.

## Next release: 4–6 weeks

The release ends with Owner UAT on a branch/PR. It does not deploy production
rules, migrate production data or change Netlify environment variables.

### 1. Calendar access and reliability

- Tab Lịch đang tạm ẩn khỏi navigation và route trực tiếp chuyển về Dashboard.
- Verify the P102 membership and calendar documents behind any production 403.
- Keep the Group, Personal and Shared calendar model.
- Preserve server-confirmed catalog loading, group-calendar fallback, retry
  states and per-calendar authorization.
- Cover create, edit, repeat, copy and delete flows on desktop and mobile.

### 2. Reports

- Keep the bounded current-month and previous-month report flow.
- Keep totals calculated from all rows before top-payer display limits.
- Show explicit loading, error, retry and empty states for expenses and rent.
- Defer all-time reporting to a later period-snapshot view with pagination.

### 3. Payments and VietQR

- Complete recipient account settings, QR generation, copy fallback and
  payment recording/editing/deletion within the existing permission model.
- Respect locked periods and whole-VND storage.
- Defer notifications, QR sharing/download and transaction history expansion.

### 4. Remaining tabs

- Keep Dashboard KPIs consistent with live expense, payment and rent data.
- Harden Expenses quick entry, filtering, validation and locked-period states.
- Keep Rent prefill, share/paid validation, progress reporting and legacy reads.
- Keep owner-only membership and admin-role operations in the Admin page.

## Release gates

Run these commands before each PR update:

```bash
npm ci
npm test
npm run test:rules
npm run test:functions
npm run typecheck
npm run build
git diff --check
```

Owner UAT must cover login, all six tabs, a payment with VietQR, a rent edit,
calendar visibility and creation, a locked period, a retryable data error and
owner-only Admin actions.

## Later work

- Period snapshot index and paginated all-time reports.
- Calendar deletion and ownership migration tools after a reviewed data plan.
- Additional Netlify and browser security hardening after CSP compatibility
  review.
