
begin;

-- ============================================
-- SHL HRM - TASK MANAGEMENT MODULE
-- ============================================

-- 1. Create tasks table

create table public.tasks (
  id uuid primary key default gen_random_uuid(),

  organization_id uuid not null
    references public.organizations(id)
    on delete cascade,

  employee_id uuid not null,

  title text not null
    check (
      char_length(btrim(title)) between 1 and 150
    ),

  description text not null default ''
    check (char_length(description) <= 2000),

  priority text not null default 'Medium'
    check (
      priority in ('Low', 'Medium', 'High', 'Urgent')
    ),

  status text not null default 'To Do'
    check (
      status in (
        'To Do',
        'In Progress',
        'In Review',
        'Completed'
      )
    ),

  progress integer not null default 0
    check (progress between 0 and 100),

  start_date date not null,

  due_date date not null,

  completed_at timestamptz,

  created_by uuid not null default auth.uid(),

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  unique (organization_id, id),

  foreign key (organization_id, employee_id)
    references public.employees(organization_id, id),

  foreign key (organization_id, created_by)
    references public.profiles(organization_id, id),

  check (due_date >= start_date),

  check (
    (status = 'Completed' and progress = 100)
    or
    (status <> 'Completed' and progress < 100)
  ),

  check (
    (status = 'Completed' and completed_at is not null)
    or
    (status <> 'Completed' and completed_at is null)
  )
);


-- 2. Create indexes

create index tasks_org_employee_idx
  on public.tasks(organization_id, employee_id);

create index tasks_org_status_idx
  on public.tasks(organization_id, status);

create index tasks_org_due_date_idx
  on public.tasks(organization_id, due_date);

create index tasks_org_priority_idx
  on public.tasks(organization_id, priority);


-- 3. Automatic updated_at timestamp

create trigger tasks_set_updated_at
before update on public.tasks
for each row
execute function public.hrm_set_updated_at();


-- 4. Automatic completion timestamp

create function public.hrm_set_task_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

  if new.status = 'Completed' then

    if tg_op = 'INSERT' then
      new.completed_at := now();

    elsif old.status <> 'Completed' then
      new.completed_at := now();

    else
      new.completed_at := old.completed_at;
    end if;

  else
    new.completed_at := null;
  end if;

  return new;

end;
$$;


create trigger tasks_set_completed_at
before insert or update on public.tasks
for each row
execute function public.hrm_set_task_completed_at();


-- 5. Enable Row Level Security

alter table public.tasks
enable row level security;







-- 6. Managers can read tasks

create policy "HRM managers read tasks"
on public.tasks
for select
to authenticated
using (
  public.can_manage_hrm(organization_id)
);


-- 7. Managers can create tasks

create policy "HRM managers create tasks"
on public.tasks
for insert
to authenticated
with check (
  public.can_manage_hrm(organization_id)
  and created_by = (select auth.uid())
);

-- 8. Managers can update tasks

create policy "HRM managers update tasks"
on public.tasks
for update
to authenticated
using (
  public.can_manage_hrm(organization_id)
)
with check (
  public.can_manage_hrm(organization_id)
);


-- 9. Managers can delete tasks

create policy "HRM managers delete tasks"
on public.tasks
for delete
to authenticated
using (
  public.can_manage_hrm(organization_id)
);


-- 10. Database permissions

revoke all on public.tasks
from public, anon, authenticated;

grant select, delete
on public.tasks
to authenticated;

grant insert (
  organization_id,
  employee_id,
  title,
  description,
  priority,
  status,
  progress,
  start_date,
  due_date
)
on public.tasks
to authenticated;

grant update (
  employee_id,
  title,
  description,
  priority,
  status,
  progress,
  start_date,
  due_date
)
on public.tasks
to authenticated;

revoke all
on function public.hrm_set_task_completed_at()
from public, anon, authenticated;

commit;
