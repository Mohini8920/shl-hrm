begin;

drop policy if exists "HRM managers review leave requests"
  on public.leave_requests;

revoke update (status, reviewed_by, reviewed_at, review_note)
  on public.leave_requests
  from authenticated;

commit;
