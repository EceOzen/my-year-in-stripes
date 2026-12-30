// Turning temperatures into text and colours.
import type { Unit } from "./types";

export const convert = (celsius: number, unit: Unit): number => (unit === "F" ? (celsius * 9) / 5 + 32 : celsius);

function round(celsius: number, unit: Unit, digits: number): string {
  const text = convert(celsius, unit).toFixed(digits);
  // Avoid "-0", and use a real minus sign
  return Number(text) === 0 ? text.replace("-", "") : text.replace("-", "−");
}

export const formatTemp = (celsius: number, unit: Unit, digits = 1): string => `${round(celsius, unit, digits)}°${unit}`;

/** For example "2 to 7°C". */
export function formatRange(temps: number[], unit: Unit): string {
  const low = round(Math.min(...temps), unit, 0);
  const high = round(Math.max(...temps), unit, 0);
  return `${low === high ? low : `${low} to ${high}`}°${unit}`;
}

/** Lowest and highest value of the colour scale. */
export function colourScale(temps: number[]): [low: number, high: number] {
  const low = Math.floor(Math.min(...temps));
  const high = Math.ceil(Math.max(...temps));
  if (high - low >= 20) return [low, high];
  // Keep at least 20 degrees of range, so mild climates are not exaggerated
  const start = Math.floor((low + high) / 2 - 10);
  return [start, start + 20];
}

type RGB = [red: number, green: number, blue: number];

const STOPS: RGB[] = [
  [11, 60, 120], [33, 113, 181], [107, 174, 214], [198, 219, 239],
  [253, 217, 196], [251, 138, 98], [224, 52, 38], [143, 10, 22],
];

/** 0 is the coldest blue, 1 the hottest red. Values in between are blended. */
export function colourAt(position: number): string {
  const x = Math.max(0, Math.min(1, position)) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(x));
  // "!" tells TypeScript the item exists. The line above guarantees it.
  const from = STOPS[i]!;
  const to = STOPS[i + 1]!;
  const mixed = from.map((channel, k) => Math.round(channel + (to[k]! - channel) * (x - i)));
  return `rgb(${mixed.join(",")})`;
}
