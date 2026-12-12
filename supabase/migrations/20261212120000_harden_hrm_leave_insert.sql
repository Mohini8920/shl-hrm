begin;

drop policy if exists "Employees apply for own leave"
  on public.leave_requests;
create policy "Employees apply for own leave"
  on public.leave_requests for insert to authenticated
  with check (
    public.is_hrm_member(organization_id)
    and public.is_hrm_employee(organization_id, employee_id)
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and review_note is null
    and exists (
      select 1
      from public.employees e
      where e.organization_id = leave_requests.organization_id
        and e.id = leave_requests.employee_id
        and e.status = 'active'
    )
  );

drop policy if exists "HRM managers add leave requests"
  on public.leave_requests;
create policy "HRM managers add leave requests"
  on public.leave_requests for insert to authenticated
  with check (
    public.can_manage_hrm(organization_id)
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and review_note is null
    and exists (
      select 1
      from public.employees e
      where e.organization_id = leave_requests.organization_id
        and e.id = leave_requests.employee_id
        and e.status = 'active'
    )
  );

-- The database supplies lifecycle fields and the pending status. Reviews must
-- continue through review_hrm_leave_request(), which verifies the reviewer.
revoke all on table public.leave_requests from public, anon, authenticated;
grant select on table public.leave_requests to authenticated;
grant insert (
  organization_id,
  employee_id,
  leave_type,
  start_date,
  end_date,
  reason
) on table public.leave_requests to authenticated;

commit;
