"use client";

import { Star } from "lucide-react";
import type { AppointmentDTO } from "@/types/app";

interface ReviewsPanelProps {
  appointments: AppointmentDTO[];
}

export function ReviewsPanel({ appointments }: ReviewsPanelProps) {
  const reviewed = appointments.filter((a) => a.review !== null);
  const average =
    reviewed.length > 0
      ? reviewed.reduce((acc, a) => acc + (a.review?.rating ?? 0), 0) /
        reviewed.length
      : null;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Reputação dos Atendimentos
          </p>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-4xl font-bold text-slate-900">
              {average !== null ? average.toFixed(1) : "—"}
            </span>
            <span className="text-sm text-slate-500">de 5,0 estrelas</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Baseado em {reviewed.length}{" "}
            {reviewed.length === 1
              ? "atendimento confirmado e avaliado"
              : "atendimentos confirmados e avaliados"}
            .
          </p>
        </div>

        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`w-7 h-7 ${
                average !== null && star <= Math.round(average)
                  ? "text-amber-400 fill-amber-400"
                  : "text-slate-200"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-800">
            Histórico de Avaliações
          </h3>
        </div>

        {reviewed.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Ainda não há avaliações registradas.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviewed.map((apt) => (
              <div key={apt.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {apt.location}
                    </p>
                    <p className="text-xs text-slate-500">
                      {apt.doctor.name} •{" "}
                      {new Intl.DateTimeFormat("pt-BR", {
                        dateStyle: "medium",
                      }).format(new Date(apt.startAt))}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{apt.review?.rating} / 5</span>
                  </div>
                </div>

                {apt.review?.comment ? (
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-100">
                    “{apt.review.comment}”
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    Confirmado sem observações adicionais.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
