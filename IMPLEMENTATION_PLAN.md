# Workspace Booking Platform — Implementation Plan

**Version:** 1.0  
**Delivery approach:** Incremental, testable vertical slices

## 1. Delivery principles

- Build the booking and payment invariants before polishing the dashboard.
- Keep all database changes in migrations.
- Treat server-calculated availability and price as authoritative.
- Verify each phase in staging before production.
- Keep MVP scope explicit; defer nonessential features.

## 2. Phase 0 — Decisions and setup

### Work

- Confirm business time zone, opening hours, pricing, duration, cancellation, and refund policies.
- Confirm Paystack business account and Resend sender domain ownership.
- Create repository, Next.js application, environments, and code-quality tooling.
- Create separate Supabase development/staging and production projects where practical.
- Define environment variable templates without secrets.

### Exit criteria

- Product open decisions that affect data or payment behavior are resolved.
- Local application runs and deployment preview succeeds.
- Secret ownership and environment separation are documented.

## 3. Phase 1 — Database and access foundation

### Work

- Add enums, tables, foreign keys, checks, indexes, and updated-at triggers.
- Add the booking overlap exclusion constraint.
- Implement hold creation and expiry functions.
- Enable RLS and define admin/public access policies.
- Configure Supabase Auth and create the first admin safely.
- Add development seed data.

### Verification

- Migration applies cleanly to an empty database.
- Anonymous users cannot read bookings/payments or mutate tables.
- Non-admin authenticated users cannot access admin data.
- Concurrent overlapping holds result in exactly one success.
- Adjacent bookings are accepted.

## 4. Phase 2 — Public catalogue

### Work

- Build homepage, space catalogue, filters, and detail pages.
- Add responsive image gallery, amenities, pricing, capacity, and rules.
- Implement active-space read service and loading/error/empty states.
- Add baseline SEO metadata and accessibility semantics.

### Exit criteria

- Only active spaces are publicly shown.
- Pages work across target mobile and desktop sizes.
- Public catalogue exposes no internal or customer data.

## 5. Phase 3 — Availability and booking hold

### Work

- Implement business-time-zone conversion utilities.
- Build availability service using schedules, blocks, confirmed bookings, and unexpired holds.
- Build date, start-time, and duration interface.
- Add authoritative quote calculation.
- Add customer form validation and final review.
- Create the atomic hold endpoint/function and conflict UX.
- Add scheduled stale-hold expiry.

### Verification

- Duration and price calculations cover boundary cases.
- Blocks and operating-hour boundaries are respected.
- Refreshing or racing requests cannot create overlap.
- Expired holds immediately stop blocking displayed availability.

## 6. Phase 4 — Paystack integration

### Work

- Initialize payment only for valid unexpired holds.
- Persist unique payment references.
- Implement callback verification and signed webhook handling.
- Centralize idempotent fulfillment logic.
- Compare provider reference, amount, currency, and result.
- Handle duplicates, invalid signatures, wrong amounts, delayed events, and failures.
- Protect the success page with a signed short-lived capability.

### Verification

- A redirect without verified payment never confirms a booking.
- Replayed webhooks do not duplicate state changes.
- Wrong-amount or invalid-signature events are rejected and logged safely.
- Successful payment produces exactly one confirmed booking.
- Late success cannot override an existing reservation.

## 7. Phase 5 — Email fulfillment

### Work

- Create branded booking-confirmation template.
- Add durable delivery/outbox records and retry behavior.
- Trigger confirmation only after database commit.
- Add admin resend action.
- Configure provider domain authentication and production sender.

### Verification

- Confirmed booking details and local time are correct.
- Email failure does not undo the booking.
- Duplicate webhooks do not send duplicate initial confirmations.

## 8. Phase 6 — Admin dashboard

### Work

- Build protected login and admin layout.
- Add dashboard summaries and upcoming bookings.
- Add booking list, filters, details, cancel, modify, complete, and resend actions.
- Add space, image, amenity, pricing, and activation management.
- Add weekly schedule and blocked-period management.
- Add payment visibility and safe gateway diagnostics.
- Record relevant admin changes.

### Verification

- Every admin page and mutation is authorized server-side.
- Booking modifications re-run overlap and rule validation.
- Deactivated spaces retain history but reject new holds.
- Schedule conflicts with confirmed bookings surface a warning.

## 9. Phase 7 — Quality, security, and operations

### Work

- Complete unit, integration, concurrency, and end-to-end tests.
- Add rate limiting and abuse controls to public mutations.
- Review RLS, storage policies, secrets, logs, and error messages.
- Add structured monitoring for holds, payments, webhooks, and emails.
- Validate accessibility, responsive behavior, and browser support.
- Create backup, incident, reconciliation, and data-retention procedures.

### Exit criteria

- Critical automated test suite passes.
- No secrets or personal information appear in client bundles or routine logs.
- Payment reconciliation and manual recovery steps are documented.
- Production readiness checklist is signed off.

## 10. Phase 8 — Launch

### Work

- Apply production migrations and seed business-owned catalogue data.
- Configure production environment variables, callback, webhook, cron, and email domain.
- Create production admins through a controlled process.
- Run smoke tests with Paystack's approved production testing approach.
- Launch and monitor closely.

### Post-launch checks

- Review failed holds, payment mismatches, webhook errors, and email failures daily during the initial launch period.
- Confirm database backups and alert delivery.
- Gather customer/admin feedback before prioritizing the next release.

## 11. Suggested milestones

| Milestone       | Included phases | Demonstrable outcome                                       |
| --------------- | --------------- | ---------------------------------------------------------- |
| M1 Foundation   | 0–1             | Secure schema, admin identity, concurrency-safe holds      |
| M2 Booking UX   | 2–3             | Customer can browse, quote, and reserve a slot temporarily |
| M3 Paid booking | 4–5             | Verified payment confirms a booking and sends email        |
| M4 Operations   | 6               | Admin can operate spaces, schedules, and bookings          |
| M5 Production   | 7–8             | Tested, monitored, deployable MVP                          |

## 12. Workstream dependencies

```text
Business rules
  → Schema and access model
  → Availability/hold engine
  → Payment verification
  → Email fulfillment

Schema and access model
  → Public catalogue
  → Admin dashboard

All implemented workstreams
  → Security/quality review
  → Production launch
```

## 13. MVP backlog

### Must have

- Space catalogue and details.
- Weekly availability and blocked periods.
- Guest contact form and atomic 15-minute hold.
- Database overlap prevention.
- Paystack initialization, verification, and webhook.
- Confirmation email.
- Admin authentication, spaces, bookings, availability, and payments.
- Hold expiry job and operational monitoring.

### Should have

- Calendar admin view.
- Admin email resend.
- Space image ordering.
- Basic dashboard analytics.
- Audit trail for sensitive admin actions.

### Later

- Automated refunds.
- Reminders and modification emails.
- Coupons, deposits, taxes, or dynamic pricing.
- Recurring bookings and customer accounts.
- Additional payment providers or locations.

## 14. Definition of done

A feature is done when:

- acceptance behavior is implemented;
- server validation and authorization are present;
- database migration/policy changes are versioned;
- automated tests appropriate to its risk pass;
- loading, empty, error, and retry states are handled;
- accessibility and responsive behavior are checked;
- observability is sufficient for production diagnosis; and
- relevant documentation is updated.

## 15. Launch risks and mitigations

| Risk                               | Mitigation                                                     |
| ---------------------------------- | -------------------------------------------------------------- |
| Double booking under concurrency   | Atomic hold function plus PostgreSQL exclusion constraint      |
| Fake or replayed payment result    | Server verification, signed webhook, idempotent transition     |
| Paid after hold expiry             | Conflict-safe late-payment handling and admin review path      |
| Email outage                       | Durable delivery record and retries; booking remains confirmed |
| Leaked customer data               | RLS, server-only writes, protected success view, safe logs     |
| Incorrect local time               | Explicit IANA zone and UTC storage                             |
| Admin scheduling disrupts bookings | Conflict warnings and transactional validation                 |
