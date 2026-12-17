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
- Production is hosted under `/hrm`; use
  <https://shl-hrm.vercel.app/hrm/login>. Only existing Admin and HR accounts
  are supported; interns do not have a separate production role.
- Provision identities through Supabase Auth. Never put a service-role key in
  application or browser configuration, or insert identities directly into
  `auth.users`.

Earlier commits contained plaintext passwords in employee data. Treat those
credentials as exposed and rotate them if they were active; removing them from
the current tree does not remove them from Git history.

## Local setup

1. Install Docker Desktop and the Supabase CLI. Local development does not
   require access to the shared Supabase project or Vercel.
2. From this directory, start and initialize the isolated local stack:

   ```sh
   supabase start
   supabase db reset
   ```

   Review the migration set before resetting. In particular,
   `20261210120000_extend_holidays_calendar.sql` is marked for team review.
   `db reset` applies every migration to this local database.

   The local-only bootstrap migration creates the shared `organizations` and
   `profiles` tables expected by HRM. `seed.sql` adds the fictional local
   organization. Never run `supabase link` or `supabase db push` for this
   project as part of intern setup.
3. Run `supabase status` and use its local API URL, `anon` key, and
   `service_role` key in ignored `.env.local`:

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local anon key>
   SUPABASE_SECRET_KEY=<local service_role key>
   ADMIN_ID=admin.local@example.test
   ADMIN_PASSWORD=<local-only password>
   HR_ID=hr.local@example.test
   HR_PASSWORD=<local-only password>
   NEXT_PUBLIC_APP_ORIGIN=http://localhost:3000
   NEXT_PUBLIC_BASE_PATH=
   ```

   Do not copy production Supabase URLs or keys into this file.
4. Install dependencies, provision fictional local accounts, and start the app:

   ```sh
   npm ci
   npm run provision:hrm-users
   npm run dev
   ```

   Open `http://localhost:3000/login`. The provisioner refuses a remote
   Supabase URL unless `ALLOW_REMOTE_HRM_PROVISIONING=1` is explicitly set
   after approval. Remove local secret and bootstrap credentials after use.

The historical `20261209180000_enable_public_hrm_access.sql` briefly grants
anonymous access; later authentication migrations remove that access. The
`20261211100000_harden_hrm_auth.sql` integration migration precedes
`20261211103000_authenticate_hrm_access.sql`, which defines the Admin/HR
authenticated policy model. The subsequent
`20261211110000_reconcile_hrm_auth_permissions.sql` removes the earlier direct
leave-review policy and column grants so reviews use the authenticated RPC
path. Keep the local database running while these migrations are applied.

Shared migration deployment history is not recorded here. Production database
changes, account provisioning, and deployment require explicit project-owner
approval; confirm applied migration versions with the database owner before
any shared rollout.

## Modules

- Dashboard, employee records, departments, designations, attendance, leave
  management, holiday calendar, and HRM settings.
- Payroll backend: HR/Admin-only draft, approval, and paid workflows. It stores
  manually entered gross pay and deductions; there is no payroll UI or tax
  calculation or payment transfer yet. Actions stay disabled unless
  `HRM_PAYROLL_LIVE_ENABLED=true` is set in the server environment. Approval
  requires a different HR/Admin from the creator; marking a run paid only
  records its status and does not transfer funds.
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
