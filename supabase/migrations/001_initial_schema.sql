-- =========================================================================
-- SSUP Sudan Independence Day Celebration & General Assembly 2027
-- Migration 001: Initial Relational Schema, Constraints, RLS & Atomic RPCs
-- Run in Supabase SQL Editor or via `supabase db push`
-- =========================================================================

create extension if not exists "pgcrypto";

-- -------------------------------------------------------------------------
-- 1. TABLES
-- -------------------------------------------------------------------------

create table if not exists public.event_settings (
  id integer primary key default 1 check (id = 1),
  event_name text not null default 'Sudan Independence Day Celebration & General Assembly 2027',
  event_name_ar text not null default 'احتفالية عيد استقلال السودان والجمعية العمومية 2027',
  organization_name text not null default 'Sudanese Students Union in Pakistan and its Associations (SSUP)',
  organization_name_ar text not null default 'اتحاد الطلاب السودانيين في باكستان وروابطه',
  event_date date not null default '2027-01-08',
  event_time text null, -- Editable via Admin Dashboard (intentionally null until officially confirmed)
  registration_deadline timestamptz null, -- Editable via Admin Dashboard
  registration_open boolean not null default true,
  venue_name text not null default 'Chaudhary Fazal Muhammad Auditorium',
  venue_name_ar text not null default 'مدرج تشودري فضل محمد',
  university_name text not null default 'Superior University, Lahore, Pakistan',
  university_name_ar text not null default 'جامعة سوبيريور، لاهور، باكستان',
  contact_information text null, -- Editable via Admin Dashboard
  contact_email text null,
  contact_phone text null,
  announcements text null,
  announcements_ar text null,
  event_description text not null default 'The Sudan Independence Day Celebration & General Assembly 2027 is an opportunity for Sudanese students across Pakistan to come together, celebrate their national identity, strengthen connections within their community, and contribute to a more united and organized student network.',
  event_description_ar text not null default 'تُعد احتفالية عيد استقلال السودان والجمعية العمومية 2027 فرصة للطلاب السودانيين في مختلف الجامعات الباكستانية للالتقاء والاحتفاء بالهوية الوطنية وتعزيز الروابط المجتمعية والإسهام في بناء شبكة طلابية أكثر وحدة وتنظيماً.',
  updated_at timestamptz not null default now()
);

create table if not exists public.admins (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default 'SSUP Administrator',
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'reception')),
  created_at timestamptz not null default now()
);

create table if not exists public.seats (
  id uuid primary key default gen_random_uuid(),
  seat_number text not null unique,
  row_label text not null,
  section text not null check (section in ('Left', 'Right')),
  seat_index integer not null check (seat_index > 0),
  position_x double precision not null,
  position_y double precision not null,
  status text not null default 'available' check (status in ('available', 'reserved', 'blocked')),
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendees (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) >= 2),
  phone text not null check (char_length(trim(phone)) >= 7),
  email text null,
  university text not null check (char_length(trim(university)) >= 2),
  nationality text null,
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  attendee_id uuid not null references public.attendees(id) on delete restrict,
  seat_id uuid not null references public.seats(id) on delete restrict,
  booking_reference text not null unique,
  qr_token_hash text not null unique,
  booking_status text not null default 'confirmed' check (booking_status in ('confirmed', 'cancelled')),
  checked_in boolean not null default false,
  checked_in_at timestamptz null,
  checked_in_by uuid null references public.admins(id) on delete set null,
  cancelled_at timestamptz null,
  created_at timestamptz not null default now()
);

-- CRITICAL DATABASE-LEVEL INVARIANT:
-- Only ONE active (confirmed) reservation may ever exist per seat!
create unique index if not exists idx_reservations_one_active_per_seat
  on public.reservations (seat_id)
  where booking_status = 'confirmed';

-- Performance indexes
create index if not exists idx_seats_row_section on public.seats (row_label, section, seat_index);
create index if not exists idx_seats_status on public.seats (status);
create index if not exists idx_reservations_booking_ref on public.reservations (booking_reference);
create index if not exists idx_reservations_qr_hash on public.reservations (qr_token_hash);
create index if not exists idx_reservations_attendee on public.reservations (attendee_id);
create index if not exists idx_attendees_phone on public.attendees (phone);
create index if not exists idx_attendees_name_trgm on public.attendees (lower(full_name));

-- Trigger to update updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_event_settings_updated_at on public.event_settings;
create trigger trg_event_settings_updated_at
  before update on public.event_settings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_seats_updated_at on public.seats;
create trigger trg_seats_updated_at
  before update on public.seats
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------------------
-- 2. ROLE HELPERS (used in RLS policies)
-- -------------------------------------------------------------------------

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins a
    where a.id = auth.uid()
      and a.role in ('super_admin', 'admin', 'reception')
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins a
    where a.id = auth.uid()
      and a.role in ('super_admin', 'admin')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins a
    where a.id = auth.uid()
      and a.role = 'super_admin'
  );
$$;

-- -------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- -------------------------------------------------------------------------

alter table public.event_settings enable row level security;
alter table public.admins enable row level security;
alter table public.seats enable row level security;
alter table public.attendees enable row level security;
alter table public.reservations enable row level security;

-- event_settings: public read, admin write
drop policy if exists "Public can read event settings" on public.event_settings;
create policy "Public can read event settings"
  on public.event_settings for select
  using (true);

drop policy if exists "Admins can update event settings" on public.event_settings;
create policy "Admins can update event settings"
  on public.event_settings for update
  using (public.is_admin())
  with check (public.is_admin());

-- seats: public read (no PII), admin write
drop policy if exists "Public can read seats" on public.seats;
create policy "Public can read seats"
  on public.seats for select
  using (true);

drop policy if exists "Admins can manage seats" on public.seats;
create policy "Admins can manage seats"
  on public.seats for all
  using (public.is_admin())
  with check (public.is_admin());

-- admins: user can read own row; super_admin can manage all
drop policy if exists "Staff can read own admin row" on public.admins;
create policy "Staff can read own admin row"
  on public.admins for select
  using (id = auth.uid() or public.is_super_admin());

drop policy if exists "Super admins manage admins" on public.admins;
create policy "Super admins manage admins"
  on public.admins for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- attendees: STRICTLY NO ANON ACCESS; staff can select, admin can update/delete
drop policy if exists "Staff can view attendees" on public.attendees;
create policy "Staff can view attendees"
  on public.attendees for select
  using (public.is_staff());

drop policy if exists "Admins can modify attendees" on public.attendees;
create policy "Admins can modify attendees"
  on public.attendees for all
  using (public.is_admin())
  with check (public.is_admin());

-- reservations: STRICTLY NO ANON ACCESS; staff can select, admin can update
drop policy if exists "Staff can view reservations" on public.reservations;
create policy "Staff can view reservations"
  on public.reservations for select
  using (public.is_staff());

drop policy if exists "Admins can modify reservations" on public.reservations;
create policy "Admins can modify reservations"
  on public.reservations for all
  using (public.is_admin())
  with check (public.is_admin());

-- -------------------------------------------------------------------------
-- 4. ATOMIC SERVER-SIDE RPC FUNCTIONS
--    NOTE: These are invoked exclusively by our server API routes using
--    the service role key or verified staff sessions.
-- -------------------------------------------------------------------------

-- 4a. Atomic Seat Reservation
create or replace function public.reserve_seat_atomic(
  p_seat_id uuid,
  p_full_name text,
  p_phone text,
  p_university text,
  p_email text default null,
  p_nationality text default null,
  p_booking_reference text default null,
  p_qr_token_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings record;
  v_seat record;
  v_attendee_id uuid;
  v_reservation_id uuid;
  v_existing_active uuid;
begin
  -- Validate registration open & deadline
  select registration_open, registration_deadline
    into v_settings
  from public.event_settings
  where id = 1;

  if v_settings is not null then
    if not v_settings.registration_open then
      return jsonb_build_object('ok', false, 'error', 'REGISTRATION_CLOSED');
    end if;
    if v_settings.registration_deadline is not null and now() > v_settings.registration_deadline then
      return jsonb_build_object('ok', false, 'error', 'DEADLINE_PASSED');
    end if;
  end if;

  if p_booking_reference is null or p_qr_token_hash is null then
    return jsonb_build_object('ok', false, 'error', 'MISSING_SECURITY_TOKENS');
  end if;

  -- Lock the seat row exclusively for the duration of this transaction
  select * into v_seat
  from public.seats
  where id = p_seat_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'SEAT_NOT_FOUND');
  end if;

  if v_seat.status = 'blocked' then
    return jsonb_build_object('ok', false, 'error', 'SEAT_BLOCKED');
  end if;

  if v_seat.status = 'reserved' then
    return jsonb_build_object('ok', false, 'error', 'SEAT_ALREADY_RESERVED');
  end if;

  -- Double-check reservations table
  select id into v_existing_active
  from public.reservations
  where seat_id = p_seat_id
    and booking_status = 'confirmed'
  limit 1;

  if v_existing_active is not null then
    return jsonb_build_object('ok', false, 'error', 'SEAT_ALREADY_RESERVED');
  end if;

  -- Create attendee record
  insert into public.attendees (full_name, phone, email, university, nationality)
  values (
    trim(p_full_name),
    trim(p_phone),
    nullif(trim(coalesce(p_email, '')), ''),
    trim(p_university),
    nullif(trim(coalesce(p_nationality, '')), '')
  )
  returning id into v_attendee_id;

  -- Create confirmed reservation
  insert into public.reservations (attendee_id, seat_id, booking_reference, qr_token_hash, booking_status)
  values (v_attendee_id, p_seat_id, p_booking_reference, p_qr_token_hash, 'confirmed')
  returning id into v_reservation_id;

  -- Mark seat reserved
  update public.seats
  set status = 'reserved'
  where id = p_seat_id;

  return jsonb_build_object(
    'ok', true,
    'reservation_id', v_reservation_id,
    'attendee_id', v_attendee_id,
    'booking_reference', p_booking_reference,
    'seat_number', v_seat.seat_number,
    'row_label', v_seat.row_label,
    'section', v_seat.section
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'SEAT_ALREADY_RESERVED');
end;
$$;

revoke all on function public.reserve_seat_atomic(uuid, text, text, text, text, text, text, text) from public;
grant execute on function public.reserve_seat_atomic(uuid, text, text, text, text, text, text, text) to service_role;

-- 4b. Atomic QR Code Check-in
create or replace function public.check_in_by_qr_hash(
  p_qr_token_hash text,
  p_staff_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res record;
  v_now timestamptz := now();
begin
  select
    r.id,
    r.booking_reference,
    r.booking_status,
    r.checked_in,
    r.checked_in_at,
    r.seat_id,
    a.full_name,
    a.phone,
    a.email,
    a.university,
    a.nationality,
    s.seat_number,
    s.row_label,
    s.section,
    s.seat_index,
    s.position_x,
    s.position_y
  into v_res
  from public.reservations r
  join public.attendees a on a.id = r.attendee_id
  join public.seats s on s.id = r.seat_id
  where r.qr_token_hash = p_qr_token_hash
  for update of r;

  if not found then
    return jsonb_build_object('ok', false, 'status', 'INVALID_QR');
  end if;

  if v_res.booking_status <> 'confirmed' then
    return jsonb_build_object(
      'ok', false,
      'status', 'BOOKING_CANCELLED',
      'booking_reference', v_res.booking_reference,
      'full_name', v_res.full_name,
      'seat_number', v_res.seat_number
    );
  end if;

  if v_res.checked_in then
    return jsonb_build_object(
      'ok', false,
      'status', 'ALREADY_CHECKED_IN',
      'booking_reference', v_res.booking_reference,
      'checked_in_at', v_res.checked_in_at,
      'attendee', jsonb_build_object(
        'full_name', v_res.full_name,
        'university', v_res.university,
        'phone', v_res.phone
      ),
      'seat', jsonb_build_object(
        'id', v_res.seat_id,
        'seat_number', v_res.seat_number,
        'row_label', v_res.row_label,
        'section', v_res.section,
        'seat_index', v_res.seat_index,
        'position_x', v_res.position_x,
        'position_y', v_res.position_y
      )
    );
  end if;

  update public.reservations
  set checked_in = true,
      checked_in_at = v_now,
      checked_in_by = p_staff_id
  where id = v_res.id;

  return jsonb_build_object(
    'ok', true,
    'status', 'CHECKED_IN',
    'booking_reference', v_res.booking_reference,
    'checked_in_at', v_now,
    'attendee', jsonb_build_object(
      'full_name', v_res.full_name,
      'university', v_res.university,
      'phone', v_res.phone
    ),
    'seat', jsonb_build_object(
      'id', v_res.seat_id,
      'seat_number', v_res.seat_number,
      'row_label', v_res.row_label,
      'section', v_res.section,
      'seat_index', v_res.seat_index,
      'position_x', v_res.position_x,
      'position_y', v_res.position_y
    )
  );
end;
$$;

revoke all on function public.check_in_by_qr_hash(text, uuid) from public;
grant execute on function public.check_in_by_qr_hash(text, uuid) to service_role;

-- 4c. Atomic Manual Check-in (backup when camera unavailable)
create or replace function public.check_in_manual(
  p_reservation_id uuid,
  p_staff_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text;
begin
  select qr_token_hash into v_hash
  from public.reservations
  where id = p_reservation_id;

  if not found then
    return jsonb_build_object('ok', false, 'status', 'INVALID_QR');
  end if;

  return public.check_in_by_qr_hash(v_hash, p_staff_id);
end;
$$;

revoke all on function public.check_in_manual(uuid, uuid) from public;
grant execute on function public.check_in_manual(uuid, uuid) to service_role;

-- 4d. Atomic Cancel Reservation
create or replace function public.cancel_reservation_atomic(p_reservation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res record;
begin
  select * into v_res
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;

  if v_res.booking_status = 'cancelled' then
    return jsonb_build_object('ok', false, 'error', 'ALREADY_CANCELLED');
  end if;

  update public.reservations
  set booking_status = 'cancelled',
      cancelled_at = now()
  where id = p_reservation_id;

  update public.seats
  set status = case when status = 'reserved' then 'available' else status end
  where id = v_res.seat_id;

  return jsonb_build_object('ok', true, 'reservation_id', p_reservation_id, 'seat_id', v_res.seat_id);
end;
$$;

revoke all on function public.cancel_reservation_atomic(uuid) from public;
grant execute on function public.cancel_reservation_atomic(uuid) to service_role;

-- 4e. Atomic Reassign Seat (deadlock-safe ordered locking)
create or replace function public.reassign_seat_atomic(
  p_reservation_id uuid,
  p_new_seat_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res record;
  v_old_seat_id uuid;
  v_new_seat record;
begin
  select * into v_res
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'RESERVATION_NOT_FOUND');
  end if;

  if v_res.booking_status <> 'confirmed' then
    return jsonb_build_object('ok', false, 'error', 'RESERVATION_CANCELLED');
  end if;

  v_old_seat_id := v_res.seat_id;
  if v_old_seat_id = p_new_seat_id then
    return jsonb_build_object('ok', false, 'error', 'SAME_SEAT');
  end if;

  -- Lock both seats in deterministic UUID order to prevent deadlocks
  if v_old_seat_id < p_new_seat_id then
    perform id from public.seats where id = v_old_seat_id for update;
    select * into v_new_seat from public.seats where id = p_new_seat_id for update;
  else
    select * into v_new_seat from public.seats where id = p_new_seat_id for update;
    perform id from public.seats where id = v_old_seat_id for update;
  end if;

  if v_new_seat.id is null then
    return jsonb_build_object('ok', false, 'error', 'NEW_SEAT_NOT_FOUND');
  end if;

  if v_new_seat.status <> 'available' then
    return jsonb_build_object('ok', false, 'error', 'NEW_SEAT_UNAVAILABLE');
  end if;

  update public.reservations
  set seat_id = p_new_seat_id
  where id = p_reservation_id;

  update public.seats set status = 'available' where id = v_old_seat_id and status = 'reserved';
  update public.seats set status = 'reserved' where id = p_new_seat_id;

  return jsonb_build_object(
    'ok', true,
    'reservation_id', p_reservation_id,
    'old_seat_id', v_old_seat_id,
    'new_seat_id', p_new_seat_id,
    'new_seat_number', v_new_seat.seat_number
  );
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'NEW_SEAT_UNAVAILABLE');
end;
$$;

revoke all on function public.reassign_seat_atomic(uuid, uuid) from public;
grant execute on function public.reassign_seat_atomic(uuid, uuid) to service_role;

-- 4f. Public Dashboard/Seating Counts (no PII)
create or replace function public.get_seating_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_capacity', count(*),
    'available_seats', count(*) filter (where status = 'available'),
    'reserved_seats', count(*) filter (where status = 'reserved'),
    'blocked_seats', count(*) filter (where status = 'blocked')
  )
  from public.seats;
$$;

grant execute on function public.get_seating_stats() to anon, authenticated, service_role;
