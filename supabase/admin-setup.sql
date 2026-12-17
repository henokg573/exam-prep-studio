-- Admin access setup for CyberExam Academy
-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor → New query).
-- Safe to re-run: everything is idempotent.

-- 1. Table storing which users hold an admin role.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role in ('admin', 'superadmin')),
  created_at timestamptz not null default now()
);

-- Upgrade older installs that created the table without the role column.
alter table public.admin_users add column if not exists role text not null default 'admin';

alter table public.admin_users enable row level security;

-- Any authenticated user may read their own row; that's all the client needs
-- to decide whether to show admin UI / redirect to the admin panel.
-- (A policy referencing the same table recursively is blocked by RLS itself
-- and would prevent a newly-seeded admin from ever reading their own row.)
drop policy if exists "Admins can read admin_users" on public.admin_users;
drop policy if exists "Users can read their own admin_users row" on public.admin_users;
create policy "Users can read their own admin_users row"
  on public.admin_users for select
  using (user_id = auth.uid());

-- 2. Superadmin — promoted BY EMAIL, nothing to look up manually.
insert into public.admin_users (user_id, role)
select id, 'superadmin' from auth.users where lower(email) = 'henokgirma@zsecuredtech.com'
on conflict (user_id) do update set role = 'superadmin';

-- 3. Verify (uncomment to run on its own):
-- select au.user_id, u.email, au.role from public.admin_users au join auth.users u on u.id = au.user_id;

-- 4. Promote someone else later (admin or superadmin):
-- insert into public.admin_users (user_id, role)
-- select id, 'admin' from auth.users where email = 'someone@example.com'
-- on conflict (user_id) do update set role = excluded.role;

-- 5. Remove admin access for someone:
-- delete from public.admin_users where user_id = (select id from auth.users where email = 'someone@example.com');
