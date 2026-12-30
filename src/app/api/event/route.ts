import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createPublicServerSupabaseClient,
  isSupabaseAdminConfigured,
  isSupabasePublicConfigured,
} from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const DEFAULT_SETTINGS = {
  id: 1,
  event_name: "Sudan Independence Day Celebration & General Assembly 2027",
  event_name_ar: "احتفالية عيد استقلال السودان والجمعية العمومية 2027",
  organization_name: "Sudanese Students Union in Pakistan and its Associations (SSUP)",
  organization_name_ar: "اتحاد الطلاب السودانيين في باكستان وروابطه",
  event_date: "2027-01-08",
  event_time: null,
  registration_deadline: null,
  registration_open: true,
  venue_name: "Chaudhary Fazal Muhammad Auditorium",
  venue_name_ar: "مدرج تشودري فضل محمد",
  university_name: "Superior University, Lahore, Pakistan",
  university_name_ar: "جامعة سوبيريور، لاهور، باكستان",
  contact_information: null,
  contact_email: null,
  contact_phone: null,
  announcements: null,
  announcements_ar: null,
  event_description:
    "The Sudan Independence Day Celebration & General Assembly 2027 is an opportunity for Sudanese students across Pakistan to come together, celebrate their national identity, strengthen connections within their community, and contribute to a more united and organized student network.",
  event_description_ar:
    "تُعد احتفالية عيد استقلال السودان والجمعية العمومية 2027 فرصة للطلاب السودانيين في مختلف الجامعات الباكستانية للالتقاء والاحتفاء بهويتهم الوطنية وتعزيز الروابط المجتمعية والإسهام في بناء شبكة طلابية أكثر وحدة وتنظيماً.",
  updated_at: new Date().toISOString(),
};

export async function GET() {
  if (!isSupabaseAdminConfigured() && !isSupabasePublicConfigured()) {
    return NextResponse.json({
      ok: true,
      configured: false,
      settings: DEFAULT_SETTINGS,
    });
  }

  try {
    const db = isSupabaseAdminConfigured()
      ? createAdminSupabaseClient()
      : createPublicServerSupabaseClient();
    const { data, error } = await db
      .from("event_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({
        ok: true,
        configured: false,
        settings: DEFAULT_SETTINGS,
      });
    }

    return NextResponse.json({
      ok: true,
      configured: isSupabaseAdminConfigured(),
      settings: data,
    });
  } catch {
    return NextResponse.json({
      ok: true,
      configured: false,
      settings: DEFAULT_SETTINGS,
    });
  }
}
