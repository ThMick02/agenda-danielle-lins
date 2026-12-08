import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { canTransitionStatus } from "@/lib/business-rules";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (session.role !== "INSTRUMENTADORA") {
    return NextResponse.json(
      { error: "Apenas a instrumentadora pode aceitar solicitações." },
      { status: 403 }
    );
  }

  const { id } = await context.params;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const target = await tx.appointmentRequest.findUnique({
        where: { id },
        include: { doctor: { select: { id: true, name: true } } },
      });

      if (!target || target.instrumentalistId !== session.id) {
        return { error: "Solicitação não encontrada.", status: 404 as const };
      }

      if (
        !canTransitionStatus(
          target.status as "PENDING",
          "ACCEPTED",
          session.role
        )
      ) {
        return {
          error: `Não é possível aceitar uma solicitação com status "${target.status}".`,
          status: 400 as const,
        };
      }

      // Checagem atômica de conflito de horários entre atendimentos aceitos
      const conflicting = await tx.appointmentRequest.findFirst({
        where: {
          instrumentalistId: session.id,
          status: "ACCEPTED",
          id: { not: target.id },
          startAt: { lt: target.endAt },
          endAt: { gt: target.startAt },
        },
        include: { doctor: { select: { name: true } } },
      });

      if (conflicting) {
        const conflictTime = new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(conflicting.startAt);
        return {
          error: `Conflito de horário: você já possui um atendimento aceito em ${conflicting.location} (${conflicting.doctor.name}) às ${conflictTime}.`,
          status: 409 as const,
        };
      }

      const updated = await tx.appointmentRequest.update({
        where: { id: target.id },
        data: {
          status: "ACCEPTED",
          decidedAt: new Date(),
        },
        include: {
          doctor: {
            select: { id: true, name: true, email: true, phone: true },
          },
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
          userId: target.doctorId,
          appointmentId: target.id,
          type: "ACCEPTED",
          message: `${session.name} aceitou sua solicitação em ${target.location} (${formattedDate}).`,
        },
      });

      return { appointment: updated, status: 200 as const };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({ appointment: result.appointment });
  } catch (error) {
    console.error("Erro ao aceitar solicitação:", error);
    return NextResponse.json(
      { error: "Não foi possível aceitar a solicitação." },
      { status: 500 }
    );
  }
}
