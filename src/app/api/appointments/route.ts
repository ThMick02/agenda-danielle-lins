import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { createAppointmentSchema } from "@/lib/validators";
import {
  findConflictingIntervals,
  formatCurrencyBRL,
  parseCurrencyToCents,
} from "@/lib/business-rules";
import { preparePdfUpload } from "@/lib/pdf-storage";

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status");

  const where =
    session.role === "INSTRUMENTADORA"
      ? {
          instrumentalistId: session.id,
          ...(statusFilter && statusFilter !== "ALL"
            ? { status: statusFilter }
            : {}),
        }
      : {
          doctorId: session.id,
          ...(statusFilter && statusFilter !== "ALL"
            ? { status: statusFilter }
            : {}),
        };

  const appointments = await prisma.appointmentRequest.findMany({
    where,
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
    orderBy: [{ startAt: "desc" }],
  });

  // Se for instrumentadora, sinaliza quais pendentes conflitam com atendimentos já aceitos
  let acceptedList: { id: string; startAt: Date; endAt: Date; location: string }[] = [];
  if (session.role === "INSTRUMENTADORA") {
    acceptedList = await prisma.appointmentRequest.findMany({
      where: {
        instrumentalistId: session.id,
        status: "ACCEPTED",
      },
      select: { id: true, startAt: true, endAt: true, location: true },
    });
  }

  const enriched = appointments.map((apt) => {
    const conflicts =
      session.role === "INSTRUMENTADORA" && apt.status === "PENDING"
        ? findConflictingIntervals(
            { id: apt.id, startAt: apt.startAt, endAt: apt.endAt },
            acceptedList
          )
        : [];

    return {
      ...apt,
      hasConflict: conflicts.length > 0,
      conflictingLocations: conflicts.map((c) => c.location),
    };
  });

  return NextResponse.json({ appointments: enriched });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  if (session.role !== "MEDICA") {
    return NextResponse.json(
      { error: "Apenas médicas podem criar solicitações de atendimento." },
      { status: 403 }
    );
  }

  try {
    const formData = await request.formData();
    const location = String(formData.get("location") ?? "");
    const date = String(formData.get("date") ?? "");
    const time = String(formData.get("time") ?? "");
    const durationMinutes = formData.get("durationMinutes") ?? "120";
    const priceRaw = String(formData.get("price") ?? "");
    const priceCentsRaw = formData.get("priceCents");
    const pdfFile = formData.get("pdf");

    if (!(pdfFile instanceof File) || pdfFile.size === 0) {
      return NextResponse.json(
        {
          error:
            "O arquivo PDF exigido pelo hospital é obrigatório para criar a solicitação.",
        },
        { status: 400 }
      );
    }

    const priceCents =
      priceCentsRaw !== null && String(priceCentsRaw).trim() !== ""
        ? Number(priceCentsRaw)
        : parseCurrencyToCents(priceRaw);

    const parsed = createAppointmentSchema.safeParse({
      location,
      date,
      time,
      durationMinutes,
      priceCents,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Dados da solicitação inválidos.",
        },
        { status: 400 }
      );
    }

    const startAt = new Date(`${parsed.data.date}T${parsed.data.time}:00`);
    if (Number.isNaN(startAt.getTime())) {
      return NextResponse.json(
        { error: "Data ou horário inválido." },
        { status: 400 }
      );
    }

    const endAt = new Date(
      startAt.getTime() + parsed.data.durationMinutes * 60 * 1000
    );

    const instrumentalist = await prisma.user.findFirst({
      where: {
        role: "INSTRUMENTADORA",
        isActive: true,
        ...(parsed.data.instrumentalistId
          ? { id: parsed.data.instrumentalistId }
          : {}),
      },
      select: { id: true, name: true },
    });

    if (!instrumentalist) {
      return NextResponse.json(
        { error: "Nenhuma instrumentadora disponível encontrada no sistema." },
        { status: 404 }
      );
    }

    const preparedPdf = await preparePdfUpload(pdfFile);

    const formattedDate = new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(startAt);

    const appointment = await prisma.$transaction(async (tx) => {
      const created = await tx.appointmentRequest.create({
        data: {
          doctorId: session.id,
          instrumentalistId: instrumentalist.id,
          location: parsed.data.location,
          startAt,
          endAt,
          durationMinutes: parsed.data.durationMinutes,
          priceCents: parsed.data.priceCents,
          pdfStorageKey: preparedPdf.storageKey,
          pdfOriginalName: preparedPdf.originalName,
          pdfSizeBytes: preparedPdf.sizeBytes,
          status: "PENDING",
          pdfDocument: {
            create: {
              data: new Uint8Array(preparedPdf.data),
            },
          },
        },
        include: {
          doctor: { select: { id: true, name: true, phone: true } },
          instrumentalist: { select: { id: true, name: true } },
          review: true,
        },
      });

      await tx.notification.create({
        data: {
          userId: instrumentalist.id,
          appointmentId: created.id,
          type: "NEW_REQUEST",
          message: `Nova solicitação de ${session.name} em ${parsed.data.location} (${formattedDate}) — ${formatCurrencyBRL(parsed.data.priceCents)}.`,
        },
      });

      return created;
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível criar a solicitação.";
    const status = message.includes("PDF") || message.includes("arquivo") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
