begin;

-- Resolve manager/admin profiles as before. A member is treated as an employee
-- only when the authenticated profile is linked to an employee row in the
-- same organization. The role is derived from trusted database data.
create or replace function public.get_my_hrm_profile()
returns table (organization_id uuid, full_name text, role text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.organization_id,
    coalesce(
      nullif(btrim(p.full_name), ''),
      nullif(btrim(concat_ws(' ', e.first_name, e.last_name)), ''),
      'Employee'
    ) as full_name,
    case
      when p.role = 'admin' then 'admin'
      when p.role = 'manager' then 'manager'
      else 'employee'
    end as role
  from public.profiles p
  left join public.employees e
    on e.organization_id = p.organization_id
   and e.profile_id = p.id
  where p.id = (select auth.uid())
    and (
      p.role in ('admin', 'manager')
      or (p.role = 'member' and e.id is not null)
    );
$$;

revoke all on function public.get_my_hrm_profile() from public, anon, authenticated;
grant execute on function public.get_my_hrm_profile() to authenticated;

commit;
