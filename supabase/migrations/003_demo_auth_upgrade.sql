-- Student Stack - Migration 003: Custom Demo Auth & Predefined Demonstration Accounts
-- Run this in Supabase SQL Editor if deploying with Supabase PostgreSQL.
-- IMPORTANT: These are temporary demonstration credentials. Replace or disable before public launch.

create table if not exists public.demo_credentials (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  username text not null unique,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

alter table public.demo_credentials enable row level security;

-- Never allow anon/authenticated clients to read password hashes directly
create policy "No direct public access to demo credentials"
  on public.demo_credentials for all
  using (false);

-- Seed predefined demo accounts with bcrypt hashes via pgcrypto (never plaintext)
do $$
declare
  admin_uid uuid := '00000000-0000-4000-8000-000000000001';
  s1_uid    uuid := '00000000-0000-4000-8000-000000000002';
  s2_uid    uuid := '00000000-0000-4000-8000-000000000003';
  s3_uid    uuid := '00000000-0000-4000-8000-000000000004';
begin
  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
  values
    (admin_uid, 'admin@rvc.edu.in', now(), '{"full_name":"Campus Admin"}'::jsonb, 'authenticated', 'authenticated'),
    (s1_uid, 'student1@rvc.edu.in', now(), '{"full_name":"Aarav Menon"}'::jsonb, 'authenticated', 'authenticated'),
    (s2_uid, 'student2@rvc.edu.in', now(), '{"full_name":"Diya Sharma"}'::jsonb, 'authenticated', 'authenticated'),
    (s3_uid, 'student3@rvc.edu.in', now(), '{"full_name":"Karthik Rao"}'::jsonb, 'authenticated', 'authenticated')
  on conflict (id) do nothing;

  insert into public.profiles (id, full_name, college_email, department, academic_year, semester, is_onboarded, is_demo)
  values
    (admin_uid, 'Campus Admin', 'admin@rvc.edu.in', 'CSE', 4, 8, true, true),
    (s1_uid, 'Aarav Menon', 'student1@rvc.edu.in', 'ECE', 3, 6, true, true),
    (s2_uid, 'Diya Sharma', 'student2@rvc.edu.in', 'CSE', 4, 7, true, true),
    (s3_uid, 'Karthik Rao', 'student3@rvc.edu.in', 'ME', 2, 4, true, true)
  on conflict (id) do update set is_onboarded = true, is_demo = true;

  insert into public.user_roles (user_id, role)
  values
    (admin_uid, 'admin'),
    (s1_uid, 'student'),
    (s2_uid, 'student'),
    (s3_uid, 'student')
  on conflict (user_id, role) do nothing;

  insert into public.demo_credentials (user_id, username, email, password_hash)
  values
    (admin_uid, 'admin', 'admin@rvc.edu.in', crypt('Admin@12345', gen_salt('bf'))),
    (s1_uid, 'student1', 'student1@rvc.edu.in', crypt('Student@12345', gen_salt('bf'))),
    (s2_uid, 'student2', 'student2@rvc.edu.in', crypt('Student@12345', gen_salt('bf'))),
    (s3_uid, 'student3', 'student3@rvc.edu.in', crypt('Student@12345', gen_salt('bf')))
  on conflict (user_id) do update set password_hash = excluded.password_hash;
end $$;
