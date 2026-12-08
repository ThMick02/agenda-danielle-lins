import { describe, expect, it } from "vitest";
import {
  canTransitionStatus,
  findConflictingIntervals,
  formatCurrencyBRL,
  hasTimeOverlap,
  MAX_PDF_SIZE_BYTES,
  parseCurrencyToCents,
  validatePdfFile,
  validateRating,
  validateReviewEligibility,
} from "@/lib/business-rules";

describe("Regras de conflito de horários", () => {
  it("detecta sobreposição parcial e total entre intervalos", () => {
    const aStart = new Date("2026-12-10T09:00:00Z");
    const aEnd = new Date("2026-12-10T11:00:00Z");

    const bStart = new Date("2026-12-10T10:00:00Z");
    const bEnd = new Date("2026-12-10T12:00:00Z");

    expect(hasTimeOverlap(aStart, aEnd, bStart, bEnd)).toBe(true);
    expect(hasTimeOverlap(aStart, aEnd, aStart, aEnd)).toBe(true);
  });

  it("permite atendimentos adjacentes sem conflito (fim = início do próximo)", () => {
    const aStart = new Date("2026-12-10T08:00:00Z");
    const aEnd = new Date("2026-12-10T10:00:00Z");

    const bStart = new Date("2026-12-10T10:00:00Z");
    const bEnd = new Date("2026-12-10T12:00:00Z");

    expect(hasTimeOverlap(aStart, aEnd, bStart, bEnd)).toBe(false);
  });

  it("ignora o próprio atendimento ao buscar conflitos", () => {
    const target = {
      id: "apt-1",
      startAt: new Date("2026-12-10T09:00:00Z"),
      endAt: new Date("2026-12-10T11:00:00Z"),
    };

    const accepted = [
      target,
      {
        id: "apt-2",
        startAt: new Date("2026-12-10T10:30:00Z"),
        endAt: new Date("2026-12-10T12:30:00Z"),
      },
    ];

    const conflicts = findConflictingIntervals(target, accepted);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].id).toBe("apt-2");
  });
});

describe("Máquina de estados e RBAC", () => {
  it("permite apenas instrumentadora aceitar ou recusar pendente", () => {
    expect(canTransitionStatus("PENDING", "ACCEPTED", "INSTRUMENTADORA")).toBe(
      true
    );
    expect(canTransitionStatus("PENDING", "REJECTED", "INSTRUMENTADORA")).toBe(
      true
    );
    expect(canTransitionStatus("PENDING", "ACCEPTED", "MEDICA")).toBe(false);
    expect(canTransitionStatus("PENDING", "REJECTED", "MEDICA")).toBe(false);
  });

  it("permite apenas médica concluir atendimento aceito", () => {
    expect(canTransitionStatus("ACCEPTED", "COMPLETED", "MEDICA")).toBe(true);
    expect(
      canTransitionStatus("ACCEPTED", "COMPLETED", "INSTRUMENTADORA")
    ).toBe(false);
  });

  it("impede transições a partir de estados finais", () => {
    expect(canTransitionStatus("REJECTED", "ACCEPTED", "INSTRUMENTADORA")).toBe(
      false
    );
    expect(canTransitionStatus("COMPLETED", "CANCELLED", "MEDICA")).toBe(false);
    expect(canTransitionStatus("CANCELLED", "ACCEPTED", "INSTRUMENTADORA")).toBe(
      false
    );
  });
});

describe("Regras de confirmação e avaliação pós-cirurgia", () => {
  const pastEnd = new Date("2026-12-01T12:00:00Z");
  const futureEnd = new Date("2026-12-20T12:00:00Z");
  const now = new Date("2026-12-07T12:00:00Z");

  it("bloqueia avaliação por médica que não solicitou o atendimento", () => {
    const res = validateReviewEligibility({
      status: "ACCEPTED",
      endAt: pastEnd,
      doctorId: "doc-1",
      actorId: "doc-2",
      hasExistingReview: false,
      now,
    });
    expect(res.ok).toBe(false);
    expect(res.httpStatus).toBe(403);
  });

  it("bloqueia segunda avaliação para o mesmo atendimento", () => {
    const res = validateReviewEligibility({
      status: "ACCEPTED",
      endAt: pastEnd,
      doctorId: "doc-1",
      actorId: "doc-1",
      hasExistingReview: true,
      now,
    });
    expect(res.ok).toBe(false);
    expect(res.httpStatus).toBe(409);
  });

  it("bloqueia avaliação se o atendimento não foi aceito", () => {
    const res = validateReviewEligibility({
      status: "PENDING",
      endAt: pastEnd,
      doctorId: "doc-1",
      actorId: "doc-1",
      hasExistingReview: false,
      now,
    });
    expect(res.ok).toBe(false);
    expect(res.httpStatus).toBe(400);
  });

  it("bloqueia avaliação antes da data/hora da cirurgia", () => {
    const res = validateReviewEligibility({
      status: "ACCEPTED",
      endAt: futureEnd,
      doctorId: "doc-1",
      actorId: "doc-1",
      hasExistingReview: false,
      now,
    });
    expect(res.ok).toBe(false);
    expect(res.httpStatus).toBe(400);
  });

  it("permite avaliação válida após a cirurgia", () => {
    const res = validateReviewEligibility({
      status: "ACCEPTED",
      endAt: pastEnd,
      doctorId: "doc-1",
      actorId: "doc-1",
      hasExistingReview: false,
      now,
    });
    expect(res.ok).toBe(true);
  });

  it("valida limites de nota entre 0 e 5", () => {
    expect(validateRating(0).ok).toBe(true);
    expect(validateRating(5).ok).toBe(true);
    expect(validateRating(-1).ok).toBe(false);
    expect(validateRating(6).ok).toBe(false);
    expect(validateRating(4.5).ok).toBe(false);
  });
});

describe("Validação de upload de PDF", () => {
  const validMagic = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]); // %PDF-1.4
  const fakeMagic = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); // PNG

  it("aceita PDF válido", () => {
    const res = validatePdfFile({
      fileName: "registro-hospital.pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
      headerBytes: validMagic,
    });
    expect(res.ok).toBe(true);
  });

  it("rejeita arquivo renomeado para .pdf com conteúdo inválido", () => {
    const res = validatePdfFile({
      fileName: "falso.pdf",
      mimeType: "application/pdf",
      sizeBytes: 2048,
      headerBytes: fakeMagic,
    });
    expect(res.ok).toBe(false);
  });

  it("rejeita arquivo acima do limite máximo (4 MB)", () => {
    const res = validatePdfFile({
      fileName: "grande.pdf",
      mimeType: "application/pdf",
      sizeBytes: MAX_PDF_SIZE_BYTES + 1,
      headerBytes: validMagic,
    });
    expect(res.ok).toBe(false);
  });
});

describe("Formatação e conversão monetária", () => {
  it("converte strings BRL para centavos corretamente", () => {
    expect(parseCurrencyToCents("450,00")).toBe(45000);
    expect(parseCurrencyToCents("R$ 1.250,50")).toBe(125050);
    expect(Number.isNaN(parseCurrencyToCents("-10"))).toBe(true);
  });

  it("formata centavos em BRL", () => {
    expect(formatCurrencyBRL(45000)).toContain("450,00");
  });
});
