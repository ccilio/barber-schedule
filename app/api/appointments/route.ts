import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  buildBrazilDateTime,
  getBrazilDayBounds,
  getDayOfWeekFromDateString,
  isValidDateString,
  validateWithinSchedule,
} from "@/lib/scheduling";

const createAppointmentSchema = z.object({
  barberId: z.string().min(1, "Selecione um barbeiro"),
  serviceId: z.string().min(1, "Selecione um serviço"),
  date: z.string().refine(isValidDateString, "Data inválida (use YYYY-MM-DD)"),
  time: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Horário inválido (use HH:MM)"),
  notes: z.string().max(300).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const date = request.nextUrl.searchParams.get("date");
    if (date && !isValidDateString(date)) {
      return NextResponse.json(
        { error: "Data inválida. Use o formato YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const dateFilter = date
      ? (() => {
          const { dayStart, dayEnd } = getBrazilDayBounds(date);
          return { startsAt: { gte: dayStart, lte: dayEnd } };
        })()
      : {};

    const roleFilter =
      session.role === "CLIENT"
        ? { clientId: session.userId }
        : session.role === "BARBER"
          ? { barberId: session.userId }
          : {};

    const appointments = await prisma.appointment.findMany({
      where: {
        ...roleFilter,
        ...dateFilter,
      },
      include: {
        service: {
          select: {
            id: true,
            name: true,
            priceInCents: true,
            durationMinutes: true,
          },
        },
        barber: {
          select: {
            id: true,
            name: true,
          },
        },
        client: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { startsAt: "asc" },
    });

    return NextResponse.json({ appointments });
  } catch (error) {
    console.error("Erro ao listar agendamentos:", error);
    return NextResponse.json(
      { error: "Erro interno ao listar agendamentos." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { error: "Faça login para agendar um horário." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createAppointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { barberId, serviceId, date, time, notes } = parsed.data;

    const [barber, service] = await Promise.all([
      prisma.user.findFirst({
        where: { id: barberId, role: { in: ["BARBER", "ADMIN"] } },
        select: { id: true },
      }),
      prisma.service.findFirst({
        where: { id: serviceId, active: true },
      }),
    ]);

    if (!barber) {
      return NextResponse.json(
        { error: "Barbeiro não encontrado." },
        { status: 404 }
      );
    }

    if (!service) {
      return NextResponse.json(
        { error: "Serviço não encontrado ou inativo." },
        { status: 404 }
      );
    }

    const dayOfWeek = getDayOfWeekFromDateString(date);
    const schedule = await prisma.schedule.findUnique({
      where: {
        barberId_dayOfWeek: {
          barberId,
          dayOfWeek,
        },
      },
    });

    if (!schedule) {
      return NextResponse.json(
        { error: "O barbeiro não atende neste dia." },
        { status: 400 }
      );
    }

    if (!validateWithinSchedule(time, service.durationMinutes, schedule)) {
      return NextResponse.json(
        { error: "Horário fora do expediente ou em conflito com o intervalo." },
        { status: 400 }
      );
    }

    const startsAt = buildBrazilDateTime(date, time);
    const endsAt = new Date(
      startsAt.getTime() + service.durationMinutes * 60 * 1000
    );

    if (startsAt <= new Date()) {
      return NextResponse.json(
        { error: "Não é possível agendar em datas ou horários passados." },
        { status: 400 }
      );
    }

    const appointment = await prisma.$transaction(
      async (tx) => {
        const conflict = await tx.appointment.findFirst({
          where: {
            barberId,
            status: "SCHEDULED",
            startsAt: { lt: endsAt },
            endsAt: { gt: startsAt },
          },
          select: { id: true },
        });

        if (conflict) {
          throw new Error("SLOT_UNAVAILABLE");
        }

        return tx.appointment.create({
          data: {
            clientId: session.userId,
            barberId,
            serviceId,
            startsAt,
            endsAt,
            notes: notes?.trim() || null,
          },
          include: {
            service: {
              select: {
                id: true,
                name: true,
                priceInCents: true,
                durationMinutes: true,
              },
            },
            barber: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        });
      },
      { isolationLevel: "Serializable" }
    );

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "SLOT_UNAVAILABLE") {
      return NextResponse.json(
        { error: "Este horário já está reservado. Escolha outro horário." },
        { status: 409 }
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return NextResponse.json(
        { error: "Este horário acabou de ser reservado por outro cliente." },
        { status: 409 }
      );
    }

    console.error("Erro ao criar agendamento:", error);
    return NextResponse.json(
      { error: "Erro interno ao criar agendamento." },
      { status: 500 }
    );
  }
}
