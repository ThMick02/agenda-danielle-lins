"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  Clock,
  DollarSign,
  ExternalLink,
  FileText,
  Phone,
  Star,
  User,
  X,
  XCircle,
} from "lucide-react";
import type { AppointmentDTO } from "@/types/app";
import type { UserRole } from "@/lib/business-rules";
import { formatCurrencyBRL } from "@/lib/business-rules";
import { StatusBadge } from "./StatusBadge";

interface AppointmentDetailModalProps {
  appointment: AppointmentDTO;
  role: UserRole;
  onClose: () => void;
  onUpdated: () => void;
  onOpenReview: (apt: AppointmentDTO) => void;
}

export function AppointmentDetailModal({
  appointment,
  role,
  onClose,
  onUpdated,
  onOpenReview,
}: AppointmentDetailModalProps) {
  const [actionMode, setActionMode] = useState<"none" | "reject" | "cancel">(
    "none"
  );
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startDate = new Date(appointment.startAt);
  const endDate = new Date(appointment.endAt);
  const now = new Date();
  const canEvaluate =
    role === "MEDICA" &&
    appointment.status === "ACCEPTED" &&
    !appointment.review &&
    now.getTime() >= endDate.getTime();

  async function handleAccept() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/appointments/${appointment.id}/accept`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível aceitar.");
        return;
      }
      onUpdated();
      onClose();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRejectOrCancel(endpoint: "reject" | "cancel") {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/appointments/${appointment.id}/${endpoint}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: reason.trim() || undefined }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Operação não concluída.");
        return;
      }
      onUpdated();
      onClose();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <StatusBadge status={appointment.status} />
              <span className="text-xs text-slate-400">
                Criada em{" "}
                {new Intl.DateTimeFormat("pt-BR", {
                  dateStyle: "short",
                }).format(new Date(appointment.createdAt))}
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-700 shrink-0" />
              <span>{appointment.location}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          {appointment.hasConflict && appointment.status === "PENDING" && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 flex items-start gap-2.5 text-sm text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Conflito de horário detectado</p>
                <p className="text-xs mt-0.5">
                  Este horário sobrepõe um atendimento já aceito (
                  {appointment.conflictingLocations?.join(", ")}). O sistema não
                  permitirá o aceite simultâneo.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Data e Horário
              </div>
              <div className="font-semibold text-slate-900 mt-1">
                {new Intl.DateTimeFormat("pt-BR", {
                  dateStyle: "medium",
                }).format(startDate)}
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5" />
                {new Intl.DateTimeFormat("pt-BR", {
                  timeStyle: "short",
                }).format(startDate)}{" "}
                às{" "}
                {new Intl.DateTimeFormat("pt-BR", {
                  timeStyle: "short",
                }).format(endDate)}{" "}
                ({appointment.durationMinutes} min)
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" />
                Valor do Serviço
              </div>
              <div className="text-lg font-bold text-teal-800 mt-1">
                {formatCurrencyBRL(appointment.priceCents)}
              </div>
              <div className="text-[11px] text-slate-500">
                Acerto direto fora da plataforma
              </div>
            </div>
          </div>

          {/* Informações das partes */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                {role === "INSTRUMENTADORA" ? "Médica solicitante" : "Instrumentadora"}
              </span>
              <span className="font-semibold text-slate-800">
                {role === "INSTRUMENTADORA"
                  ? appointment.doctor.name
                  : appointment.instrumentalist.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" />
                Telefone
              </span>
              <span className="text-slate-700">
                {role === "INSTRUMENTADORA"
                  ? appointment.doctor.phone
                  : appointment.instrumentalist.phone || "—"}
              </span>
            </div>
          </div>

          {/* Documento PDF hospitalar */}
          <div className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">
                  {appointment.pdfOriginalName}
                </p>
                <p className="text-xs text-slate-500">
                  Documento PDF hospitalar •{" "}
                  {(appointment.pdfSizeBytes / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <a
              href={`/api/appointments/${appointment.id}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold shrink-0 transition"
            >
              <span>Abrir PDF</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Motivos de recusa / cancelamento */}
          {appointment.rejectionReason && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                Motivo da recusa
              </p>
              <p className="mt-1">{appointment.rejectionReason}</p>
            </div>
          )}

          {appointment.cancellationReason && (
            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Motivo do cancelamento
              </p>
              <p className="mt-1">{appointment.cancellationReason}</p>
            </div>
          )}

          {/* Avaliação registrada */}
          {appointment.review && (
            <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  Avaliação Pós-Cirurgia
                </span>
                <div className="flex items-center gap-1 text-amber-500 font-bold text-sm">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{appointment.review.rating} / 5</span>
                </div>
              </div>
              {appointment.review.comment ? (
                <p className="mt-2 text-sm text-emerald-950">
                  “{appointment.review.comment}”
                </p>
              ) : (
                <p className="mt-1 text-xs text-emerald-700 italic">
                  Sem observações adicionais.
                </p>
              )}
              <p className="mt-2 text-[11px] text-emerald-700">
                Confirmado em{" "}
                {new Intl.DateTimeFormat("pt-BR", {
                  dateStyle: "short",
                  timeStyle: "short",
                }).format(new Date(appointment.review.confirmedAt))}
              </p>
            </div>
          )}

          {/* Formulário inline de motivo para recusa ou cancelamento */}
          {actionMode !== "none" && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <label className="block text-xs font-semibold text-slate-700">
                {actionMode === "reject"
                  ? "Motivo da recusa (opcional)"
                  : "Motivo do cancelamento (opcional)"}
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Informe uma breve justificativa..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionMode("none");
                    setReason("");
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleRejectOrCancel(actionMode)}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  {loading
                    ? "Processando..."
                    : actionMode === "reject"
                      ? "Confirmar Recusa"
                      : "Confirmar Cancelamento"}
                </button>
              </div>
            </div>
          )}

          {/* Barra de ações */}
          {actionMode === "none" && (
            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              {role === "INSTRUMENTADORA" && appointment.status === "PENDING" && (
                <>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setActionMode("reject")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-sm font-medium cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    Recusar
                  </button>
                  <button
                    type="button"
                    disabled={loading || appointment.hasConflict}
                    onClick={handleAccept}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-medium cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {loading ? "Aceitando..." : "Aceitar Solicitação"}
                  </button>
                </>
              )}

              {canEvaluate && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReview(appointment);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer"
                >
                  <Star className="w-4 h-4" />
                  Confirmar e Avaliar
                </button>
              )}

              {(appointment.status === "PENDING" ||
                appointment.status === "ACCEPTED") &&
                !(role === "INSTRUMENTADORA" && appointment.status === "PENDING") && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setActionMode("cancel")}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 text-sm font-medium cursor-pointer"
                  >
                    Cancelar Atendimento
                  </button>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
