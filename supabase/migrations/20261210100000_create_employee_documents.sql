create table if not exists public.employee_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  employee_id uuid not null,
  title text not null,
  category text not null default 'other'
    check (category in ('offer_letter', 'id_proof', 'contract', 'tax_bank', 'certificate', 'other')),
  file_url text,
  storage_path text,
  mime_type text,
  file_size bigint,
  issue_date date,
  expiry_date date,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, id),
  foreign key (organization_id, employee_id)
    references public.employees (organization_id, id) on delete cascade
);

create index if not exists employee_documents_org_employee_idx
  on public.employee_documents (organization_id, employee_id, created_at desc);

create index if not exists employee_documents_org_category_idx
  on public.employee_documents (organization_id, category, verification_status);

drop trigger if exists employee_documents_set_updated_at on public.employee_documents;
create trigger employee_documents_set_updated_at
  before update on public.employee_documents
  for each row execute procedure public.hrm_set_updated_at();

alter table public.employee_documents enable row level security;

drop policy if exists "Public HRM access for SHL employee documents" on public.employee_documents;
create policy "Public HRM access for SHL employee documents"
  on public.employee_documents for all to anon, authenticated
  using (organization_id = public.hrm_public_organization_id())
  with check (organization_id = public.hrm_public_organization_id());

grant select, insert, update, delete on public.employee_documents to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('hrm-documents', 'hrm-documents', true)
on conflict (id) do nothing;

drop policy if exists "Public HRM access for hrm-documents objects" on storage.objects;
create policy "Public HRM access for hrm-documents objects"
  on storage.objects for all to anon, authenticated
  using (bucket_id = 'hrm-documents')
  with check (bucket_id = 'hrm-documents');
