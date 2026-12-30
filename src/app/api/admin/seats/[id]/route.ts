import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { seatStatusUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { response } = await requireRole(["super_admin", "admin"]);
  if (response) return response;

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ ok: false, error: "INVALID_SEAT_ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = seatStatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  try {
    const db = createAdminSupabaseClient();

    // Prevent blocking/unblocking a currently reserved seat directly
    const { data: seat } = await db
      .from("seats")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (!seat) {
      return NextResponse.json({ ok: false, error: "SEAT_NOT_FOUND" }, { status: 404 });
    }

    if (seat.status === "reserved") {
      return NextResponse.json(
        {
          ok: false,
          error: "SEAT_IS_RESERVED",
          message: "Cancel or reassign the active reservation before modifying this seat.",
        },
        { status: 409 }
      );
    }

    const { data: updated, error } = await db
      .from("seats")
      .update({
        status: parsed.data.status,
        notes: parsed.data.notes ?? null,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: "UPDATE_FAILED" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, seat: updated });
  } catch {
    return NextResponse.json({ ok: false, error: "DATABASE_ERROR" }, { status: 500 });
  }
}
