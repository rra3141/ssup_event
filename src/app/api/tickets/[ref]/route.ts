import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { buildQrPayload, hashQrToken } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ ref: string }> }
) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const { ref } = await context.params;
  const url = new URL(request.url);
  const token = url.searchParams.get("t")?.trim() ?? "";

  if (!ref || !token || token.length < 20) {
    return NextResponse.json(
      { ok: false, error: "INVALID_TICKET_LINK" },
      { status: 401 }
    );
  }

  const tokenHash = hashQrToken(token);

  try {
    const db = createAdminSupabaseClient();
    const { data: res, error } = await db
      .from("reservations")
      .select(
        `
        id,
        booking_reference,
        qr_token_hash,
        booking_status,
        checked_in,
        checked_in_at,
        created_at,
        attendee:attendees (
          full_name,
          university,
          nationality
        ),
        seat:seats (
          id,
          seat_number,
          row_label,
          section,
          seat_index,
          position_x,
          position_y
        )
      `
      )
      .eq("booking_reference", ref.toUpperCase())
      .eq("qr_token_hash", tokenHash)
      .maybeSingle();

    if (error || !res) {
      return NextResponse.json(
        {
          ok: false,
          error: "TICKET_NOT_FOUND",
          debug_error: error?.message ?? null,
          debug_code: error?.code ?? null,
        },
        { status: 404 }
      );
    }

    const { data: event } = await db
      .from("event_settings")
      .select(
        "event_name, event_name_ar, organization_name, event_date, event_time, venue_name, university_name"
      )
      .eq("id", 1)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      ticket: {
        booking_reference: res.booking_reference,
        booking_status: res.booking_status,
        checked_in: res.checked_in,
        checked_in_at: res.checked_in_at,
        created_at: res.created_at,
        qr_payload: buildQrPayload(token),
        attendee: Array.isArray(res.attendee) ? res.attendee[0] : res.attendee,
        seat: Array.isArray(res.seat) ? res.seat[0] : res.seat,
        event: event ?? {
          event_name: "Sudan Independence Day Celebration & General Assembly 2027",
          event_name_ar: "احتفالية عيد استقلال السودان والجمعية العمومية 2027",
          organization_name:
            "Sudanese Students Union in Pakistan and its Associations (SSUP)",
          event_date: "2027-01-08",
          event_time: null,
          venue_name: "Chaudhary Fazal Muhammad Auditorium",
          university_name: "Superior University, Lahore, Pakistan",
        },
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}