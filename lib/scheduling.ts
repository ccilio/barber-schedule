const BRAZIL_OFFSET = "-03:00";
const MIN_CANCEL_HOURS = 2;

export interface ScheduleWindow {
  startTime: string;
  endTime: string;
  breakStart: string | null;
  breakEnd: string | null;
}

export interface BookedInterval {
  startsAt: Date;
  endsAt: Date;
}

export interface AvailableSlot {
  time: string;
  startsAt: string;
  endsAt: string;
}

export function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;

  const [year, month, day] = dateStr.split("-").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));

  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export function parseTimeToMinutes(timeStr: string): number {
  if (!/^\d{2}:\d{2}$/.test(timeStr)) {
    throw new Error(`Horário inválido: ${timeStr}`);
  }

  const [hours, minutes] = timeStr.split(":").map(Number);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error(`Horário fora do intervalo: ${timeStr}`);
  }

  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function buildBrazilDateTime(dateStr: string, timeStr: string): Date {
  return new Date(`${dateStr}T${timeStr}:00${BRAZIL_OFFSET}`);
}

export function getDayOfWeekFromDateString(dateStr: string): number {
  return new Date(`${dateStr}T12:00:00${BRAZIL_OFFSET}`).getUTCDay();
}

export function getBrazilDayBounds(dateStr: string) {
  return {
    dayStart: new Date(`${dateStr}T00:00:00${BRAZIL_OFFSET}`),
    dayEnd: new Date(`${dateStr}T23:59:59.999${BRAZIL_OFFSET}`),
  };
}

export function hasTimeOverlap(
  startA: number | Date,
  endA: number | Date,
  startB: number | Date,
  endB: number | Date
): boolean {
  return startA < endB && endA > startB;
}

export function validateWithinSchedule(
  timeStr: string,
  durationMinutes: number,
  schedule: ScheduleWindow
): boolean {
  const startMinutes = parseTimeToMinutes(timeStr);
  const endMinutes = startMinutes + durationMinutes;
  const workStart = parseTimeToMinutes(schedule.startTime);
  const workEnd = parseTimeToMinutes(schedule.endTime);

  if (startMinutes < workStart || endMinutes > workEnd) {
    return false;
  }

  if (schedule.breakStart && schedule.breakEnd) {
    const breakStart = parseTimeToMinutes(schedule.breakStart);
    const breakEnd = parseTimeToMinutes(schedule.breakEnd);

    if (hasTimeOverlap(startMinutes, endMinutes, breakStart, breakEnd)) {
      return false;
    }
  }

  return true;
}

export function calculateAvailableSlots(params: {
  date: string;
  durationMinutes: number;
  schedule: ScheduleWindow;
  existingAppointments: BookedInterval[];
  now?: Date;
  stepMinutes?: number;
}): AvailableSlot[] {
  const {
    date,
    durationMinutes,
    schedule,
    existingAppointments,
    now = new Date(),
    stepMinutes = 30,
  } = params;

  const workStart = parseTimeToMinutes(schedule.startTime);
  const workEnd = parseTimeToMinutes(schedule.endTime);
  const breakStart = schedule.breakStart
    ? parseTimeToMinutes(schedule.breakStart)
    : null;
  const breakEnd = schedule.breakEnd
    ? parseTimeToMinutes(schedule.breakEnd)
    : null;

  const slots: AvailableSlot[] = [];

  for (
    let slotStart = workStart;
    slotStart + durationMinutes <= workEnd;
    slotStart += stepMinutes
  ) {
    const slotEnd = slotStart + durationMinutes;

    // Ignora horários que invadem o intervalo de almoço
    if (
      breakStart !== null &&
      breakEnd !== null &&
      hasTimeOverlap(slotStart, slotEnd, breakStart, breakEnd)
    ) {
      continue;
    }

    const time = formatMinutesToTime(slotStart);
    const startsAt = buildBrazilDateTime(date, time);
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60 * 1000);

    // Bloqueia horários que já passaram
    if (startsAt <= now) {
      continue;
    }

    // Bloqueia se houver conflito com qualquer agendamento já marcado
    const hasConflict = existingAppointments.some((appointment) =>
      hasTimeOverlap(startsAt, endsAt, appointment.startsAt, appointment.endsAt)
    );

    if (hasConflict) {
      continue;
    }

    slots.push({
      time,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
    });
  }

  return slots;
}

export function canClientCancelAppointment(
  startsAt: Date,
  now: Date = new Date()
): boolean {
  const minDiffMs = MIN_CANCEL_HOURS * 60 * 60 * 1000;
  return startsAt.getTime() - now.getTime() >= minDiffMs;
}
