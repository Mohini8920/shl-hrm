begin;

create table public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  period_start date not null,
  period_end date not null,
  pay_date date not null,
  currency_code text not null
    check (currency_code ~ '^[A-Z]{3}$'),
  status text not null default 'draft'
    check (status in ('draft', 'approved', 'paid')),
  notes text not null default ''
    check (char_length(notes) <= 2000),
  created_by uuid not null default auth.uid(),
  approved_by uuid,
  approved_at timestamptz,
  paid_by uuid,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, created_by)
    references public.profiles (organization_id, id),
  foreign key (organization_id, approved_by)
    references public.profiles (organization_id, id),
  foreign key (organization_id, paid_by)
    references public.profiles (organization_id, id),
  check (period_end >= period_start),
  check (
    (status = 'draft'
      and approved_by is null and approved_at is null
      and paid_by is null and paid_at is null)
    or
    (status = 'approved'
      and approved_by is not null and approved_at is not null
      and approved_by <> created_by
      and paid_by is null and paid_at is null)
    or
    (status = 'paid'
      and approved_by is not null and approved_at is not null
      and approved_by <> created_by
      and paid_by is not null and paid_at is not null)
  )
);

create table public.payroll_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  run_id uuid not null,
  employee_id uuid not null,
  gross_pay numeric(14, 2) not null
    check (gross_pay >= 0),
  deductions numeric(14, 2) not null default 0
    check (deductions >= 0 and deductions <= gross_pay),
  net_pay numeric(14, 2) generated always as (gross_pay - deductions) stored,
  notes text not null default ''
    check (char_length(notes) <= 1000),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  unique (organization_id, run_id, employee_id),
  foreign key (organization_id, run_id)
    references public.payroll_runs (organization_id, id) on delete cascade,
  foreign key (organization_id, employee_id)
    references public.employees (organization_id, id),
  foreign key (organization_id, created_by)
    references public.profiles (organization_id, id)
);

create index payroll_runs_org_status_period_idx
  on public.payroll_runs (organization_id, status, period_start desc);
create index payroll_entries_org_run_idx
  on public.payroll_entries (organization_id, run_id, employee_id);
create index payroll_entries_org_employee_idx
  on public.payroll_entries (organization_id, employee_id, created_at desc);

create trigger payroll_runs_set_updated_at
before update on public.payroll_runs
for each row execute function public.hrm_set_updated_at();

create trigger payroll_entries_set_updated_at
before update on public.payroll_entries
for each row execute function public.hrm_set_updated_at();

create function public.hrm_keep_payroll_currency_stable()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.currency_code is distinct from old.currency_code
    and exists (
      select 1
      from public.payroll_entries e
      where e.organization_id = old.organization_id
        and e.run_id = old.id
    )
  then
    raise exception 'Payroll currency cannot change after entries are added'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger payroll_runs_currency_stable_after_entries
before update of currency_code on public.payroll_runs
for each row execute function public.hrm_keep_payroll_currency_stable();

alter table public.payroll_runs enable row level security;
alter table public.payroll_entries enable row level security;

create policy "HRM managers read payroll runs"
  on public.payroll_runs for select to authenticated
  using (public.can_manage_hrm(organization_id));
create policy "HRM managers create payroll drafts"
  on public.payroll_runs for insert to authenticated
  with check (
    public.can_manage_hrm(organization_id)
    and status = 'draft'
    and created_by = (select auth.uid())
  );
create policy "HRM managers update payroll drafts"
  on public.payroll_runs for update to authenticated
  using (
    public.can_manage_hrm(organization_id)
    and status = 'draft'
  )
  with check (
    public.can_manage_hrm(organization_id)
    and status = 'draft'
  );
create policy "HRM managers delete payroll drafts"
  on public.payroll_runs for delete to authenticated
  using (
    public.can_manage_hrm(organization_id)
    and status = 'draft'
  );

create policy "HRM managers read payroll entries"
  on public.payroll_entries for select to authenticated
  using (public.can_manage_hrm(organization_id));
create policy "HRM managers add payroll entries to drafts"
  on public.payroll_entries for insert to authenticated
  with check (
    public.can_manage_hrm(organization_id)
    and created_by = (select auth.uid())
    and exists (
      select 1
      from public.payroll_runs r
      where r.organization_id = payroll_entries.organization_id
        and r.id = payroll_entries.run_id
        and r.status = 'draft'
    )
  );
create policy "HRM managers update payroll entries in drafts"
  on public.payroll_entries for update to authenticated
  using (
    public.can_manage_hrm(organization_id)
    and exists (
      select 1
      from public.payroll_runs r
      where r.organization_id = payroll_entries.organization_id
        and r.id = payroll_entries.run_id
        and r.status = 'draft'
    )
  )
  with check (
    public.can_manage_hrm(organization_id)
    and exists (
      select 1
      from public.payroll_runs r
      where r.organization_id = payroll_entries.organization_id
        and r.id = payroll_entries.run_id
        and r.status = 'draft'
    )
  );
create policy "HRM managers delete payroll entries in drafts"
  on public.payroll_entries for delete to authenticated
  using (
    public.can_manage_hrm(organization_id)
    and exists (
      select 1
      from public.payroll_runs r
      where r.organization_id = payroll_entries.organization_id
        and r.id = payroll_entries.run_id
        and r.status = 'draft'
    )
  );

revoke all on
  public.payroll_runs, public.payroll_entries
  from public, anon, authenticated;

grant select on public.payroll_runs, public.payroll_entries
  to authenticated;
grant insert (
  organization_id, period_start, period_end, pay_date, currency_code, notes
) on public.payroll_runs to authenticated;
grant update (
  period_start, period_end, pay_date, currency_code, notes
) on public.payroll_runs to authenticated;
grant delete on public.payroll_runs to authenticated;

grant insert (
  organization_id, run_id, employee_id, gross_pay, deductions, notes
) on public.payroll_entries to authenticated;
grant update (
  employee_id, gross_pay, deductions, notes
) on public.payroll_entries to authenticated;
grant delete on public.payroll_entries to authenticated;

create function public.transition_hrm_payroll_run(
  target_run_id uuid,
  requested_action text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_organization_id uuid;
  creator_id uuid;
  current_status text;
  entry_count bigint;
begin
  if auth.uid() is null
    or requested_action is null
    or requested_action not in ('approve', 'mark_paid')
  then
    raise exception 'Invalid payroll run transition'
      using errcode = '22023';
  end if;

  select r.organization_id, r.created_by, r.status
    into target_organization_id, creator_id, current_status
    from public.payroll_runs r
    where r.id = target_run_id
    for update;

  if target_organization_id is null then
    raise exception 'Payroll run not found'
      using errcode = 'P0002';
  end if;

  if not public.can_manage_hrm(target_organization_id) then
    raise exception 'HRM manager access required'
      using errcode = '42501';
  end if;

  if requested_action = 'approve' then
    if current_status <> 'draft' then
      raise exception 'Only draft payroll runs can be approved'
        using errcode = '23514';
    end if;
    if creator_id = (select auth.uid()) then
      raise exception 'A different manager must approve this payroll run'
        using errcode = '42501';
    end if;

    perform 1
      from public.payroll_entries e
      where e.organization_id = target_organization_id
        and e.run_id = target_run_id
      for update;

    select count(*)
      into entry_count
      from public.payroll_entries e
      where e.organization_id = target_organization_id
        and e.run_id = target_run_id;

    if entry_count = 0 then
      raise exception 'Payroll runs need at least one employee entry'
        using errcode = '23514';
    end if;

    update public.payroll_runs
      set status = 'approved',
          approved_by = (select auth.uid()),
          approved_at = now()
      where id = target_run_id
        and organization_id = target_organization_id
        and status = 'draft';

  elsif requested_action = 'mark_paid' then
    if current_status <> 'approved' then
      raise exception 'Only approved payroll runs can be marked paid'
        using errcode = '23514';
    end if;

    update public.payroll_runs
      set status = 'paid',
          paid_by = (select auth.uid()),
          paid_at = now()
      where id = target_run_id
        and organization_id = target_organization_id
        and status = 'approved';
  end if;
end;
$$;

revoke all on function public.transition_hrm_payroll_run(uuid, text)
  from public, anon, authenticated;
grant execute on function public.transition_hrm_payroll_run(uuid, text)
  to authenticated;
revoke all on function public.hrm_keep_payroll_currency_stable()
  from public, anon, authenticated;

commit;
