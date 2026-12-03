import type { Log, Period, Ring } from "./model";

export const DAY_MS = 86_400_000;

export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Weeks start on Monday. */
export function startOfWeek(t: number): number {
  const d = new Date(startOfDay(t));
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

export function periodStart(period: Period, t: number): number {
  return period === "day" ? startOfDay(t) : startOfWeek(t);
}

function shift(start: number, period: Period, direction: 1 | -1): number {
  // Step by calendar days, not milliseconds, so daylight saving doesn't break periods.
  const d = new Date(start);
  d.setDate(d.getDate() + direction * (period === "day" ? 1 : 7));
  return d.getTime();
}

export const nextPeriodStart = (period: Period, start: number) => shift(start, period, 1);
export const prevPeriodStart = (period: Period, start: number) => shift(start, period, -1);

export function totalBetween(logs: Log[], ringId: string, from: number, to: number): number {
  let sum = 0;
  for (const log of logs) {
    if (!log.deleted && log.ringId === ringId && log.at >= from && log.at < to) sum += log.amount;
  }
  return sum;
}

export function currentTotal(ring: Ring, logs: Log[], now: number): number {
  const start = periodStart(ring.period, now);
  return totalBetween(logs, ring.id, start, nextPeriodStart(ring.period, start));
}

/** Consecutive closed periods, counting the current one only once it's closed. */
export function streak(ring: Ring, logs: Log[], now: number): number {
  const sums = new Map<number, number>();
  for (const log of logs) {
    if (log.deleted || log.ringId !== ring.id) continue;
    const key = periodStart(ring.period, log.at);
    sums.set(key, (sums.get(key) ?? 0) + log.amount);
  }
  let start = periodStart(ring.period, now);
  let count = 0;
  if ((sums.get(start) ?? 0) >= ring.target) count++;
  start = prevPeriodStart(ring.period, start);
  while ((sums.get(start) ?? 0) >= ring.target && count < 1000) {
    count++;
    start = prevPeriodStart(ring.period, start);
  }
  return count;
}

export function lastNDays(n: number, now: number): number[] {
  const today = startOfDay(now);
  const days: number[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d.getTime());
  }
  return days;
}
