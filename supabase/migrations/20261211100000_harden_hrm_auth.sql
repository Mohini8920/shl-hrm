begin;

create or replace function public.get_my_hrm_profile()
returns table (
  organization_id uuid,
  full_name text,
  role text
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.organization_id, p.full_name, p.role
  from public.profiles p
  where p.id = (select auth.uid());
$$;

revoke all on function public.get_my_hrm_profile() from public, anon, authenticated;
grant execute on function public.get_my_hrm_profile() to authenticated;

drop policy if exists "Public HRM access for SHL departments" on public.departments;
drop policy if exists "Public HRM access for SHL designations" on public.designations;
drop policy if exists "Public HRM access for SHL employees" on public.employees;
drop policy if exists "Public HRM access for SHL attendance" on public.attendance;
drop policy if exists "Public HRM access for SHL leave requests" on public.leave_requests;
drop policy if exists "Public HRM access for SHL holidays" on public.holidays;
drop policy if exists "Public HRM access for SHL settings" on public.hrm_settings;

drop policy if exists "HRM members read departments" on public.departments;
drop policy if exists "HRM managers manage departments" on public.departments;
drop policy if exists "HRM members read designations" on public.designations;
drop policy if exists "HRM managers manage designations" on public.designations;
drop policy if exists "HRM members read employees" on public.employees;
drop policy if exists "HRM managers manage employees" on public.employees;
drop policy if exists "Employees and managers read attendance" on public.attendance;
drop policy if exists "HRM managers manage attendance" on public.attendance;
drop policy if exists "Employees and managers read leave requests" on public.leave_requests;
drop policy if exists "Employees apply for own leave" on public.leave_requests;
drop policy if exists "HRM managers review leave requests" on public.leave_requests;
drop policy if exists "HRM members read holidays" on public.holidays;
drop policy if exists "HRM managers manage holidays" on public.holidays;
drop policy if exists "HRM members read settings" on public.hrm_settings;
drop policy if exists "HRM managers manage settings" on public.hrm_settings;

drop function if exists public.hrm_public_organization_id();

create policy "HRM members read departments"
  on public.departments for select to authenticated
  using (public.is_hrm_member(organization_id));
create policy "HRM managers manage departments"
  on public.departments for all to authenticated
  using (public.can_manage_hrm(organization_id))
  with check (public.can_manage_hrm(organization_id));

create policy "HRM members read designations"
  on public.designations for select to authenticated
  using (public.is_hrm_member(organization_id));
create policy "HRM managers manage designations"
  on public.designations for all to authenticated
  using (public.can_manage_hrm(organization_id))
  with check (public.can_manage_hrm(organization_id));

create policy "HRM members read employees"
  on public.employees for select to authenticated
  using (
    public.can_manage_hrm(organization_id)
    or public.is_hrm_employee(organization_id, id)
  );
create policy "HRM managers manage employees"
  on public.employees for all to authenticated
  using (public.can_manage_hrm(organization_id))
  with check (public.can_manage_hrm(organization_id));

create policy "Employees and managers read attendance"
  on public.attendance for select to authenticated
  using (
    public.can_manage_hrm(organization_id)
    or public.is_hrm_employee(organization_id, employee_id)
  );
create policy "HRM managers manage attendance"
  on public.attendance for all to authenticated
  using (public.can_manage_hrm(organization_id))
  with check (public.can_manage_hrm(organization_id));

create policy "Employees and managers read leave requests"
  on public.leave_requests for select to authenticated
  using (
    public.can_manage_hrm(organization_id)
    or public.is_hrm_employee(organization_id, employee_id)
  );
create policy "Employees apply for own leave"
  on public.leave_requests for insert to authenticated
  with check (
    public.is_hrm_member(organization_id)
    and public.is_hrm_employee(organization_id, employee_id)
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and review_note is null
  );
create policy "HRM managers review leave requests"
  on public.leave_requests for update to authenticated
  using (
    public.can_manage_hrm(organization_id)
    and status = 'pending'
    and not public.is_hrm_employee(organization_id, employee_id)
  )
  with check (
    public.can_manage_hrm(organization_id)
    and status in ('approved', 'rejected')
    and reviewed_by = (select auth.uid())
    and reviewed_at is not null
    and length(coalesce(review_note, '')) <= 1000
    and not public.is_hrm_employee(organization_id, employee_id)
  );

create policy "HRM members read holidays"
  on public.holidays for select to authenticated
  using (public.is_hrm_member(organization_id));
create policy "HRM managers manage holidays"
  on public.holidays for all to authenticated
  using (public.can_manage_hrm(organization_id))
  with check (public.can_manage_hrm(organization_id));

create policy "HRM members read settings"
  on public.hrm_settings for select to authenticated
  using (public.is_hrm_member(organization_id));
create policy "HRM managers manage settings"
  on public.hrm_settings for all to authenticated
  using (public.can_manage_hrm(organization_id))
  with check (public.can_manage_hrm(organization_id));

revoke all on
  public.departments, public.designations, public.employees,
  public.attendance, public.leave_requests, public.holidays, public.hrm_settings
  from public, anon, authenticated;
grant select, insert, update, delete on
  public.departments, public.designations, public.employees,
  public.attendance, public.holidays, public.hrm_settings
  to authenticated;
grant select, insert on public.leave_requests to authenticated;
grant update (status, reviewed_by, reviewed_at, review_note)
  on public.leave_requests to authenticated;

commit;
