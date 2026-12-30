// The only file that talks to the internet.
import type { Place } from "./types";

export interface CityResult extends Place {
  /** For example "Sivas, Republic of Türkiye". */
  region: string;
}

// We describe only the parts of the replies we use.
// TypeScript cannot check what a server really sends: "as" below is a promise we make, not a test.
interface GeocodingReply {
  results?: { name: string; latitude: number; longitude: number; admin1?: string; country?: string }[];
}
interface ArchiveReply {
  daily: { temperature_2m_mean: (number | null)[] };
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const params = new URLSearchParams({ name: query, count: "6", language: "en", format: "json" });
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  if (!response.ok) throw new Error("City search failed");
  const reply = (await response.json()) as GeocodingReply;
  return (reply.results ?? []).map((r) => ({
    name: r.name,
    lat: r.latitude,
    lon: r.longitude,
    // A Set drops repeats such as "Singapore, Singapore"
    region: [...new Set([r.admin1, r.country])].filter(Boolean).join(", "),
  }));
}

// Remember answers, so pressing the button twice does not ask twice
const cache = new Map<string, (number | null)[]>();

/** Daily mean temperatures in °C, one per day from "from" to "to" (both "YYYY-MM-DD", both included). */
export async function dailyMeans(place: Place, from: string, to: string): Promise<(number | null)[]> {
  const params = new URLSearchParams({
    latitude: String(place.lat),
    longitude: String(place.lon),
    start_date: from,
    end_date: to,
    daily: "temperature_2m_mean",
    timezone: "auto",
  });
  const url = `https://archive-api.open-meteo.com/v1/archive?${params}`;
  const known = cache.get(url);
  if (known) return known;

  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Could not reach the weather service. Check your connection and try again.");
  }
  if (response.status === 429) throw new Error("The free weather service is busy right now. Wait a minute and try again.");
  if (!response.ok) throw new Error(`The weather service could not answer for ${place.name}. Try again in a moment.`);

  const reply = (await response.json()) as ArchiveReply;
  cache.set(url, reply.daily.temperature_2m_mean);
  return reply.daily.temperature_2m_mean;
}
