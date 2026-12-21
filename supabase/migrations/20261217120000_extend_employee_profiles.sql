-- Optional, additive migration for extended Employee Management profile fields.
-- Does NOT modify, rename, or drop any existing columns or tables.
-- Review and apply manually to the shared Supabase project if optional
-- profile photos, addresses, work locations, and HR notes are desired.

alter table public.employees
  add column if not exists avatar_url text,
  add column if not exists address text,
  add column if not exists work_location text,
  add column if not exists notes text;
