"use client";

import React from "react";
import Link from "next/link";
import { Calendar, MapPin, Mail, Phone, Info } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useI18n } from "@/lib/i18n";
import type { EventSettings } from "@/types/database";

interface SiteFooterProps {
  settings?: EventSettings | null;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const { lang, t } = useI18n();

  const contactEmail = settings?.contact_email;
  const contactPhone = settings?.contact_phone;
  const contactInfo = settings?.contact_information;

  return (
    <footer id="contact" className="mt-auto bg-navy text-white no-print">
      <div className="h-1 w-full bg-gold" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <div className="flex items-start gap-4">
              <div className="rounded-xl bg-white p-1.5 shadow-md shrink-0">
                <BrandLogo size="md" variant="light" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-white leading-snug">
                  {t.orgFull}
                </h3>
                <p className="mt-1 text-xs uppercase tracking-widest text-gold-light">
                  {t.orgShort} • 2027
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/75 max-w-md">
              {t.eventTitle} — {t.heroSubtitle}
            </p>
          </div>

          {/* Event Summary */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light">
              {t.navHome}
            </h4>
            <div className="flex items-start gap-2.5 text-sm text-white/85">
              <Calendar className="h-4 w-4 text-gold mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">{t.officialDate}</p>
                <p className="text-xs text-white/65">
                  {settings?.event_time ? settings.event_time : `${t.labelTime}: ${t.tba}`}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-white/85">
              <MapPin className="h-4 w-4 text-gold mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">
                  {lang === "ar" ? settings?.venue_name_ar || t.officialVenue : settings?.venue_name || t.officialVenue}
                </p>
                <p className="text-xs text-white/65">
                  {lang === "ar"
                    ? settings?.university_name_ar || t.officialLocation
                    : settings?.university_name || t.officialLocation}
                </p>
              </div>
            </div>
          </div>

          {/* Official Contact (Editable via Admin) */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold-light">
              {t.contactHeading}
            </h4>
            {contactEmail ? (
              <a
                href={`mailto:${contactEmail}`}
                className="flex items-center gap-2 text-sm text-white/85 hover:text-gold-light transition-colors"
              >
                <Mail className="h-4 w-4 text-gold shrink-0" />
                <span className="truncate">{contactEmail}</span>
              </a>
            ) : null}
            {contactPhone ? (
              <a
                href={`tel:${contactPhone}`}
                className="flex items-center gap-2 text-sm text-white/85 hover:text-gold-light transition-colors"
              >
                <Phone className="h-4 w-4 text-gold shrink-0" />
                <span dir="ltr">{contactPhone}</span>
              </a>
            ) : null}
            {contactInfo ? (
              <p className="text-xs leading-relaxed text-white/75 whitespace-pre-line">
                {contactInfo}
              </p>
            ) : null}
            {!contactEmail && !contactPhone && !contactInfo && (
              <div className="flex items-start gap-2 rounded-lg border border-white/15 bg-white/5 p-3 text-xs text-white/75">
                <Info className="h-4 w-4 text-gold mt-0.5 shrink-0" />
                <span>
                  {lang === "ar"
                    ? "سيتم نشر بيانات التواصل الرسمية عبر لوحة الإدارة."
                    : "Official contact details will be published via the SSUP Admin Dashboard."}
                </span>
              </div>
            )}
            <div className="pt-2 flex flex-wrap gap-3 text-xs text-white/65">
              <Link href="/#seat-map" className="hover:text-gold-light transition-colors">
                {t.navSeats}
              </Link>
              <Link href="/admin" className="hover:text-gold-light transition-colors">
                {t.navAdmin}
              </Link>
              <Link href="/admin/checkin" className="hover:text-gold-light transition-colors">
                {t.navCheckin}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>© 2027 {t.footerRights}</p>
          <p>{t.officialLocation}</p>
        </div>
      </div>
      <div className="sudan-accent-bar" aria-hidden>
        <span />
        <span />
        <span />
        <span />
      </div>
    </footer>
  );
}
