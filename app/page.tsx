import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Calendar, Clock, Scissors, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/format";

async function ServicesGrid() {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { priceInCents: "asc" },
  });

  if (services.length === 0) {
    return (
      <p className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center text-sm text-zinc-400">
        Nenhum serviço cadastrado no momento.
      </p>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => (
        <div
          key={service.id}
          className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 transition hover:border-amber-500/40"
        >
          <div>
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-semibold text-zinc-100">
                {service.name}
              </h3>
              <span className="shrink-0 px-2.5 py-1 text-sm font-bold text-emerald-400">
                {formatPrice(service.priceInCents)}
              </span>
            </div>
            {service.description && (
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                {service.description}
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-zinc-800/80 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
              <Clock className="h-4 w-4 text-amber-400" />
              {service.durationMinutes} min
            </span>
            <Link
              href={`/agendar?serviceId=${service.id}`}
              className="inline-flex items-center gap-1 text-sm font-medium text-amber-400 transition hover:text-amber-300"
            >
              Agendar
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

function ServicesSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-44 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50"
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 px-6 py-14 sm:px-12 sm:py-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgb(9 9 11 / 0.88) 0%, rgb(9 9 11 / 0.76) 54%, rgb(9 9 11 / 0.36) 100%), url('/Gemini_Generated_Image.jpeg')",
          }}
        />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
            <Scissors className="h-3 w-3" />
            Agendamento online em tempo real
          </span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight text-zinc-50 sm:text-5xl">
            Seu corte no horário certo,{" "}
            <span className="text-amber-400">sem fila e sem espera.</span>
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-zinc-400 sm:text-base">
            Escolha o serviço, selecione seu barbeiro e reserve o melhor horário
            disponível em poucos cliques.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/agendar"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
            >
              Agendar horário agora
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:text-white"
            >
              Acessar minha conta
            </Link>
          </div>
        </div>
      </section>

      {/* Diferenciais */}
      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
          <Calendar className="h-5 w-5 text-amber-400" />
          <h2 className="mt-3 text-sm font-semibold text-zinc-100">
            Horários em tempo real
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Grade calculada automaticamente conforme a duração de cada serviço e
            o expediente do barbeiro.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
          <ShieldCheck className="h-5 w-5 text-amber-400" />
          <h2 className="mt-3 text-sm font-semibold text-zinc-100">
            Zero conflito de agenda
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Transações atômicas no banco garantem que nenhum horário seja
            reservado duas vezes.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-5">
          <Clock className="h-5 w-5 text-amber-400" />
          <h2 className="mt-3 text-sm font-semibold text-zinc-100">
            Cancelamento prático
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Gerencie suas reservas online e cancele com até 2 horas de
            antecedência sem precisar ligar.
          </p>
        </div>
      </section>

      {/* Vitrine de Serviços */}
      <section className="mt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
              Nossos Serviços
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Atendimento de terça a sábado, das 09h às 19h.
            </p>
          </div>
          <Link
            href="/agendar"
            className="hidden text-sm font-medium text-amber-400 hover:text-amber-300 sm:inline-flex sm:items-center sm:gap-1"
          >
            Ver disponibilidade
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <Suspense fallback={<ServicesSkeleton />}>
          <ServicesGrid />
        </Suspense>
      </section>
    </div>
  );
}
