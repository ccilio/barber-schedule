"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Scissors,
  User,
} from "lucide-react";
import {
  DAY_OF_WEEK_LABELS,
  formatPrice,
  getTodayBrazilDateString,
} from "@/lib/format";

interface Service {
  id: string;
  name: string;
  description: string | null;
  priceInCents: number;
  durationMinutes: number;
}

interface BarberSchedule {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

interface Barber {
  id: string;
  name: string;
  phone: string | null;
  schedules: BarberSchedule[];
}

interface Slot {
  time: string;
  startsAt: string;
  endsAt: string;
}

interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: "CLIENT" | "BARBER" | "ADMIN";
}

function AgendarContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialServiceId = searchParams.get("serviceId") ?? "";

  const [user, setUser] = useState<SessionUser | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId);
  const [selectedBarberId, setSelectedBarberId] = useState("");
  const [selectedDate, setSelectedDate] = useState(getTodayBrazilDateString);
  const [selectedTime, setSelectedTime] = useState("");
  const [notes, setNotes] = useState("");

  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsMessage, setSlotsMessage] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const minDate = getTodayBrazilDateString();

  // Carrega utilizador, serviços e barbeiros
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [meRes, servicesRes, barbersRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/services"),
          fetch("/api/barbers"),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          setUser(meData.user ?? null);
        }

        if (servicesRes.ok) {
          const servicesData = await servicesRes.json();
          const list: Service[] = servicesData.services ?? [];
          setServices(list);
          if (!initialServiceId && list.length > 0) {
            setSelectedServiceId(list[0].id);
          }
        }

        if (barbersRes.ok) {
          const barbersData = await barbersRes.json();
          const list: Barber[] = barbersData.barbers ?? [];
          setBarbers(list);
          if (list.length > 0) {
            setSelectedBarberId(list[0].id);
          }
        }
      } catch {
        setError("Não foi possível carregar os dados iniciais.");
      } finally {
        setLoadingInitial(false);
      }
    }

    loadInitialData();
  }, [initialServiceId]);

  // Recalcula horários disponíveis sempre que mudar barbeiro, serviço ou data
  useEffect(() => {
    if (!selectedBarberId || !selectedServiceId || !selectedDate) return;

    let active = true;

    async function loadSlots() {
      setLoadingSlots(true);
      setSelectedTime("");
      setSlotsMessage(null);

      try {
        const params = new URLSearchParams({
          barberId: selectedBarberId,
          serviceId: selectedServiceId,
          date: selectedDate,
        });
        const res = await fetch(`/api/availability?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (!active) return;

        if (!res.ok) {
          setSlots([]);
          setSlotsMessage(data.error || "Erro ao consultar horários.");
          return;
        }

        setSlots(data.slots ?? []);
        if ((data.slots ?? []).length === 0) {
          setSlotsMessage(
            data.message || "Nenhum horário disponível para esta data."
          );
        }
      } catch {
        if (active) {
          setSlots([]);
          setSlotsMessage("Erro de conexão ao consultar horários.");
        }
      } finally {
        if (active) setLoadingSlots(false);
      }
    }

    loadSlots();

    return () => {
      active = false;
    };
  }, [selectedBarberId, selectedServiceId, selectedDate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!user) {
      router.push("/login");
      return;
    }

    if (!selectedServiceId || !selectedBarberId || !selectedDate || !selectedTime) {
      setError("Selecione o serviço, o barbeiro, a data e o horário.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: selectedBarberId,
          serviceId: selectedServiceId,
          date: selectedDate,
          time: selectedTime,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Não foi possível confirmar o agendamento.");
        return;
      }

      setSuccess(true);
    } catch {
      setError("Erro de conexão com o servidor.");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const selectedBarber = barbers.find((b) => b.id === selectedBarberId);

  if (loadingInitial) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/80 p-8">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-100">
            Agendamento confirmado!
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Seu horário para{" "}
            <strong className="text-zinc-200">{selectedService?.name}</strong>{" "}
            com <strong className="text-zinc-200">{selectedBarber?.name}</strong>{" "}
            em <strong className="text-zinc-200">{selectedDate}</strong> às{" "}
            <strong className="text-amber-400">{selectedTime}</strong> foi
            reservado com sucesso.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/meus-agendamentos"
              className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
            >
              Ver meus agendamentos
            </Link>
            <button
              type="button"
              onClick={() => {
                setSuccess(false);
                setSelectedTime("");
                setNotes("");
              }}
              className="cursor-pointer rounded-xl border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-500"
            >
              Fazer novo agendamento
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-100">
          Agendar Horário
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Escolha o serviço, o profissional e o melhor horário disponível.
        </p>
      </div>

      {!user && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-sm text-amber-200">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" />
            <span>
              Você pode consultar os horários livres, mas precisa entrar na sua
              conta para confirmar a reserva.
            </span>
          </div>
          <Link
            href="/login"
            className="shrink-0 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            Entrar agora
          </Link>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Passo 1: Serviço */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-zinc-100">
            <Scissors className="h-4 w-4 text-amber-400" />
            1. Escolha o serviço
          </h2>

          <div className="grid gap-3 sm:grid-cols-3">
            {services.map((service) => {
              const active = service.id === selectedServiceId;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => setSelectedServiceId(service.id)}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-amber-500 bg-amber-500/10"
                      : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-zinc-100">
                      {service.name}
                    </span>
                    <span className="text-sm font-bold text-emerald-400">
                      {formatPrice(service.priceInCents)}
                    </span>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1 text-xs text-zinc-400">
                    <Clock className="h-3.5 w-3.5" />
                    {service.durationMinutes} min
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Passo 2: Barbeiro */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-zinc-100">
            <User className="h-4 w-4 text-amber-400" />
            2. Escolha o barbeiro
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {barbers.map((barber) => {
              const active = barber.id === selectedBarberId;
              const days = barber.schedules
                .map((s) => DAY_OF_WEEK_LABELS[s.dayOfWeek])
                .join(" • ");

              return (
                <button
                  key={barber.id}
                  type="button"
                  onClick={() => setSelectedBarberId(barber.id)}
                  className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-amber-500 bg-amber-500/10"
                      : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                  }`}
                >
                  <p className="font-semibold text-zinc-100">{barber.name}</p>
                  {days && (
                    <p className="mt-1 text-xs text-zinc-400">
                      Atende: {days}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Passo 3: Data e Horário */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-zinc-100">
            <Calendar className="h-4 w-4 text-amber-400" />
            3. Selecione a data e o horário
          </h2>

          <div className="mb-5 max-w-xs">
            <label
              htmlFor="date"
              className="mb-1.5 block text-xs font-medium text-zinc-400"
            >
              Data do atendimento
            </label>
            <input
              id="date"
              type="date"
              min={minDate}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          {loadingSlots ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-10 animate-pulse rounded-lg bg-zinc-800"
                />
              ))}
            </div>
          ) : slots.length > 0 ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {slots.map((slot) => {
                const active = selectedTime === slot.time;
                return (
                  <button
                    key={slot.time}
                    type="button"
                    onClick={() => setSelectedTime(slot.time)}
                    className={`cursor-pointer rounded-xl border py-2.5 text-sm font-medium transition ${
                      active
                        ? "border-amber-500 bg-amber-500 font-semibold text-zinc-950"
                        : "border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-amber-500/60"
                    }`}
                  >
                    {slot.time}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-sm text-zinc-400">
              {slotsMessage || "Nenhum horário livre encontrado para esta data."}
            </p>
          )}
        </section>

        {/* Observações e Resumo */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
          <label
            htmlFor="notes"
            className="mb-1.5 block text-sm font-medium text-zinc-200"
          >
            Observações{" "}
            <span className="text-xs font-normal text-zinc-500">(opcional)</span>
          </label>
          <textarea
            id="notes"
            rows={2}
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex: Degradê baixo na navalha, preferência de acabamento..."
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
          />

          <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-zinc-800 pt-5 sm:flex-row sm:items-center">
            <div className="text-sm text-zinc-400">
              {selectedService && (
                <>
                  <p className="font-medium text-zinc-200">
                    {selectedService.name} •{" "}
                    <span className="text-emerald-400">
                      {formatPrice(selectedService.priceInCents)}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400">
                    {selectedBarber?.name} • {selectedDate}{" "}
                    {selectedTime ? `às ${selectedTime}` : "(selecione o horário)"}
                  </p>
                </>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !selectedTime}
              className="w-full cursor-pointer rounded-xl bg-amber-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              {submitting
                ? "Confirmando..."
                : user
                  ? "Confirmar agendamento"
                  : "Entrar para confirmar"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}

export default function AgendarPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <div className="h-96 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
        </div>
      }
    >
      <AgendarContent />
    </Suspense>
  );
}
