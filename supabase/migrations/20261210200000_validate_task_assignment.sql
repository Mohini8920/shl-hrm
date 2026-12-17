begin;

create function public.hrm_validate_task_assignment()
returns trigger
language plpgsql
set search_path = ''
as $$
begin

    if tg_op = 'UPDATE' then
        if new.employee_id = old.employee_id
           and new.organization_id = old.organization_id then
            return new;
        end if;
    end if;

    perform 1
    from public.employees
    where id = new.employee_id
      and organization_id = new.organization_id
      and status = 'active'
    for share;

    if not found then
        raise exception
            'Tasks can only be assigned to active employees in the same organization.'
        using errcode = '23514';
    end if;

    return new;

end;
$$;

create trigger tasks_validate_assignment
before insert or update of employee_id, organization_id
on public.tasks
for each row
execute function public.hrm_validate_task_assignment();

revoke all
on function public.hrm_validate_task_assignment()
from public, anon, authenticated;

commit;
