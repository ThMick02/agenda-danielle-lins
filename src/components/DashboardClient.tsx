"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarCheck2,
  CalendarDays,
  CheckCheck,
  ClipboardList,
  LogOut,
  Plus,
  RefreshCw,
  Star,
} from "lucide-react";
import type {
  AppointmentDTO,
  CalendarEventDTO,
  NotificationDTO,
  UserDTO,
} from "@/types/app";
import { AgendaCalendar } from "./AgendaCalendar";
import { AppointmentsList } from "./AppointmentsList";
import { NewAppointmentModal } from "./NewAppointmentModal";
import { AppointmentDetailModal } from "./AppointmentDetailModal";
import { ReviewModal } from "./ReviewModal";
import { ReviewsPanel } from "./ReviewsPanel";

type ActiveTab = "agenda" | "appointments" | "reviews";

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function DashboardClient({ user }: { user: UserDTO }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ActiveTab>("agenda");
  const [events, setEvents] = useState<CalendarEventDTO[]>([]);
  const [appointments, setAppointments] = useState<AppointmentDTO[]>([]);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modais
  const [newModalSlot, setNewModalSlot] = useState<{
    date: string;
    time: string;
  } | null>(null);
  const [selectedAppointment, setSelectedAppointment] =
    useState<AppointmentDTO | null>(null);
  const [reviewAppointment, setReviewAppointment] =
    useState<AppointmentDTO | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [calRes, aptRes, notifRes] = await Promise.all([
        fetch("/api/calendar", { cache: "no-store" }),
        fetch("/api/appointments", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);

      if (calRes.status === 401) {
        router.push("/login");
        return;
      }

      if (calRes.ok) {
        const data = await calRes.json();
        setEvents(data.events ?? []);
      }
      if (aptRes.ok) {
        const data = await aptRes.json();
        setAppointments(data.appointments ?? []);
      }
      if (notifRes.ok) {
        const data = await notifRes.json();
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleMarkAllRead() {
    await fetch("/api/notifications/all/read", { method: "PATCH" });
    setUnreadCount(0);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
    );
  }

  async function handleSelectEventFromCalendar(eventId: string) {
    const local = appointments.find((a) => a.id === eventId);
    if (local) {
      setSelectedAppointment(local);
      return;
    }
    const res = await fetch(`/api/appointments/${eventId}`);
    if (res.ok) {
      const data = await res.json();
      setSelectedAppointment(data.appointment);
    }
  }

  const stats = useMemo(() => {
    const now = Date.now();
    const pending = appointments.filter((a) => a.status === "PENDING").length;
    const accepted = appointments.filter((a) => a.status === "ACCEPTED").length;
    const completed = appointments.filter(
      (a) => a.status === "COMPLETED"
    ).length;
    const awaitingReview = appointments.filter(
      (a) =>
        a.status === "ACCEPTED" &&
        !a.review &&
        new Date(a.endAt).getTime() <= now
    ).length;
    const reviewed = appointments.filter((a) => a.review);
    const avgRating =
      reviewed.length > 0
        ? (
            reviewed.reduce((acc, a) => acc + (a.review?.rating ?? 0), 0) /
            reviewed.length
          ).toFixed(1)
        : "—";

    return { pending, accepted, completed, awaitingReview, avgRating };
  }, [appointments]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                Agenda Danielle Lins
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {user.role === "INSTRUMENTADORA"
                  ? "Painel da Instrumentadora"
                  : "Portal da Médica"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {user.role === "MEDICA" && (
              <button
                type="button"
                onClick={() =>
                  setNewModalSlot({ date: todayStr(), time: "08:00" })
                }
                className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-medium transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Nova Solicitação</span>
                <span className="sm:hidden">Solicitar</span>
              </button>
            )}

            <button
              type="button"
              onClick={loadAll}
              title="Atualizar dados"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>

            {/* Notificações */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notificações"
                className="relative p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Notificações
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Marcar todas como lidas
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        Nenhuma notificação por enquanto.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs ${
                            n.readAt ? "bg-white text-slate-600" : "bg-teal-50/50 text-slate-900"
                          }`}
                        >
                          <p className="leading-relaxed">{n.message}</p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {new Intl.DateTimeFormat("pt-BR", {
                              dateStyle: "short",
                              timeStyle: "short",
                            }).format(new Date(n.createdAt))}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden md:block text-right pl-2 border-l border-slate-200">
              <p className="text-xs font-semibold text-slate-800">
                {user.name}
              </p>
              <p className="text-[11px] text-slate-500">{user.email}</p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Sair"
              className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Cards de resumo */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Pendentes</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">
              {stats.pending}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Aceitas</p>
            <p className="mt-1 text-2xl font-bold text-teal-700">
              {stats.accepted}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              {user.role === "MEDICA" ? "Aguardando Avaliação" : "Realizadas"}
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {user.role === "MEDICA" ? stats.awaitingReview : stats.completed}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Nota Média</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 flex items-center gap-1.5">
              <span>{stats.avgRating}</span>
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
            </p>
          </div>
        </div>

        {/* Alerta de ação rápida */}
        {user.role === "INSTRUMENTADORA" && stats.pending > 0 && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-sm text-amber-950">
              Você possui{" "}
              <strong>
                {stats.pending}{" "}
                {stats.pending === 1
                  ? "solicitação pendente"
                  : "solicitações pendentes"}
              </strong>{" "}
              aguardando aceite ou recusa.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("appointments")}
              className="text-xs font-semibold text-amber-900 underline self-start sm:self-center cursor-pointer"
            >
              Ver pendentes →
            </button>
          </div>
        )}

        {user.role === "MEDICA" && stats.awaitingReview > 0 && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-sm text-emerald-950">
              Você tem{" "}
              <strong>
                {stats.awaitingReview}{" "}
                {stats.awaitingReview === 1
                  ? "cirurgia realizada"
                  : "cirurgias realizadas"}
              </strong>{" "}
              disponível para confirmação e avaliação.
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("appointments")}
              className="text-xs font-semibold text-emerald-900 underline self-start sm:self-center cursor-pointer"
            >
              Confirmar e avaliar →
            </button>
          </div>
        )}

        {/* Navegação por abas */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
          <button
            type="button"
            onClick={() => setActiveTab("agenda")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "agenda"
                ? "border-teal-700 text-teal-800 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            Agenda
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("appointments")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "appointments"
                ? "border-teal-700 text-teal-800 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>
              {user.role === "INSTRUMENTADORA"
                ? "Solicitações"
                : "Minhas Solicitações"}
            </span>
            {stats.pending > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-amber-100 text-amber-800 font-bold">
                {stats.pending}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-semibold border-b-2 transition cursor-pointer ${
              activeTab === "reviews"
                ? "border-teal-700 text-teal-800 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Star className="w-4 h-4" />
            Avaliações
          </button>
        </div>

        {/* Conteúdo da aba ativa */}
        {activeTab === "agenda" && (
          <AgendaCalendar
            events={events}
            role={user.role}
            onSelectEvent={handleSelectEventFromCalendar}
            onSelectSlot={
              user.role === "MEDICA"
                ? (date, time) => setNewModalSlot({ date, time })
                : undefined
            }
          />
        )}

        {activeTab === "appointments" && (
          <AppointmentsList
            appointments={appointments}
            role={user.role}
            onSelectAppointment={(apt) => setSelectedAppointment(apt)}
            onOpenReview={(apt) => setReviewAppointment(apt)}
          />
        )}

        {activeTab === "reviews" && (
          <ReviewsPanel appointments={appointments} />
        )}
      </main>

      {/* Modais */}
      {newModalSlot && (
        <NewAppointmentModal
          initialDate={newModalSlot.date}
          initialTime={newModalSlot.time}
          onClose={() => setNewModalSlot(null)}
          onCreated={loadAll}
        />
      )}

      {selectedAppointment && (
        <AppointmentDetailModal
          appointment={selectedAppointment}
          role={user.role}
          onClose={() => setSelectedAppointment(null)}
          onUpdated={loadAll}
          onOpenReview={(apt) => setReviewAppointment(apt)}
        />
      )}

      {reviewAppointment && (
        <ReviewModal
          appointment={reviewAppointment}
          onClose={() => setReviewAppointment(null)}
          onSubmitted={loadAll}
        />
      )}
    </div>
  );
}
