# SHL HRM

The Human Resource Management application for Social House Learning. This
repository is separate from the SHL CRM and gateway repositories.

## Foundation

- Next.js App Router, TypeScript, Tailwind CSS, and the shared SHL Supabase
  project.
- The sign-in form checks Admin and HR credentials from server environment
  variables and employee credentials from `data/employees.json`. It creates a
  signed, HTTP-only session cookie with an eight-hour expiry; it does not
  create Supabase Auth users.
- HRM data continues to use the shared Supabase project and public
  anon/publishable key. The public-data access section below explains the
  limits of that setup.
- Reuses the existing `public.organizations` table to resolve the single
  `Social House Learning` organization; the `public.profiles` table and CRM
  schema are not modified.
- HRM-only `employees`, `departments`, `designations`, `attendance`,
  `leave_requests`, and `holidays` tables use organization-scoped RLS; settings
  are stored separately in `hrm_settings`.
- Dashboard metrics are queried from Supabase; empty tables show zero and
  appropriate empty states.

## Local setup

1. Copy `.env.example` to `.env.local`. Set the Supabase URL and anon key from
   the existing SHL project, the Admin and HR credentials, and a long random
   `AUTH_SECRET`. Never commit `.env.local` or put service-role keys in the app.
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

   Open `http://localhost:3000/login`. If the development port is occupied,
   Next.js prints the port it selected. Choose Employee, HR, or Admin and sign
   in with the matching account. Employee credentials are read from
   `data/employees.json`.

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

The signed portal cookie protects the app pages and server actions. The
public-access migration still grants anonymous read/write access to HRM records
for the single `Social House Learning` organization. The cookie does not
protect direct requests to Supabase; anyone who can reach its API can view,
create, update, and delete SHL HRM records, including employee personal data.
This setup is suitable only for a demo until database access is moved behind a
proper authenticated data layer. CRM and shared organization/profile tables
are not granted public access.

Employee passwords in the JSON credential file are plain text. Use demo
credentials only there; do not commit real employee passwords.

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
