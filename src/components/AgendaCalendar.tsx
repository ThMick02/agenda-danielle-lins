"use client";

import { useMemo, useState } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Star,
} from "lucide-react";
import type { CalendarEventDTO } from "@/types/app";
import type { UserRole } from "@/lib/business-rules";
import { formatCurrencyBRL } from "@/lib/business-rules";

export type CalendarViewMode = "day" | "week" | "month";

interface AgendaCalendarProps {
  events: CalendarEventDTO[];
  role: UserRole;
  onSelectEvent: (eventId: string) => void;
  onSelectSlot?: (dateStr: string, timeStr: string) => void;
}

const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 06:00 às 21:00

function toLocalDateStr(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function eventStyle(status: CalendarEventDTO["status"]): string {
  switch (status) {
    case "ACCEPTED":
      return "bg-teal-600 text-white border-teal-700 hover:bg-teal-700";
    case "PENDING":
      return "bg-amber-50 text-amber-900 border-amber-400 border-dashed hover:bg-amber-100";
    case "COMPLETED":
      return "bg-emerald-600 text-white border-emerald-700 hover:bg-emerald-700";
    case "OCCUPIED":
      return "bg-slate-200 text-slate-600 border-slate-300 cursor-default";
    default:
      return "bg-slate-100 text-slate-700 border-slate-300";
  }
}

export function AgendaCalendar({
  events,
  role,
  onSelectEvent,
  onSelectSlot,
}: AgendaCalendarProps) {
  const [view, setView] = useState<CalendarViewMode>("month");
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());

  const today = useMemo(() => new Date(), []);

  function navigate(direction: -1 | 1) {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      if (view === "day") next.setDate(next.getDate() + direction);
      else if (view === "week") next.setDate(next.getDate() + direction * 7);
      else next.setMonth(next.getMonth() + direction);
      return next;
    });
  }

  function goToday() {
    setCurrentDate(new Date());
  }

  const headerTitle = useMemo(() => {
    if (view === "day") {
      return new Intl.DateTimeFormat("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(currentDate);
    }
    if (view === "week") {
      const start = startOfWeek(currentDate);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const fmt = new Intl.DateTimeFormat("pt-BR", {
        day: "numeric",
        month: "short",
      });
      return `${fmt.format(start)} – ${fmt.format(end)} de ${end.getFullYear()}`;
    }
    return new Intl.DateTimeFormat("pt-BR", {
      month: "long",
      year: "numeric",
    }).format(currentDate);
  }, [view, currentDate]);

  const monthDays = useMemo(() => {
    const firstOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );
    const gridStart = startOfWeek(firstOfMonth);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [currentDate]);

  function getEventsForDay(day: Date): CalendarEventDTO[] {
    return events
      .filter((ev) => isSameDay(new Date(ev.startAt), day))
      .sort(
        (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
      );
  }

  function handleEventClick(ev: CalendarEventDTO, e: React.MouseEvent) {
    e.stopPropagation();
    if (ev.isMasked) return;
    onSelectEvent(ev.id);
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Barra superior da agenda */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Período anterior"
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
          >
            Hoje
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            aria-label="Próximo período"
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <h2 className="ml-2 text-base sm:text-lg font-semibold text-slate-900 capitalize">
            {headerTitle}
          </h2>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: "day", label: "Dia" },
                { id: "week", label: "Semana" },
                { id: "month", label: "Mês" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                  view === item.id
                    ? "bg-white text-teal-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {role === "MEDICA" && onSelectSlot && (
            <button
              type="button"
              onClick={() => onSelectSlot(toLocalDateStr(currentDate), "08:00")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Solicitar</span>
            </button>
          )}
        </div>
      </div>

      {/* Legenda */}
      <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-teal-600 inline-block" />
          Aceito
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-100 border border-dashed border-amber-500 inline-block" />
          Pendente
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-600 inline-block" />
          Realizado
        </span>
        {role === "MEDICA" && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-300 inline-block" />
            Horário Ocupado (outra médica)
          </span>
        )}
        {role === "MEDICA" && (
          <span className="ml-auto text-[11px] text-slate-400 hidden sm:inline">
            Clique em um dia ou horário livre para solicitar atendimento
          </span>
        )}
      </div>

      {/* MODO MÊS */}
      {view === "month" && (
        <div>
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70">
            {WEEKDAYS_SHORT.map((day) => (
              <div
                key={day}
                className="py-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wider"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-200">
            {monthDays.map((day) => {
              const inMonth = day.getMonth() === currentDate.getMonth();
              const isToday = isSameDay(day, today);
              const dayEvents = getEventsForDay(day);

              return (
                <div
                  key={day.toISOString()}
                  onClick={() => {
                    if (role === "MEDICA" && onSelectSlot) {
                      onSelectSlot(toLocalDateStr(day), "08:00");
                    } else {
                      setCurrentDate(day);
                      setView("day");
                    }
                  }}
                  className={`min-h-[104px] sm:min-h-[118px] p-1.5 sm:p-2 transition ${
                    inMonth ? "bg-white" : "bg-slate-50/70 text-slate-400"
                  } hover:bg-teal-50/30 cursor-pointer`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-semibold ${
                        isToday
                          ? "bg-teal-700 text-white"
                          : inMonth
                            ? "text-slate-700"
                            : "text-slate-400"
                      }`}
                    >
                      {day.getDate()}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] font-medium text-slate-400">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => handleEventClick(ev, e)}
                        className={`w-full text-left px-1.5 py-1 rounded border text-[11px] leading-tight truncate transition ${eventStyle(ev.status)} ${ev.isMasked ? "" : "cursor-pointer"}`}
                      >
                        <span className="font-semibold mr-1">
                          {formatTime(ev.startAt)}
                        </span>
                        <span>{ev.title}</span>
                      </button>
                    ))}
                    {dayEvents.length > 3 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentDate(day);
                          setView("day");
                        }}
                        className="w-full text-left px-1.5 text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
                      >
                        +{dayEvents.length - 3} mais
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODO SEMANA */}
      {view === "week" && (
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-slate-200 bg-slate-50/70">
              <div className="p-2 text-center text-[11px] font-semibold text-slate-400">
                Hora
              </div>
              {weekDays.map((day) => {
                const isToday = isSameDay(day, today);
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => {
                      setCurrentDate(day);
                      setView("day");
                    }}
                    className="p-2.5 text-center border-l border-slate-200 hover:bg-slate-100/70 cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-slate-500 uppercase">
                      {WEEKDAYS_SHORT[day.getDay()]}
                    </div>
                    <div
                      className={`mt-1 mx-auto w-7 h-7 flex items-center justify-center rounded-full text-sm font-bold ${
                        isToday
                          ? "bg-teal-700 text-white"
                          : "text-slate-800"
                      }`}
                    >
                      {day.getDate()}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-slate-100">
              {HOURS.map((hour) => {
                const timeStr = `${String(hour).padStart(2, "0")}:00`;
                return (
                  <div
                    key={hour}
                    className="grid grid-cols-[64px_repeat(7,1fr)] min-h-[56px]"
                  >
                    <div className="p-2 text-right pr-3 text-xs font-medium text-slate-400 bg-slate-50/40">
                      {timeStr}
                    </div>
                    {weekDays.map((day) => {
                      const slotEvents = getEventsForDay(day).filter((ev) => {
                        const startHour = new Date(ev.startAt).getHours();
                        return startHour === hour;
                      });

                      return (
                        <div
                          key={`${day.toISOString()}-${hour}`}
                          onClick={() => {
                            if (role === "MEDICA" && onSelectSlot) {
                              onSelectSlot(toLocalDateStr(day), timeStr);
                            }
                          }}
                          className={`p-1 border-l border-slate-200 space-y-1 transition ${
                            role === "MEDICA"
                              ? "hover:bg-teal-50/40 cursor-pointer"
                              : ""
                          }`}
                        >
                          {slotEvents.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => handleEventClick(ev, e)}
                              className={`w-full text-left px-2 py-1 rounded-md border text-[11px] leading-snug transition ${eventStyle(ev.status)} ${ev.isMasked ? "" : "cursor-pointer"}`}
                            >
                              <div className="font-semibold">
                                {formatTime(ev.startAt)}–{formatTime(ev.endAt)}
                              </div>
                              <div className="truncate">{ev.title}</div>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODO DIA */}
      {view === "day" && (
        <div className="divide-y divide-slate-100">
          {HOURS.map((hour) => {
            const timeStr = `${String(hour).padStart(2, "0")}:00`;
            const slotEvents = getEventsForDay(currentDate).filter(
              (ev) => new Date(ev.startAt).getHours() === hour
            );

            return (
              <div
                key={hour}
                onClick={() => {
                  if (role === "MEDICA" && onSelectSlot) {
                    onSelectSlot(toLocalDateStr(currentDate), timeStr);
                  }
                }}
                className={`flex min-h-[64px] transition ${
                  role === "MEDICA"
                    ? "hover:bg-teal-50/30 cursor-pointer"
                    : ""
                }`}
              >
                <div className="w-20 shrink-0 py-3 px-3 text-right text-xs font-semibold text-slate-400 border-r border-slate-200 bg-slate-50/50">
                  {timeStr}
                </div>
                <div className="flex-1 p-2 space-y-2">
                  {slotEvents.length === 0 ? (
                    <div className="h-full flex items-center text-xs text-slate-300 select-none">
                      {role === "MEDICA" ? "Disponível — clique para solicitar" : ""}
                    </div>
                  ) : (
                    slotEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => handleEventClick(ev, e)}
                        className={`w-full text-left p-3 rounded-xl border transition flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${eventStyle(ev.status)} ${ev.isMasked ? "" : "cursor-pointer"}`}
                      >
                        <div>
                          <div className="font-semibold text-sm flex items-center gap-2">
                            <CalendarIcon className="w-3.5 h-3.5 opacity-80" />
                            <span>{ev.title}</span>
                          </div>
                          <div className="mt-1 text-xs opacity-90 flex items-center gap-3">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {formatTime(ev.startAt)} às {formatTime(ev.endAt)} (
                              {ev.durationMinutes} min)
                            </span>
                            {ev.priceCents !== null && (
                              <span className="font-semibold">
                                {formatCurrencyBRL(ev.priceCents)}
                              </span>
                            )}
                          </div>
                        </div>

                        {ev.reviewRating !== null && (
                          <div className="inline-flex items-center gap-1 bg-white/20 px-2.5 py-1 rounded-full text-xs font-semibold self-start sm:self-center">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{ev.reviewRating}/5</span>
                          </div>
                        )}
                      </button>
                    ))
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
