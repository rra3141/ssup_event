import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatEventDate(dateStr: string, lang: "en" | "ar" = "en"): string {
  try {
    const parsed = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
    return parsed.toLocaleDateString(lang === "ar" ? "ar-SD" : "en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function formatTimestamp(ts: string | null | undefined, lang: "en" | "ar" = "en"): string {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString(lang === "ar" ? "ar-SD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return ts;
  }
}
