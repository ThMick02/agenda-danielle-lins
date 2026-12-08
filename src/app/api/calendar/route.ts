import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

/**
 * GET /api/calendar?start=ISO&end=ISO
 *
 * Regras de visibilidade:
 * - INSTRUMENTADORA: vê todos os atendimentos ACCEPTED, PENDING e COMPLETED (com detalhes).
 * - MEDICA: vê suas próprias solicitações (ACCEPTED, PENDING, COMPLETED) com detalhes,
 *   e vê atendimentos ACCEPTED/COMPLETED de outras médicas apenas como "Horário Ocupado"
 *   para proteger a privacidade (sem nome da outra médica, local, valor ou PDF).
 */
export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");

  const startDate = startParam ? new Date(startParam) : undefined;
  const endDate = endParam ? new Date(endParam) : undefined;

  const dateFilter =
    startDate &&
    endDate &&
    !Number.isNaN(startDate.getTime()) &&
    !Number.isNaN(endDate.getTime())
      ? {
          startAt: { lt: endDate },
          endAt: { gt: startDate },
        }
      : {};

  if (session.role === "INSTRUMENTADORA") {
    const appointments = await prisma.appointmentRequest.findMany({
      where: {
        instrumentalistId: session.id,
        status: { in: ["PENDING", "ACCEPTED", "COMPLETED"] },
        ...dateFilter,
      },
      include: {
        doctor: {
          select: { id: true, name: true, phone: true, specialty: true },
        },
        review: true,
      },
      orderBy: { startAt: "asc" },
    });

    const events = appointments.map((apt) => ({
      id: apt.id,
      title: `${apt.location} — ${apt.doctor.name}`,
      location: apt.location,
      startAt: apt.startAt.toISOString(),
      endAt: apt.endAt.toISOString(),
      durationMinutes: apt.durationMinutes,
      priceCents: apt.priceCents,
      status: apt.status,
      isOwn: true,
      isMasked: false,
      doctorName: apt.doctor.name,
      doctorPhone: apt.doctor.phone,
      reviewRating: apt.review?.rating ?? null,
    }));

    return NextResponse.json({ events });
  }

  // Perfil MEDICA: busca a instrumentadora padrão (Danielle)
  const instrumentalist = await prisma.user.findFirst({
    where: { role: "INSTRUMENTADORA", isActive: true },
    select: { id: true, name: true },
  });

  if (!instrumentalist) {
    return NextResponse.json({ events: [] });
  }

  const appointments = await prisma.appointmentRequest.findMany({
    where: {
      instrumentalistId: instrumentalist.id,
      OR: [
        {
          doctorId: session.id,
          status: { in: ["PENDING", "ACCEPTED", "COMPLETED"] },
        },
        {
          doctorId: { not: session.id },
          status: { in: ["ACCEPTED", "COMPLETED"] },
        },
      ],
      ...dateFilter,
    },
    include: {
      review: true,
    },
    orderBy: { startAt: "asc" },
  });

  const events = appointments.map((apt) => {
    const isOwn = apt.doctorId === session.id;
    if (!isOwn) {
      return {
        id: `busy-${apt.id}`,
        title: "Horário Ocupado",
        location: null,
        startAt: apt.startAt.toISOString(),
        endAt: apt.endAt.toISOString(),
        durationMinutes: apt.durationMinutes,
        priceCents: null,
        status: "OCCUPIED",
        isOwn: false,
        isMasked: true,
        doctorName: null,
        doctorPhone: null,
        reviewRating: null,
      };
    }

    return {
      id: apt.id,
      title: apt.location,
      location: apt.location,
      startAt: apt.startAt.toISOString(),
      endAt: apt.endAt.toISOString(),
      durationMinutes: apt.durationMinutes,
      priceCents: apt.priceCents,
      status: apt.status,
      isOwn: true,
      isMasked: false,
      doctorName: session.name,
      doctorPhone: session.phone,
      reviewRating: apt.review?.rating ?? null,
    };
  });

  return NextResponse.json({ events, instrumentalist });
}
