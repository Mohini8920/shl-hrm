alter table public.leave_requests
  add column if not exists duration_type text not null default 'full_day'
    check (duration_type in ('full_day', 'half_day')),
  add column if not exists total_days numeric(5, 2) not null default 1
    check (total_days > 0),
  add column if not exists document_url text,
  add column if not exists document_name text;

alter table public.leave_requests
  drop constraint if exists leave_requests_status_check;

alter table public.leave_requests
  add constraint leave_requests_status_check
    check (status in ('pending', 'approved', 'rejected', 'cancelled'));

create or replace function public.review_hrm_leave_request(
  target_leave_id uuid,
  decision text,
  manager_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  leave_organization_id uuid;
  leave_status text;
  leave_employee_id uuid;
  leave_employee_profile_id uuid;
  leave_type_val text;
  leave_days numeric(5, 2);
  leave_start date;
  used_days numeric(6, 2);
  type_limit numeric(6, 2);
begin
  if auth.uid() is null
    or decision is null
    or decision not in ('approved', 'rejected')
    or length(coalesce(manager_note, '')) > 1000
  then
    raise exception 'Invalid leave review';
  end if;

  select l.organization_id, l.status, l.employee_id, e.profile_id, l.leave_type,
         coalesce(l.total_days, (l.end_date - l.start_date + 1)::numeric), l.start_date
    into leave_organization_id, leave_status, leave_employee_id, leave_employee_profile_id,
         leave_type_val, leave_days, leave_start
    from public.leave_requests l
    join public.employees e
      on e.organization_id = l.organization_id
     and e.id = l.employee_id
    where l.id = target_leave_id
    for update of l;

  if leave_organization_id is null then
    raise exception 'Leave request not found';
  end if;
  if not public.can_manage_hrm(leave_organization_id) then
    raise exception 'HRM manager access required';
  end if;
  if leave_employee_profile_id = (select auth.uid()) then
    raise exception 'Managers cannot review their own leave requests';
  end if;
  if leave_status <> 'pending' then
    raise exception 'Only pending leave requests can be reviewed';
  end if;

  if decision = 'approved' and leave_type_val in ('annual', 'sick', 'personal') then
    type_limit := case leave_type_val
      when 'annual' then 12
      when 'sick' then 6
      when 'personal' then 6
      else 0
    end;

    select coalesce(sum(coalesce(total_days, (end_date - start_date + 1)::numeric)), 0)
      into used_days
      from public.leave_requests
      where organization_id = leave_organization_id
        and employee_id = leave_employee_id
        and leave_type = leave_type_val
        and status = 'approved'
        and extract(year from start_date) = extract(year from leave_start);

    if used_days + leave_days > type_limit then
      raise exception 'Insufficient % leave balance (used: %, requested: %, limit: %)',
        leave_type_val, used_days, leave_days, type_limit;
    end if;
  end if;

  update public.leave_requests
    set status = decision,
        reviewed_by = (select auth.uid()),
        reviewed_at = now(),
        review_note = nullif(btrim(manager_note), '')
    where id = target_leave_id
      and organization_id = leave_organization_id
      and status = 'pending';

  if not found then
    raise exception 'Leave request was already reviewed';
  end if;
end;
$$;

create or replace function public.cancel_hrm_leave_request(
  target_leave_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  leave_organization_id uuid;
  leave_status text;
  leave_employee_profile_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select l.organization_id, l.status, e.profile_id
    into leave_organization_id, leave_status, leave_employee_profile_id
    from public.leave_requests l
    join public.employees e
      on e.organization_id = l.organization_id
     and e.id = l.employee_id
    where l.id = target_leave_id
    for update of l;

  if leave_organization_id is null then
    raise exception 'Leave request not found';
  end if;
  if not public.can_manage_hrm(leave_organization_id)
    and leave_employee_profile_id is distinct from (select auth.uid())
  then
    raise exception 'Not authorized to cancel this leave request';
  end if;
  if leave_status <> 'pending' then
    raise exception 'Only pending leave requests can be cancelled';
  end if;

  update public.leave_requests
    set status = 'cancelled',
        updated_at = now()
    where id = target_leave_id
      and organization_id = leave_organization_id
      and status = 'pending';
end;
$$;

revoke all on function public.cancel_hrm_leave_request(uuid) from public, anon;
grant execute on function public.cancel_hrm_leave_request(uuid) to authenticated;
