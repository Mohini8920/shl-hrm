insert into public.organizations (name)
select 'Social House Learning'
where not exists (
  select 1
  from public.organizations
  where name = 'Social House Learning'
);
