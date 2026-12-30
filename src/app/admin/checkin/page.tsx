"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  ArrowLeft,
  Armchair,
  UserCheck,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AuditoriumSeatMap } from "@/components/seating/AuditoriumSeatMap";
import { formatTimestamp, cn } from "@/lib/utils";
import type {
  CheckInResult,
  ReservationWithDetails,
  Seat,
  SeatingStats,
} from "@/types/database";

function playBeep(kind: "ok" | "warn" | "err") {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = kind === "ok" ? 880 : kind === "warn" ? 440 : 220;
    gain.gain.value = 0.12;
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Audio feedback optional
  }
}

export default function CheckInScannerPage() {
  const router = useRouter();
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const lastScannedRef = useRef<{ payload: string; at: number }>({ payload: "", at: 0 });

  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);

  const [seats, setSeats] = useState<Seat[]>([]);
  const [stats, setStats] = useState<SeatingStats>({
    total_capacity: 0,
    available_seats: 0,
    reserved_seats: 0,
    blocked_seats: 0,
  });

  // Backup manual search
  const [manualQuery, setManualQuery] = useState("");
  const [manualMatches, setManualMatches] = useState<ReservationWithDetails[]>([]);
  const [searchingManual, setSearchingManual] = useState(false);

  // Auth verify & preload auditorium layout for seat guidance
  useEffect(() => {
    async function init() {
      const [ovRes, seatsRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/seats", { cache: "no-store" }),
      ]);
      if (ovRes.status === 401 || ovRes.status === 403) {
        router.replace("/admin/login?next=/admin/checkin");
        return;
      }
      if (seatsRes.ok) {
        const sData = await seatsRes.json();
        if (sData.ok) {
          setSeats(sData.seats);
          setStats(sData.stats);
        }
      }
    }
    init();

    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, [router]);

  const verifyQrPayload = useCallback(async (qrPayload: string) => {
    const now = Date.now();
    if (
      lastScannedRef.current.payload === qrPayload &&
      now - lastScannedRef.current.at < 3500
    ) {
      return;
    }
    lastScannedRef.current = { payload: qrPayload, at: now };

    setProcessing(true);
    try {
      const res = await fetch("/api/admin/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrPayload }),
      });

      if (res.status === 401 || res.status === 403) {
        router.replace("/admin/login?next=/admin/checkin");
        return;
      }

      const data: CheckInResult = await res.json();
      setResult(data);

      if (data.status === "CHECKED_IN") playBeep("ok");
      else if (data.status === "ALREADY_CHECKED_IN") playBeep("warn");
      else playBeep("err");
    } catch {
      setResult({ ok: false, status: "INVALID_QR" });
      playBeep("err");
    } finally {
      setProcessing(false);
    }
  }, [router]);

  const startScanner = async () => {
    setCameraError(null);
    setResult(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const qr = new Html5Qrcode("ssup-qr-reader");
      scannerRef.current = qr;
      await qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          verifyQrPayload(decodedText);
        },
        () => {
          // Ignore normal per-frame decode misses
        }
      );
      setScanning(true);
    } catch {
      setCameraError(
        "Unable to access camera. Allow camera permission in your browser, or use the manual search backup below."
      );
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop();
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch {
      // Ignore cleanup errors
    } finally {
      setScanning(false);
    }
  };

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    setSearchingManual(true);
    try {
      const res = await fetch(
        `/api/admin/attendees?q=${encodeURIComponent(manualQuery.trim())}&bookingStatus=confirmed`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setManualMatches(data.attendees ?? []);
      }
    } finally {
      setSearchingManual(false);
    }
  };

  const handleManualCheckIn = async (reservationId: string) => {
    setProcessing(true);
    try {
      const res = await fetch("/api/admin/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "manual", reservationId }),
      });
      const data: CheckInResult = await res.json();
      setResult(data);
      if (data.status === "CHECKED_IN") playBeep("ok");
      else if (data.status === "ALREADY_CHECKED_IN") playBeep("warn");
      else playBeep("err");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col">
      <header className="bg-navy text-white border-b-2 border-gold sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-white p-1">
              <BrandLogo size="sm" variant="light" className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold">
                QR Check-in Desk
              </h1>
              <p className="text-[11px] text-gold-light">
                SSUP Reception Scanner & Seat Guidance
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Dashboard</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:py-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Scanner Column */}
          <section className="lg:col-span-5 rounded-2xl border border-ivory-line bg-white p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-navy">
                Camera QR Scanner
              </h2>
              {!scanning ? (
                <button
                  type="button"
                  onClick={startScanner}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white hover:bg-navy-light"
                >
                  <Camera className="h-4 w-4 text-gold-light" />
                  <span>Start Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopScanner}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-xs font-bold text-white hover:bg-red-800"
                >
                  <CameraOff className="h-4 w-4" />
                  <span>Stop</span>
                </button>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border-2 border-navy/15 bg-navy-dark min-h-[260px] flex items-center justify-center relative">
              <div id="ssup-qr-reader" className="w-full" />
              {!scanning && (
                <div className="text-center p-6 text-white/75 text-sm">
                  <Camera className="h-10 w-10 mx-auto mb-2 opacity-60 text-gold-light" />
                  <p>Tap &ldquo;Start Camera&rdquo; to scan attendee QR tickets.</p>
                </div>
              )}
              {processing && (
                <div className="absolute inset-0 bg-navy/70 flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-gold-light" />
                </div>
              )}
            </div>

            {cameraError && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                {cameraError}
              </div>
            )}

            {/* Manual Backup Search */}
            <div className="border-t border-ivory-line pt-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-navy/70">
                Backup Manual Search
              </h3>
              <form onSubmit={handleManualSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-navy/40 absolute start-3 top-2.5" />
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="Name, phone, seat, or ref..."
                    className="w-full rounded-lg border border-ivory-line bg-ivory/50 ps-9 pe-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searchingManual}
                  className="rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white"
                >
                  Search
                </button>
              </form>

              {manualMatches.length > 0 && (
                <ul className="divide-y divide-ivory-line max-h-60 overflow-y-auto rounded-lg border border-ivory-line">
                  {manualMatches.map((m) => (
                    <li
                      key={m.id}
                      className="p-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-navy truncate">
                          {m.attendee?.full_name}
                        </p>
                        <p className="text-navy/65">
                          {m.seat?.seat_number} • {m.booking_reference}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleManualCheckIn(m.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1.5 font-bold text-white shrink-0 hover:bg-emerald-800"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{m.checked_in ? "View" : "Check In"}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Verification Result + Seat Guidance Column */}
          <section className="lg:col-span-7 space-y-5">
            {!result ? (
              <div className="rounded-2xl border-2 border-dashed border-navy/15 bg-white p-12 text-center">
                <Armchair className="h-10 w-10 text-navy/30 mx-auto" />
                <p className="mt-3 text-sm font-semibold text-navy/70">
                  Ready to verify attendee tickets.
                </p>
                <p className="mt-1 text-xs text-navy/55">
                  Scan a QR code or select an attendee manually to display check-in verification and seat guidance.
                </p>
              </div>
            ) : (
              <div
                className={cn(
                  "rounded-2xl border-2 p-6 shadow-institutional space-y-4",
                  result.status === "CHECKED_IN"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-950"
                    : result.status === "ALREADY_CHECKED_IN"
                      ? "border-amber-500 bg-amber-50 text-amber-950"
                      : "border-red-600 bg-red-50 text-red-950"
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {result.status === "CHECKED_IN" ? (
                      <CheckCircle2 className="h-10 w-10 text-emerald-700 shrink-0" />
                    ) : result.status === "ALREADY_CHECKED_IN" ? (
                      <AlertTriangle className="h-10 w-10 text-amber-600 shrink-0" />
                    ) : (
                      <XCircle className="h-10 w-10 text-red-700 shrink-0" />
                    )}
                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                        {result.status === "CHECKED_IN"
                          ? "CHECK-IN SUCCESSFUL"
                          : result.status === "ALREADY_CHECKED_IN"
                            ? "ALREADY CHECKED IN"
                            : result.status === "BOOKING_CANCELLED"
                              ? "BOOKING CANCELLED"
                              : "INVALID QR CODE"}
                      </h2>
                      {result.booking_reference && (
                        <p className="font-mono text-xs font-semibold opacity-80">
                          {result.booking_reference}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      lastScannedRef.current = { payload: "", at: 0 };
                    }}
                    className="rounded-lg border border-black/15 bg-white/70 p-2 hover:bg-white"
                    title="Scan next"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>

                {result.attendee && result.seat && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-white/90 border border-black/10 p-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                        Attendee
                      </p>
                      <p className="text-lg font-bold">{result.attendee.full_name}</p>
                      <p className="text-xs opacity-80">{result.attendee.university}</p>
                      {result.checked_in_at && (
                        <p className="mt-2 text-xs font-semibold opacity-75">
                          Check-in Time: {formatTimestamp(result.checked_in_at)}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-end">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                        Assigned Seat
                      </p>
                      <p className="text-3xl font-extrabold text-navy">
                        {result.seat.seat_number}
                      </p>
                      <p className="text-xs font-semibold opacity-80">
                        {result.seat.section} Section • Row {result.seat.row_label}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Simplified Auditorium Seat Guidance Map */}
            {result?.seat && seats.length > 0 && (
              <div className="rounded-2xl border border-ivory-line bg-white p-5 shadow-card">
                <h3 className="font-serif text-lg font-bold text-navy mb-3">
                  Seat Guidance from Rear Entrance
                </h3>
                <AuditoriumSeatMap
                  seats={seats}
                  stats={stats}
                  highlightSeat={result.seat}
                  showGuidanceRoute
                  compact
                />
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
