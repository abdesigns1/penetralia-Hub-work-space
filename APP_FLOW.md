# Workspace Booking Platform — Application Flow

**Version:** 1.0  
**Primary actors:** Guest customer, administrator, Paystack, application server

## 1. Guest booking journey

```text
Homepage
  → Browse/filter spaces
  → View space details
  → Select date
  → Fetch availability
  → Select start time and duration
  → Review server-calculated quote
  → Enter contact details
  → Final availability check
  → Create 15-minute hold
  → Initialize Paystack payment
  → Complete provider checkout
  → Server verification/webhook
  → Confirm booking
  → Send confirmation email
  → Show success
```

### Step details

1. The customer opens an active space.
2. The UI requests available choices for a business-local date.
3. The server returns valid starts and durations after schedules, blocks, bookings, and holds are considered.
4. The customer selects a start and duration; the server returns the authoritative end and price.
5. The customer submits contact information.
6. The server validates inputs and attempts to create an atomic hold.
7. If the interval was taken meanwhile, the customer returns to availability selection.
8. On success, the application initializes Paystack and redirects to checkout.
9. The return endpoint and webhook both invoke the same idempotent verification service.
10. Only verified payment changes the payment to `success` and booking to `confirmed`.
11. Confirmation email is queued/sent once and a protected success page is shown.

## 2. Availability request

```text
Customer chooses date
  → Validate space/date/duration
  → Load weekly operating hours
  → Convert local boundaries to UTC
  → Remove blocked periods
  → Remove confirmed bookings
  → Remove unexpired payment holds
  → Generate starts by booking increment
  → Return available choices
```

An availability response is a snapshot, not a guarantee. Only successful hold creation reserves the interval.

## 3. Hold creation

```text
Submit booking details
  → Validate and normalize input
  → Reload space and pricing rules
  → Begin database transaction
  → Recheck schedule and blocks
  → Insert pending booking with hold_expires_at
  → Exclusion constraint checks overlap
     ├─ Conflict: roll back and return “slot no longer available”
     └─ Success: commit and return booking reference/amount/expiry
```

The client cannot supply a trusted status, total, or expiry.

## 4. Successful payment

```text
Paystack reports success
  → Validate webhook signature or verify callback reference
  → Fetch authoritative transaction
  → Match reference, amount, currency, and status
  → Lock payment and booking rows
  → If already fulfilled, return success (idempotent)
  → Mark payment success
  → Confirm booking if conflict-safe
  → Commit
  → Queue/send confirmation email once
```

The browser redirect alone never confirms a booking.

## 5. Failed or abandoned payment

```text
Payment fails or customer leaves checkout
  → Booking remains pending until expiry
  → Availability ignores hold after hold_expires_at
  → Scheduled expiry marks booking expired
  → Slot becomes available
```

A customer may retry payment only while the hold remains valid, subject to payment-attempt policy.

## 6. Delayed payment after hold expiry

```text
Verified success arrives after expiry
  → Lock booking and check interval
     ├─ Still conflict-free: confirm according to business policy
     └─ Interval taken: do not confirm; flag for admin review/refund
```

The implementation must not overwrite another valid reservation.

## 7. Confirmation page flow

```text
Paystack callback
  → Server verifies reference
     ├─ Confirmed: redirect to protected success page
     ├─ Still processing: show pending-verification state and poll/retry safely
     └─ Failed/invalid: show retry or support guidance
```

Customer details must not be retrievable using an easily guessed booking reference alone.

## 8. Admin authentication

```text
/admin/login
  → Supabase authentication
  → Check admin_profiles membership
     ├─ Not an admin: deny access/sign out
     └─ Admin: open dashboard
```

Every protected page and mutation repeats server-side authorization.

## 9. Admin booking management

```text
Bookings list/calendar
  → Filter/search
  → Open booking
  → View customer, interval, status, and payments
  → Choose action
     ├─ Cancel: update booking; payment remains independently tracked
     ├─ Modify: recheck rules and overlap, then update atomically
     ├─ Complete: apply valid status transition
     └─ Resend email: enqueue a new delivery attempt
```

All sensitive changes should record the acting admin, timestamp, and reason where relevant.

## 10. Space and schedule management

```text
Admin opens a space
  → Create/edit content and booking rules
  → Configure weekly opening intervals
  → Add/remove one-off blocked periods
  → Validate affected future bookings
  → Save
```

Deactivating a space stops new bookings but preserves existing records. Schedule or block changes that conflict with confirmed bookings require an explicit warning and business decision.

## 11. Status transition rules

### Booking

```text
pending_payment → confirmed
pending_payment → expired
pending_payment → cancelled
confirmed       → completed
confirmed       → cancelled
```

Other transitions require a documented administrative repair process.

### Payment

```text
pending → success
pending → failed
success → refunded
success → reversed
```

## 12. Error experience

- **Slot conflict:** preserve entered contact data and ask the customer to select another time.
- **Payment initialization error:** keep the hold until expiry and offer a safe retry.
- **Verification delay:** display “payment is being verified,” never an unverified success.
- **Email failure:** keep the booking confirmed and retry email separately.
- **Admin mutation conflict:** show the current record and require the admin to retry from fresh data.
