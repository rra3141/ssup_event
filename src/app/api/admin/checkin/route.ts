import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkInQrSchema, manualCheckInSchema } from "@/lib/validation";
import { extractQrToken, hashQrToken } from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { staff, response } = await requireRole(["super_admin", "admin", "reception"]);
  if (response) return response;

  // Rate limit generous for real event reception desks (120 scans / min per IP)
  const ip = getClientIp(request);
  const rl = checkRateLimit(`checkin:${ip}`, 120, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, status: "INVALID_QR", error: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID_JSON" }, { status: 400 });
  }

  try {
    const db = createAdminSupabaseClient();

    // Branch 1: Manual backup check-in by reservationId
    if (body.mode === "manual") {
      const parsed = manualCheckInSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { ok: false, status: "INVALID_QR", error: "VALIDATION_ERROR" },
          { status: 400 }
        );
      }

      const { data, error } = await db.rpc("check_in_manual", {
        p_reservation_id: parsed.data.reservationId,
        p_staff_id: staff!.id,
      });

      if (error) {
        return NextResponse.json(
          { ok: false, status: "INVALID_QR", error: "CHECKIN_FAILED" },
          { status: 500 }
        );
      }

      return NextResponse.json(data);
    }

    // Branch 2: QR Code atomic check-in
    const parsed = checkInQrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, status: "INVALID_QR" },
        { status: 400 }
      );
    }

    const token = extractQrToken(parsed.data.qrPayload);
    if (!token) {
      return NextResponse.json({ ok: false, status: "INVALID_QR" }, { status: 200 });
    }

    const qrTokenHash = hashQrToken(token);
    const { data, error } = await db.rpc("check_in_by_qr_hash", {
      p_qr_token_hash: qrTokenHash,
      p_staff_id: staff!.id,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, status: "INVALID_QR", error: "CHECKIN_FAILED" },
        { status: 500 }
      );
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { ok: false, status: "INVALID_QR", error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}
