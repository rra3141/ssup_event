import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { reassignSeatSchema } from "@/lib/validation";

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

  const parsed = reassignSeatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const db = createAdminSupabaseClient();
    const { data, error } = await db.rpc("reassign_seat_atomic", {
      p_reservation_id: parsed.data.reservationId,
      p_new_seat_id: parsed.data.newSeatId,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: "REASSIGN_FAILED" },
        { status: 500 }
      );
    }

    if (!data?.ok) {
      return NextResponse.json(
        { ok: false, error: data?.error ?? "REASSIGN_FAILED" },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, result: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}
