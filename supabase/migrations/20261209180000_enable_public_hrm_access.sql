create or replace function public.hrm_public_organization_id()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  matching_organizations bigint;
  target_organization_id uuid;
begin
  select count(*) into matching_organizations
  from public.organizations
  where name = 'Social House Learning';

  if matching_organizations <> 1 then
    raise exception 'Expected exactly one Social House Learning organization; found %', matching_organizations;
  end if;

  select id into target_organization_id
  from public.organizations
  where name = 'Social House Learning';

  return target_organization_id;
end;
$$;

revoke all on function public.hrm_public_organization_id() from public, anon, authenticated;
grant execute on function public.hrm_public_organization_id() to anon, authenticated;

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
drop policy if exists "HRM members read holidays" on public.holidays;
drop policy if exists "HRM managers manage holidays" on public.holidays;
drop policy if exists "HRM members read settings" on public.hrm_settings;
drop policy if exists "HRM managers manage settings" on public.hrm_settings;

create policy "Public HRM access for SHL departments"
on public.departments for all to anon, authenticated
using (organization_id = public.hrm_public_organization_id())
with check (organization_id = public.hrm_public_organization_id());

create policy "Public HRM access for SHL designations"
on public.designations for all to anon, authenticated
using (organization_id = public.hrm_public_organization_id())
with check (organization_id = public.hrm_public_organization_id());

create policy "Public HRM access for SHL employees"
on public.employees for all to anon, authenticated
using (organization_id = public.hrm_public_organization_id())
with check (organization_id = public.hrm_public_organization_id());

create policy "Public HRM access for SHL attendance"
on public.attendance for all to anon, authenticated
using (organization_id = public.hrm_public_organization_id())
with check (organization_id = public.hrm_public_organization_id());

create policy "Public HRM access for SHL leave requests"
on public.leave_requests for all to anon, authenticated
using (organization_id = public.hrm_public_organization_id())
with check (organization_id = public.hrm_public_organization_id());

create policy "Public HRM access for SHL holidays"
on public.holidays for all to anon, authenticated
using (organization_id = public.hrm_public_organization_id())
with check (organization_id = public.hrm_public_organization_id());

create policy "Public HRM access for SHL settings"
on public.hrm_settings for all to anon, authenticated
using (organization_id = public.hrm_public_organization_id())
with check (organization_id = public.hrm_public_organization_id());

grant select, insert, update, delete on
  public.departments,
  public.designations,
  public.employees,
  public.attendance,
  public.leave_requests,
  public.holidays,
  public.hrm_settings
to anon, authenticated;
