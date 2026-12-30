// Standalone seat-layout verification script (runs with plain Node.js)
const DEFAULT_ROW_CONFIG = [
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

const aisleLeftEdge = 460;
const aisleRightEdge = 540;
const spacingX = 32;
const startY = 175;
const rowStep = 44.44;

const seats = [];
const ids = new Set();

DEFAULT_ROW_CONFIG.forEach((row, rIdx) => {
  const baseY = startY + rIdx * rowStep;
  for (let i = 1; i <= row.leftSeats; i++) {
    const dist = row.leftSeats - i;
    const id = `L-${row.rowLabel}${String(i).padStart(2, "0")}`;
    seats.push({
      seat_number: id,
      x: aisleLeftEdge - dist * spacingX,
      y: baseY + Math.pow(dist / row.leftSeats, 1.6) * 14,
    });
    if (ids.has(id)) throw new Error(`Duplicate seat ID: ${id}`);
    ids.add(id);
  }
  for (let i = 1; i <= row.rightSeats; i++) {
    const dist = i - 1;
    const id = `R-${row.rowLabel}${String(i).padStart(2, "0")}`;
    seats.push({
      seat_number: id,
      x: aisleRightEdge + dist * spacingX,
      y: baseY + Math.pow(dist / row.rightSeats, 1.6) * 14,
    });
    if (ids.has(id)) throw new Error(`Duplicate seat ID: ${id}`);
    ids.add(id);
  }
});

// Check bounds inside SVG viewBox 0..1000 x 0..670
const minX = Math.min(...seats.map((s) => s.x));
const maxX = Math.max(...seats.map((s) => s.x));
const minY = Math.min(...seats.map((s) => s.y));
const maxY = Math.max(...seats.map((s) => s.y));

if (seats.length !== 200) {
  throw new Error(`Expected 200 seats, got ${seats.length}`);
}
if (minX < 90 || maxX > 910 || minY < 140 || maxY > 600) {
  throw new Error(`Seats out of safe floor bounds: X[${minX}, ${maxX}] Y[${minY}, ${maxY}]`);
}

// Check no seat overlaps (min distance >= 24px)
for (let i = 0; i < seats.length; i++) {
  for (let j = i + 1; j < seats.length; j++) {
    const dx = seats[i].x - seats[j].x;
    const dy = seats[i].y - seats[j].y;
    const d = Math.hypot(dx, dy);
    if (d < 24) {
      throw new Error(`Overlap detected between ${seats[i].seat_number} and ${seats[j].seat_number}: ${d.toFixed(1)}px`);
    }
  }
}

console.log(`PASS: ${seats.length} unique seats generated cleanly.`);
console.log(`Bounds: X [${minX.toFixed(1)} .. ${maxX.toFixed(1)}], Y [${minY.toFixed(1)} .. ${maxY.toFixed(1)}]`);
