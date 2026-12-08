import crypto from "crypto";
import path from "path";
import { validatePdfFile } from "./business-rules";

export interface PreparedPdfResult {
  storageKey: string;
  originalName: string;
  sizeBytes: number;
  data: Buffer;
}

/**
 * Valida o PDF (extensão, MIME, tamanho <= 4 MB e assinatura %PDF-)
 * e retorna os bytes prontos para persistência segura no PostgreSQL (compatível com Vercel Serverless).
 */
export async function preparePdfUpload(file: File): Promise<PreparedPdfResult> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const validation = validatePdfFile({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: buffer.byteLength,
    headerBytes: buffer.subarray(0, 8),
  });

  if (!validation.ok) {
    throw new Error(validation.error || "Arquivo PDF inválido.");
  }

  return {
    storageKey: `db:${crypto.randomUUID()}.pdf`,
    originalName: sanitizeFileName(file.name),
    sizeBytes: buffer.byteLength,
    data: buffer,
  };
}

export function sanitizeFileName(name: string): string {
  const base = path.basename(name).replace(/[^\w.\-\s()]/g, "_").trim();
  return base.length > 0 ? base : "documento-hospital.pdf";
}

/**
 * Gera um PDF mínimo válido (usado pelo script de seed para dados demonstrativos).
 */
export function buildSamplePdfBuffer(title: string, details: string[]): Buffer {
  const escapePdfText = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[()\\]/g, "\\$&");

  const lines = [
    "BT",
    "/F1 14 Tf",
    "50 760 Td",
    `(${escapePdfText(title)}) Tj`,
    "/F1 11 Tf",
    ...details.map((line) => `0 -22 Td (${escapePdfText(line)}) Tj`),
    "ET",
  ].join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(lines, "utf8")} >>\nstream\n${lines}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}
