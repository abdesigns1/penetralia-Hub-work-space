# Workspace Booking Platform — Project Structure

**Version:** 1.0  
**Framework:** Next.js App Router with TypeScript

## 1. Recommended repository layout

```text
workspace-booking/
├── app/
│   ├── (public)/
│   │   ├── page.tsx
│   │   ├── spaces/
│   │   │   ├── page.tsx
│   │   │   └── [slug]/page.tsx
│   │   ├── book/[spaceId]/page.tsx
│   │   ├── checkout/return/route.ts
│   │   └── booking/[reference]/success/page.tsx
│   ├── admin/
│   │   ├── login/page.tsx
│   │   ├── (protected)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── bookings/
│   │   │   ├── spaces/
│   │   │   ├── availability/
│   │   │   └── payments/
│   ├── api/
│   │   ├── spaces/[id]/availability/route.ts
│   │   ├── bookings/hold/route.ts
│   │   ├── payments/paystack/initialize/route.ts
│   │   ├── payments/paystack/verify/route.ts
│   │   ├── webhooks/paystack/route.ts
│   │   └── internal/expire-holds/route.ts
│   ├── layout.tsx
│   ├── error.tsx
│   └── not-found.tsx
├── components/
│   ├── booking/
│   ├── spaces/
│   ├── admin/
│   ├── emails/
│   └── ui/
├── lib/
│   ├── auth/
│   │   ├── require-admin.ts
│   │   └── session.ts
│   ├── booking/
│   │   ├── availability.ts
│   │   ├── holds.ts
│   │   ├── pricing.ts
│   │   ├── transitions.ts
│   │   └── types.ts
│   ├── payments/
│   │   └── paystack/
│   │       ├── client.ts
│   │       ├── initialize.ts
│   │       ├── verify.ts
│   │       ├── webhook.ts
│   │       └── fulfill.ts
│   ├── email/
│   │   ├── client.ts
│   │   └── booking-confirmation.ts
│   ├── supabase/
│   │   ├── browser.ts
│   │   ├── server.ts
│   │   └── service-role.ts
│   ├── time/
│   │   └── business-time.ts
│   ├── validation/
│   ├── env.ts
│   └── logger.ts
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── config.toml
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── concurrency/
│   └── e2e/
├── public/
├── middleware.ts
├── next.config.ts
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## 2. Organization rules

- Route files stay thin: parse request, call a service, map the result to a response.
- Business rules live in `lib/booking`, not React components.
- Paystack-specific code remains behind `lib/payments/paystack`.
- Database service-role construction exists in one clearly server-only module.
- UI components never import service-role, gateway-secret, or admin-only modules.
- Shared validation schemas are reusable by route handlers, server actions, and forms.
- Database types should be generated from the Supabase schema.

## 3. Route groups

`app/(public)` groups customer routes without changing URLs. `app/admin/(protected)` shares authorization-aware admin layout and navigation. Authentication must still be checked within sensitive server actions and route handlers; layout checks alone are insufficient.

## 4. Service boundaries

### Booking domain

- `availability.ts`: calculate displayable candidates.
- `pricing.ts`: calculate authoritative quotes.
- `holds.ts`: call the atomic database hold function.
- `transitions.ts`: validate booking state changes.

### Payments domain

- `client.ts`: authenticated provider requests with timeouts.
- `initialize.ts`: create provider checkout for a valid hold.
- `verify.ts`: retrieve and validate transaction data.
- `webhook.ts`: verify raw-body signature and parse supported events.
- `fulfill.ts`: single idempotent path used by callback and webhook.

### Authentication domain

- `require-admin.ts`: verify session and admin membership.
- `session.ts`: session utilities and redirect behavior.

## 5. Supabase client separation

Use distinct constructors:

- browser client for safe session/browser operations;
- server session client for authenticated server rendering;
- service-role client for narrow trusted backend operations.

Mark the service-role module server-only and do not re-export it from a general barrel file.

## 6. Suggested environment variables

```dotenv
NEXT_PUBLIC_APP_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
PAYSTACK_SECRET_KEY=
PAYSTACK_WEBHOOK_SECRET=
RESEND_API_KEY=
EMAIL_FROM=
BUSINESS_TIME_ZONE=Africa/Lagos
INTERNAL_CRON_SECRET=
BOOKING_SUCCESS_SIGNING_SECRET=
```

Depending on Paystack's configured signing model, the webhook secret may be the Paystack secret key rather than a separate value; the implementation should follow the provider configuration. Never commit populated environment files.

## 7. Testing placement

- Unit tests cover pure pricing, time, and transition functions.
- Integration tests run against a disposable database and verify RLS/functions.
- Concurrency tests issue simultaneous overlapping hold attempts.
- End-to-end tests exercise browser flows with provider test fixtures/mocks where appropriate.

Keep factories and fixtures close to `tests/` and never use production customer data.

## 8. Naming conventions

- Database: `snake_case`.
- TypeScript variables/functions: `camelCase`.
- React components/types: `PascalCase`.
- Routes/folders: lowercase kebab-case where words are needed.
- Environment variables: `UPPER_SNAKE_CASE`.
- Booking/payment status strings exactly match PostgreSQL enums.

## 9. Import direction

```text
app routes/components
        ↓
domain services and validation
        ↓
integration clients / database functions
```

Integration modules must not import UI code. Pure domain utilities should avoid framework dependencies where possible, making them easy to test.

## 10. Documentation ownership

- `PRD.md`: user needs, scope, and acceptance criteria.
- `TRD.md`: architecture, security, APIs, and quality requirements.
- `APP_FLOW.md`: journeys, branches, and state transitions.
- `SUPABASE_BACKEND_SCHEMA.md`: data model, constraints, RLS, and migrations.
- `IMPLEMENTATION_PLAN.md`: delivery sequence and readiness gates.
- `PROJECT_STRUCTURE.md`: repository organization and code boundaries.

When a cross-cutting decision changes, update every affected document in the same change.
