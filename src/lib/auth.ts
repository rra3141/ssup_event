import "server-only";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { AdminRole, AdminUser } from "@/types/database";

export async function getAuthenticatedStaff(): Promise<AdminUser | null> {
  if (!isSupabaseAdminConfigured()) return null;
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) return null;

    const adminDb = createAdminSupabaseClient();
    const { data: adminRecord } = await adminDb
      .from("admins")
      .select("id, email, full_name, role, created_at")
      .eq("id", user.id)
      .maybeSingle();

    if (!adminRecord) return null;
    return adminRecord as AdminUser;
  } catch {
    return null;
  }
}

export async function requireRole(allowedRoles: AdminRole[]) {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    return {
      staff: null,
      response: NextResponse.json(
        { ok: false, error: "UNAUTHORIZED" },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(staff.role)) {
    return {
      staff: null,
      response: NextResponse.json(
        { ok: false, error: "FORBIDDEN" },
        { status: 403 }
      ),
    };
  }

  return { staff, response: null };
}
