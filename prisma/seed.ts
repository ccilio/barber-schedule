import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("123456", 10);

  // 1. Cria o barbeiro padrão (ADMIN)
  const barber = await prisma.user.upsert({
    where: { email: "barbeiro@barbershop.com" },
    update: {},
    create: {
      name: "Lucas Silva",
      email: "barbeiro@barbershop.com",
      passwordHash,
      phone: "(43) 99999-0001",
      role: "BARBER",
    },
  });

  // 2. Cria um cliente de teste
  await prisma.user.upsert({
    where: { email: "cliente@barbershop.com" },
    update: {},
    create: {
      name: "João Oliveira",
      email: "cliente@barbershop.com",
      passwordHash,
      phone: "(43) 99999-0002",
      role: "CLIENT",
    },
  });

  // 3. Configura expediente do barbeiro (Terça = 2 até Sábado = 6)
  const workingDays = [2, 3, 4, 5, 6];
  for (const dayOfWeek of workingDays) {
    await prisma.schedule.upsert({
      where: {
        barberId_dayOfWeek: {
          barberId: barber.id,
          dayOfWeek,
        },
      },
      update: {},
      create: {
        barberId: barber.id,
        dayOfWeek,
        startTime: "09:00",
        endTime: "19:00",
        breakStart: "12:00",
        breakEnd: "13:00",
      },
    });
  }

  // 4. Cria serviços iniciais (preço em centavos)
  const services = [
    {
      id: "service-corte-social",
      name: "Corte Masculino",
      description: "Corte tradicional ou degradê com finalização.",
      priceInCents: 4500,
      durationMinutes: 30,
    },
    {
      id: "service-barba",
      name: "Barba Completa",
      description: "Modelagem com navalha, toalha quente e balm.",
      priceInCents: 3500,
      durationMinutes: 30,
    },
    {
      id: "service-combo",
      name: "Combo Corte + Barba",
      description: "Serviço completo com desconto especial.",
      priceInCents: 7000,
      durationMinutes: 60,
    },
  ];

  for (const service of services) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: {},
      create: service,
    });
  }

  console.log("Seed concluído com sucesso!");
}

main()
  .catch((error) => {
    console.error("Erro ao rodar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
