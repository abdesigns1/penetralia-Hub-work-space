# Workspace Booking Platform — Technical Requirements Document

**Version:** 1.0  
**Architecture:** Next.js full-stack application with managed services

## 1. Technology stack

| Concern              | Selection                        |
| -------------------- | -------------------------------- |
| Web framework        | Next.js App Router               |
| Language             | TypeScript                       |
| Styling              | Tailwind CSS; optional shadcn/ui |
| Database             | Supabase PostgreSQL              |
| Admin authentication | Supabase Auth                    |
| Payments             | Paystack                         |
| Transactional email  | Resend or equivalent             |
| Hosting              | Vercel recommended               |

A separate Express server is not required for the MVP. Route Handlers and server-only modules own application APIs and integrations.

## 2. System context

```text
Guest browser ─┐
               ├─> Next.js application ─> Supabase PostgreSQL
Admin browser ─┘          │              └> Supabase Auth
                          ├─> Paystack API / webhook
                          └─> Transactional email provider
```

The browser never receives Supabase service-role, Paystack secret, or email-provider credentials.

## 3. Application boundaries

### Browser responsibilities

- render public and authenticated interfaces;
- collect selections and form data;
- request availability and quotes;
- redirect to provider checkout; and
- display success, pending, and error states.

### Server responsibilities

- validate and normalize input;
- authorize admin operations;
- calculate availability and price;
- atomically create booking holds;
- initialize and verify Paystack transactions;
- validate webhook signatures;
- transition booking/payment state idempotently;
- expire stale holds; and
- trigger transactional emails.

### Database responsibilities

- maintain canonical spaces, schedules, bookings, and payments;
- enforce relationships and data constraints;
- prevent overlapping active reservations;
- enforce row-level access rules; and
- provide transactional state changes.

## 4. Public routes

Suggested pages:

| Route                          | Purpose                                 |
| ------------------------------ | --------------------------------------- |
| `/`                            | Homepage                                |
| `/spaces`                      | Space catalogue                         |
| `/spaces/[slug]`               | Space details and booking entry         |
| `/book/[spaceId]`              | Date/time, details, and review flow     |
| `/checkout/return`             | Provider return and verification status |
| `/booking/[reference]/success` | Sanitized confirmation view             |

The success view must require a short-lived signed token or equivalent secret capability; the booking reference alone must not reveal customer data.

## 5. Admin routes

| Route                  | Purpose                     |
| ---------------------- | --------------------------- |
| `/admin/login`         | Admin authentication        |
| `/admin`               | Dashboard                   |
| `/admin/bookings`      | Booking list/calendar       |
| `/admin/bookings/[id]` | Booking details/actions     |
| `/admin/spaces`        | Space management            |
| `/admin/spaces/[id]`   | Space editor                |
| `/admin/availability`  | Weekly schedules and blocks |
| `/admin/payments`      | Payment visibility          |

Admin route protection must verify both an authenticated Supabase session and an `admin_profiles` record.

## 6. API surface

Suggested Route Handlers:

| Method and route                         | Responsibility                                  |
| ---------------------------------------- | ----------------------------------------------- |
| `GET /api/spaces`                        | List active spaces                              |
| `GET /api/spaces/[id]/availability`      | Return valid starts/durations for a date        |
| `POST /api/bookings/hold`                | Recheck, price, and atomically hold an interval |
| `POST /api/payments/paystack/initialize` | Initialize checkout for a valid hold            |
| `GET /api/payments/paystack/verify`      | Verify provider return server-side              |
| `POST /api/webhooks/paystack`            | Validate signature and process events           |
| `POST /api/internal/expire-holds`        | Protected scheduled expiry endpoint             |

Admin mutations may use Server Actions or protected Route Handlers. All mutation inputs require schema validation, for example with Zod.

## 7. Availability algorithm

Inputs: `space_id`, business-local date, desired duration, and optional start time.

1. Load the active space and its duration/increment rules.
2. Resolve that weekday's opening intervals in the business time zone.
3. Convert interval boundaries to UTC instants.
4. Subtract blocked periods.
5. Subtract confirmed bookings.
6. Subtract unexpired `pending_payment` holds.
7. Generate candidate start times using `booking_increment_minutes`.
8. Keep candidates whose full duration fits within a remaining interval.

Creating a hold must repeat validation inside a database transaction/function. The database exclusion constraint is the final concurrency guard.

## 8. Pricing

The server is authoritative. For the MVP:

```text
amount = price_per_hour × duration_minutes / 60
```

Prices should be calculated using decimal/numeric arithmetic, rounded according to business policy, stored as `numeric(12,2)`, and converted to integer kobo immediately before calling Paystack. Never accept a client-provided amount as authoritative.

## 9. Booking hold and expiry

- Default hold lifetime: 15 minutes.
- Hold creation returns a booking reference, expiry, and server-calculated amount.
- An expired hold cannot initialize a new payment.
- Availability queries ignore expired holds immediately, even before their persisted status is updated.
- A scheduled job periodically marks elapsed holds `expired` for operational clarity.
- If a verified successful payment arrives after expiry, the server must not blindly confirm it. It should attempt a conflict-safe confirmation and flag the record for admin review/refund when the interval is no longer available.

## 10. Payment integration

### Initialization

1. Validate the booking is an unexpired `pending_payment` hold.
2. Create a unique provider reference and pending payment row.
3. Send email, amount in kobo, currency, reference, and callback URL to Paystack.
4. Return only the authorization URL and safe public data.

### Verification and webhook

- Verify Paystack webhook HMAC signature against the raw request body.
- Fetch/verify the transaction server-side when necessary.
- Match provider reference, expected amount, currency, and success state.
- Lock relevant payment/booking rows during transition.
- Make fulfillment idempotent: repeated events yield the same final state.
- Store a redacted provider response for audit/debugging.
- Send confirmation email once, after commit; retry delivery separately if it fails.

The callback improves customer experience; the webhook provides reliable asynchronous fulfillment. Both call the same idempotent payment-processing service.

## 11. Authentication and authorization

- Only administrators use Supabase Auth.
- Public users do not receive database write privileges.
- Public catalogue reads may be performed through a controlled server API or narrowly scoped RLS policies.
- Sensitive tables (`bookings`, `payments`, `admin_profiles`) deny anonymous reads and writes.
- Admin access requires a valid user plus a matching admin profile.
- Service-role access is confined to server-only modules.

## 12. Data protection

- Use TLS for all connections.
- Keep secrets in deployment environment variables.
- Avoid logging customer phone/email, raw webhook bodies, secrets, or full gateway payloads.
- Restrict booking-success data with a signed, expiring token.
- Rate-limit hold creation, payment initialization, and public lookup endpoints.
- Add CAPTCHA or bot protection if abuse appears.
- Define retention and deletion procedures before production.

## 13. Reliability and idempotency

- Unique provider references prevent duplicate payment rows.
- Persist provider event IDs when available to deduplicate webhooks.
- State transitions use database transactions and row locks.
- Email fulfillment uses a durable outbox or retryable job in production.
- External calls use bounded timeouts and safe retries.
- Failed email must not roll back a confirmed booking.

## 14. Time handling

- Store `starts_at`, `ends_at`, and expiry values as `timestamptz` in UTC.
- Store weekly hours as local `time` plus a configured IANA time zone.
- Initial business time zone: `Africa/Lagos`.
- Convert only at input/output boundaries.
- Use half-open intervals `[start, end)` so adjacent bookings do not overlap.

## 15. Observability

Capture structured events for:

- hold creation, conflict, and expiry;
- payment initialization and verification outcome;
- webhook acceptance/rejection;
- booking state transition;
- email send/retry/failure; and
- admin mutations.

Use correlation identifiers such as booking ID/reference and provider reference, while excluding unnecessary personal data.

## 16. Testing requirements

- Unit tests for pricing, duration rules, and time conversion.
- Integration tests for availability and overlap constraints.
- Concurrency test proving only one overlapping hold succeeds.
- Payment tests for valid, invalid-signature, wrong-amount, duplicate, delayed, and failed events.
- Authorization tests for anonymous, authenticated non-admin, and admin access.
- End-to-end tests for successful, failed, abandoned, and expired booking flows.
- Responsive and accessibility checks for primary pages.

## 17. Deployment environments

Use separate Supabase projects and provider credentials for development/staging and production where practical. Database changes must be represented as versioned migrations. Production deployment requires configured environment variables, webhook URL, email sender domain, scheduled hold expiry, monitoring, and database backups.
