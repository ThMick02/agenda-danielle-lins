import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { buildSamplePdfBuffer } from "../src/lib/pdf-storage";

const prisma = new PrismaClient();

function relativeDate(daysOffset: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  console.log("Iniciando seed do banco de dados...");

  const passwordHash = await bcrypt.hash("123456", 10);

  const danielle = await prisma.user.upsert({
    where: { email: "danielle@instrumentacao.com" },
    update: {},
    create: {
      name: "Danielle Lins",
      email: "danielle@instrumentacao.com",
      passwordHash,
      phone: "(11) 98888-1000",
      role: "INSTRUMENTADORA",
      specialty: "Instrumentação Cirúrgica Geral e Especialidades",
    },
  });

  const draCamila = await prisma.user.upsert({
    where: { email: "camila@medica.com" },
    update: {},
    create: {
      name: "Dra. Camila Rocha",
      email: "camila@medica.com",
      passwordHash,
      phone: "(11) 99123-4567",
      role: "MEDICA",
      specialty: "Cirurgia Geral",
    },
  });

  const draFernanda = await prisma.user.upsert({
    where: { email: "fernanda@medica.com" },
    update: {},
    create: {
      name: "Dra. Fernanda Alves",
      email: "fernanda@medica.com",
      passwordHash,
      phone: "(11) 99765-4321",
      role: "MEDICA",
      specialty: "Ortopedia e Traumatologia",
    },
  });

  const existingCount = await prisma.appointmentRequest.count();
  if (existingCount > 0) {
    console.log(
      `Banco já possui ${existingCount} solicitações. Pulando criação de massa demo.`
    );
    return;
  }

  const pdf1 = buildSamplePdfBuffer("Registro Hospitalar de Instrumentadora", [
    "Hospital: Hospital Albert Einstein - Bloco A",
    "Medica Responsavel: Dra. Camila Rocha",
    "Instrumentadora: Danielle Lins",
    "Documento valido para acesso ao Centro Cirurgico.",
  ]);

  const pdf2 = buildSamplePdfBuffer("Autorizacao de Centro Cirurgico", [
    "Hospital: Hospital Sirio-Libanes",
    "Medica Responsavel: Dra. Camila Rocha",
    "Instrumentadora: Danielle Lins",
  ]);

  const pdf3 = buildSamplePdfBuffer("Credenciamento Temporario", [
    "Hospital: Hospital Sao Luiz - Itaim",
    "Medica Responsavel: Dra. Fernanda Alves",
    "Instrumentadora: Danielle Lins",
  ]);

  const pdf4 = buildSamplePdfBuffer("Solicitacao de Registro de Equipe", [
    "Hospital: Hospital Oswaldo Cruz",
    "Medica Responsavel: Dra. Camila Rocha",
    "Instrumentadora: Danielle Lins",
  ]);

  const pdf5 = buildSamplePdfBuffer("Registro de Instrumentadora - Sala 4", [
    "Hospital: Clinica Santa Catarina",
    "Medica Responsavel: Dra. Camila Rocha",
    "Instrumentadora: Danielle Lins",
  ]);

  // 1. Passada, REALIZADA e avaliada (5 estrelas)
  const pastCompletedStart = relativeDate(-5, 9, 0);
  const pastCompletedEnd = new Date(pastCompletedStart.getTime() + 120 * 60000);
  const completedApt = await prisma.appointmentRequest.create({
    data: {
      doctorId: draCamila.id,
      instrumentalistId: danielle.id,
      location: "Hospital Albert Einstein — Bloco A",
      startAt: pastCompletedStart,
      endAt: pastCompletedEnd,
      durationMinutes: 120,
      priceCents: 55000,
      pdfStorageKey: "db:seed-realizada.pdf",
      pdfOriginalName: "registro-einstein-camila.pdf",
      pdfSizeBytes: pdf1.byteLength,
      status: "COMPLETED",
      decidedAt: relativeDate(-7, 14, 0),
      pdfDocument: { create: { data: new Uint8Array(pdf1) } },
    },
  });

  await prisma.review.create({
    data: {
      appointmentId: completedApt.id,
      doctorId: draCamila.id,
      rating: 5,
      comment:
        "Excelente pontualidade, organização impecável da mesa cirúrgica e ótima sintonia com a equipe.",
      confirmedAt: relativeDate(-5, 13, 30),
    },
  });

  // 2. Passada, ACEITA (pronta para Dra. Camila confirmar e avaliar)
  const pastAcceptedStart = relativeDate(-1, 10, 0);
  const pastAcceptedEnd = new Date(pastAcceptedStart.getTime() + 120 * 60000);
  await prisma.appointmentRequest.create({
    data: {
      doctorId: draCamila.id,
      instrumentalistId: danielle.id,
      location: "Hospital Sírio-Libanês — Centro Cirúrgico",
      startAt: pastAcceptedStart,
      endAt: pastAcceptedEnd,
      durationMinutes: 120,
      priceCents: 60000,
      pdfStorageKey: "db:seed-aguardando-avaliacao.pdf",
      pdfOriginalName: "autorizacao-sirio-libanes.pdf",
      pdfSizeBytes: pdf2.byteLength,
      status: "ACCEPTED",
      decidedAt: relativeDate(-3, 16, 0),
      pdfDocument: { create: { data: new Uint8Array(pdf2) } },
    },
  });

  // 3. Futura, ACEITA pela Danielle (da Dra. Fernanda — aparece como "Ocupado" para Dra. Camila)
  const futureAcceptedStart = relativeDate(2, 9, 0);
  const futureAcceptedEnd = new Date(
    futureAcceptedStart.getTime() + 180 * 60000
  );
  await prisma.appointmentRequest.create({
    data: {
      doctorId: draFernanda.id,
      instrumentalistId: danielle.id,
      location: "Hospital São Luiz — Unidade Itaim",
      startAt: futureAcceptedStart,
      endAt: futureAcceptedEnd,
      durationMinutes: 180,
      priceCents: 72000,
      pdfStorageKey: "db:seed-aceita-futura.pdf",
      pdfOriginalName: "credenciamento-sao-luiz.pdf",
      pdfSizeBytes: pdf3.byteLength,
      status: "ACCEPTED",
      decidedAt: relativeDate(0, 8, 30),
      pdfDocument: { create: { data: new Uint8Array(pdf3) } },
    },
  });

  // 4. Futura, PENDENTE em horário livre
  const futurePendingFreeStart = relativeDate(3, 14, 0);
  const futurePendingFreeEnd = new Date(
    futurePendingFreeStart.getTime() + 120 * 60000
  );
  const pendingFree = await prisma.appointmentRequest.create({
    data: {
      doctorId: draCamila.id,
      instrumentalistId: danielle.id,
      location: "Hospital Alemão Oswaldo Cruz",
      startAt: futurePendingFreeStart,
      endAt: futurePendingFreeEnd,
      durationMinutes: 120,
      priceCents: 48000,
      pdfStorageKey: "db:seed-pendente-livre.pdf",
      pdfOriginalName: "registro-oswaldo-cruz.pdf",
      pdfSizeBytes: pdf4.byteLength,
      status: "PENDING",
      pdfDocument: { create: { data: new Uint8Array(pdf4) } },
    },
  });

  // 5. Futura, PENDENTE em conflito com o horário aceito da Dra. Fernanda
  const futurePendingConflictStart = relativeDate(2, 10, 0);
  const futurePendingConflictEnd = new Date(
    futurePendingConflictStart.getTime() + 120 * 60000
  );
  await prisma.appointmentRequest.create({
    data: {
      doctorId: draCamila.id,
      instrumentalistId: danielle.id,
      location: "Hospital Santa Catarina — Sala 4",
      startAt: futurePendingConflictStart,
      endAt: futurePendingConflictEnd,
      durationMinutes: 120,
      priceCents: 50000,
      pdfStorageKey: "db:seed-pendente-conflito.pdf",
      pdfOriginalName: "registro-santa-catarina.pdf",
      pdfSizeBytes: pdf5.byteLength,
      status: "PENDING",
      pdfDocument: { create: { data: new Uint8Array(pdf5) } },
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: danielle.id,
        appointmentId: pendingFree.id,
        type: "NEW_REQUEST",
        message:
          "Nova solicitação de Dra. Camila Rocha em Hospital Alemão Oswaldo Cruz — R$ 480,00.",
      },
      {
        userId: draCamila.id,
        appointmentId: completedApt.id,
        type: "ACCEPTED",
        message:
          "Danielle Lins aceitou sua solicitação no Hospital Sírio-Libanês. Após a cirurgia, lembre-se de confirmar e avaliar.",
      },
    ],
  });

  console.log("Seed concluído com sucesso!");
}

main()
  .catch((err) => {
    console.error("Erro ao executar seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
