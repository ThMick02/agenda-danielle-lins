import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { findConflictingIntervals } from "@/lib/business-rules";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;

  const appointment = await prisma.appointmentRequest.findUnique({
    where: { id },
    include: {
      doctor: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          specialty: true,
        },
      },
      instrumentalist: {
        select: { id: true, name: true, email: true, phone: true },
      },
      review: true,
    },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  if (
    appointment.doctorId !== session.id &&
    appointment.instrumentalistId !== session.id
  ) {
    return NextResponse.json(
      { error: "Você não tem permissão para visualizar esta solicitação." },
      { status: 403 }
    );
  }

  let hasConflict = false;
  let conflictingLocations: string[] = [];

  if (
    session.role === "INSTRUMENTADORA" &&
    appointment.status === "PENDING"
  ) {
    const accepted = await prisma.appointmentRequest.findMany({
      where: {
        instrumentalistId: session.id,
        status: "ACCEPTED",
        id: { not: appointment.id },
      },
      select: { id: true, startAt: true, endAt: true, location: true },
    });
    const conflicts = findConflictingIntervals(
      {
        id: appointment.id,
        startAt: appointment.startAt,
        endAt: appointment.endAt,
      },
      accepted
    );
    hasConflict = conflicts.length > 0;
    conflictingLocations = conflicts.map((c) => c.location);
  }

  return NextResponse.json({
    appointment: {
      ...appointment,
      hasConflict,
      conflictingLocations,
    },
  });
}
