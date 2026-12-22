import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const barbers = await prisma.user.findMany({
      where: {
        role: { in: ["BARBER", "ADMIN"] },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        schedules: {
          orderBy: { dayOfWeek: "asc" },
          select: {
            dayOfWeek: true,
            startTime: true,
            endTime: true,
            breakStart: true,
            breakEnd: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ barbers });
  } catch (error) {
    console.error("Erro ao listar barbeiros:", error);
    return NextResponse.json(
      { error: "Erro interno ao listar barbeiros." },
      { status: 500 }
    );
  }
}
