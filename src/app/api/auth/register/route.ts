import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, hashPassword } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";
import { USER_ROLES } from "@/lib/business-rules";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Dados de cadastro inválidos.",
        },
        { status: 400 }
      );
    }

    const { name, email, password, phone, specialty } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Já existe uma conta cadastrada com este e-mail." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        phone,
        specialty: specialty || null,
        role: USER_ROLES.MEDICA,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        specialty: true,
      },
    });

    await createSessionCookie(user);

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Erro no cadastro:", error);
    return NextResponse.json(
      { error: "Não foi possível concluir o cadastro." },
      { status: 500 }
    );
  }
}
