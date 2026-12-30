import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createPublicServerSupabaseClient,
  isSupabaseAdminConfigured,
  isSupabasePublicConfigured,
} from "@/lib/supabase/admin";
import { DEFAULT_ROW_CONFIG, generateSeatsFromConfig } from "@/lib/seat-layout";

export const dynamic = "force-dynamic";

function fallbackPreviewResponse() {
  const generated = generateSeatsFromConfig(DEFAULT_ROW_CONFIG).map((s) => ({
    id: `preview-${s.seat_number}`,
    ...s,
    status: "available" as const,
  }));
  return NextResponse.json({
    ok: true,
    configured: false,
    seats: generated,
    stats: {
      total_capacity: generated.length,
      available_seats: generated.length,
      reserved_seats: 0,
      blocked_seats: 0,
    },
  });
}

export async function GET() {
  if (!isSupabaseAdminConfigured() && !isSupabasePublicConfigured()) {
    return fallbackPreviewResponse();
  }

  try {
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : createPublicServerSupabaseClient();
    const { data: seats, error } = await db
      .from("seats")
      .select("id, seat_number, row_label, section, seat_index, position_x, position_y, status")
      .order("row_label", { ascending: true })
      .order("section", { ascending: true })
      .order("seat_index", { ascending: true });

    if (error || !seats || seats.length === 0) {
      return fallbackPreviewResponse();
    }

    const list = seats;
    const stats = {
      total_capacity: list.length,
      available_seats: list.filter((s) => s.status === "available").length,
      reserved_seats: list.filter((s) => s.status === "reserved").length,
      blocked_seats: list.filter((s) => s.status === "blocked").length,
    };

    return NextResponse.json({
      ok: true,
      configured: isSupabaseAdminConfigured(),
      seats: list,
      stats,
    });
  } catch {
    return fallbackPreviewResponse();
  }
}
