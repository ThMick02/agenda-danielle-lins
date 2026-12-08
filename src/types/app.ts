import type { AppointmentStatus, UserRole } from "@/lib/business-rules";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  specialty: string | null;
}

export interface ReviewDTO {
  id: string;
  appointmentId: string;
  doctorId: string;
  rating: number;
  comment: string | null;
  confirmedAt: string;
}

export interface AppointmentDTO {
  id: string;
  doctorId: string;
  instrumentalistId: string;
  location: string;
  startAt: string;
  endAt: string;
  durationMinutes: number;
  priceCents: number;
  pdfStorageKey: string;
  pdfOriginalName: string;
  pdfSizeBytes: number;
  status: AppointmentStatus;
  rejectionReason: string | null;
  cancellationReason: string | null;
  cancelledById: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  doctor: {
    id: string;
    name: string;
    email?: string;
    phone: string;
    specialty?: string | null;
  };
  instrumentalist: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
  };
  review: ReviewDTO | null;
  hasConflict?: boolean;
  conflictingLocations?: string[];
}

export interface CalendarEventDTO {
  id: string;
  title: string;
  location: string | null;
  startAt: string;
  endAt: string;
  durationMinutes: number;
  priceCents: number | null;
  status: AppointmentStatus | "OCCUPIED";
  isOwn: boolean;
  isMasked: boolean;
  doctorName: string | null;
  doctorPhone: string | null;
  reviewRating: number | null;
}

export interface NotificationDTO {
  id: string;
  userId: string;
  appointmentId: string | null;
  type: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}
