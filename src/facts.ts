// The short sentences under the picture.
import { shortDate } from "./dates";
import { formatTemp } from "./temperature";
import type { Unit, YearData } from "./types";

export function findFacts(data: YearData, unit: Unit): string[] {
  const cityOn = (trip: number | null) => (trip === null ? data.home : (data.trips[trip]?.place.name ?? data.home));

  // flatMap lets us skip days without data and keep the rest as plain numbers
  const known = data.days.flatMap((day, index) =>
    day.temp === null ? [] : [{ temp: day.temp, index, trip: day.trip, city: cityOn(day.trip) }],
  );
  const first = known[0];
  if (!first) return [];

  const coldest = known.reduce((best, day) => (day.temp < best.temp ? day : best), first);
  const warmest = known.reduce((best, day) => (day.temp > best.temp ? day : best), first);
  const daysAway = data.days.filter((day) => day.trip !== null).length;
  const homeMax = Math.max(...data.homeTemps.filter((t) => t !== null));

  const facts = [
    `Coldest day: ${formatTemp(coldest.temp, unit)} in ${coldest.city}, ${shortDate(data.year, coldest.index)}.`,
    `Warmest day: ${formatTemp(warmest.temp, unit)} in ${warmest.city}, ${shortDate(data.year, warmest.index)}.`,
  ];
  if (daysAway > 0) facts.push(`${daysAway} day${daysAway > 1 ? "s" : ""} away from ${data.home}.`);
  if (warmest.trip !== null && warmest.temp > homeMax) {
    facts.push(
      `${warmest.city} on ${shortDate(data.year, warmest.index)} was warmer than any day ${data.home} had (${formatTemp(homeMax, unit)}).`,
    );
  }
  return facts;
}
