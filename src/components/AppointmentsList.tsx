"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  Star,
  User,
} from "lucide-react";
import type { AppointmentDTO } from "@/types/app";
import type { UserRole } from "@/lib/business-rules";
import { formatCurrencyBRL } from "@/lib/business-rules";
import { StatusBadge } from "./StatusBadge";

interface AppointmentsListProps {
  appointments: AppointmentDTO[];
  role: UserRole;
  onSelectAppointment: (apt: AppointmentDTO) => void;
  onOpenReview: (apt: AppointmentDTO) => void;
}

type FilterKey =
  | "ALL"
  | "PENDING"
  | "ACCEPTED"
  | "NEEDS_REVIEW"
  | "COMPLETED"
  | "REJECTED";

export function AppointmentsList({
  appointments,
  role,
  onSelectAppointment,
  onOpenReview,
}: AppointmentsListProps) {
  const [filter, setFilter] = useState<FilterKey>(
    role === "INSTRUMENTADORA" ? "PENDING" : "ALL"
  );

  const nowMs = Date.now();

  const needsReviewCount = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.status === "ACCEPTED" &&
          !a.review &&
          new Date(a.endAt).getTime() <= nowMs
      ).length,
    [appointments, nowMs]
  );

  const pendingCount = useMemo(
    () => appointments.filter((a) => a.status === "PENDING").length,
    [appointments]
  );

  const filtered = useMemo(() => {
    return appointments.filter((apt) => {
      if (filter === "ALL") return true;
      if (filter === "NEEDS_REVIEW") {
        return (
          apt.status === "ACCEPTED" &&
          !apt.review &&
          new Date(apt.endAt).getTime() <= nowMs
        );
      }
      return apt.status === filter;
    });
  }, [appointments, filter, nowMs]);

  const tabs: { id: FilterKey; label: string; count?: number }[] = [
    { id: "ALL", label: "Todas", count: appointments.length },
    { id: "PENDING", label: "Pendentes", count: pendingCount },
    { id: "ACCEPTED", label: "Aceitas" },
    ...(role === "MEDICA"
      ? [
          {
            id: "NEEDS_REVIEW" as const,
            label: "Aguardando Avaliação",
            count: needsReviewCount,
          },
        ]
      : []),
    { id: "COMPLETED", label: "Realizadas" },
    { id: "REJECTED", label: "Recusadas" },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              filter === tab.id
                ? "bg-teal-700 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && tab.count > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  filter === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-white text-slate-700"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">
          Nenhuma solicitação encontrada para este filtro.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((apt) => {
            const start = new Date(apt.startAt);
            const end = new Date(apt.endAt);
            const canReview =
              role === "MEDICA" &&
              apt.status === "ACCEPTED" &&
              !apt.review &&
              end.getTime() <= nowMs;

            return (
              <div
                key={apt.id}
                onClick={() => onSelectAppointment(apt)}
                className="p-4 sm:p-5 hover:bg-slate-50/80 transition cursor-pointer flex flex-col md:flex-row md:items-center md:justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={apt.status} />
                    {apt.hasConflict && apt.status === "PENDING" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-medium">
                        <AlertTriangle className="w-3 h-3" />
                        Conflito de horário
                      </span>
                    )}
                    {apt.review && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {apt.review.rating}/5
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-teal-700 shrink-0" />
                    <span className="truncate">{apt.location}</span>
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Intl.DateTimeFormat("pt-BR", {
                        dateStyle: "medium",
                      }).format(start)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {new Intl.DateTimeFormat("pt-BR", {
                        timeStyle: "short",
                      }).format(start)}{" "}
                      –{" "}
                      {new Intl.DateTimeFormat("pt-BR", {
                        timeStyle: "short",
                      }).format(end)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {role === "INSTRUMENTADORA"
                        ? apt.doctor.name
                        : apt.instrumentalist.name}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span className="text-sm font-bold text-teal-800 mr-1">
                    {formatCurrencyBRL(apt.priceCents)}
                  </span>

                  <a
                    href={`/api/appointments/${apt.id}/pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700"
                  >
                    <FileText className="w-3.5 h-3.5 text-rose-600" />
                    PDF
                    <ExternalLink className="w-3 h-3 opacity-60" />
                  </a>

                  {canReview && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenReview(apt);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" />
                      Confirmar e Avaliar
                    </button>
                  )}

                  {role === "INSTRUMENTADORA" && apt.status === "PENDING" && (
                    <span className="text-xs font-semibold text-teal-700">
                      Analisar →
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
