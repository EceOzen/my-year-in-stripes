// Date helpers. Everything is in UTC, so daylight saving can never shift a day.

export const DAY_MS = 86_400_000;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export const startOfYear = (year: number): number => Date.UTC(year, 0, 1);

/** 365 or 366. */
export const daysInYear = (year: number): number => (startOfYear(year + 1) - startOfYear(year)) / DAY_MS;

/** "2026-03-08" becomes 66 in 2026. Can be negative or too big if the date is in another year. */
export const dayIndex = (date: string, year: number): number =>
  (Date.parse(`${date}T00:00:00Z`) - startOfYear(year)) / DAY_MS;

/** The reverse of dayIndex: 66 becomes "2026-03-08". */
export const isoDate = (year: number, index: number): string =>
  new Date(startOfYear(year) + index * DAY_MS).toISOString().slice(0, 10);

/** 66 becomes "8 Mar". */
export function shortDate(year: number, index: number): string {
  const date = new Date(startOfYear(year) + index * DAY_MS);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}
