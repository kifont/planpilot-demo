import type { BillingInterval, IsoDate } from "./types";

const MS_PER_DAY = 86_400_000;

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function toUtc(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / MS_PER_DAY);
}

/** Adds one billing interval. 31 January + 1 month is the last day of February, not 3 March. */
export function addInterval(date: IsoDate, interval: BillingInterval): IsoDate {
  const start = toUtc(date);
  const year = start.getUTCFullYear();
  const month = start.getUTCMonth() + (interval === "year" ? 12 : 1);
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(start.getUTCDate(), lastDayOfMonth);
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

export function formatDateRange(from: IsoDate, to: IsoDate): string {
  return `${shortDate.format(toUtc(from))} to ${shortDate.format(toUtc(to))}`;
}

/** Accepts a calendar day or a full timestamp. */
export function formatDate(date: string): string {
  return longDate.format(new Date(date));
}
