// The conductor: connects the page to the other files. Nothing here calculates or draws by itself.
import "./style.css";
import { CityField } from "./cityField";
import { DAY_MS, daysInYear, startOfYear } from "./dates";
import { ISTANBUL_2026 } from "./demo";
import { drawYear } from "./draw";
import { findFacts } from "./facts";
import { clearForm, loadForm, saveForm } from "./storage";
import { TripCard } from "./tripCard";
import type { Trip, TripInput, Unit, YearData } from "./types";
import { buildYear, checkTrip, combine } from "./year";

const MAX_TRIPS = 30;

/**
 * Finds an element and checks its kind, for example byId("year", HTMLSelectElement).
 * "T" is a type parameter: the function returns exactly the kind you asked for.
 */
function byId<T extends HTMLElement>(id: string, kind: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof kind)) throw new Error(`index.html has no matching #${id}`);
  return element;
}

const form = byId("form", HTMLFormElement);
const yearSelect = byId("year", HTMLSelectElement);
const unitSelect = byId("unit", HTMLSelectElement);
const nameInput = byId("name", HTMLInputElement);
const tripsBox = byId("trips", HTMLDivElement);
const addButton = byId("add", HTMLButtonElement);
const drawButton = byId("go", HTMLButtonElement);
const message = byId("msg", HTMLParagraphElement);
const canvas = byId("cv", HTMLCanvasElement);
const caption = byId("cap", HTMLParagraphElement);
const results = byId("done", HTMLDivElement);
const factList = byId("facts", HTMLUListElement);
const saveButton = byId("save", HTMLButtonElement);
const shareButton = byId("share", HTMLButtonElement);
const copyButton = byId("copy", HTMLButtonElement);

const now = new Date();
const thisYear = now.getFullYear();
const yesterday = Date.UTC(thisYear, now.getMonth(), now.getDate()) - DAY_MS;

let cards: TripCard[] = [];
/** The last picture the visitor drew. Null means the example is still showing. */
let current: YearData | null = null;

const selectedYear = () => Number(yearSelect.value);
const selectedUnit = (): Unit => (unitSelect.value === "F" ? "F" : "C");

// ---------- Form ----------

function remember(): void {
  saveForm({
    year: selectedYear(),
    unit: selectedUnit(),
    author: nameInput.value,
    home: home.place,
    trips: cards.map((card) => card.value),
  });
}

function refreshLimits(): void {
  for (const card of cards) card.limitTo(selectedYear());
  addButton.disabled = cards.length >= MAX_TRIPS;
}

function addCard(saved: TripInput | null = null): TripCard {
  const card = new TripCard(tripsBox, saved, remember, (removed) => {
    cards = cards.filter((c) => c !== removed);
    refreshLimits();
    remember();
    addButton.focus();
  });
  cards.push(card);
  refreshLimits();
  return card;
}

/** Reads and checks the form. On a problem it shows a message, moves the focus there and returns null. */
function readTrips(year: number, lastDataDay: number): Trip[] | null {
  const trips: Trip[] = [];
  for (const card of cards) {
    if (card.isEmpty) continue;
    const check = checkTrip(card.value, year, lastDataDay);
    if (!check.ok) {
      message.textContent = check.message;
      card.focus(check.field);
      return null;
    }
    trips.push(check.trip);
  }
  return trips;
}

async function drawFromForm(): Promise<void> {
  message.textContent = "";
  remember();
  if (!home.place) {
    message.textContent = "Pick your home city from the list.";
    home.input.focus();
    return;
  }
  const year = selectedYear();
  // The archive lags a little, so stop at yesterday
  const lastDataDay = Math.min(daysInYear(year) - 1, (yesterday - startOfYear(year)) / DAY_MS);
  const trips = readTrips(year, lastDataDay);
  if (!trips) return;

  drawButton.disabled = true;
  drawButton.textContent = "Fetching your weather…";
  try {
    const data = await buildYear(year, home.place, trips, lastDataDay, nameInput.value.trim());
    if (data.days.every((day) => day.temp === null)) throw new Error("There is no weather data for that year yet.");
    await fontsReady;
    current = data;
    showCurrent();
    if (matchMedia("(max-width: 899px)").matches) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      canvas.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    }
  } catch (error) {
    // "error" can be anything in JavaScript, so check before reading its message
    message.textContent = error instanceof Error ? error.message : "Something went wrong. Try again.";
  } finally {
    drawButton.disabled = false;
    drawButton.textContent = "Draw my year";
  }
}

// ---------- Picture ----------

function showExample(): void {
  const homeTemps = [...ISTANBUL_2026];
  const days = combine(2026, homeTemps, [], []);
  drawYear(canvas, { year: 2026, home: "Istanbul", trips: [], days, homeTemps, author: "" }, selectedUnit(), true);
  canvas.setAttribute("aria-label", "Example stripes: Istanbul in 2026");
}

function showCurrent(): void {
  if (!current) return showExample();
  drawYear(canvas, current, selectedUnit(), current.year >= thisYear - 1);
  const facts = findFacts(current, selectedUnit());
  factList.replaceChildren(
    ...facts.map((fact) => {
      const item = document.createElement("li");
      item.textContent = fact;
      return item;
    }),
  );
  canvas.setAttribute("aria-label", `Climate stripes for ${current.year}. ${facts.join(" ")}`);
  caption.textContent = "Daily means include the night, so they are lower than afternoon highs.";
  results.hidden = false;
}

// ---------- Save, share, copy ----------

function pictureFile(): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(new File([blob], `my-${current?.year ?? "year"}-in-stripes.png`, { type: "image/png" }));
      else reject(new Error("The picture could not be saved."));
    }, "image/png");
  });
}

async function download(): Promise<void> {
  const file = await pictureFile();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

async function share(): Promise<void> {
  try {
    await navigator.share({ files: [await pictureFile()] });
  } catch {
    // Closing the share sheet also lands here. Nothing to fix.
  }
}

async function copyCaption(): Promise<void> {
  if (!current) return;
  const text = [
    `My ${current.year}, in weather. One line per day, coloured by the temperature of the city I was in.`,
    findFacts(current, selectedUnit()).join("\n"),
    `Data: Open-Meteo.com. Inspired by Ed Hawkins’ climate stripes.\nMake yours: ${location.origin}${location.pathname}`,
  ].join("\n\n");
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = "Copied";
  } catch {
    copyButton.textContent = "Copy failed";
  }
  setTimeout(() => (copyButton.textContent = "Copy caption"), 1800);
}

// ---------- Start ----------

const saved = loadForm();

for (let year = new Date(yesterday).getUTCFullYear(); year >= 1950; year--) yearSelect.add(new Option(String(year)));
// In January most people want the year that just ended
yearSelect.value = String(saved?.year ?? (now.getMonth() === 0 ? thisYear - 1 : thisYear));
unitSelect.value = saved?.unit ?? "C";
nameInput.value = saved?.author ?? "";

const home = new CityField(byId("home", HTMLDivElement), "Home city", saved?.home ?? null, remember);
if (saved?.trips.length) saved.trips.forEach((trip) => addCard(trip));
else addCard();

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void drawFromForm();
});
addButton.addEventListener("click", () => addCard().focus());

// The form is remembered between visits, so offer a way to forget it
const resetButton = document.createElement("button");
resetButton.type = "button";
resetButton.className = "rm";
resetButton.textContent = "Start over";
resetButton.addEventListener("click", () => {
  if (!confirm("Clear your home city and all trips?")) return;
  clearForm();
  location.reload();
});
form.append(resetButton);

yearSelect.addEventListener("change", () => {
  refreshLimits();
  remember();
});
unitSelect.addEventListener("change", () => {
  remember();
  showCurrent();
});
nameInput.addEventListener("change", remember);
saveButton.addEventListener("click", () => void download());
shareButton.addEventListener("click", () => void share());
copyButton.addEventListener("click", () => void copyCaption());

// Show "Share" only where the browser can share pictures (mostly phones)
const sample = new File([""], "sample.png", { type: "image/png" });
shareButton.hidden = !navigator.canShare?.({ files: [sample] });

// A canvas does not wait for fonts, so load them before the first drawing
const fontsReady = Promise.allSettled([400, 600, 700].map((weight) => document.fonts.load(`${weight} 20px Stripe`)));
void fontsReady.then(() => {
  if (!current) showExample();
});
