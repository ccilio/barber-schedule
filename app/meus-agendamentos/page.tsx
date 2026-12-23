"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Calendar, Clock, Plus, Scissors, User, XCircle } from "lucide-react";
import {
  APPOINTMENT_STATUS_LABELS,
  formatDateBR,
  formatPrice,
  formatTimeBR,
} from "@/lib/format";

interface Appointment {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  notes: string | null;
  service: {
    id: string;
    name: string;
    priceInCents: number;
    durationMinutes: number;
  };
  barber: {
    id: string;
    name: string;
  };
}

export default function MeusAgendamentosPage() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelingId, setCancelingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const loadAppointments = useCallback(async () => {
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      const data = await res.json();
      setAppointments(data.appointments ?? []);
    } catch {
      setFeedback({
        type: "error",
        message: "Não foi possível carregar seus agendamentos.",
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  async function handleCancel(id: string) {
    setFeedback(null);
    setCancelingId(id);

    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELED" }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Não foi possível cancelar o agendamento.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message: "Agendamento cancelado com sucesso.",
      });
      await loadAppointments();
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de conexão ao tentar cancelar.",
      });
    } finally {
      setCancelingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">
            Meus Agendamentos
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Acompanhe suas reservas. Cancelamentos são permitidos com até 2
            horas de antecedência.
          </p>
        </div>

        <Link
          href="/agendar"
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" />
          Novo agendamento
        </Link>
      </div>

      {feedback && (
        <div
          className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50"
            />
          ))}
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-10 text-center">
          <Scissors className="mx-auto h-10 w-10 text-zinc-600" />
          <h2 className="mt-4 text-lg font-semibold text-zinc-200">
            Você ainda não tem agendamentos
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Escolha um serviço e reserve o seu próximo corte agora mesmo.
          </p>
          <Link
            href="/agendar"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400"
          >
            Agendar agora
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appointment) => {
            const statusInfo = APPOINTMENT_STATUS_LABELS[appointment.status] ?? {
              label: appointment.status,
              badgeClass: "bg-zinc-800 text-zinc-300 border-zinc-700",
            };

            return (
              <div
                key={appointment.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base font-semibold text-zinc-100">
                      {appointment.service.name}
                    </h2>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-amber-400" />
                      {formatDateBR(appointment.startsAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-amber-400" />
                      {formatTimeBR(appointment.startsAt)} –{" "}
                      {formatTimeBR(appointment.endsAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-amber-400" />
                      {appointment.barber.name}
                    </span>
                  </div>

                  {appointment.notes && (
                    <p className="text-xs italic text-zinc-500">
                      Obs: {appointment.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-zinc-800 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <span className="text-base font-bold text-amber-400">
                    {formatPrice(appointment.service.priceInCents)}
                  </span>

                  {appointment.status === "SCHEDULED" && (
                    <button
                      type="button"
                      disabled={cancelingId === appointment.id}
                      onClick={() => handleCancel(appointment.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {cancelingId === appointment.id
                        ? "Cancelando..."
                        : "Cancelar"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
