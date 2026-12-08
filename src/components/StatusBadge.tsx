"use client";

import type { AppointmentStatus } from "@/lib/business-rules";
import { STATUS_LABELS } from "@/lib/business-rules";

const STYLES: Record<AppointmentStatus | "OCCUPIED", string> = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-300",
  ACCEPTED: "bg-teal-50 text-teal-800 border-teal-300",
  REJECTED: "bg-rose-50 text-rose-800 border-rose-200",
  COMPLETED: "bg-emerald-50 text-emerald-800 border-emerald-300",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-300",
  OCCUPIED: "bg-slate-200 text-slate-700 border-slate-300",
};

export function StatusBadge({
  status,
}: {
  status: AppointmentStatus | "OCCUPIED";
}) {
  const label =
    status === "OCCUPIED" ? "Ocupado" : STATUS_LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${STYLES[status]}`}
    >
      {label}
    </span>
  );
}
