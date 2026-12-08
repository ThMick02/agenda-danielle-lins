export const USER_ROLES = {
  MEDICA: "MEDICA",
  INSTRUMENTADORA: "INSTRUMENTADORA",
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const APPOINTMENT_STATUSES = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;

export type AppointmentStatus =
  (typeof APPOINTMENT_STATUSES)[keyof typeof APPOINTMENT_STATUSES];

export const NOTIFICATION_TYPES = {
  NEW_REQUEST: "NEW_REQUEST",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
  REVIEW_RECEIVED: "REVIEW_RECEIVED",
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: "Pendente",
  ACCEPTED: "Aceita",
  REJECTED: "Recusada",
  COMPLETED: "Realizada",
  CANCELLED: "Cancelada",
};

export const MAX_PDF_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (compatível com limite serverless da Vercel)

export interface TimeInterval {
  id?: string;
  startAt: Date;
  endAt: Date;
}

/**
 * Verifica sobreposição entre dois intervalos semiabertos [start, end).
 * Eventos adjacentes (ex: 08:00-10:00 e 10:00-12:00) NÃO conflitam.
 */
export function hasTimeOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime();
}

/**
 * Retorna todos os atendimentos aceitos que conflitam com o intervalo alvo.
 */
export function findConflictingIntervals<T extends TimeInterval>(
  target: TimeInterval,
  existingAccepted: T[]
): T[] {
  return existingAccepted.filter((item) => {
    if (target.id && item.id && item.id === target.id) {
      return false;
    }
    return hasTimeOverlap(target.startAt, target.endAt, item.startAt, item.endAt);
  });
}

/**
 * Valida se uma transição de status é permitida para o perfil informado.
 */
export function canTransitionStatus(
  from: AppointmentStatus,
  to: AppointmentStatus,
  role: UserRole
): boolean {
  if (from === "PENDING") {
    if (to === "ACCEPTED" || to === "REJECTED") {
      return role === "INSTRUMENTADORA";
    }
    if (to === "CANCELLED") {
      return role === "MEDICA" || role === "INSTRUMENTADORA";
    }
    return false;
  }

  if (from === "ACCEPTED") {
    if (to === "COMPLETED") {
      return role === "MEDICA";
    }
    if (to === "CANCELLED") {
      return role === "MEDICA" || role === "INSTRUMENTADORA";
    }
    return false;
  }

  return false;
}

export interface ReviewEligibilityInput {
  status: string;
  endAt: Date;
  doctorId: string;
  actorId: string;
  hasExistingReview: boolean;
  now?: Date;
}

export interface ValidationResult {
  ok: boolean;
  error?: string;
  httpStatus?: number;
}

/**
 * Regras do minimundo para confirmação e avaliação pós-cirurgia:
 * 1. Somente a médica que solicitou o atendimento pode avaliá-lo.
 * 2. Só é possível confirmar e avaliar atendimentos com status ACCEPTED.
 * 3. A data/horário da cirurgia já deve ter passado.
 * 4. Cada atendimento recebe uma única avaliação.
 */
export function validateReviewEligibility(
  input: ReviewEligibilityInput
): ValidationResult {
  const now = input.now ?? new Date();

  if (input.actorId !== input.doctorId) {
    return {
      ok: false,
      error: "Somente a médica solicitante pode confirmar e avaliar este atendimento.",
      httpStatus: 403,
    };
  }

  if (input.hasExistingReview) {
    return {
      ok: false,
      error: "Este atendimento já foi avaliado.",
      httpStatus: 409,
    };
  }

  if (input.status !== "ACCEPTED") {
    return {
      ok: false,
      error: "Somente atendimentos aceitos podem ser confirmados e avaliados.",
      httpStatus: 400,
    };
  }

  if (now.getTime() < input.endAt.getTime()) {
    return {
      ok: false,
      error: "A confirmação e avaliação só podem ser realizadas após o horário da cirurgia.",
      httpStatus: 400,
    };
  }

  return { ok: true };
}

/**
 * Valida nota de avaliação (inteiro de 0 a 5).
 */
export function validateRating(rating: number): ValidationResult {
  if (!Number.isInteger(rating) || rating < 0 || rating > 5) {
    return {
      ok: false,
      error: "A nota deve ser um número inteiro entre 0 e 5.",
      httpStatus: 400,
    };
  }
  return { ok: true };
}

export interface PdfValidationInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  headerBytes: Uint8Array;
}

/**
 * Validação rigorosa de arquivo PDF (extensão, MIME, tamanho e assinatura %PDF-).
 */
export function validatePdfFile(input: PdfValidationInput): ValidationResult {
  const lowerName = input.fileName.trim().toLowerCase();
  if (!lowerName.endsWith(".pdf")) {
    return {
      ok: false,
      error: "O arquivo anexado deve ter extensão .pdf.",
      httpStatus: 400,
    };
  }

  if (input.mimeType && input.mimeType !== "application/pdf") {
    return {
      ok: false,
      error: "Tipo de arquivo inválido. Envie um documento PDF válido.",
      httpStatus: 400,
    };
  }

  if (input.sizeBytes <= 0) {
    return {
      ok: false,
      error: "O arquivo PDF está vazio.",
      httpStatus: 400,
    };
  }

  if (input.sizeBytes > MAX_PDF_SIZE_BYTES) {
    return {
      ok: false,
      error: "O arquivo PDF excede o limite máximo de 4 MB.",
      httpStatus: 400,
    };
  }

  // Magic bytes "%PDF-" => 0x25 0x50 0x44 0x46 0x2D
  const isPdfMagic =
    input.headerBytes.length >= 5 &&
    input.headerBytes[0] === 0x25 &&
    input.headerBytes[1] === 0x50 &&
    input.headerBytes[2] === 0x44 &&
    input.headerBytes[3] === 0x46 &&
    input.headerBytes[4] === 0x2d;

  if (!isPdfMagic) {
    return {
      ok: false,
      error: "O conteúdo do arquivo não corresponde a um PDF válido.",
      httpStatus: 400,
    };
  }

  return { ok: true };
}

export function formatCurrencyBRL(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function parseCurrencyToCents(raw: string | number): number {
  if (typeof raw === "number") {
    return Math.round(raw * 100);
  }
  const normalized = raw
    .replace(/R\$/gi, "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    return NaN;
  }
  return Math.round(value * 100);
}
