# SHL HRM

The Human Resource Management application for Social House Learning. The HRM
app uses Supabase Auth for sign-in and the shared Supabase project for HRM data.

## Access and data

- Only Admin and HR can sign in. An Admin uses the `admin` profile role; HR uses
  the existing `manager` profile role. Employee records remain HRM data and do
  not have a separate sign-in option.
- Passwords and sessions are managed by Supabase Auth. The app checks each
  signed-in user's organization and role in `public.profiles`.
- Employee, attendance, leave, department, designation, holiday, and settings
  records are stored in Supabase and protected by organization-scoped RLS.
- No service-role key or account password is used by browser code. The public
  Supabase key is safe to expose only because the database policies restrict
  each request to an authenticated HRM account.

## Local setup

1. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the SHL Supabase project. The
   older `NEXT_PUBLIC_SUPABASE_ANON_KEY` name is also accepted.
2. In the existing SHL Supabase project, apply the HRM foundation migration and
   the holiday extension migration. The foundation expects the existing
   `public.organizations` and `public.profiles` tables.
3. Apply `supabase/migrations/20261211103000_authenticate_hrm_access.sql` after
   the foundation. It removes anonymous HRM table access and restores
   authenticated, organization-scoped policies. The older
   `20261209180000_enable_public_hrm_access.sql` is a legacy demo migration:
   skip it on a new setup. If it was applied already, the new authentication
   migration removes its public policies and grants.
4. Create the initial Admin and HR Auth accounts with the one-time provisioner.
   In `.env.local`, temporarily set `SUPABASE_SECRET_KEY`, `ADMIN_ID`,
   `ADMIN_PASSWORD`, `HR_ID`, and `HR_PASSWORD`. The Admin and HR credentials
   already in the ignored local environment can be reused. Then run:

   ```sh
   npm run provision:hrm-users
   ```

   The script creates or updates the Supabase Auth users and their
   `public.profiles` rows for the `Social House Learning` organization. It
   prints role-level success only, never passwords. After it succeeds, remove
   the secret key and the four bootstrap credential variables from
   `.env.local`. Keep only the project URL and public key for app runtime.
   Never put the secret key in Vercel or any `NEXT_PUBLIC_` variable.
5. Install and start the app:

   ```sh
   npm install
   npm run dev
   ```

   Open `http://localhost:3000/login` and select HR or Admin. If the project
   URL and public key are missing, sign-in and workspace data cannot connect.

## Modules

- Dashboard: employee, active employee, department, attendance, and pending
  leave counts plus upcoming holidays and recent leave requests.
- Employees: create, view, edit, and delete employee records.
- Departments and designations: organization-scoped CRUD.
- Attendance: create and manage daily attendance.
- Leave management: create requests and review pending requests.
- Holiday calendar: organization-scoped CRUD.
- HRM settings: organization timezone, workday hours, and leave-year start.

## Deployment

Apply the database migrations and provision the two Auth users before deploying
the login build. The HRM app needs `NEXT_PUBLIC_SUPABASE_URL` and the public
publishable/anon key in its runtime environment. The provisioning secret
key is only for the one-time script and must not be deployed. For the shared
gateway, set `NEXT_PUBLIC_BASE_PATH=/hrm` at build time and
`NEXT_PUBLIC_APP_ORIGIN` to the Gateway's canonical HTTPS origin.

## Checks

```sh
npm run lint
npx tsc --noEmit
npm run build
```
