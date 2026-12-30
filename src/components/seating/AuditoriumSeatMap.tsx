"use client";

import React from "react";

export type SeatSection = "Left" | "Right";
export type SeatStatus = "available" | "reserved" | "blocked";

export interface SeatItem {
  id: string;
  seat_number: string;
  row_label: string;
  section: SeatSection;
  seat_index: number;
  position_x: number;
  position_y: number;
  status: SeatStatus;
}

export interface AuditoriumSeatMapProps {
  seats: SeatItem[];
  selectedSeatId?: string | null;
  onSelectSeat?: (seat: SeatItem) => void;
  onConfirmSelection?: (seat: SeatItem) => void;
  readOnly?: boolean;
  stats?: unknown;
  highlightSeat?: Pick<
    SeatItem,
    "id" | "seat_number" | "row_label" | "section" | "seat_index"
  > | null;
  showGuidanceRoute?: boolean;
  compact?: boolean;
  adminMode?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const ROW_ORDER = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
];
const VIP_ROWS = new Set(["A", "B", "C"]); // أول 3 صفوف VIP

export function AuditoriumSeatMap({
  seats,
  selectedSeatId,
  onSelectSeat,
  onConfirmSelection,
  readOnly = false,
  highlightSeat,
  compact = false,
  adminMode = false,
}: AuditoriumSeatMapProps) {
  const leftSeats = seats.filter((s) => s.section?.toLowerCase() === "left");
  const rightSeats = seats.filter((s) => s.section?.toLowerCase() === "right");

  const renderSection = (
    sectionSeats: SeatItem[],
    titleAr: string,
    titleEn: string,
    accentClass: string
  ) => {
    return (
      <div
        className={`flex flex-col gap-2 bg-slate-900/60 ${compact ? "p-2" : "p-3"
          } rounded-xl border border-slate-700/70`}
      >
        <div
          className={`text-center py-1.5 rounded-lg font-semibold ${compact ? "text-xs" : "text-sm"
            } ${accentClass}`}
        >
          <div>{titleAr}</div>
          <div className="text-[11px] opacity-85">{titleEn} (130 Seats)</div>
        </div>

        <div className="flex flex-col gap-1.5 mt-1">
          {ROW_ORDER.map((row) => {
            const rowSeats = sectionSeats
              .filter((s) => s.row_label === row && s.seat_index >= 1 && s.seat_index <= 10)
              .sort((a, b) => a.seat_index - b.seat_index);

            if (rowSeats.length === 0) return null;
            const isVipRow = VIP_ROWS.has(row);

            return (
              <div key={row} className="flex items-center gap-1 justify-center">
                <span className="w-5 text-[10px] font-bold text-slate-400 text-center">
                  {row}
                </span>

                <div className="grid grid-cols-10 gap-1">
                  {rowSeats.map((seat) => {
                    const isBlocked = seat.status === "blocked" || isVipRow;
                    const isReserved = seat.status === "reserved";
                    const isHighlighted = highlightSeat?.id === seat.id;
                    const isSelected = selectedSeatId === seat.id || isHighlighted;
                    const disabled = adminMode
                      ? false
                      : readOnly || isBlocked || isReserved;

                    let seatClass =
                      "bg-emerald-600/80 hover:bg-emerald-500 text-white border-emerald-400/50";
                    let title = `${seat.seat_number} — Available / متاح`;

                    if (isHighlighted) {
                      seatClass =
                        "bg-sky-500 text-white border-white ring-2 ring-sky-300 scale-110";
                      title = `${seat.seat_number} — Assigned Seat / المقعد المخصص`;
                    } else if (isBlocked) {
                      seatClass =
                        "bg-amber-500/30 text-amber-300 border-amber-400/60 cursor-not-allowed";
                      title = `${seat.seat_number} — VIP (Reserved / غير متاح للحجز)`;
                    } else if (isReserved) {
                      seatClass =
                        "bg-rose-900/60 text-rose-300/70 border-rose-700/50 cursor-not-allowed";
                      title = `${seat.seat_number} — Reserved / محجوز`;
                    } else if (isSelected) {
                      seatClass =
                        "bg-sky-500 text-white border-white ring-2 ring-sky-300 scale-105";
                      title = `${seat.seat_number} — Selected / مختار`;
                    }

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        disabled={disabled}
                        title={title}
                        onClick={() => {
                          if (!disabled) {
                            if (onSelectSeat) onSelectSeat(seat);
                            if (isSelected && onConfirmSelection) {
                              onConfirmSelection(seat);
                            }
                          }
                        }}
                        className={`${compact ? "w-5 h-5" : "w-6 h-6 sm:w-7 sm:h-7"
                          } rounded text-[9px] font-medium border transition-all flex items-center justify-center ${seatClass}`}
                      >
                        {isBlocked ? "V" : seat.seat_index}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="w-full max-w-2xl mx-auto bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 text-slate-100 text-center py-2.5 rounded-lg border border-slate-500/50 text-xs sm:text-sm font-semibold tracking-wider uppercase shadow">
        STAGE / المنصة الرئيسية
      </div>

      <div className="text-center text-xs text-amber-300/90">
        الصفوف الثلاثة الأولى (A, B, C) مخصصة لكبار الشخصيات (VIP) وغير متاحة للحجز الإلكتروني
      </div>

      <div className="w-full overflow-x-auto pb-2">
        <div className="min-w-[680px] grid grid-cols-[1fr_40px_1fr] gap-2 items-start">
          {renderSection(
            leftSeats,
            "قسم النساء",
            "Women's Section",
            "bg-pink-500/20 text-pink-200 border border-pink-400/30"
          )}

          <div className="h-full min-h-[420px] flex items-center justify-center text-[10px] tracking-widest text-slate-400 bg-slate-800/40 rounded-lg border border-dashed border-slate-600">
            <span className="[writing-mode:vertical-rl] rotate-180 uppercase">
              Aisle / الممر
            </span>
          </div>

          {renderSection(
            rightSeats,
            "قسم الرجال",
            "Men's Section",
            "bg-blue-500/20 text-blue-200 border border-blue-400/30"
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300 pt-1">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-emerald-600/80 border border-emerald-400/50" />
          <span>متاح / Available</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-amber-500/30 border border-amber-400/60" />
          <span>VIP (غير متاح)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-rose-900/60 border border-rose-700/50" />
          <span>محجوز / Reserved</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded bg-sky-500 border border-white" />
          <span>اختيارك / Selected</span>
        </div>
      </div>
    </div>
  );
}