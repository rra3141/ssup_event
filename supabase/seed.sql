-- =========================================================================
-- SSUP Sudan Independence Day Celebration & General Assembly 2027
-- Seed Data: Official Event Settings + 200-Seat Flared Auditorium Layout
-- (Safe to re-run — uses ON CONFLICT DO NOTHING)
-- =========================================================================

insert into public.event_settings (id)
values (1)
on conflict (id) do nothing;

-- Flared auditorium layout referencing Chaudhary Fazal Muhammad Auditorium:
-- Rows A–B:  8 left +  8 right = 16 seats/row  (32 seats)
-- Rows C–H: 10 left + 10 right = 20 seats/row (120 seats)
-- Rows I–J: 12 left + 12 right = 24 seats/row  (48 seats)
-- Total Capacity: EXACTLY 200 seats (100% configurable from Admin Dashboard)
-- Coordinate space: viewBox 0..1000 wide x 0..640 tall
-- Central aisle centered around x = 500

with row_spec(row_label, row_idx, per_side, base_y) as (
  values
    ('A', 0,  8, 175.0),
    ('B', 1,  8, 218.0),
    ('C', 2, 10, 263.0),
    ('D', 3, 10, 307.0),
    ('E', 4, 10, 351.0),
    ('F', 5, 10, 395.0),
    ('G', 6, 10, 439.0),
    ('H', 7, 10, 483.0),
    ('I', 8, 12, 528.0),
    ('J', 9, 12, 573.0)
),
generated_seats as (
  -- Left section: numbered from outer edge (01) toward central aisle (per_side)
  select
    format('L-%s%s', rs.row_label, lpad(s.n::text, 2, '0')) as seat_number,
    rs.row_label,
    'Left'::text as section,
    s.n as seat_index,
    round((460.0 - (rs.per_side - s.n) * 32.0)::numeric, 2)::double precision as position_x,
    round((rs.base_y + power((rs.per_side - s.n)::double precision / rs.per_side::double precision, 1.6) * 14.0)::numeric, 2)::double precision as position_y
  from row_spec rs
  cross join lateral generate_series(1, rs.per_side) as s(n)

  union all

  -- Right section: numbered from central aisle (01) toward outer edge (per_side)
  select
    format('R-%s%s', rs.row_label, lpad(s.n::text, 2, '0')) as seat_number,
    rs.row_label,
    'Right'::text as section,
    s.n as seat_index,
    round((540.0 + (s.n - 1) * 32.0)::numeric, 2)::double precision as position_x,
    round((rs.base_y + power((s.n - 1)::double precision / rs.per_side::double precision, 1.6) * 14.0)::numeric, 2)::double precision as position_y
  from row_spec rs
  cross join lateral generate_series(1, rs.per_side) as s(n)
)
insert into public.seats (seat_number, row_label, section, seat_index, position_x, position_y, status)
select seat_number, row_label, section, seat_index, position_x, position_y, 'available'
from generated_seats
on conflict (seat_number) do nothing;
