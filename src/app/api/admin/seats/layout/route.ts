import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { layoutConfigSchema } from "@/lib/validation";
import { generateSeatsFromConfig } from "@/lib/seat-layout";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { response } = await requireRole(["super_admin", "admin"]);
  if (response) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = layoutConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const db = createAdminSupabaseClient();

    const desired = generateSeatsFromConfig(parsed.data.rows);
    const desiredMap = new Map(desired.map((s) => [s.seat_number, s]));

    // Fetch existing seats & active reservation references
    const [{ data: existingSeats }, { data: activeRes }] = await Promise.all([
      db.from("seats").select("id, seat_number, status"),
      db
        .from("reservations")
        .select("seat_id")
        .eq("booking_status", "confirmed"),
    ]);

    const reservedSeatIds = new Set((activeRes ?? []).map((r) => r.seat_id));
    const existingList = existingSeats ?? [];
    const existingMap = new Map(existingList.map((s) => [s.seat_number, s]));

    // Refuse removing any seat that currently holds a confirmed reservation
    const blockedRemovals = existingList.filter(
      (s) => reservedSeatIds.has(s.id) && !desiredMap.has(s.seat_number)
    );

    if (blockedRemovals.length > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "CANNOT_REMOVE_RESERVED_SEATS",
          seatNumbers: blockedRemovals.map((s) => s.seat_number),
        },
        { status: 409 }
      );
    }

    // Upsert all desired seats (update positions without overwriting reserved/blocked statuses)
    const toInsert = desired
      .filter((s) => !existingMap.has(s.seat_number))
      .map((s) => ({ ...s, status: "available" }));

    if (toInsert.length > 0) {
      const { error: insertErr } = await db.from("seats").insert(toInsert);
      if (insertErr) {
        return NextResponse.json(
          { ok: false, error: "INSERT_SEATS_FAILED" },
          { status: 500 }
        );
      }
    }

    // Update coordinates for existing seats
    for (const spec of desired) {
      if (existingMap.has(spec.seat_number)) {
        await db
          .from("seats")
          .update({
            position_x: spec.position_x,
            position_y: spec.position_y,
            row_label: spec.row_label,
            section: spec.section,
            seat_index: spec.seat_index,
          })
          .eq("seat_number", spec.seat_number);
      }
    }

    // Delete unreserved removed seats
    const toDelete = existingList
      .filter((s) => !desiredMap.has(s.seat_number) && !reservedSeatIds.has(s.id))
      .map((s) => s.id);

    if (toDelete.length > 0) {
      await db.from("seats").delete().in("id", toDelete);
    }

    return NextResponse.json({
      ok: true,
      totalSeats: desired.length,
      added: toInsert.length,
      removed: toDelete.length,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}
