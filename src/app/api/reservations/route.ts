import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { registrationSchema } from "@/lib/validation";
import {
  generateBookingReference,
  generateQrToken,
  hashQrToken,
} from "@/lib/security";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        error: "DATABASE_NOT_CONFIGURED",
        message:
          "Supabase credentials are not configured yet. Please configure .env.local to accept real reservations.",
      },
      { status: 503 }
    );
  }

  // Rate limit: max 10 reservation attempts per IP per 10 minutes
  const ip = getClientIp(request);
  const rl = checkRateLimit(`reserve:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "RATE_LIMITED",
        message: "Too many attempts. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: "VALIDATION_ERROR",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { seatId, fullName, phone, university, email, nationality } = parsed.data;
  const bookingReference = generateBookingReference();
  const rawQrToken = generateQrToken();
  const qrTokenHash = hashQrToken(rawQrToken);

  try {
    const db = createAdminSupabaseClient();
    const { data, error } = await db.rpc("reserve_seat_atomic", {
      p_seat_id: seatId,
      p_full_name: fullName,
      p_phone: phone,
      p_university: university,
      p_email: email || null,
      p_nationality: nationality || null,
      p_booking_reference: bookingReference,
      p_qr_token_hash: qrTokenHash,
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: "RESERVATION_FAILED" },
        { status: 500 }
      );
    }

    if (!data?.ok) {
      const code = String(data?.error ?? "SEAT_UNAVAILABLE");
      const statusMap: Record<string, number> = {
        SEAT_ALREADY_RESERVED: 409,
        SEAT_BLOCKED: 409,
        SEAT_NOT_FOUND: 404,
        REGISTRATION_CLOSED: 403,
        DEADLINE_PASSED: 403,
      };
      return NextResponse.json(
        { ok: false, error: code },
        { status: statusMap[code] ?? 400 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        bookingReference: data.booking_reference,
        ticketToken: rawQrToken,
        seatNumber: data.seat_number,
        rowLabel: data.row_label,
        section: data.section,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "DATABASE_ERROR" },
      { status: 500 }
    );
  }
}
