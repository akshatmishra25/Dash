create table public.profiles (
  id uuid not null default gen_random_uuid (),
  created_at timestamp with time zone not null default now(),
  phone_number bigint null,
  content json not null,
  constraint "Profiles_pkey" primary key (id)
) TABLESPACE pg_default;
