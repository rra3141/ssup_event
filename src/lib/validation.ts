import { z } from "zod";

export const registrationSchema = z.object({
  seatId: z.string().uuid("Invalid seat selection."),
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name is too long."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number.")
    .max(30, "Phone number is too long.")
    .regex(/^[+0-9()\-\s]+$/, "Phone number contains invalid characters."),
  university: z
    .string()
    .trim()
    .min(2, "Please enter your university or institution.")
    .max(150, "University name is too long."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(150)
    .optional()
    .or(z.literal("")),
  nationality: z
    .string()
    .trim()
    .max(80)
    .optional()
    .or(z.literal("")),
  confirmAttendance: z.literal(true, {
    errorMap: () => ({
      message:
        "You must confirm your attendance to complete the reservation.",
    }),
  }),
});

export const eventSettingsUpdateSchema = z.object({
  event_name: z.string().trim().min(3).max(200).optional(),
  event_name_ar: z.string().trim().min(3).max(200).optional(),
  event_time: z.string().trim().max(100).nullable().optional(),
  registration_deadline: z.string().trim().max(100).nullable().optional(),
  registration_open: z.boolean().optional(),
  venue_name: z.string().trim().min(2).max(200).optional(),
  venue_name_ar: z.string().trim().min(2).max(200).optional(),
  university_name: z.string().trim().min(2).max(200).optional(),
  university_name_ar: z.string().trim().min(2).max(200).optional(),
  contact_information: z.string().trim().max(500).nullable().optional(),
  contact_email: z
    .string()
    .trim()
    .email("Invalid contact email")
    .nullable()
    .optional()
    .or(z.literal("")),
  contact_phone: z.string().trim().max(50).nullable().optional(),
  announcements: z.string().trim().max(1500).nullable().optional(),
  announcements_ar: z.string().trim().max(1500).nullable().optional(),
  event_description: z.string().trim().min(10).max(2500).optional(),
  event_description_ar: z.string().trim().min(10).max(2500).optional(),
});

export const seatStatusUpdateSchema = z.object({
  status: z.enum(["available", "blocked"]),
  notes: z.string().trim().max(200).nullable().optional(),
});

export const reassignSeatSchema = z.object({
  reservationId: z.string().uuid(),
  newSeatId: z.string().uuid(),
});

export const checkInQrSchema = z.object({
  qrPayload: z.string().trim().min(10).max(512),
});

export const manualCheckInSchema = z.object({
  reservationId: z.string().uuid(),
});

export const layoutConfigSchema = z.object({
  rows: z
    .array(
      z.object({
        rowLabel: z
          .string()
          .trim()
          .min(1)
          .max(3)
          .regex(/^[A-Z0-9]+$/i),
        leftSeats: z.number().int().min(0).max(20),
        rightSeats: z.number().int().min(0).max(20),
      })
    )
    .min(1)
    .max(20),
});
