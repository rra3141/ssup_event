import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { response } = await requireRole(["super_admin", "admin"]);
  if (response) return response;

  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json(
      { ok: false, error: "INVALID_RESERVATION_ID" },
      { status: 400 }
    );
  }

  try {
    const db = createAdminSupabaseClient();
    const { data, error } = await db.rpc("cancel_reservation_atomic", {
      p_reservation_id: id,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: "CANCEL_FAILED" },
        { status: 500 }
      );
    }

    if (!data?.ok) {
      return NextResponse.json(
        { ok: false, error: data?.error ?? "CANCEL_FAILED" },
        { status: 400 }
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
