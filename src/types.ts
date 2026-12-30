// The shapes of the data that travels through the app.
// Read this file first: every other file speaks in these words.

export type Unit = "C" | "F";

/** A city picked from the search list. */
export interface Place {
  name: string;
  lat: number;
  lon: number;
}

/** A trip as the visitor typed it. Dates are "YYYY-MM-DD" and may still be empty. */
export interface TripInput {
  place: Place | null;
  from: string;
  to: string;
  note: string;
}

/** A trip after validation: the city is certain and days are numbers (0 = 1 January). */
export interface Trip {
  place: Place;
  note: string;
  firstDay: number;
  lastDay: number;
}

/** One line of the picture. */
export interface Day {
  /** Daily mean in °C, or null when there is no data yet. */
  temp: number | null;
  /** Index into YearData.trips, or null for a day at home. */
  trip: number | null;
}

/** Everything needed to draw the picture and write the facts. */
export interface YearData {
  year: number;
  home: string;
  trips: Trip[];
  days: Day[];
  /** What home was like all year, including the days spent elsewhere. */
  homeTemps: (number | null)[];
  author: string;
}
