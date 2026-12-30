"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  User,
  Phone,
  Building2,
  Mail,
  Flag,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Calendar,
  MapPin,
  Armchair,
  Loader2,
} from "lucide-react";
import type { EventSettings, Seat } from "@/types/database";
import { useI18n } from "@/lib/i18n";

interface RegistrationFlowProps {
  seat: Seat;
  settings: EventSettings | null;
  dbConfigured: boolean;
  onClose: () => void;
  onSeatTaken: () => void;
}

interface FormState {
  fullName: string;
  phone: string;
  university: string;
  email: string;
  nationality: string;
  confirmAttendance: boolean;
}

export function RegistrationFlow({
  seat,
  settings,
  dbConfigured,
  onClose,
  onSeatTaken,
}: RegistrationFlowProps) {
  const router = useRouter();
  const { lang, t } = useI18n();

  const [step, setStep] = useState<"form" | "summary">("form");
  const [form, setForm] = useState<FormState>({
    fullName: "",
    phone: "",
    university: "",
    email: "",
    nationality: "Sudanese",
    confirmAttendance: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const validateClient = () => {
    const errors: Record<string, string> = {};
    if (form.fullName.trim().length < 2) {
      errors.fullName =
        lang === "ar"
          ? "يرجى إدخال الاسم الكامل."
          : "Please enter your full name (minimum 2 characters).";
    }
    if (!/^[+0-9()\-\s]{7,30}$/.test(form.phone.trim())) {
      errors.phone =
        lang === "ar"
          ? "يرجى إدخال رقم هاتف صحيح."
          : "Please enter a valid phone number.";
    }
    if (form.university.trim().length < 2) {
      errors.university =
        lang === "ar"
          ? "يرجى إدخال اسم الجامعة أو المؤسسة."
          : "Please enter your university or institution.";
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email =
        lang === "ar"
          ? "يرجى إدخال بريد إلكتروني صحيح."
          : "Please enter a valid email address.";
    }
    if (!form.confirmAttendance) {
      errors.confirmAttendance =
        lang === "ar"
          ? "يجب تأكيد الحضور للمتابعة."
          : "Please confirm that you will attend the event.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (validateClient()) {
      setStep("summary");
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seatId: seat.id,
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          university: form.university.trim(),
          email: form.email.trim(),
          nationality: form.nationality.trim(),
          confirmAttendance: form.confirmAttendance,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.ok) {
        if (
          data.error === "SEAT_ALREADY_RESERVED" ||
          data.error === "SEAT_BLOCKED"
        ) {
          setServerError(t.seatTakenError);
          onSeatTaken();
        } else if (data.error === "DATABASE_NOT_CONFIGURED") {
          setServerError(t.dbNotConfiguredBody);
        } else if (data.error === "REGISTRATION_CLOSED" || data.error === "DEADLINE_PASSED") {
          setServerError(t.registrationClosed);
        } else {
          setServerError(
            data.message ||
              (lang === "ar"
                ? "تعذر إتمام الحجز. يرجى المحاولة مرة أخرى."
                : "Could not complete your reservation. Please try again.")
          );
        }
        setSubmitting(false);
        return;
      }

      // Redirect to secure digital ticket confirmation page
      router.push(
        `/ticket/${encodeURIComponent(data.bookingReference)}?t=${encodeURIComponent(
          data.ticketToken
        )}&new=1`
      );
    } catch {
      setServerError(
        lang === "ar"
          ? "حدث خطأ في الاتصال. يرجى التحقق من الإنترنت والمحاولة مجدداً."
          : "Network error. Please check your connection and try again."
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy-dark/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reg-modal-title"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-ticket border border-ivory-line">
        <div className="sudan-accent-bar" aria-hidden>
          <span />
          <span />
          <span />
          <span />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 bg-navy px-5 py-4 text-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gold-light">
              {t.orgShort} • 08 January 2027
            </p>
            <h2 id="reg-modal-title" className="text-lg sm:text-xl font-bold mt-0.5">
              {step === "form" ? t.regHeading : t.summaryHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selected Seat Badge Strip */}
        <div className="flex items-center justify-between gap-3 bg-gold-pale/60 border-b border-gold/40 px-5 py-3 text-navy">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-navy p-2 text-gold-light">
              <Armchair className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-navy/70">
                {t.selectedSeatLabel}
              </p>
              <p className="text-base font-extrabold">
                {seat.seat_number}{" "}
                <span className="font-normal text-xs text-navy/75">
                  ({seat.section === "Left" ? t.leftSection : t.rightSection} •{" "}
                  {t.rowLabel} {seat.row_label})
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-navy underline hover:text-gold-dark"
          >
            {t.backToMap}
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {!dbConfigured && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">{t.dbNotConfiguredTitle}</p>
                <p className="mt-0.5">{t.dbNotConfiguredBody}</p>
              </div>
            </div>
          )}

          {serverError && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-900">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
              <span>{serverError}</span>
            </div>
          )}

          {step === "form" ? (
            <form onSubmit={handleReview} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
                  {t.fieldFullName} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-navy/40 absolute start-3 top-3" />
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder={lang === "ar" ? "مثال: محمد أحمد علي" : "e.g. Mohamed Ahmed Ali"}
                    className="w-full rounded-xl border border-ivory-line bg-ivory/40 ps-10 pe-3 py-2.5 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
                  />
                </div>
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
                  {t.fieldPhone} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Phone className="h-4 w-4 text-navy/40 absolute start-3 top-3" />
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full rounded-xl border border-ivory-line bg-ivory/40 ps-10 pe-3 py-2.5 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
                  {t.fieldUniversity} <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Building2 className="h-4 w-4 text-navy/40 absolute start-3 top-3" />
                  <input
                    type="text"
                    required
                    value={form.university}
                    onChange={(e) => setForm({ ...form, university: e.target.value })}
                    placeholder={
                      lang === "ar"
                        ? "مثال: جامعة سوبيريور / NUST / COMSATS"
                        : "e.g. Superior University, NUST, COMSATS, UET"
                    }
                    className="w-full rounded-xl border border-ivory-line bg-ivory/40 ps-10 pe-3 py-2.5 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
                  />
                </div>
                {fieldErrors.university && (
                  <p className="mt-1 text-xs text-red-600">{fieldErrors.university}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
                    {t.fieldEmail}
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-navy/40 absolute start-3 top-3" />
                    <input
                      type="email"
                      dir="ltr"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="name@university.edu"
                      className="w-full rounded-xl border border-ivory-line bg-ivory/40 ps-10 pe-3 py-2.5 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1.5">
                    {t.fieldNationality}
                  </label>
                  <div className="relative">
                    <Flag className="h-4 w-4 text-navy/40 absolute start-3 top-3" />
                    <input
                      type="text"
                      value={form.nationality}
                      onChange={(e) =>
                        setForm({ ...form, nationality: e.target.value })
                      }
                      className="w-full rounded-xl border border-ivory-line bg-ivory/40 ps-10 pe-3 py-2.5 text-sm text-navy focus:border-navy focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy/10"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-ivory-line bg-ivory p-3.5 cursor-pointer hover:border-gold transition-colors">
                <input
                  type="checkbox"
                  checked={form.confirmAttendance}
                  onChange={(e) =>
                    setForm({ ...form, confirmAttendance: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-navy/30 text-navy focus:ring-navy"
                />
                <span className="text-xs sm:text-sm font-medium text-navy leading-snug">
                  {t.confirmCheckbox}
                </span>
              </label>
              {fieldErrors.confirmAttendance && (
                <p className="text-xs text-red-600 -mt-2">{fieldErrors.confirmAttendance}</p>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-navy px-5 py-3.5 text-sm font-bold text-white hover:bg-navy-light transition-colors shadow-md"
              >
                {t.reviewBooking}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl border border-ivory-line bg-ivory p-4 space-y-3 text-sm">
                <SummaryRow label={t.fieldFullName} value={form.fullName} />
                <SummaryRow label={t.fieldPhone} value={form.phone} dir="ltr" />
                <SummaryRow label={t.fieldUniversity} value={form.university} />
                {form.email && <SummaryRow label="Email" value={form.email} dir="ltr" />}
                <div className="border-t border-ivory-line my-2 pt-2 space-y-2">
                  <SummaryRow
                    label={t.assignedSeat}
                    value={`${seat.seat_number} (${seat.section} • ${t.rowLabel} ${seat.row_label})`}
                    highlight
                  />
                  <div className="flex items-center gap-2 text-xs text-navy/80">
                    <Calendar className="h-3.5 w-3.5 text-gold-dark shrink-0" />
                    <span>
                      {t.officialDate}
                      {settings?.event_time ? ` • ${settings.event_time}` : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-navy/80">
                    <MapPin className="h-3.5 w-3.5 text-gold-dark shrink-0" />
                    <span>
                      {settings?.venue_name || t.officialVenue},{" "}
                      {settings?.university_name || t.officialLocation}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStep("form")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-ivory-line px-4 py-3 text-sm font-semibold text-navy hover:bg-ivory disabled:opacity-60"
                >
                  <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                  <span>{t.backToEdit}</span>
                </button>
                <button
                  type="button"
                  disabled={submitting || !dbConfigured}
                  onClick={handleSubmit}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-navy-light disabled:opacity-60 shadow-md"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t.loading}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-gold-light" />
                      <span>{t.submitBooking}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  highlight = false,
  dir,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs font-semibold uppercase tracking-wider text-navy/65">
        {label}
      </span>
      <span
        dir={dir}
        className={
          highlight
            ? "text-sm font-extrabold text-navy bg-gold-pale px-2.5 py-0.5 rounded-md border border-gold/50"
            : "text-sm font-semibold text-navy text-end"
        }
      >
        {value}
      </span>
    </div>
  );
}
