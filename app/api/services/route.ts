import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const createServiceSchema = z.object({
  name: z.string().min(2, "Informe o nome do serviço"),
  description: z.string().max(300).optional(),
  priceInCents: z
    .number()
    .int("O preço deve ser informado em centavos")
    .positive("O preço deve ser maior que zero"),
  durationMinutes: z
    .number()
    .int()
    .min(15, "A duração mínima é 15 minutos")
    .max(240, "A duração máxima é 240 minutos"),
});

export async function GET(request: NextRequest) {
  try {
    const includeInactive =
      request.nextUrl.searchParams.get("includeInactive") === "true";

    let showAll = false;
    if (includeInactive) {
      const session = await getSession();
      showAll = session?.role === "BARBER" || session?.role === "ADMIN";
    }

    const services = await prisma.service.findMany({
      where: showAll ? undefined : { active: true },
      orderBy: { priceInCents: "asc" },
    });

    return NextResponse.json({ services });
  } catch (error) {
    console.error("Erro ao listar serviços:", error);
    return NextResponse.json(
      { error: "Erro interno ao listar serviços." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    if (session.role !== "BARBER" && session.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Apenas barbeiros ou administradores podem criar serviços." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createServiceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const service = await prisma.service.create({
      data: {
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() || null,
        priceInCents: parsed.data.priceInCents,
        durationMinutes: parsed.data.durationMinutes,
      },
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    console.error("Erro ao criar serviço:", error);
    return NextResponse.json(
      { error: "Erro interno ao criar serviço." },
      { status: 500 }
    );
  }
}
