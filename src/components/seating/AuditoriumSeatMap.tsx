"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import type { Seat, SeatingStats } from "@/types/database";
import { SEAT_MAP_VIEWBOX, buildSeatGuidance } from "@/lib/seat-layout";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface AuditoriumSeatMapProps {
  seats: Seat[];
  stats: SeatingStats;
  selectedSeatId?: string | null;
  onSelectSeat?: (seat: Seat) => void;
  onConfirmSelection?: (seat: Seat) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  /** Optional guidance mode used after registration or check-in */
  highlightSeat?: Pick<
    Seat,
    "id" | "seat_number" | "row_label" | "section" | "seat_index" | "position_x" | "position_y"
  > | null;
  showGuidanceRoute?: boolean;
  /** Admin mode allows clicking blocked or reserved seats to inspect/manage */
  adminMode?: boolean;
  compact?: boolean;
}

const SEAT_FILL: Record<string, { body: string; back: string; stroke: string; text: string }> = {
  available: {
    body: "#16A34A",
    back: "#15803D",
    stroke: "#14532D",
    text: "#FFFFFF",
  },
  reserved: {
    body: "#DC2626",
    back: "#B91C1C",
    stroke: "#7F1D1D",
    text: "#FFFFFF",
  },
  selected: {
    body: "#2563EB",
    back: "#1D4ED8",
    stroke: "#1E3A8A",
    text: "#FFFFFF",
  },
  blocked: {
    body: "#9CA3AF",
    back: "#6B7280",
    stroke: "#374151",
    text: "#FFFFFF",
  },
};

export function AuditoriumSeatMap({
  seats,
  stats,
  selectedSeatId = null,
  onSelectSeat,
  onConfirmSelection,
  onRefresh,
  isRefreshing = false,
  highlightSeat = null,
  showGuidanceRoute = false,
  adminMode = false,
  compact = false,
}: AuditoriumSeatMapProps) {
  const { lang, t } = useI18n();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [hoveredSeat, setHoveredSeat] = useState<Seat | null>(null);

  const selectedSeat = useMemo(
    () => seats.find((s) => s.id === selectedSeatId) ?? null,
    [seats, selectedSeatId]
  );

  // Extract unique rows with vertical label coordinates
  const rowLabels = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of seats) {
      const existing = map.get(s.row_label);
      if (existing === undefined || s.position_y > existing) {
        map.set(s.row_label, s.position_y);
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1] - b[1]);
  }, [seats]);

  // Target seat for guidance route
  const targetSeat = highlightSeat ?? null;
  const targetRowSectionCount = useMemo(() => {
    if (!targetSeat) return undefined;
    return seats.filter(
      (s) => s.row_label === targetSeat.row_label && s.section === targetSeat.section
    ).length;
  }, [seats, targetSeat]);

  const guidanceText = useMemo(() => {
    if (!targetSeat) return null;
    return buildSeatGuidance(targetSeat, targetRowSectionCount);
  }, [targetSeat, targetRowSectionCount]);

  // Compute SVG polyline route from rear entrance -> central aisle -> target row -> target seat
  const guidancePathD = useMemo(() => {
    if (!showGuidanceRoute || !targetSeat) return null;
    const startX = SEAT_MAP_VIEWBOX.centerX;
    const startY = SEAT_MAP_VIEWBOX.rearEntranceY - 12;
    const aisleTurnY = targetSeat.position_y + 18;
    const targetX = targetSeat.position_x;
    const targetY = targetSeat.position_y;
    return `M ${startX} ${startY} L ${startX} ${aisleTurnY} L ${targetX} ${aisleTurnY} L ${targetX} ${targetY}`;
  }, [showGuidanceRoute, targetSeat]);

  const handleZoomIn = () => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))));
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if ((e.target as HTMLElement).closest("[data-seat-node='true']")) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const onPointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  return (
    <div className="w-full space-y-4">
      {/* Live Seating Stats */}
      {!compact && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatPill label={t.statTotal} value={stats.total_capacity} tone="navy" />
          <StatPill label={t.statAvailable} value={stats.available_seats} tone="green" />
          <StatPill label={t.statReserved} value={stats.reserved_seats} tone="red" />
          <StatPill label={t.statBlocked} value={stats.blocked_seats} tone="gray" />
        </div>
      )}

      {/* Legend + Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ivory-line bg-white px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-navy">
          <LegendItem color="#16A34A" label={t.legendAvailable} />
          <LegendItem color="#DC2626" label={t.legendReserved} />
          <LegendItem color="#2563EB" label={t.legendSelected} />
          <LegendItem color="#6B7280" label={t.legendBlocked} />
        </div>

        <div className="flex items-center gap-1.5">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ivory-line bg-ivory px-2.5 py-1.5 text-xs font-semibold text-navy hover:border-gold disabled:opacity-60"
              title={t.refreshSeats}
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">{t.refreshSeats}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleZoomOut}
            className="rounded-lg border border-ivory-line p-1.5 text-navy hover:bg-ivory"
            aria-label={t.zoomOut}
            title={t.zoomOut}
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="w-11 text-center text-xs font-semibold text-navy/80 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="rounded-lg border border-ivory-line p-1.5 text-navy hover:bg-ivory"
            aria-label={t.zoomIn}
            title={t.zoomIn}
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-ivory-line p-1.5 text-navy hover:bg-ivory"
            aria-label={t.resetView}
            title={t.resetView}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Seat Map Canvas */}
      <div
        className={cn(
          "relative overflow-x-auto overflow-y-hidden rounded-2xl border-2 border-navy/10 bg-gradient-to-b from-[#102949] via-[#FAF8F4] to-[#F2EDE3] shadow-institutional select-none",
          zoom > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className="min-w-[740px] w-full p-2 sm:p-4 transition-transform duration-150 origin-center"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <svg
            viewBox={`0 0 ${SEAT_MAP_VIEWBOX.width} ${SEAT_MAP_VIEWBOX.height}`}
            className="w-full h-auto block"
            role="img"
            aria-label="Top-down interactive auditorium seating map for Chaudhary Fazal Muhammad Auditorium"
          >
            <defs>
              <linearGradient id="stageGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#061529" />
                <stop offset="100%" stopColor="#143560" />
              </linearGradient>
              <linearGradient id="ledGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1E3A5F" />
                <stop offset="50%" stopColor="#2D5A8E" />
                <stop offset="100%" stopColor="#1E3A5F" />
              </linearGradient>
              <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F8F5EE" />
                <stop offset="100%" stopColor="#EFE9DC" />
              </linearGradient>
            </defs>

            {/* Auditorium Floor Shell */}
            <rect
              x="24"
              y="14"
              width="952"
              height="642"
              rx="22"
              fill="url(#floorGrad)"
              stroke="#C8A24A"
              strokeWidth="2"
              strokeOpacity="0.6"
            />

            {/* Side Aisles Subtle Shading */}
            <rect x="44" y="150" width="38" height="450" rx="6" fill="#E6DFD2" opacity="0.55" />
            <rect x="918" y="150" width="38" height="450" rx="6" fill="#E6DFD2" opacity="0.55" />

            {/* Central Aisle Carpet */}
            <rect x="478" y="148" width="44" height="466" rx="6" fill="#8B1E2D" opacity="0.12" />
            <line
              x1="500"
              y1="158"
              x2="500"
              y2="606"
              stroke="#9B7828"
              strokeWidth="1"
              strokeDasharray="4 6"
              opacity="0.45"
            />

            {/* Stage Platform */}
            <path
              d="M 160 22 L 840 22 L 860 112 Q 500 132 140 112 Z"
              fill="url(#stageGrad)"
              stroke="#C8A24A"
              strokeWidth="2.5"
            />

            {/* LED Presentation Screen */}
            <rect
              x="290"
              y="32"
              width="420"
              height="24"
              rx="4"
              fill="url(#ledGrad)"
              stroke="#E1C47A"
              strokeWidth="1.2"
            />
            <text
              x="500"
              y="48"
              textAnchor="middle"
              fill="#F5ECD4"
              fontSize="11"
              fontWeight="700"
              letterSpacing="2"
            >
              {t.ledScreenLabel}
            </text>

            {/* Stage Title */}
            <text
              x="500"
              y="84"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="17"
              fontWeight="700"
              letterSpacing="4"
            >
              {t.stageLabel}
            </text>

            {/* Speaker Podium (matches left-side position in Chaudhary Fazal Muhammad Auditorium) */}
            <g transform="translate(304, 74)">
              <rect
                x="0"
                y="0"
                width="34"
                height="20"
                rx="3"
                fill="#C8A24A"
                stroke="#F5ECD4"
                strokeWidth="1"
              />
              <text
                x="17"
                y="32"
                textAnchor="middle"
                fill="#E1C47A"
                fontSize="8.5"
                fontWeight="600"
                letterSpacing="0.8"
              >
                {t.podiumLabel}
              </text>
            </g>

            {/* Section Labels */}
            <text
              x="285"
              y="148"
              textAnchor="middle"
              fill="#0B2240"
              fontSize="11.5"
              fontWeight="700"
              letterSpacing="1.8"
              opacity="0.7"
            >
              {t.leftSection.toUpperCase()}
            </text>
            <text
              x="715"
              y="148"
              textAnchor="middle"
              fill="#0B2240"
              fontSize="11.5"
              fontWeight="700"
              letterSpacing="1.8"
              opacity="0.7"
            >
              {t.rightSection.toUpperCase()}
            </text>

            {/* Vertical Central Aisle Label */}
            <text
              x="500"
              y="385"
              textAnchor="middle"
              fill="#0B2240"
              fontSize="10"
              fontWeight="700"
              letterSpacing="3"
              opacity="0.45"
              transform="rotate(-90 500 385)"
            >
              {t.centralAisle}
            </text>

            {/* Row Labels (Both outer sides) */}
            {rowLabels.map(([label, y]) => (
              <g key={label}>
                <circle cx="63" cy={y + 8} r="12" fill="#0B2240" opacity="0.9" />
                <text
                  x="63"
                  y={y + 12}
                  textAnchor="middle"
                  fill="#F5ECD4"
                  fontSize="11"
                  fontWeight="700"
                >
                  {label}
                </text>
                <circle cx="937" cy={y + 8} r="12" fill="#0B2240" opacity="0.9" />
                <text
                  x="937"
                  y={y + 12}
                  textAnchor="middle"
                  fill="#F5ECD4"
                  fontSize="11"
                  fontWeight="700"
                >
                  {label}
                </text>
              </g>
            ))}

            {/* Guidance Route Path (drawn behind highlighted seat badge) */}
            {guidancePathD && (
              <g>
                <path
                  d={guidancePathD}
                  fill="none"
                  stroke="#0B2240"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.25"
                />
                <path
                  d={guidancePathD}
                  fill="none"
                  stroke="#C8A24A"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="seat-guidance-path"
                />
              </g>
            )}

            {/* Seats (Realistic Top-Down Chair Silhouettes) */}
            {seats.map((seat) => {
              const isSelected = selectedSeatId === seat.id;
              const isHighlighted = targetSeat?.id === seat.id || targetSeat?.seat_number === seat.seat_number;
              const visualState = isSelected || isHighlighted ? "selected" : seat.status;
              const colors = SEAT_FILL[visualState] ?? SEAT_FILL.available;
              const clickable =
                Boolean(onSelectSeat) &&
                (adminMode || seat.status === "available" || isSelected);

              return (
                <g
                  key={seat.id}
                  data-seat-node="true"
                  transform={`translate(${seat.position_x}, ${seat.position_y})`}
                  onClick={() => {
                    if (clickable && onSelectSeat) {
                      onSelectSeat(seat);
                    }
                  }}
                  onMouseEnter={() => setHoveredSeat(seat)}
                  onMouseLeave={() => setHoveredSeat(null)}
                  onKeyDown={(e) => {
                    if ((e.key === "Enter" || e.key === " ") && clickable && onSelectSeat) {
                      e.preventDefault();
                      onSelectSeat(seat);
                    }
                  }}
                  role={clickable ? "button" : "img"}
                  tabIndex={clickable ? 0 : -1}
                  aria-label={`Seat ${seat.seat_number}, ${seat.section} section, Row ${seat.row_label}, ${seat.status}`}
                  className={cn(
                    "outline-none transition-transform duration-150",
                    clickable ? "cursor-pointer hover:opacity-95 focus:opacity-95" : "cursor-not-allowed opacity-90"
                  )}
                >
                  {isHighlighted && (
                    <circle
                      cx="0"
                      cy="0"
                      r="18"
                      fill="none"
                      stroke="#C8A24A"
                      strokeWidth="3"
                      className="seat-pulse"
                    />
                  )}
                  {/* Left & Right Armrests */}
                  <rect x="-12.5" y="-6" width="3" height="14" rx="1.5" fill={colors.stroke} />
                  <rect x="9.5" y="-6" width="3" height="14" rx="1.5" fill={colors.stroke} />
                  {/* Chair Cushion */}
                  <rect
                    x="-10"
                    y="-8"
                    width="20"
                    height="15"
                    rx="4"
                    fill={colors.body}
                    stroke={isSelected || isHighlighted ? "#F5ECD4" : colors.stroke}
                    strokeWidth={isSelected || isHighlighted ? "2" : "1"}
                  />
                  {/* Chair Backrest */}
                  <rect
                    x="-10.5"
                    y="4"
                    width="21"
                    height="7"
                    rx="3"
                    fill={colors.back}
                    stroke={colors.stroke}
                    strokeWidth="0.9"
                  />
                  {/* Short Seat Index */}
                  <text
                    x="0"
                    y="2.5"
                    textAnchor="middle"
                    fill={colors.text}
                    fontSize="7.8"
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {seat.seat_index}
                  </text>
                </g>
              );
            })}

            {/* Rear Entrance Doors */}
            <g transform="translate(360, 616)">
              <rect
                x="0"
                y="0"
                width="280"
                height="28"
                rx="6"
                fill="#0B2240"
                stroke="#C8A24A"
                strokeWidth="1.5"
              />
              <text
                x="140"
                y="18"
                textAnchor="middle"
                fill="#F5ECD4"
                fontSize="10.5"
                fontWeight="700"
                letterSpacing="1.6"
              >
                ▲ {t.rearEntrance} ▲
              </text>
            </g>
          </svg>
        </div>

        {/* Floating Hover Tooltip */}
        {hoveredSeat && (
          <div className="pointer-events-none hidden sm:flex items-center gap-2 rounded-lg bg-navy/95 px-3 py-1.5 text-xs text-white shadow-lg absolute top-3 end-3 border border-gold/40">
            <span className="font-bold text-gold-light">{hoveredSeat.seat_number}</span>
            <span className="opacity-70">•</span>
            <span>
              {hoveredSeat.section} / {t.rowLabel} {hoveredSeat.row_label}
            </span>
            <span className="opacity-70">•</span>
            <span className="capitalize">{hoveredSeat.status}</span>
          </div>
        )}
      </div>

      {/* Selected Seat Confirmation Strip */}
      {selectedSeat && !compact && !adminMode && (
        <div className="sticky bottom-3 z-20 rounded-2xl border-2 border-gold bg-navy text-white p-4 sm:p-5 shadow-ticket flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gold text-navy font-bold shadow-md">
              <span className="text-[10px] uppercase tracking-wider leading-none">
                {t.rowLabel} {selectedSeat.row_label}
              </span>
              <span className="text-base font-extrabold leading-tight mt-0.5">
                {selectedSeat.seat_number.replace(/^[LR]-/, "")}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs uppercase tracking-widest text-gold-light font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t.selectedSeatLabel}</span>
              </div>
              <p className="text-xl font-bold tracking-wide mt-0.5">
                {selectedSeat.seat_number}
              </p>
              <p className="text-xs text-white/80">
                {selectedSeat.section === "Left" ? t.leftSection : t.rightSection} • {t.rowLabel}{" "}
                {selectedSeat.row_label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {onSelectSeat && (
              <button
                type="button"
                onClick={() => onSelectSeat(selectedSeat)}
                className="rounded-lg border border-white/25 px-3.5 py-2.5 text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
              >
                {t.clearSelection}
              </button>
            )}
            {onConfirmSelection && (
              <button
                type="button"
                onClick={() => onConfirmSelection(selectedSeat)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-xs sm:text-sm font-bold text-navy hover:bg-gold-light transition-colors shadow-md"
              >
                <span>{t.proceedToRegister}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Guidance Instructions Card */}
      {showGuidanceRoute && targetSeat && guidanceText && (
        <div className="rounded-xl border border-gold/60 bg-gold-pale/50 p-4 flex items-start gap-3">
          <div className="rounded-lg bg-navy p-2 text-gold-light shrink-0">
            <Navigation className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-navy">
              {t.seatGuidanceTitle}: {targetSeat.seat_number}
            </h4>
            <p className="mt-1 text-sm text-navy/85 leading-relaxed">
              {lang === "ar" ? guidanceText.ar : guidanceText.en}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function StatPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "navy" | "green" | "red" | "gray";
}) {
  const styles = {
    navy: "border-navy/15 bg-white text-navy",
    green: "border-emerald-200 bg-emerald-50 text-emerald-900",
    red: "border-red-200 bg-red-50 text-red-900",
    gray: "border-slate-200 bg-slate-100 text-slate-800",
  };

  return (
    <div className={cn("rounded-xl border px-4 py-3 text-center shadow-sm", styles[tone])}>
      <div className="text-2xl sm:text-3xl font-bold tabular-nums leading-none">{value}</div>
      <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider opacity-75">
        {label}
      </div>
    </div>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-3.5 w-3.5 rounded-sm border border-black/15 shrink-0"
        style={{ backgroundColor: color }}
        aria-hidden
      />
      <span>{label}</span>
    </span>
  );
}
