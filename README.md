# SHL HRM

The Human Resource Management application for Social House Learning. This
repository is separate from the SHL CRM and gateway repositories.

## Authentication and authorization

- User identity comes from the existing Supabase Auth service. The application
  validates the Auth user on the server and reads only that user's profile
  through `get_my_hrm_profile()`.
- The login portal choice is not an authorization source. Admin, Manager, and
  Employee access is derived from the trusted `profiles.role` value and
  enforced again by organization-scoped RLS policies.
- The existing HR portal option provisionally maps to a profile with the
  existing `manager` role for isolated local development and testing. This
  grants the same permissions as Manager and requires team approval before
  production deployment. Do not add a separate `hr` database role without an
  approved role and RLS design.
- Sign-in requires the account's real email address. The app does not resolve
  employee IDs to emails or expose an unauthenticated email lookup.
- Employees can read their own employee, attendance, and leave records, submit
  their own leave requests, and view organization-wide non-personal metadata.
  Admins and managers can manage organization records. Tasks and performance
  reviews are restricted to admins and managers.
- Never add a Supabase service-role key to application code or browser
  configuration. Provision identities through Supabase Auth; do not insert
  identities directly into `auth.users`.

The legacy `data/employees.json` now retains only identifiers and names for
manual reconciliation. It is not an authentication source. Earlier commits
contained plaintext passwords; treat those credentials as exposed and rotate
them if they are or were active. Removing values from the current tree does not
remove them from Git history.

## Local setup

1. Configure `NEXT_PUBLIC_SUPABASE_URL` and either
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   for the isolated local Supabase stack. Do not use shared or production
   credentials for local testing.
2. The HRM foundation migration expects the existing
   `public.organizations` and `public.profiles` tables. Use the local-only
   fixture in the isolated test project to provide those tables.
3. Apply the repository migrations in chronological order only to the
   isolated local database. The historical
   `20261209180000_enable_public_hrm_access.sql` migration grants anonymous
   access; the later `20261211100000_harden_hrm_auth.sql` migration removes
   that access and restores authenticated, role-based policies. Do not leave
   the local database between those migrations.
4. Create fictional local test users through the local Supabase Auth/admin
   interface, then link their Auth UUIDs to local profiles and employee
   records. Do not create Auth identities with SQL.
5. Install dependencies and start the app:

   ```sh
   npm ci
   npm run dev
   ```

   Open `http://localhost:3000`. If the development port is occupied, Next.js
   prints the port it selected.

No production migration, account provisioning, or deployment is authorized by
this branch. Before production rollout, obtain team approval for the provisional
HR-to-Manager mapping, review the security migration with the shared-schema
owners, and reconcile existing employee accounts to real work emails and
profiles.

## Modules

- Dashboard: management metrics for admins/managers and personal attendance
  and leave counts for employees.
- Employees: organization-wide management for admins/managers; employees can
  view only their own linked record.
- Departments and designations: organization-scoped metadata.
- Attendance: managers/admins can manage attendance; employees see only their
  own records.
- Leave management: employees submit their own requests; managers/admins
  review requests, with self-review blocked by the database function.
- Holiday calendar and HRM settings: organization-scoped, with management
  actions limited to admins/managers.
- Task Management and Performance Management: manager/admin only, with
  organization isolation and reviewer ownership enforced by RLS.

## Checks

```sh
npm run lint
npx next typegen
npx tsc --noEmit
npm run build
git diff --check
```
