create extension if not exists pgcrypto;

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, name)
);

create table public.designations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  department_id uuid,
  title text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, title),
  foreign key (organization_id, department_id)
    references public.departments (organization_id, id)
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  profile_id uuid,
  employee_code text not null,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  department_id uuid,
  designation_id uuid,
  manager_id uuid,
  hire_date date,
  employment_type text not null default 'full_time'
    check (employment_type in ('full_time', 'part_time', 'contract', 'intern')),
  status text not null default 'active'
    check (status in ('active', 'inactive', 'on_leave', 'terminated')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, employee_code),
  unique (organization_id, profile_id),
  foreign key (organization_id, profile_id)
    references public.profiles (organization_id, id),
  foreign key (organization_id, department_id)
    references public.departments (organization_id, id),
  foreign key (organization_id, designation_id)
    references public.designations (organization_id, id),
  foreign key (organization_id, manager_id)
    references public.employees (organization_id, id),
  foreign key (organization_id, created_by)
    references public.profiles (organization_id, id)
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  employee_id uuid not null,
  work_date date not null,
  check_in time,
  check_out time,
  status text not null default 'present'
    check (status in ('present', 'absent', 'late', 'half_day', 'leave')),
  notes text,
  recorded_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, employee_id, work_date),
  foreign key (organization_id, employee_id)
    references public.employees (organization_id, id),
  foreign key (organization_id, recorded_by)
    references public.profiles (organization_id, id)
);

create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  employee_id uuid not null,
  leave_type text not null
    check (leave_type in ('annual', 'sick', 'personal', 'unpaid', 'other')),
  start_date date not null,
  end_date date not null,
  reason text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, employee_id)
    references public.employees (organization_id, id),
  foreign key (organization_id, reviewed_by)
    references public.profiles (organization_id, id),
  check (end_date >= start_date)
);

create table public.holidays (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  holiday_date date not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, holiday_date, name)
);

create table public.hrm_settings (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  timezone text not null default 'Asia/Kolkata'
    check (timezone in ('Asia/Kolkata', 'UTC', 'Europe/London', 'America/New_York', 'Australia/Sydney')),
  hours_per_day numeric(4, 2) not null default 8
    check (hours_per_day > 0 and hours_per_day <= 24),
  leave_year_start_month smallint not null default 1
    check (leave_year_start_month between 1 and 12),
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (organization_id, updated_by)
    references public.profiles (organization_id, id)
);

create index departments_org_name_idx
  on public.departments (organization_id, name);
create index designations_org_department_idx
  on public.designations (organization_id, department_id);
create index employees_org_name_idx
  on public.employees (organization_id, last_name, first_name);
create index employees_org_department_idx
  on public.employees (organization_id, department_id);
create index attendance_org_date_idx
  on public.attendance (organization_id, work_date desc);
create index leave_requests_org_status_start_idx
  on public.leave_requests (organization_id, status, start_date);
create index leave_requests_org_employee_start_idx
  on public.leave_requests (organization_id, employee_id, start_date);
create index holidays_org_date_idx
  on public.holidays (organization_id, holiday_date);

create function public.hrm_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'departments', 'designations', 'employees',
    'attendance', 'leave_requests', 'holidays', 'hrm_settings'
  ]
  loop
    execute format(
      'create trigger %I before update on public.%I for each row execute procedure public.hrm_set_updated_at()',
      table_name || '_set_updated_at',
      table_name
    );
  end loop;
end;
$$;

create function public.is_hrm_member(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.organization_id = target_organization_id
  );
$$;

create function public.can_manage_hrm(target_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.organization_id = target_organization_id
      and p.role in ('admin', 'manager')
  );
$$;

create function public.is_hrm_employee(
  target_organization_id uuid,
  target_employee_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.employees e
    where e.organization_id = target_organization_id
      and e.id = target_employee_id
      and e.profile_id = (select auth.uid())
  );
$$;

create function public.review_hrm_leave_request(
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
  leave_employee_profile_id uuid;
begin
  if auth.uid() is null
    or decision is null
    or decision not in ('approved', 'rejected')
    or length(coalesce(manager_note, '')) > 1000
  then
    raise exception 'Invalid leave review';
  end if;

  select l.organization_id, l.status, e.profile_id
    into leave_organization_id, leave_status, leave_employee_profile_id
    from public.leave_requests l
    join public.employees e
      on e.organization_id = l.organization_id
     and e.id = l.employee_id
    where l.id = target_leave_id;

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

alter table public.departments enable row level security;
alter table public.designations enable row level security;
alter table public.employees enable row level security;
alter table public.attendance enable row level security;
alter table public.leave_requests enable row level security;
alter table public.holidays enable row level security;
alter table public.hrm_settings enable row level security;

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
  using (public.is_hrm_member(organization_id));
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

revoke all on function public.hrm_set_updated_at() from public, anon, authenticated;
revoke all on function public.is_hrm_member(uuid) from public, anon;
revoke all on function public.can_manage_hrm(uuid) from public, anon;
revoke all on function public.is_hrm_employee(uuid, uuid) from public, anon;
revoke all on function public.review_hrm_leave_request(uuid, text, text)
  from public, anon;
grant execute on function public.is_hrm_member(uuid) to authenticated;
grant execute on function public.can_manage_hrm(uuid) to authenticated;
grant execute on function public.is_hrm_employee(uuid, uuid) to authenticated;
grant execute on function public.review_hrm_leave_request(uuid, text, text)
  to authenticated;
