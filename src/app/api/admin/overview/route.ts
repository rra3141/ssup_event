import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { staff, response } = await requireRole(["super_admin", "admin", "reception"]);
  if (response) return response;

  try {
    const db = createAdminSupabaseClient();

    const [{ data: seats }, { data: reservations }] = await Promise.all([
      db.from("seats").select("id, status"),
      db
        .from("reservations")
        .select(
          `
          id,
          booking_reference,
          booking_status,
          checked_in,
          checked_in_at,
          created_at,
          attendee:attendees (full_name, university),
          seat:seats (seat_number, section, row_label)
        `
        )
        .order("created_at", { ascending: false }),
    ]);

    const seatList = seats ?? [];
    const resList = reservations ?? [];
    const activeReservations = resList.filter((r) => r.booking_status === "confirmed");
    const checkedInCount = activeReservations.filter((r) => r.checked_in).length;

    const universityCounts: Record<string, number> = {};
    for (const r of activeReservations) {
      const att = Array.isArray(r.attendee) ? r.attendee[0] : r.attendee;
      const uni = att?.university?.trim() || "Unspecified";
      universityCounts[uni] = (universityCounts[uni] ?? 0) + 1;
    }

    const universityBreakdown = Object.entries(universityCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    return NextResponse.json({
      ok: true,
      staff: {
        id: staff!.id,
        email: staff!.email,
        full_name: staff!.full_name,
        role: staff!.role,
      },
      stats: {
        total_capacity: seatList.length,
        available_seats: seatList.filter((s) => s.status === "available").length,
        reserved_seats: seatList.filter((s) => s.status === "reserved").length,
        blocked_seats: seatList.filter((s) => s.status === "blocked").length,
        total_registered: activeReservations.length,
        checked_in: checkedInCount,
        expected_remaining: Math.max(0, activeReservations.length - checkedInCount),
      },
      universityBreakdown,
      recentRegistrations: activeReservations.slice(0, 8).map((r) => ({
        id: r.id,
        booking_reference: r.booking_reference,
        checked_in: r.checked_in,
        created_at: r.created_at,
        attendee: Array.isArray(r.attendee) ? r.attendee[0] : r.attendee,
        seat: Array.isArray(r.seat) ? r.seat[0] : r.seat,
      })),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}
