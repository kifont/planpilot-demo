import { daysBetween } from "./dates";
import type { Cents, IsoDate } from "./types";

export interface Period {
  start: IsoDate;
  end: IsoDate;
}

/**
 * The share of a period price that covers the days from `today` until the period ends.
 * Today counts as unused. Rounded to the nearest cent.
 */
export function prorate(price: Cents, period: Period, today: IsoDate): Cents {
  const totalDays = daysBetween(period.start, period.end);
  if (totalDays <= 0) {
    throw new RangeError(`Period must end after it starts: ${period.start} to ${period.end}`);
  }
  const daysLeft = Math.min(Math.max(daysBetween(today, period.end), 0), totalDays);
  return Math.round((price * daysLeft) / totalDays);
}
