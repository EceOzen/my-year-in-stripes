// Finding the interesting days, and the short sentences about them.
import { shortDate } from "./dates";
import { formatTemp } from "./temperature";
import type { Unit, YearData } from "./types";

/** One notable day. */
export interface Highlight {
  temp: number;
  city: string;
  /** For example "26 Jun". */
  date: string;
}

export interface Summary {
  coldest: Highlight;
  warmest: Highlight;
  daysAway: number;
  /** The warmest day at home, but only when a trip was warmer than all of them. */
  beatenHomeMax: number | null;
}

/** Null when the year has no data at all. */
export function summarise(data: YearData): Summary | null {
  const cityOn = (trip: number | null) => (trip === null ? data.home : (data.trips[trip]?.place.name ?? data.home));

  // flatMap lets us skip days without data and keep the rest as plain numbers
  const known = data.days.flatMap((day, index) =>
    day.temp === null
      ? []
      : [{ temp: day.temp, trip: day.trip, city: cityOn(day.trip), date: shortDate(data.year, index) }],
  );
  const first = known[0];
  if (!first) return null;

  const coldest = known.reduce((best, day) => (day.temp < best.temp ? day : best), first);
  const warmest = known.reduce((best, day) => (day.temp > best.temp ? day : best), first);
  const homeMax = Math.max(...data.homeTemps.filter((t) => t !== null));
  return {
    coldest,
    warmest,
    daysAway: data.days.filter((day) => day.trip !== null).length,
    beatenHomeMax: warmest.trip !== null && warmest.temp > homeMax ? homeMax : null,
  };
}

/** The surprise, if there is one: a trip that was warmer than home ever got. */
export function surprise(data: YearData, summary: Summary, unit: Unit): string | null {
  if (summary.beatenHomeMax === null) return null;
  const { city, date } = summary.warmest;
  return `${city} on ${date} was warmer than any day ${data.home} had (${formatTemp(summary.beatenHomeMax, unit)}).`;
}

export function findFacts(data: YearData, unit: Unit): string[] {
  const summary = summarise(data);
  if (!summary) return [];
  const { coldest, warmest, daysAway } = summary;
  const facts = [
    `Coldest day: ${formatTemp(coldest.temp, unit)} in ${coldest.city}, ${coldest.date}.`,
    `Warmest day: ${formatTemp(warmest.temp, unit)} in ${warmest.city}, ${warmest.date}.`,
  ];
  if (daysAway > 0) facts.push(`${daysAway} day${daysAway > 1 ? "s" : ""} away from ${data.home}.`);
  const extra = surprise(data, summary, unit);
  if (extra) facts.push(extra);
  return facts;
}
