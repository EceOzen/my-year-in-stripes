// Remembering the form in this browser, so a reload does not lose it.
import type { Place, TripInput, Unit } from "./types";

export interface SavedForm {
  year: number;
  unit: Unit;
  author: string;
  home: Place | null;
  trips: TripInput[];
}

const KEY = "my-year-in-stripes";

export function saveForm(form: SavedForm): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(form));
  } catch {
    // Private windows may refuse. The app works without it.
  }
}

export function clearForm(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was saved, so there is nothing to clear
  }
}

export function loadForm(): SavedForm | null {
  try {
    const text = localStorage.getItem(KEY);
    return text ? (JSON.parse(text) as SavedForm) : null;
  } catch {
    return null;
  }
}
