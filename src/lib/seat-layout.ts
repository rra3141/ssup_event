export interface RowConfig {
  rowLabel: string;
  leftSeats: number;
  rightSeats: number;
}

export interface GeneratedSeatSpec {
  seat_number: string;
  row_label: string;
  section: "Left" | "Right";
  seat_index: number;
  position_x: number;
  position_y: number;
}

/**
 * Default 200-seat flared auditorium layout matching the real
 * Chaudhary Fazal Muhammad Auditorium (narrower front, wider rear, central aisle).
 *
 * Rows A–B:  8 +  8 = 16/row ->  32 seats
 * Rows C–H: 10 + 10 = 20/row -> 120 seats
 * Rows I–J: 12 + 12 = 24/row ->  48 seats
 * Total: 200 seats
 */
export const DEFAULT_ROW_CONFIG: RowConfig[] = [
  { rowLabel: "A", leftSeats: 8, rightSeats: 8 },
  { rowLabel: "B", leftSeats: 8, rightSeats: 8 },
  { rowLabel: "C", leftSeats: 10, rightSeats: 10 },
  { rowLabel: "D", leftSeats: 10, rightSeats: 10 },
  { rowLabel: "E", leftSeats: 10, rightSeats: 10 },
  { rowLabel: "F", leftSeats: 10, rightSeats: 10 },
  { rowLabel: "G", leftSeats: 10, rightSeats: 10 },
  { rowLabel: "H", leftSeats: 10, rightSeats: 10 },
  { rowLabel: "I", leftSeats: 12, rightSeats: 12 },
  { rowLabel: "J", leftSeats: 12, rightSeats: 12 },
];

export const SEAT_MAP_VIEWBOX = {
  width: 1000,
  height: 670,
  centerX: 500,
  aisleLeftEdge: 460,
  aisleRightEdge: 540,
  stageTopY: 22,
  stageBottomY: 120,
  rearEntranceY: 628,
};

export function generateSeatsFromConfig(
  rows: RowConfig[] = DEFAULT_ROW_CONFIG
): GeneratedSeatSpec[] {
  const maxPerSide = Math.max(
    1,
    ...rows.map((r) => Math.max(r.leftSeats, r.rightSeats))
  );
  const maxSpacing = Math.min(34, 372 / Math.max(maxPerSide - 1, 1));
  const spacingX = maxPerSide <= 12 ? 32 : maxSpacing;
  const startY = 175;
  const availableHeight = 400;
  const rowStep =
    rows.length > 1 ? Math.min(46, availableHeight / (rows.length - 1)) : 44;

  const result: GeneratedSeatSpec[] = [];

  rows.forEach((row, rIdx) => {
    const label = row.rowLabel.toUpperCase();
    const baseY = startY + rIdx * rowStep;

    // Left section: numbered 01 (outer left edge) -> N (central aisle)
    for (let i = 1; i <= row.leftSeats; i++) {
      const distFromAisle = row.leftSeats - i;
      const curve =
        row.leftSeats > 1
          ? Math.pow(distFromAisle / row.leftSeats, 1.6) * 14
          : 0;
      result.push({
        seat_number: `L-${label}${String(i).padStart(2, "0")}`,
        row_label: label,
        section: "Left",
        seat_index: i,
        position_x: Number((SEAT_MAP_VIEWBOX.aisleLeftEdge - distFromAisle * spacingX).toFixed(2)),
        position_y: Number((baseY + curve).toFixed(2)),
      });
    }

    // Right section: numbered 01 (central aisle) -> N (outer right edge)
    for (let i = 1; i <= row.rightSeats; i++) {
      const distFromAisle = i - 1;
      const curve =
        row.rightSeats > 1
          ? Math.pow(distFromAisle / row.rightSeats, 1.6) * 14
          : 0;
      result.push({
        seat_number: `R-${label}${String(i).padStart(2, "0")}`,
        row_label: label,
        section: "Right",
        seat_index: i,
        position_x: Number((SEAT_MAP_VIEWBOX.aisleRightEdge + distFromAisle * spacingX).toFixed(2)),
        position_y: Number((baseY + curve).toFixed(2)),
      });
    }
  });

  return result;
}

/**
 * Generates concise step-by-step guidance from the rear entrance to an assigned seat.
 */
export function buildSeatGuidance(
  seat: {
    seat_number: string;
    row_label: string;
    section: "Left" | "Right";
    seat_index: number;
  },
  rowTotalInSection?: number
): { en: string; ar: string } {
  const isLeft = seat.section === "Left";
  const countFromAisle =
    isLeft && rowTotalInSection
      ? Math.max(1, rowTotalInSection - seat.seat_index + 1)
      : seat.seat_index;

  const ordinalEn =
    countFromAisle === 1
      ? "1st seat"
      : countFromAisle === 2
        ? "2nd seat"
        : countFromAisle === 3
          ? "3rd seat"
          : `${countFromAisle}th seat`;

  return {
    en: `Enter from the Rear Entrance, walk forward along the Central Aisle to Row ${seat.row_label}, then turn ${
      isLeft ? "LEFT" : "RIGHT"
    }. Seat ${seat.seat_number} is the ${ordinalEn} from the central aisle.`,
    ar: `ادخل من المدخل الخلفي، وامشِ للأمام عبر الممر الأوسط حتى الصف ${seat.row_label}، ثم اتجه ${
      isLeft ? "يساراً" : "يميناً"
    }. المقعد ${seat.seat_number} هو المقعد رقم ${countFromAisle} من الممر الأوسط.`,
  };
}
