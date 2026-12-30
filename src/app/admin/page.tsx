"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Armchair,
  Settings,
  QrCode,
  Download,
  LogOut,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ArrowLeftRight,
  Plus,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
  Ban,
  Unlock,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AuditoriumSeatMap } from "@/components/seating/AuditoriumSeatMap";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { DEFAULT_ROW_CONFIG, type RowConfig } from "@/lib/seat-layout";
import { formatTimestamp, cn } from "@/lib/utils";
import type {
  AdminUser,
  EventSettings,
  ReservationWithDetails,
  Seat,
  SeatingStats,
} from "@/types/database";

type TabId = "overview" | "attendees" | "seats" | "settings";

interface OverviewStats extends SeatingStats {
  total_registered: number;
  checked_in: number;
  expected_remaining: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("overview");
  const [staff, setStaff] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [stats, setStats] = useState<OverviewStats>({
    total_capacity: 0,
    available_seats: 0,
    reserved_seats: 0,
    blocked_seats: 0,
    total_registered: 0,
    checked_in: 0,
    expected_remaining: 0,
  });
  const [universities, setUniversities] = useState<{ name: string; count: number }[]>([]);
  const [recent, setRecent] = useState<
    {
      id: string;
      booking_reference: string;
      checked_in: boolean;
      created_at: string;
      attendee?: { full_name: string; university: string };
      seat?: { seat_number: string; section: string; row_label: string };
    }[]
  >([]);

  const [attendees, setAttendees] = useState<ReservationWithDetails[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [checkinFilter, setCheckinFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState("all");

  const [seats, setSeats] = useState<Seat[]>([]);
  const [adminSelectedSeat, setAdminSelectedSeat] = useState<Seat | null>(null);
  const [rowConfigs, setRowConfigs] = useState<RowConfig[]>(DEFAULT_ROW_CONFIG);
  const [savingLayout, setSavingLayout] = useState(false);

  const [reassignTarget, setReassignTarget] = useState<ReservationWithDetails | null>(null);
  const [newSeatId, setNewSeatId] = useState("");

  const [settingsForm, setSettingsForm] = useState<Partial<EventSettings>>({});
  const [savingSettings, setSavingSettings] = useState(false);

  const showNotice = (type: "ok" | "err", text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => setBanner(null), 5000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, attRes, seatsRes, evRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/attendees", { cache: "no-store" }),
        fetch("/api/seats", { cache: "no-store" }),
        fetch("/api/event", { cache: "no-store" }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.replace("/admin/login");
        return;
      }

      if (ovRes.ok) {
        const ov = await ovRes.json();
        if (ov.ok) {
          setStaff(ov.staff);
          setStats(ov.stats);
          setUniversities(ov.universityBreakdown ?? []);
          setRecent(ov.recentRegistrations ?? []);
        }
      }

      if (attRes.ok) {
        const at = await attRes.json();
        if (at.ok) setAttendees(at.attendees ?? []);
      }

      if (seatsRes.ok) {
        const sd = await seatsRes.json();
        if (sd.ok) {
          const list: Seat[] = sd.seats ?? [];
          setSeats(list);
          // Reconstruct rowConfigs from live seats
          const rowMap = new Map<string, { left: number; right: number }>();
          for (const s of list) {
            const entry = rowMap.get(s.row_label) ?? { left: 0, right: 0 };
            if (s.section === "Left") entry.left += 1;
            else entry.right += 1;
            rowMap.set(s.row_label, entry);
          }
          if (rowMap.size > 0) {
            const reconstructed = Array.from(rowMap.entries())
              .sort((a, b) => a[0].localeCompare(b[0]))
              .map(([rowLabel, counts]) => ({
                rowLabel,
                leftSeats: counts.left,
                rightSeats: counts.right,
              }));
            setRowConfigs(reconstructed);
          }
        }
      }

      if (evRes.ok) {
        const ev = await evRes.json();
        if (ev.ok && ev.settings) {
          setSettingsForm(ev.settings);
        }
      }
    } catch {
      showNotice("err", "Failed to refresh dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.replace("/admin/login");
  };

  const canManage = staff?.role === "super_admin" || staff?.role === "admin";

  const filteredAttendees = attendees.filter((r) => {
    if (statusFilter !== "all" && r.booking_status !== statusFilter) return false;
    if (checkinFilter === "yes" && !r.checked_in) return false;
    if (checkinFilter === "no" && r.checked_in) return false;
    if (sectionFilter !== "all" && r.seat?.section !== sectionFilter) return false;
    if (searchQ.trim()) {
      const q = searchQ.toLowerCase();
      const hay = [
        r.attendee?.full_name,
        r.attendee?.phone,
        r.attendee?.email,
        r.attendee?.university,
        r.seat?.seat_number,
        r.booking_reference,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleCancelReservation = async (resId: string, name: string) => {
    if (!confirm(`Cancel reservation for ${name} and release their seat?`)) return;
    const res = await fetch(`/api/admin/reservations/${resId}/cancel`, {
      method: "POST",
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      showNotice("ok", "Reservation cancelled and seat released.");
      loadAll();
    } else {
      showNotice("err", data.error || "Failed to cancel reservation.");
    }
  };

  const handleManualCheckIn = async (resId: string) => {
    const res = await fetch("/api/admin/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "manual", reservationId: resId }),
    });
    const data = await res.json();
    if (data.status === "CHECKED_IN") {
      showNotice("ok", `Checked in ${data.attendee?.full_name ?? "attendee"} successfully.`);
      loadAll();
    } else if (data.status === "ALREADY_CHECKED_IN") {
      showNotice("err", "Attendee is already checked in.");
    } else {
      showNotice("err", data.error || "Check-in failed.");
    }
  };

  const handleReassignSubmit = async () => {
    if (!reassignTarget || !newSeatId) return;
    const res = await fetch("/api/admin/reservations/reassign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reservationId: reassignTarget.id,
        newSeatId,
      }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      showNotice("ok", `Reassigned to seat ${data.result?.new_seat_number}.`);
      setReassignTarget(null);
      setNewSeatId("");
      loadAll();
    } else {
      showNotice("err", data.error || "Failed to reassign seat.");
    }
  };

  const handleToggleSeatBlock = async (seat: Seat) => {
    const nextStatus = seat.status === "blocked" ? "available" : "blocked";
    const res = await fetch(`/api/admin/seats/${seat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      showNotice("ok", `Seat ${seat.seat_number} marked as ${nextStatus}.`);
      setAdminSelectedSeat(data.seat);
      loadAll();
    } else {
      showNotice("err", data.message || data.error || "Cannot modify seat.");
    }
  };

  const handleSaveLayout = async () => {
    if (!confirm("Apply this seating layout to the live auditorium map?")) return;
    setSavingLayout(true);
    try {
      const res = await fetch("/api/admin/seats/layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: rowConfigs }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showNotice(
          "ok",
          `Layout updated: ${data.totalSeats} total seats (+${data.added} / -${data.removed}).`
        );
        loadAll();
      } else if (data.error === "CANNOT_REMOVE_RESERVED_SEATS") {
        showNotice(
          "err",
          `Cannot remove reserved seats: ${(data.seatNumbers ?? []).join(", ")}`
        );
      } else {
        showNotice("err", data.error || "Failed to update seating layout.");
      }
    } finally {
      setSavingLayout(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_time: settingsForm.event_time ?? "",
          registration_deadline: settingsForm.registration_deadline ?? "",
          registration_open: Boolean(settingsForm.registration_open),
          contact_email: settingsForm.contact_email ?? "",
          contact_phone: settingsForm.contact_phone ?? "",
          contact_information: settingsForm.contact_information ?? "",
          announcements: settingsForm.announcements ?? "",
          announcements_ar: settingsForm.announcements_ar ?? "",
          event_description: settingsForm.event_description ?? "",
          event_description_ar: settingsForm.event_description_ar ?? "",
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        showNotice("ok", "Event settings saved successfully.");
        setSettingsForm(data.settings);
      } else {
        showNotice("err", data.error || "Failed to save settings.");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const availableSeats = seats.filter((s) => s.status === "available");

  return (
    <div className="min-h-screen bg-ivory flex flex-col">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 bg-navy text-white border-b-2 border-gold shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="rounded-lg bg-white p-1 shrink-0">
              <BrandLogo size="sm" variant="light" className="h-8 w-8" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold truncate">
                SSUP Admin Dashboard
              </h1>
              <p className="text-[11px] text-gold-light truncate">
                {staff ? `${staff.full_name} (${staff.role.replace("_", " ")})` : "2027 Event Console"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/checkin"
              className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-2 text-xs font-bold text-navy hover:bg-gold-light transition-colors"
            >
              <QrCode className="h-4 w-4" />
              <span className="hidden sm:inline">QR Check-in</span>
            </Link>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-lg border border-white/25 p-2 text-white hover:bg-white/10"
              title="Refresh data"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto">
          {[
            { id: "overview", label: "Overview", icon: LayoutDashboard },
            { id: "attendees", label: "Attendees", icon: Users },
            { id: "seats", label: "Seats & Layout", icon: Armchair },
            { id: "settings", label: "Event Settings", icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as TabId)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 whitespace-nowrap transition-colors",
                  active
                    ? "border-gold text-gold-light bg-white/5"
                    : "border-transparent text-white/70 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {banner && (
          <div
            className={cn(
              "mb-5 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium",
              banner.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-900"
            )}
          >
            {banner.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
        )}

        {loading && !staff ? (
          <div className="rounded-2xl bg-white border border-ivory-line p-16 text-center shadow-card">
            <Loader2 className="h-8 w-8 animate-spin text-navy mx-auto" />
            <p className="mt-3 text-sm text-navy/70">Loading live dashboard...</p>
          </div>
        ) : (
          <>
            {/* TAB 1: OVERVIEW */}
            {tab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
                  <KpiCard label="Total Capacity" value={stats.total_capacity} tone="navy" />
                  <KpiCard label="Registered" value={stats.total_registered} tone="gold" />
                  <KpiCard label="Available Seats" value={stats.available_seats} tone="green" />
                  <KpiCard label="Reserved Seats" value={stats.reserved_seats} tone="red" />
                  <KpiCard label="Checked In" value={stats.checked_in} tone="blue" />
                  <KpiCard label="Remaining" value={stats.expected_remaining} tone="gray" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Universities Breakdown */}
                  <div className="rounded-2xl border border-ivory-line bg-white p-5 shadow-card">
                    <h2 className="font-serif text-lg font-bold text-navy mb-4">
                      Registrations by University
                    </h2>
                    {universities.length === 0 ? (
                      <p className="text-sm text-navy/60">No registrations yet.</p>
                    ) : (
                      <div className="space-y-3">
                        {universities.map((u) => {
                          const max = universities[0]?.count || 1;
                          const pct = Math.max(8, Math.round((u.count / max) * 100));
                          return (
                            <div key={u.name}>
                              <div className="flex justify-between text-xs font-semibold text-navy mb-1">
                                <span className="truncate pe-2">{u.name}</span>
                                <span className="tabular-nums">{u.count}</span>
                              </div>
                              <div className="h-2 rounded-full bg-ivory-warm overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-navy"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Live Recent Registrations */}
                  <div className="rounded-2xl border border-ivory-line bg-white p-5 shadow-card">
                    <h2 className="font-serif text-lg font-bold text-navy mb-4">
                      Recent Registrations
                    </h2>
                    {recent.length === 0 ? (
                      <p className="text-sm text-navy/60">
                        Confirmed attendees will appear here live.
                      </p>
                    ) : (
                      <ul className="divide-y divide-ivory-line">
                        {recent.map((r) => (
                          <li key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                            <div className="min-w-0">
                              <p className="font-semibold text-navy truncate">
                                {r.attendee?.full_name}
                              </p>
                              <p className="text-xs text-navy/65 truncate">
                                {r.attendee?.university} • {r.booking_reference}
                              </p>
                            </div>
                            <div className="text-end shrink-0">
                              <span className="inline-block rounded-md bg-gold-pale px-2 py-0.5 text-xs font-bold text-navy">
                                {r.seat?.seat_number}
                              </span>
                              <p className="text-[10px] text-navy/60 mt-0.5">
                                {r.checked_in ? "Checked In" : "Confirmed"}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ATTENDEES */}
            {tab === "attendees" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-ivory-line bg-white p-4 shadow-card flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="h-4 w-4 text-navy/40 absolute start-3 top-2.5" />
                    <input
                      type="text"
                      value={searchQ}
                      onChange={(e) => setSearchQ(e.target.value)}
                      placeholder="Search by name, phone, seat, university, or ref..."
                      className="w-full rounded-lg border border-ivory-line bg-ivory/50 ps-9 pe-3 py-2 text-sm focus:border-navy focus:bg-white focus:outline-none"
                    />
                  </div>
                  <select
                    value={sectionFilter}
                    onChange={(e) => setSectionFilter(e.target.value)}
                    className="rounded-lg border border-ivory-line bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    <option value="all">All Sections</option>
                    <option value="Left">Left Section</option>
                    <option value="Right">Right Section</option>
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-ivory-line bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    <option value="all">All Bookings</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                  <select
                    value={checkinFilter}
                    onChange={(e) => setCheckinFilter(e.target.value)}
                    className="rounded-lg border border-ivory-line bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    <option value="all">All Check-in</option>
                    <option value="yes">Checked In</option>
                    <option value="no">Pending</option>
                  </select>
                  {canManage && (
                    <a
                      href="/api/admin/attendees?format=csv"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy-light"
                    >
                      <Download className="h-4 w-4 text-gold-light" />
                      <span>Export CSV</span>
                    </a>
                  )}
                </div>

                <div className="overflow-x-auto rounded-2xl border border-ivory-line bg-white shadow-card">
                  <table className="w-full text-start text-sm">
                    <thead className="bg-navy text-white text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3 text-start">Attendee</th>
                        <th className="px-4 py-3 text-start">University</th>
                        <th className="px-4 py-3 text-start">Contact</th>
                        <th className="px-4 py-3 text-start">Seat</th>
                        <th className="px-4 py-3 text-start">Status</th>
                        <th className="px-4 py-3 text-start">Registered</th>
                        <th className="px-4 py-3 text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ivory-line">
                      {filteredAttendees.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-navy/60">
                            No matching attendee records found.
                          </td>
                        </tr>
                      ) : (
                        filteredAttendees.map((r) => (
                          <tr key={r.id} className="hover:bg-ivory/60">
                            <td className="px-4 py-3">
                              <p className="font-semibold text-navy">{r.attendee?.full_name}</p>
                              <p className="text-[11px] font-mono text-navy/60">{r.booking_reference}</p>
                            </td>
                            <td className="px-4 py-3 text-xs text-navy/85">
                              {r.attendee?.university}
                            </td>
                            <td className="px-4 py-3 text-xs text-navy/85">
                              <p dir="ltr">{r.attendee?.phone}</p>
                              {r.attendee?.email && (
                                <p className="text-navy/55 truncate max-w-[160px]">
                                  {r.attendee.email}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-block rounded-md bg-gold-pale px-2 py-0.5 text-xs font-bold text-navy border border-gold/40">
                                {r.seat?.seat_number}
                              </span>
                              <p className="text-[10px] text-navy/60 mt-0.5">
                                {r.seat?.section} • Row {r.seat?.row_label}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={cn(
                                  "inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                                  r.booking_status === "cancelled"
                                    ? "bg-red-100 text-red-800"
                                    : r.checked_in
                                      ? "bg-blue-100 text-blue-800"
                                      : "bg-emerald-100 text-emerald-800"
                                )}
                              >
                                {r.booking_status === "cancelled"
                                  ? "Cancelled"
                                  : r.checked_in
                                    ? "Checked In"
                                    : "Confirmed"}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-xs text-navy/70 whitespace-nowrap">
                              {formatTimestamp(r.created_at)}
                            </td>
                            <td className="px-4 py-3 text-end whitespace-nowrap space-x-1.5">
                              {r.booking_status === "confirmed" && !r.checked_in && (
                                <button
                                  type="button"
                                  onClick={() => handleManualCheckIn(r.id)}
                                  className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100"
                                >
                                  Check In
                                </button>
                              )}
                              {canManage && r.booking_status === "confirmed" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReassignTarget(r);
                                      setNewSeatId("");
                                    }}
                                    className="inline-flex items-center rounded-md border border-ivory-line bg-white px-2 py-1 text-[11px] font-semibold text-navy hover:border-gold"
                                    title="Reassign seat"
                                  >
                                    <ArrowLeftRight className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCancelReservation(r.id, r.attendee?.full_name ?? "")
                                    }
                                    className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                                    title="Cancel reservation"
                                  >
                                    <XCircle className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: SEATS & CONFIGURABLE LAYOUT EDITOR */}
            {tab === "seats" && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-ivory-line bg-white p-5 shadow-card">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="font-serif text-lg font-bold text-navy">
                        Live Seating Map Manager
                      </h2>
                      <p className="text-xs text-navy/65">
                        Click any seat to inspect, block, or unblock it.
                      </p>
                    </div>
                    {adminSelectedSeat && (
                      <div className="flex items-center gap-3 rounded-xl border border-gold bg-gold-pale/60 px-4 py-2 text-xs">
                        <span className="font-extrabold text-navy">
                          {adminSelectedSeat.seat_number} ({adminSelectedSeat.status})
                        </span>
                        {canManage && adminSelectedSeat.status !== "reserved" && (
                          <button
                            type="button"
                            onClick={() => handleToggleSeatBlock(adminSelectedSeat)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold text-white",
                              adminSelectedSeat.status === "blocked"
                                ? "bg-emerald-700 hover:bg-emerald-800"
                                : "bg-slate-700 hover:bg-slate-800"
                            )}
                          >
                            {adminSelectedSeat.status === "blocked" ? (
                              <>
                                <Unlock className="h-3.5 w-3.5" />
                                <span>Unblock</span>
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" />
                                <span>Block</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <AuditoriumSeatMap
                    seats={seats}
                    stats={stats}
                    adminMode
                    selectedSeatId={adminSelectedSeat?.id ?? null}
                    onSelectSeat={(s) => setAdminSelectedSeat(s)}
                    onRefresh={loadAll}
                  />
                </div>

                {canManage && (
                  <div className="rounded-2xl border border-ivory-line bg-white p-5 shadow-card">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-navy">
                          Configurable Auditorium Layout
                        </h3>
                        <p className="text-xs text-navy/65">
                          Modify rows and Left/Right seat counts. Reserved seats are protected from deletion.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const nextChar = String.fromCharCode(65 + rowConfigs.length);
                            setRowConfigs([
                              ...rowConfigs,
                              { rowLabel: nextChar, leftSeats: 10, rightSeats: 10 },
                            ]);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-ivory-line px-3 py-2 text-xs font-semibold text-navy hover:bg-ivory"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Row</span>
                        </button>
                        <button
                          type="button"
                          disabled={savingLayout}
                          onClick={handleSaveLayout}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy-light disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5 text-gold-light" />
                          <span>{savingLayout ? "Saving..." : "Apply Layout"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {rowConfigs.map((rc, idx) => (
                        <div
                          key={`${rc.rowLabel}-${idx}`}
                          className="rounded-xl border border-ivory-line bg-ivory/50 p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-navy">
                              Row {rc.rowLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setRowConfigs(rowConfigs.filter((_, i) => i !== idx))
                              }
                              className="text-red-600 hover:text-red-800"
                              title="Remove row"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            <label className="block">
                              <span className="text-navy/65">Left</span>
                              <input
                                type="number"
                                min={0}
                                max={20}
                                value={rc.leftSeats}
                                onChange={(e) => {
                                  const next = [...rowConfigs];
                                  next[idx] = { ...rc, leftSeats: Number(e.target.value) };
                                  setRowConfigs(next);
                                }}
                                className="mt-0.5 w-full rounded border border-ivory-line bg-white px-2 py-1 text-xs"
                              />
                            </label>
                            <label className="block">
                              <span className="text-navy/65">Right</span>
                              <input
                                type="number"
                                min={0}
                                max={20}
                                value={rc.rightSeats}
                                onChange={(e) => {
                                  const next = [...rowConfigs];
                                  next[idx] = { ...rc, rightSeats: Number(e.target.value) };
                                  setRowConfigs(next);
                                }}
                                className="mt-0.5 w-full rounded border border-ivory-line bg-white px-2 py-1 text-xs"
                              />
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: EVENT SETTINGS */}
            {tab === "settings" && (
              <form
                onSubmit={handleSaveSettings}
                className="max-w-3xl rounded-2xl border border-ivory-line bg-white p-6 shadow-card space-y-5"
              >
                <div className="flex items-center justify-between border-b border-ivory-line pb-4">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-navy">
                      Official Event Configuration
                    </h2>
                    <p className="text-xs text-navy/65">
                      Updates appear immediately across the public landing page and digital tickets.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-bold text-navy">
                    <input
                      type="checkbox"
                      checked={Boolean(settingsForm.registration_open)}
                      disabled={!canManage}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          registration_open: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-navy/30"
                    />
                    <span>Registration Open</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy">
                      Event Start Time
                    </span>
                    <input
                      type="text"
                      disabled={!canManage}
                      value={settingsForm.event_time ?? ""}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, event_time: e.target.value })
                      }
                      placeholder="e.g. 2:00 PM PKT (leave blank for TBA)"
                      className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy">
                      Registration Deadline (ISO)
                    </span>
                    <input
                      type="datetime-local"
                      disabled={!canManage}
                      value={
                        settingsForm.registration_deadline
                          ? settingsForm.registration_deadline.slice(0, 16)
                          : ""
                      }
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          registration_deadline: e.target.value
                            ? new Date(e.target.value).toISOString()
                            : null,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy">
                      Official Contact Email
                    </span>
                    <input
                      type="email"
                      disabled={!canManage}
                      value={settingsForm.contact_email ?? ""}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, contact_email: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy">
                      Official Contact Phone
                    </span>
                    <input
                      type="text"
                      disabled={!canManage}
                      value={settingsForm.contact_phone ?? ""}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, contact_phone: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-navy">
                    Additional Contact Information
                  </span>
                  <textarea
                    rows={2}
                    disabled={!canManage}
                    value={settingsForm.contact_information ?? ""}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        contact_information: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy">
                      Announcements (English)
                    </span>
                    <textarea
                      rows={3}
                      disabled={!canManage}
                      value={settingsForm.announcements ?? ""}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, announcements: e.target.value })
                      }
                      placeholder="Leave blank to hide announcement banner"
                      className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy">
                      Announcements (Arabic)
                    </span>
                    <textarea
                      rows={3}
                      dir="rtl"
                      disabled={!canManage}
                      value={settingsForm.announcements_ar ?? ""}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          announcements_ar: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-navy">
                    Event Description (English)
                  </span>
                  <textarea
                    rows={3}
                    disabled={!canManage}
                    value={settingsForm.event_description ?? ""}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        event_description: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-ivory-line bg-ivory/40 px-3 py-2 text-sm"
                  />
                </label>

                {canManage && (
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="inline-flex items-center gap-2 rounded-xl bg-navy px-6 py-3 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60"
                  >
                    <Save className="h-4 w-4 text-gold-light" />
                    <span>{savingSettings ? "Saving..." : "Save Event Settings"}</span>
                  </button>
                )}
              </form>
            )}
          </>
        )}
      </main>

      {/* Reassign Seat Modal */}
      {reassignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/70 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-ticket space-y-4">
            <h3 className="font-serif text-lg font-bold text-navy">
              Reassign Seat for {reassignTarget.attendee?.full_name}
            </h3>
            <p className="text-xs text-navy/70">
              Current seat: <strong>{reassignTarget.seat?.seat_number}</strong>
            </p>
            <select
              value={newSeatId}
              onChange={(e) => setNewSeatId(e.target.value)}
              className="w-full rounded-lg border border-ivory-line bg-ivory/50 px-3 py-2.5 text-sm text-navy"
            >
              <option value="">Select new available seat...</option>
              {availableSeats.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.seat_number} ({s.section} • Row {s.row_label})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignTarget(null)}
                className="rounded-lg border border-ivory-line px-4 py-2 text-xs font-semibold text-navy"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newSeatId}
                onClick={handleReassignSubmit}
                className="rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                Confirm Reassign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "navy" | "gold" | "green" | "red" | "blue" | "gray";
}) {
  const styles = {
    navy: "bg-navy text-white border-navy",
    gold: "bg-gold-pale text-navy border-gold/60",
    green: "bg-emerald-50 text-emerald-900 border-emerald-200",
    red: "bg-red-50 text-red-900 border-red-200",
    blue: "bg-blue-50 text-blue-900 border-blue-200",
    gray: "bg-slate-100 text-slate-800 border-slate-200",
  };
  return (
    <div className={cn("rounded-2xl border p-4 shadow-card", styles[tone])}>
      <p className="text-[10px] font-bold uppercase tracking-widest opacity-75">{label}</p>
      <p className="mt-1.5 text-3xl font-extrabold tabular-nums">{value}</p>
    </div>
  );
}
