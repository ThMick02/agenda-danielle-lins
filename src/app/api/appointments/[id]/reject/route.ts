import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { canTransitionStatus } from "@/lib/business-rules";
import { rejectAppointmentSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (session.role !== "INSTRUMENTADORA") {
    return NextResponse.json(
      { error: "Apenas a instrumentadora pode recusar solicitações." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = rejectAppointmentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados inválidos." },
      { status: 400 }
    );
  }

  const target = await prisma.appointmentRequest.findUnique({ where: { id } });

  if (!target || target.instrumentalistId !== session.id) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  if (
    !canTransitionStatus(target.status as "PENDING", "REJECTED", session.role)
  ) {
    return NextResponse.json(
      {
        error: `Não é possível recusar uma solicitação com status "${target.status}".`,
      },
      { status: 400 }
    );
  }

  const reason = parsed.data.reason || null;

  const updated = await prisma.$transaction(async (tx) => {
    const apt = await tx.appointmentRequest.update({
      where: { id: target.id },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
        decidedAt: new Date(),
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
        userId: target.doctorId,
        appointmentId: target.id,
        type: "REJECTED",
        message: `${session.name} recusou a solicitação em ${target.location} (${formattedDate}).${reason ? ` Motivo: ${reason}` : ""}`,
      },
    });

    return apt;
  });

  return NextResponse.json({ appointment: updated });
}
