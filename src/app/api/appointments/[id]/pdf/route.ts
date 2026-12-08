import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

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
    select: {
      id: true,
      doctorId: true,
      instrumentalistId: true,
      pdfOriginalName: true,
      pdfDocument: {
        select: { data: true },
      },
    },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  // Controle de acesso rigoroso (LGPD): apenas a médica dona ou a instrumentadora
  if (
    appointment.doctorId !== session.id &&
    appointment.instrumentalistId !== session.id
  ) {
    return NextResponse.json(
      { error: "Sem permissão para acessar este documento PDF." },
      { status: 403 }
    );
  }

  if (!appointment.pdfDocument?.data) {
    return NextResponse.json(
      { error: "Arquivo PDF não encontrado no servidor." },
      { status: 404 }
    );
  }

  return new NextResponse(new Uint8Array(appointment.pdfDocument.data), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${appointment.pdfOriginalName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
