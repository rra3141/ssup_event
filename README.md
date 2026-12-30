# SSUP — Sudan Independence Day Celebration & General Assembly 2027

Official Event Website, Interactive Auditorium Seat Reservation, Digital QR Ticket & Check-in System for the **Sudanese Students Union in Pakistan and its Associations (SSUP)**.

- **Event Date:** 08 January 2027
- **Venue:** Chaudhary Fazal Muhammad Auditorium
- **University:** Superior University, Lahore, Pakistan
- **Capacity:** ~200 attendees (configurable 200-seat flared auditorium layout)
- **Languages:** English (default, LTR) & Arabic (RTL)

---

## 1. Required Official Brand & Venue Assets

Place the exact uploaded official image files into `public/assets/`:

| Expected File Path | Description |
| --- | --- |
| `public/assets/ssup-logo.png` | Official uploaded SSUP eagle logo (preserves original proportions & colors) |
| `public/assets/auditorium-exterior.jpg` | Real exterior photograph of Chaudhary Fazal Muhammad Auditorium |
| `public/assets/auditorium-interior.jpg` | Real interior photograph showing stage, LED screen, podium & seating |

> The app never fabricates the eagle logo or substitutes stock photos. Until those files are added, labeled upload slots appear automatically. Once added, they render everywhere (navbar, hero, venue section, confirmation page, digital PDF ticket, admin dashboard, footer, and favicon).

---

## 2. Tech Stack

- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth (SSR cookies + RBAC + RLS)
- **QR Generation:** `qrcode` (256-bit opaque random tokens; SHA-256 hashed in DB; zero PII in QR)
- **QR Scanning:** `html5-qrcode` (smartphone & laptop camera support + manual search backup)
- **PDF Tickets:** `jspdf` (crisp vector navy-and-gold digital event ticket)
- **Validation:** `zod` (client & server-side)
- **Hosting:** Vercel

---

## 3. Supabase Database Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase project dashboard.
3. Run [`supabase/migrations/001_initial_schema.sql`](./supabase/migrations/001_initial_schema.sql).
   - Creates `event_settings`, `admins`, `seats`, `attendees`, `reservations`.
   - Adds partial unique index enforcing **at most 1 active confirmed reservation per seat**.
   - Enables **Row Level Security (RLS)** on every table (no anonymous access to attendee PII).
   - Creates atomic PL/pgSQL RPC functions (`reserve_seat_atomic`, `check_in_by_qr_hash`, `check_in_manual`, `cancel_reservation_atomic`, `reassign_seat_atomic`, `get_seating_stats`).
4. Run [`supabase/seed.sql`](./supabase/seed.sql).
   - Seeds the default `event_settings` row (start time, deadline & contact info left null so nothing is invented).
   - Seeds the exact **200-seat flared auditorium layout** (`L-A01..L-J12` and `R-A01..R-J12`).

---

## 4. Create Authorized Admin & Reception Staff Accounts

1. In Supabase Dashboard → **Authentication → Users → Add user** (email + strong password, check *Auto Confirm User*).
2. Copy the created user's UUID.
3. Run in **SQL Editor**:

```sql
-- Super Admin (full access: settings, layout, cancel, reassign, CSV export, check-in)
insert into public.admins (id, email, full_name, role)
values ('PASTE-AUTH-USER-UUID-HERE', 'admin@ssup.org', 'SSUP General Secretary', 'super_admin');

-- Optional Reception Staff (access to QR scanner & manual check-in only)
insert into public.admins (id, email, full_name, role)
values ('PASTE-RECEPTION-UUID-HERE', 'reception@ssup.org', 'Reception Desk', 'reception');
```

---

## 5. Local Development Setup

> Requires **Node.js 20 LTS+** and **Git**.

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and enter your Supabase credentials
cp .env.example .env.local

# 3. Verify 200-seat geometry & layout math
npm run seed:check

# 4. Run typecheck & production build check
npm run typecheck
npm run build

# 5. Start development server
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.local`)

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (RLS enforced) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server only** | Privileged key for atomic RPC API routes (`import "server-only"`) |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical site URL |
| `QR_TOKEN_PEPPER` | **Server only** | Random secret pepper hashed with QR tokens |

---

## 6. GitHub & Vercel Deployment

1. Initialize Git and push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial SSUP 2027 event platform"
   git branch -M main
   git remote add origin https://github.com/<your-org>/ssup-event-2027.git
   git push -u origin main
   ```
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the GitHub repository.
3. Add the environment variables from `.env.example` in **Project Settings → Environment Variables**.
4. Deploy! Vercel automatically builds Next.js and provisions HTTPS (required by mobile browsers for camera QR scanning).

---

## 7. Security Notes

- **Never** prefix `SUPABASE_SERVICE_ROLE_KEY` or `QR_TOKEN_PEPPER` with `NEXT_PUBLIC_`.
- QR codes contain only `SSUP27:<256-bit-random-token>` — zero attendee PII. Only the SHA-256 hash is stored in PostgreSQL.
- Double-booking is blocked at **two layers**: transactional `SELECT ... FOR UPDATE` row locking inside `reserve_seat_atomic()` AND a partial unique index on `reservations(seat_id) WHERE booking_status = 'confirmed'`.
- Double check-in is blocked atomically inside `check_in_by_qr_hash()`.
- Ticket view URLs (`/ticket/[ref]?t=<token>`) verify the secret token hash so attendees cannot enumerate others' bookings.
- CSV export neutralizes spreadsheet formula injection (`=`, `+`, `-`, `@`).
- For high-concurrency multi-region serverless deployments, replace the in-memory sliding-window limiter in `src/lib/rate-limit.ts` with Upstash Redis (`@upstash/ratelimit`).

---

## 8. Quality Assurance Checklist (Tests 1–12)

Run `node scripts/smoke-test-e2e.mjs` (against a live dev server + configured Supabase) or verify manually:

1. Visitor opens landing page and views official event details & EN/AR RTL toggle.
2. Visitor selects an available green seat on the interactive auditorium map.
3. Visitor submits registration form and confirms booking summary.
4. Attendee & reservation are saved atomically in Supabase PostgreSQL.
5. Unique booking reference & opaque QR code are generated; PDF & PNG download cleanly.
6. Another visitor attempting to book the same seat receives `409 SEAT_ALREADY_RESERVED`.
7. Authorized admin logs in at `/admin/login` and views live KPI dashboard.
8. Reception staff opens `/admin/checkin` and scans a valid QR code.
9. System displays `CHECK-IN SUCCESSFUL`, attendee info, and visual rear-entrance seat guidance.
10. Re-scanning the same QR code displays `ALREADY CHECKED IN` with the original timestamp.
11. Admin cancels a reservation (seat turns green again), reassigns seats, blocks/unblocks seats, edits event settings, and exports CSV.
12. Complete user & check-in journey works cleanly on mobile browsers.
