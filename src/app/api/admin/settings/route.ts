import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { eventSettingsUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const { response } = await requireRole(["super_admin", "admin"]);
  if (response) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = eventSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "VALIDATION_ERROR", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const payload = { ...parsed.data } as Record<string, unknown>;
  if (payload.contact_email === "") payload.contact_email = null;
  if (payload.registration_deadline === "") payload.registration_deadline = null;
  if (payload.event_time === "") payload.event_time = null;

  try {
    const db = createAdminSupabaseClient();
    const { data, error } = await db
      .from("event_settings")
      .update(payload)
      .eq("id", 1)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        { ok: false, error: "UPDATE_SETTINGS_FAILED" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, settings: data });
  } catch {
    return NextResponse.json(
      { ok: false, error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}
