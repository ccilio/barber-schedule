export function formatPrice(priceInCents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(priceInCents / 100);
}

export function formatDateBR(isoString: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(isoString));
}

export function formatTimeBR(isoString: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(isoString));
}

export function getTodayBrazilDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  0: "Dom",
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
};

export const APPOINTMENT_STATUS_LABELS: Record<
  string,
  { label: string; badgeClass: string }
> = {
  SCHEDULED: {
    label: "Agendado",
    badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  },
  COMPLETED: {
    label: "Concluído",
    badgeClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
  CANCELED: {
    label: "Cancelado",
    badgeClass: "bg-red-500/15 text-red-400 border-red-500/30",
  },
  NO_SHOW: {
    label: "Não compareceu",
    badgeClass: "bg-zinc-500/20 text-zinc-300 border-zinc-500/30",
  },
};
