begin;

grant select (id, name)
  on public.organizations
  to service_role;

grant select (id, full_name),
  insert (id, organization_id, full_name, role),
  update (organization_id, full_name, role)
  on public.profiles
  to service_role;

commit;
