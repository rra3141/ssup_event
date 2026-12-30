import React from "react";
import { HomePageClient } from "@/components/HomePageClient";
import {
  createAdminSupabaseClient,
  createPublicServerSupabaseClient,
  isSupabaseAdminConfigured,
  isSupabasePublicConfigured,
} from "@/lib/supabase/admin";
import { DEFAULT_ROW_CONFIG, generateSeatsFromConfig } from "@/lib/seat-layout";
import type { EventSettings, Seat, SeatingStats } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let settings: EventSettings | null = null;
  let seats: Seat[] = [];
  let dbConfigured = false;

  if (isSupabaseAdminConfigured() || isSupabasePublicConfigured()) {
    try {
      const db = isSupabaseAdminConfigured()
        ? createAdminSupabaseClient()
        : createPublicServerSupabaseClient();
      const [{ data: settingsData }, { data: seatsData }] = await Promise.all([
        db.from("event_settings").select("*").eq("id", 1).maybeSingle(),
        db
          .from("seats")
          .select(
            "id, seat_number, row_label, section, seat_index, position_x, position_y, status"
          )
          .order("row_label", { ascending: true })
          .order("section", { ascending: true })
          .order("seat_index", { ascending: true }),
      ]);

      settings = (settingsData as EventSettings) ?? null;
      seats = (seatsData as Seat[]) ?? [];
      dbConfigured = isSupabaseAdminConfigured() && seats.length > 0;
    } catch {
      dbConfigured = false;
    }
  }

  if (seats.length === 0) {
    seats = generateSeatsFromConfig(DEFAULT_ROW_CONFIG).map((s) => ({
      id: `preview-${s.seat_number}`,
      ...s,
      status: "available" as const,
    }));
  }

  const stats: SeatingStats = {
    total_capacity: seats.length,
    available_seats: seats.filter((s) => s.status === "available").length,
    reserved_seats: seats.filter((s) => s.status === "reserved").length,
    blocked_seats: seats.filter((s) => s.status === "blocked").length,
  };

  return (
    <HomePageClient
      initialSettings={settings}
      initialSeats={seats}
      initialStats={stats}
      initialDbConfigured={dbConfigured}
    />
  );
}
