// The heart of the app: from what the visitor typed to 365 days of temperatures.
// No page and no drawing in here, so another program (an MCP server, say) can reuse it.
import { dayIndex, daysInYear, isoDate, shortDate } from "./dates";
import { dailyMeans } from "./openMeteo";
import type { Day, Place, Trip, TripInput, YearData } from "./types";

export type TripField = "place" | "from" | "to";

/**
 * Either a clean trip or a problem, never both.
 * After checking "ok", TypeScript knows which one it is (a "discriminated union").
 */
export type TripCheck = { ok: true; trip: Trip } | { ok: false; field: TripField; message: string };

/** lastDataDay is the last day of the year that has weather data. */
export function checkTrip(input: TripInput, year: number, lastDataDay: number): TripCheck {
  const problem = (field: TripField, message: string): TripCheck => ({ ok: false, field, message });

  if (!input.place) return problem("place", "Pick the trip’s city from the list.");
  const city = input.place.name;
  if (!input.from) return problem("from", `Add the first day in ${city}.`);
  if (!input.to) return problem("to", `Add the last day in ${city}.`);

  const firstDay = dayIndex(input.from, year);
  const lastDay = dayIndex(input.to, year);
  const inYear = (day: number) => day >= 0 && day < daysInYear(year);

  if (!inYear(firstDay)) return problem("from", `The first day in ${city} is not in ${year}.`);
  if (!inYear(lastDay)) return problem("to", `The last day in ${city} is not in ${year}.`);
  if (lastDay < firstDay) return problem("to", `The last day in ${city} is before the first day.`);
  if (firstDay > lastDataDay) {
    return problem("from", `There is no weather yet for ${city}. Data ends on ${shortDate(year, lastDataDay)}.`);
  }
  return {
    ok: true,
    trip: { place: input.place, note: input.note.trim(), firstDay, lastDay: Math.min(lastDay, lastDataDay) },
  };
}

/** Lay the trips over the year at home. If two overlap, the later one in the list wins. */
export function combine(
  year: number,
  homeTemps: (number | null)[],
  trips: Trip[],
  tripTemps: (number | null)[][],
): Day[] {
  const days: Day[] = Array.from({ length: daysInYear(year) }, (_, i) => ({ temp: homeTemps[i] ?? null, trip: null }));
  trips.forEach((trip, t) => {
    for (let day = trip.firstDay; day <= trip.lastDay; day++) {
      days[day] = { temp: tripTemps[t]?.[day - trip.firstDay] ?? null, trip: t };
    }
  });
  return days;
}

/** Fetch all the weather at once and build the year. */
export async function buildYear(
  year: number,
  home: Place,
  trips: Trip[],
  lastDataDay: number,
  author: string,
): Promise<YearData> {
  const [homeTemps, tripTemps] = await Promise.all([
    dailyMeans(home, isoDate(year, 0), isoDate(year, lastDataDay)),
    Promise.all(trips.map((t) => dailyMeans(t.place, isoDate(year, t.firstDay), isoDate(year, t.lastDay)))),
  ]);
  return { year, home: home.name, trips, homeTemps, author, days: combine(year, homeTemps, trips, tripTemps) };
}
