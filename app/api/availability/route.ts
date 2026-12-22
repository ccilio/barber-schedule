import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  calculateAvailableSlots,
  getBrazilDayBounds,
  getDayOfWeekFromDateString,
  isValidDateString,
} from "@/lib/scheduling";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const barberId = searchParams.get("barberId");
    const serviceId = searchParams.get("serviceId");
    const date = searchParams.get("date");

    if (!barberId || !serviceId || !date) {
      return NextResponse.json(
        { error: "Informe barberId, serviceId e date (YYYY-MM-DD)." },
        { status: 400 }
      );
    }

    if (!isValidDateString(date)) {
      return NextResponse.json(
        { error: "Data inválida. Use o formato YYYY-MM-DD." },
        { status: 400 }
      );
    }

    const service = await prisma.service.findFirst({
      where: { id: serviceId, active: true },
    });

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
      return NextResponse.json({
        date,
        barberId,
        serviceId,
        durationMinutes: service.durationMinutes,
        slots: [],
        message: "O barbeiro não atende neste dia da semana.",
      });
    }

    const { dayStart, dayEnd } = getBrazilDayBounds(date);

    const existingAppointments = await prisma.appointment.findMany({
      where: {
        barberId,
        status: "SCHEDULED",
        startsAt: { lte: dayEnd },
        endsAt: { gte: dayStart },
      },
      select: {
        startsAt: true,
        endsAt: true,
      },
    });

    const slots = calculateAvailableSlots({
      date,
      durationMinutes: service.durationMinutes,
      schedule,
      existingAppointments,
    });

    return NextResponse.json({
      date,
      barberId,
      serviceId,
      durationMinutes: service.durationMinutes,
      slots,
    });
  } catch (error) {
    console.error("Erro ao consultar disponibilidade:", error);
    return NextResponse.json(
      { error: "Erro interno ao consultar disponibilidade." },
      { status: 500 }
    );
  }
}
