-- Additive migration for the SHL HRM Holiday Calendar module.
-- Extends existing public.holidays with category, holiday_type (policy classification),
-- region/state applicability, annual recurrence, half-day, and official-holiday flags
-- without modifying CRM tables, existing migrations, or other HRM tables.
--
-- NOTE: Do not apply directly without team review/approval.
-- Existing RLS on public.holidays remains intact:
--   - Organization-scoped access via 20261209180000_enable_public_hrm_access.sql
--     (public workspace mode) or 20261209153000_create_hrm_foundation.sql
--     (is_hrm_member read / can_manage_hrm write when authenticated mode is active).

alter table public.holidays
  add column if not exists category text not null default 'company',
  add column if not exists holiday_type text not null default 'company_declared',
  add column if not exists region text,
  add column if not exists is_recurring boolean not null default false,
  add column if not exists is_half_day boolean not null default false,
  add column if not exists is_official boolean not null default true;

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'holidays_category_check'
      and conrelid = 'public.holidays'::regclass
  ) then
    alter table public.holidays drop constraint holidays_category_check;
  end if;

  alter table public.holidays
    add constraint holidays_category_check
    check (category in ('national', 'festival', 'religious', 'company', 'optional'));

  if exists (
    select 1
    from pg_constraint
    where conname = 'holidays_holiday_type_check'
      and conrelid = 'public.holidays'::regclass
  ) then
    alter table public.holidays drop constraint holidays_holiday_type_check;
  end if;

  alter table public.holidays
    add constraint holidays_holiday_type_check
    check (holiday_type in ('national_gazetted', 'restricted_optional', 'company_declared', 'regional'));
end;
$$;

create index if not exists holidays_org_category_date_idx
  on public.holidays (organization_id, category, holiday_date);

create index if not exists holidays_org_type_date_idx
  on public.holidays (organization_id, holiday_type, holiday_date);

create index if not exists holidays_org_recurring_idx
  on public.holidays (organization_id, is_recurring)
  where is_recurring = true;

create index if not exists holidays_org_region_idx
  on public.holidays (organization_id, region)
  where region is not null;
