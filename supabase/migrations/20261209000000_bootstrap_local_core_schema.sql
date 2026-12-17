do $$
begin
  if to_regclass('public.organizations') is null then
    create table public.organizations (
      id uuid primary key default gen_random_uuid(),
      name text not null,
      settings jsonb not null default '{}'::jsonb,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );
    alter table public.organizations enable row level security;
    revoke all on public.organizations from public, anon, authenticated;
  end if;

  if to_regclass('public.profiles') is null then
    create table public.profiles (
      id uuid primary key references auth.users (id) on delete cascade,
      organization_id uuid references public.organizations (id) on delete set null,
      full_name text,
      role text not null default 'member'
        check (role in ('admin', 'manager', 'member')),
      avatar_url text,
      preferences jsonb not null default '{}'::jsonb,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      unique (organization_id, id)
    );
    alter table public.profiles enable row level security;
    revoke all on public.profiles from public, anon, authenticated;
  end if;
end;
$$;

create index if not exists profiles_organization_id_idx
  on public.profiles (organization_id);
