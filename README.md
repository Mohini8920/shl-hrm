# SHL HRM

The Human Resource Management application for Social House Learning. This
repository is separate from the SHL CRM and gateway repositories.

## Foundation

- Next.js App Router, TypeScript, Tailwind CSS, and the shared SHL Supabase
  project.
- Email/password sign-in uses Supabase Auth and its server-managed session
  cookies. HRM verifies the Supabase user and existing organization profile;
  it does not create duplicate identity or organization tables.
- Reuses the existing `public.organizations` table to resolve the single
  `Social House Learning` organization; the `public.profiles` table and CRM
  schema are not modified.
- HRM-only `employees`, `departments`, `designations`, `attendance`,
  `leave_requests`, `holidays`, and settings use authenticated organization
  membership policies; manager-only changes remain role-scoped.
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
     temporary anonymous HRM CRUD for the existing single SHL organization.
   - `supabase/migrations/20261210120000_require_authenticated_hrm_access.sql`
     removes anonymous access and restores authenticated organization and
     manager policies. Apply this immediately after the public-access
     migration; the database remains public until this final migration runs.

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
   prints the port it selected. `/login` opens the SHL sign-in page; signed-in
   users with an HRM profile continue to the dashboard.

5. Create or enable email/password accounts in the existing Supabase Auth
   project and ensure each HRM user has a matching `public.profiles` row in the
   Social House Learning organization. For password recovery, set
   `NEXT_PUBLIC_APP_ORIGIN` to the app origin and add
   `<app-origin><base-path>/auth/callback` to Supabase Auth's allowed redirect
   URLs. For local development, allow `http://localhost:3000/auth/callback`.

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

## HRM data access

The earlier public-access migration opens anonymous CRUD for HRM records. The
authenticated-access migration closes that access and restores the existing
organization membership and manager policies. Apply all three migrations
before deploying this branch. Until the final migration is applied, anyone who
can reach the Supabase API can view and change SHL HRM records, including
employee personal data. CRM and shared organization/profile tables are not
modified by these migrations.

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
