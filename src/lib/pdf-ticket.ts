"use client";

import jsPDF from "jspdf";
import QRCode from "qrcode";
import type { PublicTicketDetails } from "@/types/database";

async function tryLoadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch("/assets/ssup-logo.png", { cache: "force-cache" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateTicketQrDataUrl(payload: string, size = 600): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: size,
    margin: 2,
    errorCorrectionLevel: "H",
    color: {
      dark: "#0B2240",
      light: "#FFFFFF",
    },
  });
}

export async function downloadTicketPdf(ticket: PublicTicketDetails): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageW = 210;
  const cardX = 16;
  const cardY = 18;
  const cardW = pageW - 32;
  const cardH = 248;

  // Background subtle warm off-white page
  doc.setFillColor(250, 248, 244);
  doc.rect(0, 0, 210, 297, "F");

  // Outer navy border frame
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(11, 34, 64);
  doc.setLineWidth(0.8);
  doc.roundedRect(cardX, cardY, cardW, cardH, 4, 4, "FD");

  // Thin Sudanese flag accent bar across top
  const stripeH = 2.4;
  const thirdW = cardW / 3;
  doc.setFillColor(210, 16, 52); // red
  doc.rect(cardX, cardY, thirdW, stripeH, "F");
  doc.setFillColor(255, 255, 255); // white
  doc.rect(cardX + thirdW, cardY, thirdW, stripeH, "F");
  doc.setFillColor(0, 114, 41); // green
  doc.rect(cardX + thirdW * 2, cardY, thirdW, stripeH, "F");

  // Deep navy header block
  doc.setFillColor(11, 34, 64);
  doc.rect(cardX, cardY + stripeH, cardW, 56, "F");

  // Gold divider rule under header
  doc.setFillColor(200, 162, 74);
  doc.rect(cardX, cardY + stripeH + 56, cardW, 2, "F");

  // Official SSUP Logo if present in /public/assets/ssup-logo.png
  const logoDataUrl = await tryLoadLogoDataUrl();
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, "PNG", pageW / 2 - 11, cardY + 7, 22, 22, undefined, "FAST");
    } catch {
      // Skip if image format cannot be parsed by jsPDF
    }
  }

  // Header Typography
  doc.setTextColor(225, 196, 122);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("OFFICIAL DIGITAL ADMISSION TICKET", pageW / 2, cardY + (logoDataUrl ? 34 : 20), {
    align: "center",
  });

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.text(
    "SUDAN INDEPENDENCE DAY CELEBRATION",
    pageW / 2,
    cardY + (logoDataUrl ? 43 : 31),
    { align: "center" }
  );
  doc.text(
    "& GENERAL ASSEMBLY 2027",
    pageW / 2,
    cardY + (logoDataUrl ? 49.5 : 38),
    { align: "center" }
  );

  doc.setTextColor(215, 224, 236);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    "Sudanese Students Union in Pakistan and its Associations (SSUP)",
    pageW / 2,
    cardY + (logoDataUrl ? 55.5 : 46),
    { align: "center" }
  );

  // Status Pill
  const statusColor =
    ticket.booking_status === "cancelled"
      ? [185, 28, 28]
      : ticket.checked_in
        ? [29, 78, 216]
        : [21, 128, 61];
  const statusLabel =
    ticket.booking_status === "cancelled"
      ? "CANCELLED"
      : ticket.checked_in
        ? "CHECKED IN"
        : "CONFIRMED";

  doc.setFillColor(statusColor[0], statusColor[1], statusColor[2]);
  doc.roundedRect(pageW / 2 - 24, cardY + 67, 48, 8.5, 4, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(statusLabel, pageW / 2, cardY + 72.7, { align: "center" });

  // Attendee & Seat Details Grid
  const drawField = (label: string, value: string, x: number, y: number, maxW = 72) => {
    doc.setTextColor(120, 113, 102);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(label.toUpperCase(), x, y);

    doc.setTextColor(11, 34, 64);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const wrapped = doc.splitTextToSize(value || "—", maxW);
    doc.text(wrapped, x, y + 5.5);
  };

  drawField("Attendee Name", ticket.attendee.full_name, cardX + 12, cardY + 90, 84);
  drawField("Booking Reference", ticket.booking_reference, cardX + 108, cardY + 90, 62);
  drawField("University / Institution", ticket.attendee.university, cardX + 12, cardY + 110, 84);

  // Highlighted Seat Box
  doc.setFillColor(245, 236, 212);
  doc.setDrawColor(200, 162, 74);
  doc.setLineWidth(0.5);
  doc.roundedRect(cardX + 108, cardY + 104, 58, 22, 2.5, 2.5, "FD");
  doc.setTextColor(11, 34, 64);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.text("ASSIGNED SEAT", cardX + 137, cardY + 110, { align: "center" });
  doc.setFontSize(17);
  doc.text(ticket.seat.seat_number, cardX + 137, cardY + 118.5, { align: "center" });
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${ticket.seat.section} Section • Row ${ticket.seat.row_label}`,
    cardX + 137,
    cardY + 123.5,
    { align: "center" }
  );

  // Divider
  doc.setDrawColor(229, 221, 208);
  doc.setLineWidth(0.4);
  doc.line(cardX + 12, cardY + 134, cardX + cardW - 12, cardY + 134);

  // Event Metadata
  drawField("Date", "08 January 2027", cardX + 12, cardY + 144, 60);
  drawField(
    "Start Time",
    ticket.event.event_time || "To be announced",
    cardX + 108,
    cardY + 144,
    60
  );
  drawField(
    "Venue",
    ticket.event.venue_name,
    cardX + 12,
    cardY + 162,
    150
  );
  drawField(
    "Location",
    ticket.event.university_name,
    cardX + 12,
    cardY + 178,
    150
  );

  // Dashed tear-line
  doc.setDrawColor(200, 162, 74);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(cardX + 6, cardY + 190, cardX + cardW - 6, cardY + 190);
  doc.setLineDashPattern([], 0);

  // QR Code block
  const qrDataUrl = await generateTicketQrDataUrl(ticket.qr_payload, 512);
  doc.addImage(qrDataUrl, "PNG", pageW / 2 - 22, cardY + 196, 44, 44);

  doc.setTextColor(11, 34, 64);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("Present this QR code at the reception check-in desk.", pageW / 2, cardY + 245, {
    align: "center",
  });

  // Footer note
  doc.setTextColor(120, 113, 102);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(
    "This QR code contains only an encrypted booking reference and remains valid until cancelled or checked in.",
    pageW / 2,
    cardY + cardH + 10,
    { align: "center" }
  );

  doc.save(`SSUP-2027-Ticket-${ticket.booking_reference}.pdf`);
}
