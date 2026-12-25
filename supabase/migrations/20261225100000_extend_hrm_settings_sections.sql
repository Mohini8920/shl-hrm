alter table public.hrm_settings
  add column if not exists preferences jsonb not null default '{}'::jsonb;
