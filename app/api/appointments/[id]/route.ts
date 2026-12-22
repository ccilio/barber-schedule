import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { canClientCancelAppointment } from "@/lib/scheduling";

const updateStatusSchema = z.object({
  status: z.enum(["CANCELED", "COMPLETED", "NO_SHOW"]),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Status inválido." },
        { status: 400 }
      );
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
    });

    if (!appointment) {
      return NextResponse.json(
        { error: "Agendamento não encontrado." },
        { status: 404 }
      );
    }

    const { status } = parsed.data;

    if (session.role === "CLIENT") {
      if (appointment.clientId !== session.userId) {
        return NextResponse.json(
          { error: "Você não tem permissão para alterar este agendamento." },
          { status: 403 }
        );
      }

      if (status !== "CANCELED") {
        return NextResponse.json(
          { error: "Clientes só podem cancelar seus próprios agendamentos." },
          { status: 403 }
        );
      }

      if (appointment.status !== "SCHEDULED") {
        return NextResponse.json(
          { error: "Este agendamento não pode mais ser cancelado." },
          { status: 400 }
        );
      }

      if (!canClientCancelAppointment(appointment.startsAt)) {
        return NextResponse.json(
          {
            error:
              "Cancelamentos só são permitidos com pelo menos 2 horas de antecedência.",
          },
          { status: 400 }
        );
      }
    } else if (
      session.role === "BARBER" &&
      appointment.barberId !== session.userId
    ) {
      return NextResponse.json(
        { error: "Você só pode gerenciar agendamentos da sua própria agenda." },
        { status: 403 }
      );
    }

    const updated = await prisma.appointment.update({
      where: { id },
      data: { status },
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
          select: { id: true, name: true },
        },
        client: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    console.error("Erro ao atualizar agendamento:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar agendamento." },
      { status: 500 }
    );
  }
}
