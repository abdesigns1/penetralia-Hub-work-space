# Workspace Booking Platform — Product Requirements Document

**Version:** 1.0  
**Status:** Draft for implementation  
**Product:** Guest booking platform for rentable spaces  
**Related documents:** `TRD.md`, `APP_FLOW.md`, `SUPABASE_BACKEND_SCHEMA.md`, `IMPLEMENTATION_PLAN.md`, `PROJECT_STRUCTURE.md`

## 1. Product summary

The Workspace Booking Platform enables customers to discover, reserve, and pay for rentable spaces without creating an account. Initial space categories include workspaces/offices, podcast studios, training rooms, meeting rooms, and event spaces.

The platform also provides a protected admin dashboard for the business to manage spaces, schedules, blocked periods, bookings, and payment status.

## 2. Product goal

Deliver a simple and trustworthy booking experience that:

- requires no customer registration;
- presents accurate, real-time availability;
- prevents overlapping reservations;
- verifies payment before confirming a booking;
- sends reliable booking confirmation emails; and
- gives a small admin team full operational control.

## 3. Success measures

Initial product success should be measured using:

- booking completion rate;
- payment success rate;
- number of double bookings (target: zero);
- confirmation-email delivery rate;
- median time to complete a booking;
- number of support requests per booking; and
- admin time required to manage schedules and bookings.

Numeric targets should be agreed after baseline traffic and operational data are available.

## 4. Users and roles

### 4.1 Guest customer

Customers do not create accounts. They can:

- browse and filter active spaces;
- view photos, amenities, capacity, rules, and pricing;
- select a date, start time, and duration;
- enter contact and optional booking details;
- pay through Paystack;
- view a booking result; and
- receive confirmation by email.

Customers cannot access other customers' information, internal schedules, admin tools, or payment records.

### 4.2 Administrator

Approximately one or two administrators authenticate using Supabase Auth. An administrator can:

- view dashboard summaries and upcoming bookings;
- search, filter, inspect, modify, and cancel bookings;
- view payment and booking statuses;
- create, edit, activate, or deactivate spaces;
- manage pricing, amenities, capacity, and duration rules;
- configure weekly opening hours;
- block full days or specific time periods; and
- resend booking confirmation emails.

Refund execution may be added later. In the MVP, cancelling a paid booking must not automatically imply that a refund has occurred.

## 5. Customer experience requirements

### 5.1 Homepage

The homepage should explain the offering, display space categories or featured spaces, summarize how booking works, and provide a prominent **Book a Space** call to action.

### 5.2 Space catalogue

Each active space card should show:

- primary image;
- name and category;
- short description;
- capacity;
- starting price;
- key amenities; and
- a link to view details.

Customers should be able to filter by category.

### 5.3 Space details

Each space page should include:

- image gallery;
- description and location;
- capacity and amenities;
- pricing basis;
- minimum and maximum durations;
- booking increment;
- operating hours;
- rules or usage notes; and
- a booking call to action.

### 5.4 Availability and quote

The customer selects a date, start time, and permitted duration. The system calculates the end time and server-authoritative total price. Availability must account for weekly hours, blocked periods, active booking holds, and confirmed bookings.

Displayed availability is advisory until the temporary hold is successfully created.

### 5.5 Booking form

Required fields:

- full name;
- email address; and
- phone number.

Optional fields:

- company or organisation;
- purpose of booking; and
- additional notes.

The final review must display the space, local date/time, duration, and total before payment.

### 5.6 Temporary reservation

When checkout starts, the server creates a `pending_payment` booking that holds the selected interval for 15 minutes. If verified payment is not received before `hold_expires_at`, the booking becomes `expired` and the interval is released.

### 5.7 Payment and confirmation

Paystack is the MVP payment provider. A return to the success page is not proof of payment. The application must verify the transaction server-side, compare the reference, amount, currency, and status, and then confirm the booking.

The customer should receive:

- a clear success or pending-verification page;
- a unique booking reference; and
- a confirmation email after the booking is confirmed.

## 6. Admin requirements

### 6.1 Dashboard

Show today's bookings, upcoming bookings, status totals, recent activity, active spaces, and confirmed revenue for a selected period.

### 6.2 Booking management

Provide table and, if feasible in the MVP, calendar views. Filters should include date range, space, booking status, and payment status.

A booking detail view should show customer details, interval, amount, payment history, and administrative actions. Modifying a time or space must re-run availability validation and overlap protection.

### 6.3 Space and availability management

Administrators can manage space content, media, pricing, duration rules, weekly schedules, and one-off blocked periods. Deactivation hides a space from new customers but must preserve historical bookings.

## 7. Status definitions

### Booking status

| Status            | Meaning                                                      |
| ----------------- | ------------------------------------------------------------ |
| `pending_payment` | A temporary hold exists and payment is not yet verified.     |
| `confirmed`       | Payment was verified and the reservation is valid.           |
| `cancelled`       | An administrator cancelled the booking.                      |
| `expired`         | The unpaid hold elapsed.                                     |
| `completed`       | The confirmed booking interval has passed and was completed. |

### Payment status

| Status     | Meaning                                                |
| ---------- | ------------------------------------------------------ |
| `pending`  | Payment was initialized but not verified.              |
| `success`  | Provider verification succeeded.                       |
| `failed`   | Provider reported or verification established failure. |
| `refunded` | Funds were returned.                                   |
| `reversed` | The provider reversed the transaction.                 |

Booking and payment states remain separate.

## 8. Business rules

- The business time zone is configurable; initial deployment uses `Africa/Lagos`.
- The database stores instants as UTC timestamps and the UI displays business-local time.
- All availability and pricing decisions are made on the server.
- Only `pending_payment` holds that have not expired and `confirmed` bookings block availability.
- Adjacent bookings are allowed: an interval ending at 12:00 does not conflict with one beginning at 12:00.
- Payment amounts are stored in major currency units in PostgreSQL and converted to Paystack subunits only at the provider boundary.
- Customer contact data is collected only for booking operations and must not be publicly readable.
- Cancellation does not automatically change payment status or initiate a refund.

## 9. Notifications

MVP email: confirmed-booking receipt containing customer name, booking reference, space, local date/time, amount paid, and business contact details.

Future notifications may include reminders, modifications, cancellations, and refunds.

## 10. Non-functional requirements

- Responsive and accessible customer and admin interfaces.
- Server-side validation for all mutations.
- Database-level prevention of overlapping active reservations.
- Idempotent payment processing and webhook handling.
- No service-role or payment secret exposed to the browser.
- Audit-friendly payment and booking records.
- Graceful recovery when payment verification or email delivery is delayed.
- Reasonable performance on common mobile connections.

## 11. MVP scope

Included:

- guest browsing and booking;
- one business location/time zone;
- hourly or increment-based pricing;
- Paystack payment initialization and verification;
- confirmation email;
- admin authentication and core management tools;
- weekly schedules and one-off blocks; and
- automatic expiry of unpaid holds.

## 12. Out of scope for MVP

- customer accounts;
- subscriptions or memberships;
- recurring bookings;
- coupons and dynamic pricing;
- multi-currency checkout;
- multi-location time zones;
- automated refunds;
- marketplace/vendor accounts; and
- native mobile applications.

## 13. Acceptance criteria

The MVP is ready when:

1. A guest can complete a paid booking without registering.
2. Two concurrent requests cannot hold or confirm overlapping times for one space.
3. A booking is confirmed only after server-side Paystack verification.
4. Duplicate callbacks or webhooks do not duplicate fulfillment or emails.
5. Unpaid holds expire and become bookable again.
6. Admin-only pages and mutations reject unauthenticated or non-admin users.
7. Administrators can manage spaces, schedules, blocks, and bookings.
8. Confirmed customers receive the correct booking details by email.
9. All critical flows work on mobile and desktop.

## 14. Open product decisions

- Final cancellation and refund policy.
- Whether taxes, deposits, or service fees apply.
- Whether administrators may override conflicts.
- Final email sender domain and support contact.
- Required retention period for customer and gateway data.
