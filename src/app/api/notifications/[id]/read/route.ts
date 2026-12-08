import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { id } = await context.params;

  if (id === "all") {
    await prisma.notification.updateMany({
      where: { userId: session.id, readAt: null },
      data: { readAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }

  const updated = await prisma.notification.updateMany({
    where: { id, userId: session.id },
    data: { readAt: new Date() },
  });

  if (updated.count === 0) {
    return NextResponse.json(
      { error: "Notificação não encontrada." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
