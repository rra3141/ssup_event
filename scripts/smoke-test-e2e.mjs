/**
 * End-to-End API Smoke Test for SSUP 2027 Event Platform.
 * Requires a running server (BASE_URL) connected to a Supabase database.
 *
 * Usage:
 *   BASE_URL=http://localhost:3000 node scripts/smoke-test-e2e.mjs
 *
 * Note: Creates one test reservation and verifies double-booking rejection
 * and secure ticket verification. Clean up the test reservation afterward in Admin Dashboard.
 */
const BASE = process.env.BASE_URL || "http://localhost:3000";

async function run() {
  console.log(`Running smoke test against ${BASE} ...`);

  // 1. Event settings check
  const evRes = await fetch(`${BASE}/api/event`);
  if (!evRes.ok) throw new Error(`GET /api/event failed: ${evRes.status}`);
  const evData = await evRes.json();
  if (!evData.configured) {
    console.log("INFO: Supabase not configured yet. Skipping write/concurrency tests.");
    return;
  }
  console.log("PASS 1: Event settings loaded.");

  // 2. Seats check
  const seatsRes = await fetch(`${BASE}/api/seats`);
  const seatsData = await seatsRes.json();
  if (!seatsData.ok || !seatsData.seats.length) throw new Error("No seats returned");
  const target = seatsData.seats.find((s) => s.status === "available");
  if (!target) throw new Error("No available seat to test");
  console.log(`PASS 2: Loaded ${seatsData.seats.length} seats. Testing ${target.seat_number}.`);

  // 3. Atomic double-booking race test (2 simultaneous requests for same seat!)
  const payload = {
    seatId: target.id,
    fullName: "Smoke Test Attendee",
    phone: "+923001234567",
    university: "Superior University",
    email: "smoke-test@example.com",
    nationality: "Sudanese",
    confirmAttendance: true,
  };

  const [r1, r2] = await Promise.all([
    fetch(`${BASE}/api/reservations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
    fetch(`${BASE}/api/reservations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  ]);

  const statuses = [r1.status, r2.status].sort();
  if (statuses[0] !== 201 || statuses[1] !== 409) {
    throw new Error(`Expected [201, 409] for concurrent booking race, got ${JSON.stringify(statuses)}`);
  }
  console.log("PASS 3 & 6: Concurrent booking race protected atomically (201 vs 409).");

  const winner = r1.status === 201 ? await r1.json() : await r2.json();

  // 4. Verify ticket endpoint rejects wrong token
  const badRes = await fetch(`${BASE}/api/tickets/${winner.bookingReference}?t=wrongtokenwrongtokenwrongtoken`);
  if (badRes.status !== 404) {
    throw new Error(`Expected 404 for wrong token, got ${badRes.status}`);
  }

  // 5. Verify ticket endpoint returns valid ticket with right token
  const goodRes = await fetch(`${BASE}/api/tickets/${winner.bookingReference}?t=${winner.ticketToken}`);
  if (!goodRes.ok) throw new Error(`Ticket lookup failed: ${goodRes.status}`);
  const goodData = await goodRes.json();
  if (!goodData.ticket?.qr_payload?.startsWith("SSUP27:")) {
    throw new Error("Unexpected QR payload format");
  }
  console.log(`PASS 4 & 5: Secure ticket verified for ${winner.bookingReference}.`);

  // 6. Verify admin endpoint blocks unauthorized access
  const adminRes = await fetch(`${BASE}/api/admin/overview`);
  if (adminRes.status !== 401) {
    throw new Error(`Expected 401 on unauthenticated admin overview, got ${adminRes.status}`);
  }
  console.log("PASS 7 (RBAC): Unauthenticated /api/admin/overview properly rejected (401).");
  console.log("ALL PUBLIC/CONCURRENCY SMOKE TESTS PASSED!");
  console.log(`Remember to cancel test reservation ${winner.bookingReference} from /admin.`);
}

run().catch((err) => {
  console.error("SMOKE TEST FAILED:", err);
  process.exit(1);
});
