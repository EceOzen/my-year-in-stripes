import { describe, expect, it } from "vitest";
import { dayIndex, daysInYear, isoDate, shortDate } from "../src/dates";
import { findFacts } from "../src/facts";
import { spreadLabels } from "../src/layout";
import { colourAt, colourScale, formatRange, formatTemp } from "../src/temperature";
import type { Place, Trip } from "../src/types";
import { checkTrip, combine } from "../src/year";

const london: Place = { name: "London", lat: 51.5, lon: -0.1 };
const input = { place: london, from: "2026-06-25", to: "2026-06-29", note: " work " };

describe("dates", () => {
  it("knows leap years", () => expect([daysInYear(2026), daysInYear(2028)]).toEqual([365, 366]));
  it("goes to a day number and back", () => {
    expect(dayIndex("2026-03-08", 2026)).toBe(66);
    expect(isoDate(2026, 66)).toBe("2026-03-08");
    expect(shortDate(2026, 66)).toBe("8 Mar");
  });
});

describe("temperature", () => {
  it("converts to Fahrenheit", () => expect(formatTemp(30.3, "F")).toBe("86.5°F"));
  it("never writes minus zero", () => expect(formatTemp(-0.01, "C")).toBe("0.0°C"));
  it("writes ranges", () => expect(formatRange([1.8, 6.7], "C")).toBe("2 to 7°C"));
  it("keeps at least 20 degrees in the colour scale", () => expect(colourScale([26, 30])).toEqual([18, 38]));
  it("starts blue and ends red", () => expect([colourAt(0), colourAt(1)]).toEqual(["rgb(11,60,120)", "rgb(143,10,22)"]));
});

describe("checkTrip", () => {
  it("accepts a good trip", () =>
    expect(checkTrip(input, 2026, 364)).toEqual({
      ok: true,
      trip: { place: london, note: "work", firstDay: 175, lastDay: 179 },
    }));
  it("cuts a trip where the data ends", () => expect(checkTrip(input, 2026, 177)).toMatchObject({ trip: { lastDay: 177 } }));
  it("points at the wrong field", () => {
    expect(checkTrip({ ...input, place: null }, 2026, 364)).toMatchObject({ ok: false, field: "place" });
    expect(checkTrip({ ...input, to: "2026-06-01" }, 2026, 364)).toMatchObject({ ok: false, field: "to" });
    expect(checkTrip({ ...input, from: "2025-06-25" }, 2026, 364)).toMatchObject({ ok: false, field: "from" });
  });
});

describe("a year", () => {
  const trip = (firstDay: number, lastDay: number): Trip => ({ place: london, note: "", firstDay, lastDay });

  it("lets the later trip win when two overlap", () => {
    const days = combine(2026, Array<number>(365).fill(10), [trip(0, 2), trip(2, 3)], [[1, 1, 1], [2, 2]]);
    expect(days.slice(0, 5).map((d) => d.temp)).toEqual([1, 1, 2, 2, 10]);
  });

  it("notices when a trip beat every day at home", () => {
    const homeTemps = Array<number>(365).fill(27.7);
    const trips = [trip(176, 176)];
    const days = combine(2026, homeTemps, trips, [[30.3]]);
    const facts = findFacts({ year: 2026, home: "Istanbul", trips, days, homeTemps, author: "" }, "C");
    expect(facts).toContain("London on 26 Jun was warmer than any day Istanbul had (27.7°C).");
  });
});

describe("spreadLabels", () => {
  it("leaves labels alone when there is room", () => expect(spreadLabels([100, 300], 50, 0, 400)).toEqual([100, 300]));
  it("keeps crowded labels apart and inside", () => {
    const y = spreadLabels([390, 391, 392, 393], 50, 0, 400);
    y.slice(1).forEach((value, i) => expect(value - y[i]!).toBeGreaterThanOrEqual(49.9));
    expect(Math.max(...y)).toBeLessThanOrEqual(400);
  });
});
