"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileText,
  Eye,
  AlertCircle,
  Loader2,
  Calendar,
  MapPin,
  Armchair,
  ArrowLeft,
  X,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { BrandLogo } from "@/components/BrandLogo";
import { AuditoriumSeatMap } from "@/components/seating/AuditoriumSeatMap";
import {
  downloadTicketPdf,
  generateTicketQrDataUrl,
} from "@/lib/pdf-ticket";
import { useI18n } from "@/lib/i18n";
import { formatTimestamp } from "@/lib/utils";
import type { PublicTicketDetails, Seat, SeatingStats } from "@/types/database";

function TicketPageContent() {
  const params = useParams<{ ref: string }>();
  const searchParams = useSearchParams();
  const { lang, t } = useI18n();

  const ref = params?.ref ?? "";
  const token = searchParams.get("t") ?? "";
  const isNew = searchParams.get("new") === "1";

  const [ticket, setTicket] = useState<PublicTicketDetails | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [stats, setStats] = useState<SeatingStats>({
    total_capacity: 0,
    available_seats: 0,
    reserved_seats: 0,
    blocked_seats: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [ticketRes, seatsRes] = await Promise.all([
          fetch(`/api/tickets/${encodeURIComponent(ref)}?t=${encodeURIComponent(token)}`, {
            cache: "no-store",
          }),
          fetch("/api/seats", { cache: "no-store" }),
        ]);

        if (!ticketRes.ok) {
          throw new Error("TICKET_NOT_FOUND");
        }
        const tData = await ticketRes.json();
        if (!tData.ok || !tData.ticket) throw new Error("TICKET_NOT_FOUND");

        const qrDataUrl = await generateTicketQrDataUrl(tData.ticket.qr_payload, 512);

        if (active) {
          setTicket(tData.ticket);
          setQrUrl(qrDataUrl);
        }

        if (seatsRes.ok) {
          const sData = await seatsRes.json();
          if (active && sData.ok) {
            setSeats(sData.seats);
            setStats(sData.stats);
          }
        }
      } catch {
        if (active) {
          setError(
            lang === "ar"
              ? "تعذر العثور على التذكرة أو أن الرابط غير صالح."
              : "We could not verify this ticket. Please check your confirmation link."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (ref && token) {
      load();
    } else {
      setError(
        lang === "ar"
          ? "رابط التذكرة غير مكتمل."
          : "Missing ticket verification token in URL."
      );
      setLoading(false);
    }

    return () => {
      active = false;
    };
  }, [ref, token, lang]);

  const handleDownloadQr = () => {
    if (!qrUrl || !ticket) return;
    const link = document.createElement("a");
    link.href = qrUrl;
    link.download = `SSUP-2027-QR-${ticket.booking_reference}.png`;
    link.click();
  };

  const handleDownloadPdf = async () => {
    if (!ticket) return;
    setDownloadingPdf(true);
    try {
      await downloadTicketPdf(ticket);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const statusMeta = ticket
    ? ticket.booking_status === "cancelled"
      ? { label: t.ticketCancelled, cls: "bg-red-600 text-white" }
      : ticket.checked_in
        ? { label: t.ticketCheckedIn, cls: "bg-blue-700 text-white" }
        : { label: t.ticketConfirmed, cls: "bg-emerald-700 text-white" }
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <SiteHeader />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy/75 hover:text-navy mb-6 no-print"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{t.navHome}</span>
        </Link>

        {loading && (
          <div className="rounded-2xl border border-ivory-line bg-white p-12 text-center shadow-card">
            <Loader2 className="h-8 w-8 animate-spin text-navy mx-auto" />
            <p className="mt-3 text-sm font-medium text-navy/75">{t.loading}</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
            <AlertCircle className="h-10 w-10 text-red-600 mx-auto" />
            <h1 className="mt-3 text-lg font-bold text-red-900">
              {lang === "ar" ? "تذكرة غير صالحة" : "Unable to Load Ticket"}
            </h1>
            <p className="mt-1 text-sm text-red-800">{error}</p>
          </div>
        )}

        {!loading && ticket && (
          <div className="space-y-8">
            {isNew && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 flex items-start gap-3 no-print">
                <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold text-emerald-900">
                    {lang === "ar"
                      ? "تم تأكيد حجزك بنجاح!"
                      : "Your Seat Reservation is Confirmed!"}
                  </h2>
                  <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
                    {lang === "ar"
                      ? "احتفظ بهذه التذكرة الرقمية وقم بتحميل ملف PDF أو رمز QR لإبرازه عند الاستقبال."
                      : "Bookmark this page and download your PDF ticket or QR code to present at reception check-in."}
                  </p>
                </div>
              </div>
            )}

            {/* Official Digital Event Ticket */}
            <article className="overflow-hidden rounded-3xl border-2 border-navy bg-white shadow-ticket">
              <div className="sudan-accent-bar" aria-hidden>
                <span />
                <span />
                <span />
                <span />
              </div>

              {/* Ticket Navy Header */}
              <div className="bg-navy text-white px-6 sm:px-10 py-7 border-b-4 border-gold flex flex-col sm:flex-row items-center gap-5 text-center sm:text-start">
                <div className="rounded-xl bg-white p-2 shadow-md shrink-0">
                  <BrandLogo size="lg" variant="light" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-light">
                    {lang === "ar" ? "تذكرة حضور رسمية" : "Official Event Ticket"}
                  </p>
                  <h1 className="font-serif text-xl sm:text-2xl font-bold mt-1 leading-tight">
                    {lang === "ar"
                      ? ticket.event.event_name_ar || t.eventTitle
                      : ticket.event.event_name || t.eventTitle}
                  </h1>
                  <p className="text-xs text-white/80 mt-1.5">{t.orgFull}</p>
                </div>
                {statusMeta && (
                  <span
                    className={`rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest shadow-sm shrink-0 ${statusMeta.cls}`}
                  >
                    {statusMeta.label}
                  </span>
                )}
              </div>

              {/* Ticket Body */}
              <div className="p-6 sm:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                <div className="md:col-span-7 space-y-5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-navy/55">
                      {t.fieldFullName}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-navy mt-0.5">
                      {ticket.attendee.full_name}
                    </p>
                    <p className="text-sm text-navy/75 mt-0.5">
                      {ticket.attendee.university}
                    </p>
                  </div>

                  {/* Highlighted Seat Card */}
                  <div className="inline-flex items-center gap-4 rounded-2xl border-2 border-gold bg-gold-pale/60 px-5 py-3.5">
                    <div className="rounded-xl bg-navy p-2.5 text-gold-light">
                      <Armchair className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-navy/65">
                        {t.assignedSeat}
                      </p>
                      <p className="text-2xl font-extrabold text-navy tracking-wide leading-tight">
                        {ticket.seat.seat_number}
                      </p>
                      <p className="text-xs font-semibold text-navy/80">
                        {ticket.seat.section === "Left" ? t.leftSection : t.rightSection} •{" "}
                        {t.rowLabel} {ticket.seat.row_label}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-ivory-line text-sm">
                    <div className="flex items-start gap-2">
                      <Calendar className="h-4 w-4 text-gold-dark mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-navy/55">
                          {t.labelDate}
                        </p>
                        <p className="font-bold text-navy">{t.officialDate}</p>
                        <p className="text-xs text-navy/65">
                          {ticket.event.event_time || `${t.labelTime}: ${t.tba}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-gold-dark mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-navy/55">
                          {t.labelVenue}
                        </p>
                        <p className="font-bold text-navy">{ticket.event.venue_name}</p>
                        <p className="text-xs text-navy/65">
                          {ticket.event.university_name}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* QR Block */}
                <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gold/70 bg-ivory p-5 text-center">
                  {qrUrl ? (
                    <img
                      src={qrUrl}
                      alt={`Unique QR code for booking ${ticket.booking_reference}`}
                      className="h-48 w-48 sm:h-52 sm:w-52 rounded-xl bg-white p-2 border border-ivory-line shadow-sm"
                    />
                  ) : (
                    <div className="h-48 w-48 bg-white rounded-xl border border-ivory-line" />
                  )}
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-navy/60">
                    {t.bookingRef}
                  </p>
                  <p
                    dir="ltr"
                    className="font-mono text-base font-extrabold text-navy tracking-wider mt-0.5"
                  >
                    {ticket.booking_reference}
                  </p>
                  <p className="mt-2 text-[11px] text-navy/65 max-w-[220px]">
                    {lang === "ar"
                      ? "يحتوي رمز QR على مرجع مشفر فقط ولا يتضمن بيانات شخصية."
                      : "This QR code contains only a secure opaque token — no personal data is encoded."}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="bg-ivory-warm border-t border-ivory-line px-6 py-4 flex flex-wrap items-center justify-center gap-3 no-print">
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="inline-flex items-center gap-2 rounded-xl border border-navy/20 bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-navy hover:border-navy transition-colors"
                >
                  <Download className="h-4 w-4 text-gold-dark" />
                  <span>{t.downloadQr}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-navy-light disabled:opacity-60 shadow-sm"
                >
                  <FileText className="h-4 w-4 text-gold-light" />
                  <span>{downloadingPdf ? t.loading : t.downloadPdf}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDetailsModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-gold bg-gold-pale px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-navy hover:bg-gold/30 transition-colors"
                >
                  <Eye className="h-4 w-4" />
                  <span>{t.viewDetails}</span>
                </button>
              </div>
            </article>

            {/* Seat Guidance Map */}
            {seats.length > 0 && (
              <section className="rounded-2xl border border-ivory-line bg-white p-5 sm:p-6 shadow-card">
                <h2 className="font-serif text-xl font-bold text-navy mb-1">
                  {t.seatGuidanceTitle}
                </h2>
                <p className="text-sm text-navy/70 mb-4">
                  {lang === "ar"
                    ? "المسار الموضح باللون الذهبي يوجهك من المدخل الخلفي إلى مقعدك مباشرةً."
                    : "The highlighted gold path guides you from the rear entrance straight to your assigned seat."}
                </p>
                <AuditoriumSeatMap
                  seats={seats}
                  stats={stats}
                  highlightSeat={ticket.seat}
                  showGuidanceRoute
                  compact
                />
              </section>
            )}
          </div>
        )}
      </main>

      <SiteFooter />

      {/* Booking Details Modal */}
      {showDetailsModal && ticket && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-ticket overflow-hidden border border-ivory-line">
            <div className="flex items-center justify-between bg-navy px-5 py-4 text-white">
              <h3 className="font-bold text-base">{t.viewDetails}</h3>
              <button
                type="button"
                onClick={() => setShowDetailsModal(false)}
                className="rounded-lg p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <DetailRow label={t.bookingRef} value={ticket.booking_reference} mono />
              <DetailRow label={t.fieldFullName} value={ticket.attendee.full_name} />
              <DetailRow label={t.fieldUniversity} value={ticket.attendee.university} />
              {ticket.attendee.nationality && (
                <DetailRow label={t.fieldNationality} value={ticket.attendee.nationality} />
              )}
              <DetailRow label={t.assignedSeat} value={ticket.seat.seat_number} />
              <DetailRow
                label={t.sectionLabel}
                value={`${ticket.seat.section} • ${t.rowLabel} ${ticket.seat.row_label}`}
              />
              <DetailRow label="Status" value={ticket.booking_status.toUpperCase()} />
              <DetailRow
                label="Registered"
                value={formatTimestamp(ticket.created_at, lang)}
              />
              {ticket.checked_in && (
                <DetailRow
                  label="Checked In"
                  value={formatTimestamp(ticket.checked_in_at, lang)}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-ivory-line pb-2 last:border-b-0">
      <span className="text-xs font-semibold uppercase tracking-wider text-navy/60">
        {label}
      </span>
      <span className={mono ? "font-mono font-bold text-navy" : "font-semibold text-navy text-end"}>
        {value}
      </span>
    </div>
  );
}

export default function TicketPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-ivory">
          <Loader2 className="h-8 w-8 animate-spin text-navy" />
        </div>
      }
    >
      <TicketPageContent />
    </Suspense>
  );
}
