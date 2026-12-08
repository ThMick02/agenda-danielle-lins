import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { validateReviewEligibility } from "@/lib/business-rules";
import { reviewAppointmentSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (session.role !== "MEDICA") {
    return NextResponse.json(
      { error: "Apenas a médica solicitante pode confirmar e avaliar." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const parsed = reviewAppointmentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados de avaliação inválidos." },
      { status: 400 }
    );
  }

  const appointment = await prisma.appointmentRequest.findUnique({
    where: { id },
    include: { review: true },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const eligibility = validateReviewEligibility({
    status: appointment.status,
    endAt: appointment.endAt,
    doctorId: appointment.doctorId,
    actorId: session.id,
    hasExistingReview: Boolean(appointment.review),
  });

  if (!eligibility.ok) {
    return NextResponse.json(
      { error: eligibility.error },
      { status: eligibility.httpStatus ?? 400 }
    );
  }

  const { rating, comment } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          appointmentId: appointment.id,
          doctorId: session.id,
          rating,
          comment: comment || null,
        },
      });

      const updated = await tx.appointmentRequest.update({
        where: { id: appointment.id },
        data: { status: "COMPLETED" },
        include: {
          doctor: { select: { id: true, name: true, phone: true } },
          instrumentalist: { select: { id: true, name: true } },
          review: true,
        },
      });

      await tx.notification.create({
        data: {
          userId: appointment.instrumentalistId,
          appointmentId: appointment.id,
          type: "REVIEW_RECEIVED",
          message: `${session.name} confirmou a realização em ${appointment.location} e avaliou com ${rating}/5 estrelas.`,
        },
      });

      return { appointment: updated, review };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Erro ao registrar avaliação:", error);
    return NextResponse.json(
      { error: "Não foi possível salvar a confirmação e avaliação." },
      { status: 500 }
    );
  }
}
