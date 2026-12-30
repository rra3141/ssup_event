"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  MapPin,
  Users,
  Flag,
  GraduationCap,
  HeartHandshake,
  Globe2,
  Building2,
  ShieldCheck,
  Clock,
  Megaphone,
  ArrowDown,
  AlertCircle,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { VenuePhoto } from "@/components/VenuePhoto";
import { AuditoriumSeatMap } from "@/components/seating/AuditoriumSeatMap";
import { RegistrationFlow } from "@/components/registration/RegistrationFlow";
import { useI18n } from "@/lib/i18n";
import type { EventSettings, Seat, SeatingStats } from "@/types/database";

interface HomePageClientProps {
  initialSettings: EventSettings | null;
  initialSeats: Seat[];
  initialStats: SeatingStats;
  initialDbConfigured: boolean;
}

export function HomePageClient({
  initialSettings,
  initialSeats,
  initialStats,
  initialDbConfigured,
}: HomePageClientProps) {
  const { lang, t } = useI18n();
  const [settings, setSettings] = useState<EventSettings | null>(initialSettings);
  const [seats, setSeats] = useState<Seat[]>(initialSeats);
  const [stats, setStats] = useState<SeatingStats>(initialStats);
  const [dbConfigured, setDbConfigured] = useState(initialDbConfigured);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [showRegModal, setShowRegModal] = useState(false);

  const refreshSeats = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [seatsRes, eventRes] = await Promise.all([
        fetch("/api/seats", { cache: "no-store" }),
        fetch("/api/event", { cache: "no-store" }),
      ]);
      if (seatsRes.ok) {
        const sData = await seatsRes.json();
        if (sData.ok) {
          setSeats(sData.seats);
          setStats(sData.stats);
          setDbConfigured(Boolean(sData.configured));
        }
      }
      if (eventRes.ok) {
        const eData = await eventRes.json();
        if (eData.ok && eData.settings) {
          setSettings(eData.settings);
        }
      }
    } catch {
      // Keep current snapshot on transient failure
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Refresh seat status periodically (every 30s) when tab is visible
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshSeats();
      }
    }, 30000);
    return () => window.clearInterval(id);
  }, [refreshSeats]);

  const handleSelectSeat = (seat: Seat) => {
    if (selectedSeat?.id === seat.id) {
      setSelectedSeat(null);
    } else if (seat.status === "available") {
      setSelectedSeat(seat);
    }
  };

  const handleSeatTaken = () => {
    setSelectedSeat(null);
    refreshSeats();
  };

  const objectives = [
    { icon: Flag, text: t.obj1 },
    { icon: Users, text: t.obj2 },
    { icon: HeartHandshake, text: t.obj3 },
    { icon: Globe2, text: t.obj4 },
    { icon: GraduationCap, text: t.obj5 },
    { icon: ShieldCheck, text: t.obj6 },
  ];

  const announcement =
    lang === "ar"
      ? settings?.announcements_ar || settings?.announcements
      : settings?.announcements;

  const eventDesc =
    lang === "ar"
      ? settings?.event_description_ar || t.aboutP1
      : settings?.event_description || t.aboutP1;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Official Announcement Bar (only shown when configured by Admin) */}
        {announcement && (
          <div className="bg-gold-pale border-b border-gold/40">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-center gap-2.5 text-xs sm:text-sm font-medium text-navy">
              <Megaphone className="h-4 w-4 text-gold-dark shrink-0" />
              <span>{announcement}</span>
            </div>
          </div>
        )}

        {/* HERO SECTION */}
        <section
          id="home"
          className="relative overflow-hidden bg-navy text-white border-b-4 border-gold"
        >
          {/* Subtle architectural background texture using authentic venue exterior photo if available */}
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-[0.14] mix-blend-luminosity"
            style={{ backgroundImage: "url('/assets/auditorium-exterior.jpg')" }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-dark/90 via-navy/90 to-navy-dark"
            aria-hidden
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
              {/* Official SSUP Logo */}
              <div className="mb-6 rounded-full bg-[#EFEFEA] p-2 shadow-ticket ring-2 ring-gold/80 overflow-hidden">
                <BrandLogo size="xl" variant="light" />
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-white/10 px-4 py-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-gold-light mb-5">
                <span>{t.orgFull}</span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-white leading-[1.12]">
                {t.eventTitle.toUpperCase()}
              </h1>

              <p className="mt-4 text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-gold-light">
                {t.heroSubtitle}
              </p>

              <p className="mt-6 max-w-2xl text-sm sm:text-base lg:text-lg leading-relaxed text-white/85">
                {t.heroDesc}
              </p>

              {/* Key Info Strip */}
              <div className="mt-10 grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-start">
                <HeroMetaCard icon={Calendar} label={t.labelDate} value={t.officialDate} />
                <HeroMetaCard
                  icon={Building2}
                  label={t.labelVenue}
                  value={
                    lang === "ar"
                      ? settings?.venue_name_ar || t.officialVenue
                      : settings?.venue_name || t.officialVenue
                  }
                />
                <HeroMetaCard
                  icon={MapPin}
                  label={t.labelLocation}
                  value={
                    lang === "ar"
                      ? settings?.university_name_ar || t.officialLocation
                      : settings?.university_name || t.officialLocation
                  }
                />
                <HeroMetaCard
                  icon={Clock}
                  label={t.labelTime}
                  value={settings?.event_time || t.tba}
                />
              </div>

              {/* CTAs */}
              <div className="mt-10 flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto">
                <Link
                  href="#seat-map"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-8 py-4 text-xs sm:text-sm font-bold uppercase tracking-widest text-navy hover:bg-gold-light transition-colors shadow-ticket"
                >
                  <span>{t.ctaReserve}</span>
                  <ArrowDown className="h-4 w-4" />
                </Link>
                <Link
                  href="#about"
                  className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-white/30 bg-white/5 px-8 py-4 text-xs sm:text-sm font-semibold uppercase tracking-widest text-white hover:bg-white/15 transition-colors"
                >
                  {t.ctaExplore}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ABOUT THE GATHERING */}
        <section id="about" className="py-16 sm:py-24 bg-ivory">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <div className="mx-auto mb-4 h-1 w-14 bg-gold rounded-full" />
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-navy tracking-tight">
                {t.aboutHeading}
              </h2>
              <p className="mt-6 text-base sm:text-lg leading-relaxed text-navy/85">
                {eventDesc}
              </p>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-navy/75">
                {t.aboutP2}
              </p>
            </div>

            <div className="mt-12">
              <h3 className="text-center text-xs font-bold uppercase tracking-[0.22em] text-gold-dark mb-6">
                {t.objectivesTitle}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {objectives.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-4 rounded-xl border border-ivory-line bg-white p-5 shadow-card hover:border-gold/70 transition-colors"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-navy text-gold-light">
                        <Icon className="h-5 w-5" />
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-navy leading-snug pt-1">
                        {item.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* EVENT VENUE — REAL AUDITORIUM PHOTOGRAPHS */}
        <section id="venue" className="py-16 sm:py-24 bg-white border-y border-ivory-line">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <div className="mb-3 h-1 w-14 bg-gold rounded-full" />
                <h2 className="font-serif text-2xl sm:text-4xl font-bold text-navy">
                  {t.venueHeading}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-navy/75">{t.venueSub}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="rounded-xl border border-ivory-line bg-ivory px-4 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-navy/60">
                    {t.labelCapacity}
                  </p>
                  <p className="font-bold text-navy mt-0.5">{t.officialCapacity}</p>
                </div>
                <div className="rounded-xl border border-ivory-line bg-ivory px-4 py-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-navy/60">
                    {t.labelDate}
                  </p>
                  <p className="font-bold text-navy mt-0.5">{t.officialDate}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <VenuePhoto
                src="/assets/auditorium-exterior.jpg"
                alt="Exterior entrance of Chaudhary Fazal Muhammad Auditorium at Superior University, Lahore"
                caption={t.venueExteriorCaption}
                expectedFilename="auditorium-exterior.jpg"
              />
              <VenuePhoto
                src="/assets/auditorium-interior.jpg"
                alt="Interior seating hall and main stage of Chaudhary Fazal Muhammad Auditorium"
                caption={t.venueInteriorCaption}
                expectedFilename="auditorium-interior.jpg"
              />
            </div>

            <div className="mt-6 rounded-xl border border-ivory-line bg-ivory p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy/55">
                  {t.labelVenue}
                </p>
                <p className="font-bold text-navy mt-0.5">
                  {lang === "ar"
                    ? settings?.venue_name_ar || t.officialVenue
                    : settings?.venue_name || t.officialVenue}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy/55">
                  {t.labelLocation}
                </p>
                <p className="font-bold text-navy mt-0.5">
                  {lang === "ar"
                    ? settings?.university_name_ar || t.officialLocation
                    : settings?.university_name || t.officialLocation}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy/55">
                  {t.labelTime}
                </p>
                <p className="font-bold text-navy mt-0.5">
                  {settings?.event_time || t.tba}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy/55">
                  {t.labelDeadline}
                </p>
                <p className="font-bold text-navy mt-0.5">
                  {settings?.registration_deadline
                    ? new Date(settings.registration_deadline).toLocaleDateString(
                        lang === "ar" ? "ar-SD" : "en-GB",
                        { day: "2-digit", month: "short", year: "numeric" }
                      )
                    : t.tba}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE SEAT RESERVATION */}
        <section id="seat-map" className="py-16 sm:py-24 bg-ivory">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <div className="mx-auto mb-4 h-1 w-14 bg-gold rounded-full" />
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-navy">
                {t.seatMapHeading}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-navy/75">
                {t.seatMapSub}
              </p>
            </div>

            {!dbConfigured && (
              <div className="mb-6 mx-auto max-w-3xl flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <p className="font-bold">{t.dbNotConfiguredTitle}</p>
                  <p className="mt-0.5">{t.dbNotConfiguredBody}</p>
                </div>
              </div>
            )}

            {settings && !settings.registration_open && (
              <div className="mb-6 mx-auto max-w-3xl rounded-xl border border-red-300 bg-red-50 p-4 text-center text-sm font-semibold text-red-900">
                {t.registrationClosed}
              </div>
            )}

            <AuditoriumSeatMap
              seats={seats}
              stats={stats}
              selectedSeatId={selectedSeat?.id ?? null}
              onSelectSeat={handleSelectSeat}
              onConfirmSelection={(seat) => {
                setSelectedSeat(seat);
                setShowRegModal(true);
              }}
              onRefresh={refreshSeats}
              isRefreshing={isRefreshing}
            />
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />

      {/* Registration Modal */}
      {showRegModal && selectedSeat && (
        <RegistrationFlow
          seat={selectedSeat}
          settings={settings}
          dbConfigured={dbConfigured}
          onClose={() => setShowRegModal(false)}
          onSeatTaken={() => {
            setShowRegModal(false);
            handleSeatTaken();
          }}
        />
      )}
    </div>
  );
}

function HeroMetaCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/15 bg-white/[0.07] backdrop-blur-sm px-4 py-3.5 flex items-start gap-3">
      <div className="rounded-lg bg-gold/20 p-2 text-gold-light shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-light/90">
          {label}
        </p>
        <p className="text-sm font-semibold text-white mt-0.5 leading-snug">
          {value}
        </p>
      </div>
    </div>
  );
}
