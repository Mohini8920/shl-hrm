# SHL HRM

The Human Resource Management application for Social House Learning. This
repository is separate from the SHL CRM and gateway repositories.

## Foundation

- Next.js App Router, TypeScript, Tailwind CSS, and the shared SHL Supabase
  project.
- No HRM sign-in screen or route protection. HRM uses the public Supabase
  anon/publishable key and does not create duplicate identity or organization
  tables.
- Reuses the existing `public.organizations` table to resolve the single
  `Social House Learning` organization; the `public.profiles` table and CRM
  schema are not modified.
- HRM-only `employees`, `departments`, `designations`, `attendance`,
  `leave_requests`, and `holidays` tables use organization-scoped RLS; settings
  are stored separately in `hrm_settings`.
- Dashboard metrics are queried from Supabase; empty tables show zero and
  appropriate empty states.

## Local setup

1. Copy `.env.example` to `.env.local` and set
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from the
   existing SHL Supabase project. Do not copy service-role or secret keys into
   the application.
2. Apply these migrations in order to the existing SHL Supabase project:
   - `supabase/migrations/20261209153000_create_hrm_foundation.sql` expects the
     existing `public.organizations` and `public.profiles` tables.
   - `supabase/migrations/20261209180000_enable_public_hrm_access.sql` enables
     anonymous HRM CRUD, without creating organization/profile records or
     modifying CRM schema, tables, policies, functions, or triggers.

   Do not rerun CRM migrations.
3. Confirm exactly one organization named `Social House Learning` exists.
   The public resolver intentionally fails if there are zero or multiple
   matches.
4. Install and start the app:

   ```sh
   npm install
   npm run dev
   ```

   Open `http://localhost:3000`. If the development port is occupied, Next.js
   prints the port it selected. `/login` redirects to the HRM dashboard.

## Modules

- Dashboard: employee, active employee, department, attendance, and pending
  leave counts plus actual upcoming holidays and recent leave requests.
- Employees: create, view, edit, and delete employee records.
- Departments and designations: organization-scoped CRUD.
- Attendance: create and manage daily attendance.
- Leave management: create requests for employees and approve or reject
  pending requests.
- Holiday calendar: organization-scoped CRUD.
- HRM settings: organization timezone, workday hours, and leave-year start.

The app does not create seed records. Add real departments, designations, and
employees before using attendance and leave features.

## Public data access

The public-access migration grants anonymous read/write access to HRM records
for the single `Social House Learning` organization. RLS remains enabled and
rejects other organization IDs, but anyone who can reach the HRM site can view,
create, update, and delete SHL HRM records, including employee personal data.
Use this mode only with the explicit understanding that HRM data is public.
CRM and shared organization/profile tables are not granted public access.

## Vercel and future gateway

Set the two Supabase public environment variables in the HRM Vercel project.
For future gateway deployment, set `NEXT_PUBLIC_BASE_PATH=/hrm` at build time
and set `NEXT_PUBLIC_APP_ORIGIN` to the Gateway's canonical HTTPS origin.
The common CRM/HRM switcher appears in the sidebar when this base path is
enabled.

## Checks

```sh
npm run lint
npx tsc --noEmit
npm run build
```
