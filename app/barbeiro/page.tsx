"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  Phone,
  Plus,
  Scissors,
  UserX,
  XCircle,
} from "lucide-react";
import {
  APPOINTMENT_STATUS_LABELS,
  formatDateBR,
  formatPrice,
  formatTimeBR,
  getTodayBrazilDateString,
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
  client: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
}

interface Service {
  id: string;
  name: string;
  description: string | null;
  priceInCents: number;
  durationMinutes: number;
}

export default function BarbeiroDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<"agenda" | "servicos">("agenda");

  // Estado da Agenda
  const [dateFilter, setDateFilter] = useState("");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingAgenda, setLoadingAgenda] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Estado dos Serviços
  const [services, setServices] = useState<Service[]>([]);
  const [serviceName, setServiceName] = useState("");
  const [serviceDesc, setServiceDesc] = useState("");
  const [servicePrice, setServicePrice] = useState("");
  const [serviceDuration, setServiceDuration] = useState("30");
  const [creatingService, setCreatingService] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  // Verifica se o utilizador autenticado é barbeiro/admin
  useEffect(() => {
    async function checkAuth() {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        router.push("/login");
        return;
      }

      const data = await res.json();
      const role = data.user?.role;
      setAuthorized(role === "BARBER" || role === "ADMIN");
    }

    checkAuth();
  }, [router]);

  const loadAppointments = useCallback(async () => {
    setLoadingAgenda(true);
    try {
      const url = dateFilter
        ? `/api/appointments?date=${encodeURIComponent(dateFilter)}`
        : "/api/appointments";
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAppointments(data.appointments ?? []);
      }
    } finally {
      setLoadingAgenda(false);
    }
  }, [dateFilter]);

  const loadServices = useCallback(async () => {
    const res = await fetch("/api/services", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setServices(data.services ?? []);
    }
  }, []);

  useEffect(() => {
    if (authorized) {
      loadAppointments();
      loadServices();
    }
  }, [authorized, loadAppointments, loadServices]);

  async function handleUpdateStatus(
    id: string,
    status: "COMPLETED" | "CANCELED" | "NO_SHOW"
  ) {
    setFeedback(null);
    setUpdatingId(id);

    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Não foi possível atualizar o status.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message: "Status do agendamento atualizado.",
      });
      await loadAppointments();
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de conexão ao atualizar agendamento.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleCreateService(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);

    const parsedPrice = Number(servicePrice.replace(",", "."));
    const parsedDuration = Number(serviceDuration);

    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setFeedback({ type: "error", message: "Informe um preço válido." });
      return;
    }

    setCreatingService(true);

    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: serviceName,
          description: serviceDesc || undefined,
          priceInCents: Math.round(parsedPrice * 100),
          durationMinutes: parsedDuration,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Não foi possível criar o serviço.",
        });
        return;
      }

      setServiceName("");
      setServiceDesc("");
      setServicePrice("");
      setServiceDuration("30");
      setFeedback({
        type: "success",
        message: "Novo serviço adicionado ao catálogo!",
      });
      await loadServices();
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de conexão ao criar serviço.",
      });
    } finally {
      setCreatingService(false);
    }
  }

  if (authorized === null) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-72 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8">
          <h1 className="text-xl font-bold text-zinc-100">Acesso restrito</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Esta área é exclusiva para barbeiros e administradores.
          </p>
          <Link
            href="/agendar"
            className="mt-5 inline-block rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950"
          >
            Ir para agendamento
          </Link>
        </div>
      </div>
    );
  }

  // Métricas rápidas com base na listagem atual
  const scheduledCount = appointments.filter(
    (a) => a.status === "SCHEDULED"
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "COMPLETED"
  ).length;
  const estimatedRevenue = appointments
    .filter((a) => a.status === "SCHEDULED" || a.status === "COMPLETED")
    .reduce((acc, a) => acc + a.service.priceInCents, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-100">
            Painel do Barbeiro
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Gerencie seus atendimentos, acompanhe o faturamento e cadastre
            serviços.
          </p>
        </div>

        {/* Abas */}
        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("agenda")}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "agenda"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            Agenda
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("servicos")}
            className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "servicos"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-300 hover:text-white"
            }`}
          >
            Serviços ({services.length})
          </button>
        </div>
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

      {activeTab === "agenda" ? (
        <>
          {/* Cards de métricas */}
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Agendados</span>
                <Calendar className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-zinc-100">
                {scheduledCount}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Concluídos</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-zinc-100">
                {completedCount}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Receita prevista / realizada</span>
                <DollarSign className="h-4 w-4 text-amber-400" />
              </div>
              <p className="mt-2 text-2xl font-bold text-amber-400">
                {formatPrice(estimatedRevenue)}
              </p>
            </div>
          </div>

          {/* Barra de filtro por data */}
          <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <label htmlFor="agendaDate" className="text-xs font-medium text-zinc-400">
              Filtrar por data:
            </label>
            <input
              id="agendaDate"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setDateFilter(getTodayBrazilDateString())}
              className="cursor-pointer rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-amber-500/50"
            >
              Hoje
            </button>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                Mostrar todos os dias
              </button>
            )}
          </div>

          {/* Lista da agenda */}
          {loadingAgenda ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50"
                />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-10 text-center text-sm text-zinc-400">
              Nenhum agendamento encontrado para o filtro selecionado.
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((appointment) => {
                const statusInfo =
                  APPOINTMENT_STATUS_LABELS[appointment.status] ?? {
                    label: appointment.status,
                    badgeClass: "bg-zinc-800 text-zinc-300 border-zinc-700",
                  };

                return (
                  <div
                    key={appointment.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 lg:flex-row lg:items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-base font-semibold text-zinc-100">
                          {appointment.client.name}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Scissors className="h-3.5 w-3.5 text-amber-400" />
                          {appointment.service.name} (
                          {formatPrice(appointment.service.priceInCents)})
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-amber-400" />
                          {formatDateBR(appointment.startsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-amber-400" />
                          {formatTimeBR(appointment.startsAt)} –{" "}
                          {formatTimeBR(appointment.endsAt)}
                        </span>
                        {appointment.client.phone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 text-amber-400" />
                            {appointment.client.phone}
                          </span>
                        )}
                      </div>

                      {appointment.notes && (
                        <p className="text-xs italic text-zinc-500">
                          Obs: {appointment.notes}
                        </p>
                      )}
                    </div>

                    {appointment.status === "SCHEDULED" && (
                      <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-3 lg:border-t-0 lg:pt-0">
                        <button
                          type="button"
                          disabled={updatingId === appointment.id}
                          onClick={() =>
                            handleUpdateStatus(appointment.id, "COMPLETED")
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Concluir
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === appointment.id}
                          onClick={() =>
                            handleUpdateStatus(appointment.id, "NO_SHOW")
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-700 disabled:opacity-50"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          Falta
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === appointment.id}
                          onClick={() =>
                            handleUpdateStatus(appointment.id, "CANCELED")
                          }
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-500/20 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Aba de Serviços */
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-3">
            <h2 className="text-lg font-semibold text-zinc-100">
              Serviços Ativos
            </h2>
            {services.map((service) => (
              <div
                key={service.id}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <div>
                  <p className="font-semibold text-zinc-100">{service.name}</p>
                  {service.description && (
                    <p className="mt-0.5 text-xs text-zinc-400">
                      {service.description}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-zinc-500">
                    Duração: {service.durationMinutes} min
                  </p>
                </div>
                <span className="text-base font-bold text-amber-400">
                  {formatPrice(service.priceInCents)}
                </span>
              </div>
            ))}
          </div>

          <div className="lg:col-span-2">
            <form
              onSubmit={handleCreateService}
              className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6"
            >
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-zinc-100">
                <Plus className="h-5 w-5 text-amber-400" />
                Novo Serviço
              </h2>

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="serviceName"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Nome do serviço
                  </label>
                  <input
                    id="serviceName"
                    type="text"
                    required
                    minLength={2}
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder="Ex: Sobrancelha na Navalha"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="serviceDesc"
                    className="mb-1 block text-xs font-medium text-zinc-300"
                  >
                    Descrição{" "}
                    <span className="text-zinc-500">(opcional)</span>
                  </label>
                  <input
                    id="serviceDesc"
                    type="text"
                    value={serviceDesc}
                    onChange={(e) => setServiceDesc(e.target.value)}
                    placeholder="Ex: Alinhamento completo com navalha"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="servicePrice"
                      className="mb-1 block text-xs font-medium text-zinc-300"
                    >
                      Preço (R$)
                    </label>
                    <input
                      id="servicePrice"
                      type="text"
                      required
                      value={servicePrice}
                      onChange={(e) => setServicePrice(e.target.value)}
                      placeholder="Ex: 25,00"
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="serviceDuration"
                      className="mb-1 block text-xs font-medium text-zinc-300"
                    >
                      Duração (min)
                    </label>
                    <select
                      id="serviceDuration"
                      value={serviceDuration}
                      onChange={(e) => setServiceDuration(e.target.value)}
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                    >
                      <option value="15">15 min</option>
                      <option value="30">30 min</option>
                      <option value="45">45 min</option>
                      <option value="60">60 min</option>
                      <option value="90">90 min</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingService}
                  className="w-full cursor-pointer rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
                >
                  {creatingService ? "Salvando..." : "Adicionar serviço"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
