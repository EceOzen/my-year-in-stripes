// Painting the picture on a canvas.
import { DAY_MS, shortDate, startOfYear } from "./dates";
import { summarise, surprise } from "./facts";
import { spreadLabels } from "./layout";
import { colourAt, colourScale, formatRange, formatTemp } from "./temperature";
import type { Unit, YearData } from "./types";

// Positions are for a 1080 x 1350 picture. The canvas is twice that, so it stays sharp.
const WIDTH = 1080;
const HEIGHT = 1350;
const LEFT = 130;
const HOME_RIGHT = 590;
const AWAY_RIGHT = 715;
const TOP = 326;
const STRIPES_HEIGHT = 862;
const LABEL_X = 750;

const BACKGROUND = "#0c1220";
const TEXT = "#f2f4f8";
const MUTED = "#a7b2c6";
const NO_DATA = "#182237";
const COLD = "#6baed6";
const WARM = "#fb8a62";

interface TextStyle {
  size: number;
  colour?: string;
  weight?: 400 | 600 | 700;
  align?: CanvasTextAlign;
  /** Longer text is cut with "…". */
  maxWidth?: number;
}

/** Writes one line of text and returns its width. */
function write(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, style: TextStyle): number {
  const { size, colour = TEXT, weight = 400, align = "left", maxWidth = Infinity } = style;
  ctx.font = `${weight} ${size}px Stripe, system-ui, sans-serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  if (ctx.measureText(text).width > maxWidth) {
    while (text.length > 1 && ctx.measureText(`${text}…`).width > maxWidth) text = text.slice(0, -1);
    text = `${text.trimEnd()}…`;
  }
  ctx.fillText(text, x, y);
  return ctx.measureText(text).width;
}

export function drawYear(canvas: HTMLCanvasElement, data: YearData, unit: Unit, showNextYear: boolean): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw the picture.");
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  ctx.scale(2, 2);
  ctx.textBaseline = "middle";
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  write(ctx, `My ${data.year}, in weather`, 70, 88, { size: 62, weight: 700 });
  write(ctx, "One line per day, coloured by the temperature of the city I was in.", 70, 148, { size: 26, colour: MUTED });

  const dayHeight = STRIPES_HEIGHT / data.days.length;
  const yOf = (day: number) => TOP + day * dayHeight;
  const scale = colourScale(data.days.map((d) => d.temp).filter((t) => t !== null));

  drawHighlights(ctx, data, unit);
  drawStripes(ctx, data, scale, yOf);
  drawMonths(ctx, data.year, yOf);
  drawHomeLabel(ctx, data, yOf);
  drawTripLabels(ctx, data, unit, yOf);
  if (showNextYear) drawNextYear(ctx, data.year + 1);
  drawFooter(ctx, data, unit, scale);
}

/** The big numbers under the title, and the surprise if there is one. */
function drawHighlights(ctx: CanvasRenderingContext2D, data: YearData, unit: Unit): void {
  const summary = summarise(data);
  if (!summary) return;
  const { coldest, warmest, daysAway } = summary;
  const items = [
    { value: formatTemp(coldest.temp, unit), label: `coldest: ${coldest.city}, ${coldest.date}`, colour: COLD },
    { value: formatTemp(warmest.temp, unit), label: `warmest: ${warmest.city}, ${warmest.date}`, colour: WARM },
  ];
  if (daysAway > 0) items.push({ value: String(daysAway), label: `day${daysAway > 1 ? "s" : ""} away from ${data.home}`, colour: TEXT });
  items.forEach(({ value, label, colour }, i) => {
    const x = 70 + i * 325;
    write(ctx, value, x, 212, { size: 42, weight: 700, colour });
    write(ctx, label, x, 247, { size: 20, colour: MUTED, maxWidth: 305 });
  });
  const extra = surprise(data, summary, unit);
  if (extra) write(ctx, extra, 70, 289, { size: 22, weight: 600, maxWidth: 940 });
}

type YOf = (day: number) => number;

function drawStripes(ctx: CanvasRenderingContext2D, data: YearData, [low, high]: [number, number], yOf: YOf): void {
  // Snap to real pixels, or thin gaps show between the lines
  const snap = (y: number) => Math.round(y * 2) / 2;
  data.days.forEach(({ temp, trip }, i) => {
    const y = snap(yOf(i));
    const right = trip === null ? HOME_RIGHT : AWAY_RIGHT;
    ctx.fillStyle = temp === null ? NO_DATA : colourAt((temp - low) / (high - low));
    ctx.fillRect(LEFT, y, right - LEFT, snap(yOf(i + 1)) - y);
  });
}

function drawMonths(ctx: CanvasRenderingContext2D, year: number, yOf: YOf): void {
  [..."JFMAMJJASOND"].forEach((letter, month) => {
    const start = (Date.UTC(year, month, 1) - startOfYear(year)) / DAY_MS;
    const end = (Date.UTC(year, month + 1, 1) - startOfYear(year)) / DAY_MS;
    write(ctx, letter, LEFT - 18, yOf((start + end) / 2), { size: 22, colour: MUTED, align: "right" });
  });
}

/** The home label sits in the middle of the longest stretch at home. */
function drawHomeLabel(ctx: CanvasRenderingContext2D, data: YearData, yOf: YOf): void {
  let best = { start: 0, length: 0 };
  let length = 0;
  data.days.forEach((day, i) => {
    length = day.trip === null && day.temp !== null ? length + 1 : 0;
    if (length > best.length) best = { start: i - length + 1, length };
  });
  if (best.length < 16) return;

  const y = yOf(best.start + best.length / 2);
  const text = `${data.home}, home`;
  ctx.font = "600 25px Stripe, system-ui, sans-serif";
  const width = Math.min(400, ctx.measureText(text).width);
  ctx.fillStyle = BACKGROUND;
  ctx.beginPath();
  ctx.roundRect(LEFT + 16, y - 22, width + 28, 44, 8);
  ctx.fill();
  write(ctx, text, LEFT + 30, y + 1, { size: 25, weight: 600, maxWidth: 400 });
}

function drawTripLabels(ctx: CanvasRenderingContext2D, data: YearData, unit: Unit, yOf: YOf): void {
  const labels = data.trips
    .map((trip, t) => {
      // A trip fully covered by another one has no days left, and gets no label
      const own = data.days.flatMap((d, i) => (d.trip === t && d.temp !== null ? [{ i, temp: d.temp }] : []));
      return { trip, temps: own.map((d) => d.temp), first: own[0]?.i ?? 0, last: own.at(-1)?.i ?? 0 };
    })
    .filter((label) => label.temps.length > 0)
    .sort((a, b) => a.first - b.first);

  const twoLines = labels.length * 64 <= STRIPES_HEIGHT;
  const gap = twoLines ? 64 : Math.min(34, STRIPES_HEIGHT / labels.length);
  const centres = labels.map((label) => yOf((label.first + label.last + 1) / 2));
  const spots = spreadLabels(centres, gap, TOP + gap / 2 - 6, TOP + STRIPES_HEIGHT - gap / 2 + 6);

  labels.forEach(({ trip, temps }, i) => {
    const y = spots[i]!;
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(AWAY_RIGHT + 4, centres[i]!);
    ctx.lineTo(AWAY_RIGHT + 16, y);
    ctx.lineTo(AWAY_RIGHT + 26, y);
    ctx.stroke();

    const range = formatRange(temps, unit);
    if (twoLines) {
      const detail = trip.note || `${temps.length} day${temps.length > 1 ? "s" : ""}, ${range}`;
      write(ctx, trip.place.name, LABEL_X, y - 13, { size: 25, weight: 600, maxWidth: 295 });
      write(ctx, detail, LABEL_X, y + 15, { size: 20, colour: MUTED, maxWidth: 295 });
    } else {
      const size = Math.min(22, gap * 0.72);
      const width = write(ctx, trip.place.name, LABEL_X, y, { size, weight: 600, maxWidth: 190 });
      write(ctx, range, LABEL_X + width + 10, y, { size: size * 0.86, colour: MUTED, maxWidth: 285 - width });
    }
  });
}

function drawNextYear(ctx: CanvasRenderingContext2D, year: number): void {
  const y = TOP + STRIPES_HEIGHT + 10;
  ctx.strokeStyle = TEXT;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(LEFT, y, AWAY_RIGHT - LEFT, 54);
  ctx.setLineDash([]);
  write(ctx, String(year), LEFT + 18, y + 28, { size: 28, weight: 700 });
  write(ctx, "still blank", LABEL_X, y + 28, { size: 24 });
}

function drawFooter(ctx: CanvasRenderingContext2D, data: YearData, unit: Unit, [low, high]: [number, number]): void {
  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = colourAt(i / 179);
    ctx.fillRect(LEFT + i, 1294, 1.5, 12);
  }
  write(ctx, formatTemp(low, unit, 0), LEFT - 10, 1301, { size: 18, colour: MUTED, align: "right" });
  write(ctx, formatTemp(high, unit, 0), LEFT + 190, 1301, { size: 18, colour: MUTED });

  const lastDay = data.days.findLastIndex((day) => day.temp !== null);
  const small: TextStyle = { size: 17, colour: MUTED, align: "right" };
  write(ctx, `Daily mean temperature, 1 Jan to ${shortDate(data.year, lastDay)}. Data: Open-Meteo.com, CC BY 4.0`, 1040, 1276, small);
  write(ctx, `After Ed Hawkins’ climate stripes${data.author ? `  ·  ${data.author}` : ""}`, 1040, 1300, small);
  write(ctx, "Make yours: eceozen.github.io/my-year-in-stripes", 1040, 1325, { ...small, colour: TEXT, weight: 600 });
}
