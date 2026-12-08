import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  canTransitionStatus,
  type AppointmentStatus,
} from "@/lib/business-rules";
import { cancelAppointmentSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = cancelAppointmentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados inválidos." },
      { status: 400 }
    );
  }

  const target = await prisma.appointmentRequest.findUnique({ where: { id } });

  if (!target) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const isParticipant =
    target.doctorId === session.id || target.instrumentalistId === session.id;
  if (!isParticipant) {
    return NextResponse.json(
      { error: "Sem permissão para cancelar esta solicitação." },
      { status: 403 }
    );
  }

  if (
    !canTransitionStatus(
      target.status as AppointmentStatus,
      "CANCELLED",
      session.role
    )
  ) {
    return NextResponse.json(
      {
        error: `Não é possível cancelar uma solicitação com status "${target.status}".`,
      },
      { status: 400 }
    );
  }

  const reason = parsed.data.reason || null;
  const notifyUserId =
    session.id === target.doctorId ? target.instrumentalistId : target.doctorId;

  const updated = await prisma.$transaction(async (tx) => {
    const apt = await tx.appointmentRequest.update({
      where: { id: target.id },
      data: {
        status: "CANCELLED",
        cancellationReason: reason,
        cancelledById: session.id,
      },
      include: {
        doctor: { select: { id: true, name: true, phone: true } },
        instrumentalist: { select: { id: true, name: true } },
        review: true,
      },
    });

    const formattedDate = new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(target.startAt);

    await tx.notification.create({
      data: {
        userId: notifyUserId,
        appointmentId: target.id,
        type: "CANCELLED",
        message: `${session.name} cancelou o atendimento em ${target.location} (${formattedDate}).${reason ? ` Motivo: ${reason}` : ""}`,
      },
    });

    return apt;
  });

  return NextResponse.json({ appointment: updated });
}
