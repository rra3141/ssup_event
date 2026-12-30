import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { escapeCsvCell } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const format = url.searchParams.get("format");
  const isCsv = format === "csv";

  // Reception can search attendees for manual check-in; CSV export is admin-only
  const { response } = await requireRole(
    isCsv ? ["super_admin", "admin"] : ["super_admin", "admin", "reception"]
  );
  if (response) return response;

  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
  const statusFilter = url.searchParams.get("bookingStatus") ?? "all";
  const checkinFilter = url.searchParams.get("checkedIn") ?? "all";
  const sectionFilter = url.searchParams.get("section") ?? "all";

  try {
    const db = createAdminSupabaseClient();
    const { data, error } = await db
      .from("reservations")
      .select(
        `
        id,
        booking_reference,
        booking_status,
        checked_in,
        checked_in_at,
        cancelled_at,
        created_at,
        attendee:attendees (
          id,
          full_name,
          phone,
          email,
          university,
          nationality,
          created_at
        ),
        seat:seats (
          id,
          seat_number,
          row_label,
          section,
          seat_index,
          position_x,
          position_y,
          status
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { ok: false, error: "FAILED_TO_LOAD_ATTENDEES" },
        { status: 500 }
      );
    }

    let rows = (data ?? []).map((r) => ({
      id: r.id,
      booking_reference: r.booking_reference,
      booking_status: r.booking_status,
      checked_in: r.checked_in,
      checked_in_at: r.checked_in_at,
      cancelled_at: r.cancelled_at,
      created_at: r.created_at,
      attendee: Array.isArray(r.attendee) ? r.attendee[0] : r.attendee,
      seat: Array.isArray(r.seat) ? r.seat[0] : r.seat,
    }));

    if (statusFilter !== "all") {
      rows = rows.filter((r) => r.booking_status === statusFilter);
    }
    if (checkinFilter === "yes") {
      rows = rows.filter((r) => r.checked_in);
    } else if (checkinFilter === "no") {
      rows = rows.filter((r) => !r.checked_in);
    }
    if (sectionFilter !== "all") {
      rows = rows.filter((r) => r.seat?.section === sectionFilter);
    }
    if (q) {
      rows = rows.filter((r) => {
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
        return hay.includes(q);
      });
    }

    if (isCsv) {
      const headers = [
        "Booking Reference",
        "Full Name",
        "Phone",
        "Email",
        "University",
        "Nationality",
        "Seat Number",
        "Section",
        "Row",
        "Booking Status",
        "Checked In",
        "Checked In At",
        "Registration Date",
      ];
      const csvLines = [
        headers.map(escapeCsvCell).join(","),
        ...rows.map((r) =>
          [
            r.booking_reference,
            r.attendee?.full_name ?? "",
            r.attendee?.phone ?? "",
            r.attendee?.email ?? "",
            r.attendee?.university ?? "",
            r.attendee?.nationality ?? "",
            r.seat?.seat_number ?? "",
            r.seat?.section ?? "",
            r.seat?.row_label ?? "",
            r.booking_status,
            r.checked_in ? "Yes" : "No",
            r.checked_in_at ?? "",
            r.created_at,
          ]
            .map(escapeCsvCell)
            .join(",")
        ),
      ];

      return new NextResponse(csvLines.join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="ssup-2027-attendees-${new Date()
            .toISOString()
            .slice(0, 10)}.csv"`,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      attendees: rows,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}
