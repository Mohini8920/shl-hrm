# SHL HRM

The Human Resource Management application for Social House Learning. The HRM
app uses Supabase Auth for sign-in and Supabase for HRM data.

## Access and authentication

- Only Admin and HR can sign in. Admin uses the `admin` profile role; HR maps
  to the existing `manager` profile role. Employee records remain HRM data and
  do not have a separate sign-in option.
- User identity comes from Supabase Auth. The application validates the
  authenticated user and reads that user's organization and role through
  `get_my_hrm_profile()`. Portal selection does not grant authorization.
- HRM data and the Task Management and Performance Management modules are
  protected by organization-scoped row-level security. Task and performance
  mutations also verify manager/admin permissions and reviewer ownership.
- Sign-in requires the account's real email address; employee IDs are not
  resolved through an unauthenticated lookup.
- The sign-in page includes Supabase password recovery. Set
  `NEXT_PUBLIC_APP_ORIGIN` to the app's origin and add
  `http://localhost:3000/auth/callback` plus the deployed callback URL to the
  Supabase Auth redirect allow-list. Include `/hrm` in the deployed callback
  path when using the gateway base path.
- Provision identities through Supabase Auth. Never put a service-role key in
  application or browser configuration, or insert identities directly into
  `auth.users`.

Earlier commits contained plaintext passwords in employee data. Treat those
credentials as exposed and rotate them if they were active; removing them from
the current tree does not remove them from Git history.

## Local setup

1. Start an isolated local Supabase stack and configure
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from
   that local stack. The older `NEXT_PUBLIC_SUPABASE_ANON_KEY` name is also
   accepted. Never use shared or production credentials for local testing.
2. The foundation migration expects `public.organizations` and
   `public.profiles`; provide them with local-only test fixtures.
3. Apply the repository migrations chronologically only to the isolated local
   database. The historical `20261209180000_enable_public_hrm_access.sql`
   briefly grants anonymous access; later authentication migrations remove
   that access. The `20261211100000_harden_hrm_auth.sql` integration migration
   precedes main's `20261211103000_authenticate_hrm_access.sql`; the latter
   defines the Admin/HR authenticated policy model. The subsequent
   `20261211110000_reconcile_hrm_auth_permissions.sql` removes the earlier
   direct leave-review policy and column grants so reviews use the authenticated
   RPC path. Do not stop a test database between these migrations. Shared
   migration deployment history is not recorded here; confirm applied
   versions with the database owner before any shared rollout. The new payroll
   migration adds HR/Admin-only payroll runs and employee entries. Payroll
   actions stay disabled unless `HRM_PAYROLL_LIVE_ENABLED=true` is set in the
   server environment. Enter gross pay and deductions manually; net pay is
   their difference. A different HR/Admin must approve the draft than the user
   who created it. Marking a run paid records its status but does not transfer
   funds. No statutory or tax calculations are performed.
4. Create fictional local Auth users with the local Supabase Auth/admin
   interface, then link their UUIDs to local profiles and employee records.
   Never create Auth identities with SQL.
5. To exercise the one-time provisioner locally, set
   `SUPABASE_SECRET_KEY`, `ADMIN_ID`, `ADMIN_PASSWORD`, `HR_ID`, and
   `HR_PASSWORD` in ignored `.env.local`, then run:

   ```sh
   npm run provision:hrm-users
   ```

   It creates or updates the Auth users and their `public.profiles` rows for
   the local Social House Learning organization. It prints role-level success
   only. Remove the secret key and bootstrap credentials after use; never put
   the secret key in a deployment environment or any `NEXT_PUBLIC_` variable.
6. Install dependencies and start the app:

   ```sh
   npm ci
   npm run dev
   ```

   Open `http://localhost:3000/login`. If the development port is occupied,
   Next.js prints the port it selected.

No shared-database migration, account provisioning, or deployment is
authorized by this branch. Before rollout, confirm the HR-to-Manager mapping,
review the migrations with the shared-schema owners, and reconcile existing
accounts to real work emails and profiles.

## Modules

- Dashboard, employee records, departments, designations, attendance, leave
  management, holiday calendar, and HRM settings.
- Payroll backend: HR/Admin-only draft, approval, and paid workflows. It stores
  manually entered gross pay and deductions; there is no payroll UI or tax
  calculation or payment transfer yet. Approval requires a different HR/Admin
  from the creator.
- Task Management and Performance Management: HR/Admin only, with
  organization isolation and reviewer ownership enforced by server actions and
  row-level security.

## Checks

```sh
npm run lint
npx next typegen
npx tsc --noEmit
npm run build
git diff --check
```
