# Workspace Booking Platform

Penetralia Hub's guest booking platform for workspaces, studios, meeting rooms, training rooms, and event spaces.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Supabase
- Paystack (server-side HTTP API)
- Resend

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template and add development credentials:

   ```bash
   cp .env.example .env.local
   ```

3. Start the Turbopack development server:

   ```bash
   npm run dev
   ```

Use `npm run lint` and `npm run build` before submitting changes. Never commit `.env.local` or expose server-only credentials through `NEXT_PUBLIC_*` variables.

## Admin authentication setup

The admin application uses invite-only Supabase email/password authentication. Public signup is not implemented.

1. Apply [`supabase/migrations/20260827085716_admin_auth_foundation.sql`](supabase/migrations/20260827085716_admin_auth_foundation.sql) in the Supabase SQL Editor or through the linked Supabase CLI.
2. In **Authentication → Users**, create the administrator with a private email address and a strong password, then mark the email as confirmed. Never commit that address to the repository.
3. In the Supabase SQL Editor, privately map that Auth user ID to an `owner` row in `public.admin_profiles`. The tracked seed intentionally contains no administrator identifiers.
4. Confirm **Email** authentication is enabled and public application signup remains unavailable.

The secret/service-role credential is restricted to server-only modules. Admin pages additionally require a verified Supabase session and a matching `admin_profiles` record.

## Formatting

```bash
npm run format
npm run format:check
```
