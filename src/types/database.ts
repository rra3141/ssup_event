export type SeatStatus = "available" | "reserved" | "blocked";
export type SeatSection = "Left" | "Right";
export type BookingStatus = "confirmed" | "cancelled";
export type AdminRole = "super_admin" | "admin" | "reception";

export interface EventSettings {
  id: number;
  event_name: string;
  event_name_ar: string;
  organization_name: string;
  organization_name_ar: string;
  event_date: string;
  event_time: string | null;
  registration_deadline: string | null;
  registration_open: boolean;
  venue_name: string;
  venue_name_ar: string;
  university_name: string;
  university_name_ar: string;
  contact_information: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  announcements: string | null;
  announcements_ar: string | null;
  event_description: string;
  event_description_ar: string;
  updated_at: string;
}

export interface Seat {
  id: string;
  seat_number: string;
  row_label: string;
  section: SeatSection;
  seat_index: number;
  position_x: number;
  position_y: number;
  status: SeatStatus;
  notes?: string | null;
}

export interface SeatingStats {
  total_capacity: number;
  available_seats: number;
  reserved_seats: number;
  blocked_seats: number;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  created_at: string;
}

export interface AttendeeRecord {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  university: string;
  nationality: string | null;
  created_at: string;
}

export interface ReservationWithDetails {
  id: string;
  booking_reference: string;
  booking_status: BookingStatus;
  checked_in: boolean;
  checked_in_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  attendee: AttendeeRecord;
  seat: Seat;
}

export interface PublicTicketDetails {
  booking_reference: string;
  booking_status: BookingStatus;
  checked_in: boolean;
  checked_in_at: string | null;
  created_at: string;
  qr_payload: string;
  attendee: {
    full_name: string;
    university: string;
    nationality: string | null;
  };
  seat: Pick<Seat, "id" | "seat_number" | "row_label" | "section" | "seat_index" | "position_x" | "position_y">;
  event: Pick<
    EventSettings,
    | "event_name"
    | "event_name_ar"
    | "organization_name"
    | "event_date"
    | "event_time"
    | "venue_name"
    | "university_name"
  >;
}

export interface CheckInResult {
  ok: boolean;
  status: "CHECKED_IN" | "ALREADY_CHECKED_IN" | "INVALID_QR" | "BOOKING_CANCELLED";
  booking_reference?: string;
  checked_in_at?: string;
  attendee?: {
    full_name: string;
    university: string;
    phone?: string;
  };
  seat?: Pick<Seat, "id" | "seat_number" | "row_label" | "section" | "seat_index" | "position_x" | "position_y">;
}
