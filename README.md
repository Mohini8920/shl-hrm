# SHL HRM

The Human Resource Management application for Social House Learning. This
repository is separate from the SHL CRM and gateway repositories.

## Foundation

- Next.js App Router, TypeScript, Tailwind CSS, and Supabase SSR authentication.
- Google OAuth sign-in, callback handling, protected routes, and sign-out.
- Uses the existing `public.organizations`, `public.profiles`, and Supabase Auth
  from the shared SHL Supabase project; it does not create duplicate identity
  or organization tables.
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
2. In Supabase **Authentication → URL Configuration**, allow the callback URL
   for the actual local dev port (normally
   `http://localhost:3000/auth/callback`; this workspace smoke test used
   `http://localhost:4100/auth/callback`). Google is the shared provider; do
   not create a second Auth project.
3. Review
   `supabase/migrations/20261209153000_create_hrm_foundation.sql`. It expects
   the existing `public.organizations` and `public.profiles` tables and only
   creates HRM tables, helper functions, and RLS policies. Apply it once to the
   existing SHL Supabase project after confirming the CRM schema is present.
   Do not rerun the CRM schema migration.
4. Ensure the signed-in user has a profile with `organization_id` set in the
   shared `profiles` table. HRM does not auto-create organizations, profiles,
   or employee records.
5. Install and start the app:

   ```sh
   npm install
   npm run dev
   ```

   Open `http://localhost:3000`. If the development port is occupied, Next.js
   prints the port it selected.

## Modules

- Dashboard: employee, active employee, department, attendance, and pending
  leave counts plus actual upcoming holidays and recent leave requests.
- Employees: create, view, edit, and delete employee records; optionally link
  an employee to an existing shared SHL profile.
- Departments and designations: organization-scoped CRUD.
- Attendance: managers/admins record and manage daily attendance.
- Leave management: employees linked to a shared profile can apply for leave;
  managers/admins can approve or reject pending requests.
- Holiday calendar: organization-scoped CRUD.
- HRM settings: organization timezone, workday hours, and leave-year start.

The initial app does not create seed records. HR managers should add real
departments, designations, and employees before using attendance and leave
features. Employees need a linked `profile_id` to apply for leave.

## Roles and data access

HRM reuses the shared profile roles: `admin`, `manager`, and `member`. Admins
and managers manage HRM records. Members can read organization records, view
their own attendance/leave, and apply for leave when linked to an employee
record. Leave decisions are made by an RLS-checked database function.

The shared CRM onboarding process provisions a user's `organization_id`.
Adding a user to HRM therefore does not create a second profile or bypass the
shared organization's access controls.

## Vercel and future gateway

Set the two Supabase public environment variables in the HRM Vercel project.
For future gateway deployment, set `NEXT_PUBLIC_BASE_PATH=/hrm` at build time
and set `NEXT_PUBLIC_APP_ORIGIN` to the Gateway's canonical HTTPS origin.
Allow the matching `/hrm/auth/callback` URL in Supabase. The common CRM/HRM
switcher appears in the sidebar when this base path is enabled.

## Checks

```sh
npm run lint
npx tsc --noEmit
npm run build
```
