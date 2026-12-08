import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Informe seu nome completo (mínimo 3 caracteres).")
    .max(120, "Nome muito longo."),
  email: z.string().trim().email("Informe um e-mail válido.").toLowerCase(),
  password: z
    .string()
    .min(6, "A senha deve ter pelo menos 6 caracteres.")
    .max(100, "Senha muito longa."),
  phone: z
    .string()
    .trim()
    .min(10, "Informe um telefone válido com DDD.")
    .max(25, "Telefone muito longo."),
  specialty: z.string().trim().max(100).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido.").toLowerCase(),
  password: z.string().min(1, "Informe sua senha."),
});

export const createAppointmentSchema = z.object({
  location: z
    .string()
    .trim()
    .min(3, "Informe o hospital ou clínica.")
    .max(160, "Nome do local muito longo."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (use AAAA-MM-DD)."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido (use HH:MM)."),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(30, "A duração mínima é de 30 minutos.")
    .max(720, "A duração máxima é de 12 horas.")
    .default(120),
  priceCents: z.coerce
    .number()
    .int()
    .min(100, "Informe um valor válido maior que zero.")
    .max(10000000, "Valor acima do limite permitido."),
  instrumentalistId: z.string().optional(),
});

export const rejectAppointmentSchema = z.object({
  reason: z.string().trim().max(500, "Motivo muito longo.").optional(),
});

export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().max(500, "Motivo muito longo.").optional(),
});

export const reviewAppointmentSchema = z.object({
  confirmed: z.literal(true, {
    errorMap: () => ({
      message: "É obrigatório confirmar que o atendimento foi realizado.",
    }),
  }),
  rating: z.coerce
    .number()
    .int("A nota deve ser um número inteiro.")
    .min(0, "A nota mínima é 0.")
    .max(5, "A nota máxima é 5."),
  comment: z
    .string()
    .trim()
    .max(1000, "A observação deve ter no máximo 1000 caracteres.")
    .optional(),
});
