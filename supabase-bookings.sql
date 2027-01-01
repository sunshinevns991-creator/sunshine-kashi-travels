-- Setup:
-- 1. Run this script once in your Supabase project's SQL Editor.
-- 2. In Authentication > Users, create and verify the owner's admin account.
-- 3. Replace YOUR_ADMIN_EMAIL in the statement at the bottom, uncomment it,
--    and run that insert. Do not add customers to booking_admins.
-- 4. Add the project's URL and anon/publishable key in the website admin editor.
-- Never use a service-role key in the website.

create extension if not exists pgcrypto;

create table if not exists public.booking_admins (
  email text primary key
);

alter table public.booking_admins enable row level security;

create or replace function public.is_booking_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.booking_admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_booking_admin() from public;
grant execute on function public.is_booking_admin() to authenticated;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_name text not null,
  package_price text not null,
  customer_name text not null,
  phone text not null,
  travel_date date not null,
  guests integer not null check (guests between 1 and 30),
  notes text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.bookings add column if not exists end_date date;
alter table public.bookings add column if not exists nights integer not null default 1;
alter table public.bookings add column if not exists payment_choice text not null default 'advance'
  check (payment_choice in ('advance', 'full'));
alter table public.bookings add column if not exists room_category text not null default '';
alter table public.bookings add column if not exists rooms integer not null default 1;
alter table public.bookings add column if not exists amount numeric(12,2) not null default 0;
alter table public.bookings add column if not exists payment_status text not null default 'pending'
  check (payment_status in ('pending', 'paid', 'part_paid', 'refunded'));
alter table public.bookings add column if not exists payment_reference text not null default '';
alter table public.bookings add column if not exists paid_amount numeric(12,2) not null default 0;
alter table public.bookings add column if not exists receipt_number text not null default '';
alter table public.bookings add column if not exists customer_address text not null default '';
alter table public.bookings enable row level security;

drop policy if exists "Customers can create pending bookings" on public.bookings;
create policy "Customers can create pending bookings"
on public.bookings for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
);

drop policy if exists "Customers and admins can view bookings" on public.bookings;
create policy "Customers and admins can view bookings"
on public.bookings for select to authenticated
using (
  user_id = (select auth.uid())
  or (select public.is_booking_admin())
);

drop policy if exists "Admins can update booking status" on public.bookings;
create policy "Admins can update booking status"
on public.bookings for update to authenticated
using ((select public.is_booking_admin()))
with check ((select public.is_booking_admin()));

grant select, insert, update on public.bookings to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Replace the email with your admin login email and run this statement
-- after creating/verifying that user under Authentication > Users.
-- insert into public.booking_admins (email) values (lower('YOUR_ADMIN_EMAIL'));
