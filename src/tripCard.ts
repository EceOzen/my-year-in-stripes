// One trip in the form: a city, two dates and a note.
import { CityField } from "./cityField";
import { newId } from "./id";
import type { TripInput } from "./types";
import type { TripField } from "./year";

export class TripCard {
  private readonly element = document.createElement("div");
  private readonly city: CityField;
  private readonly from: HTMLInputElement;
  private readonly to: HTMLInputElement;
  private readonly note: HTMLInputElement;

  constructor(host: HTMLElement, saved: TripInput | null, onChange: () => void, onRemove: (card: TripCard) => void) {
    this.element.className = "trip";
    this.city = new CityField(this.element, "City", saved?.place ?? null, onChange);

    const dates = document.createElement("div");
    dates.className = "row";
    this.element.append(dates);
    this.from = addInput(dates, "First day", "date", saved?.from);
    this.to = addInput(dates, "Last day", "date", saved?.to);
    this.note = addInput(this.element, "Note (optional)", "text", saved?.note);
    this.note.maxLength = 28;
    this.note.placeholder = "A conference, a holiday…";

    this.from.addEventListener("change", () => {
      // Help a little: the last day starts at the first day
      if (this.from.value && (!this.to.value || this.to.value < this.from.value)) this.to.value = this.from.value;
    });
    for (const input of [this.from, this.to, this.note]) input.addEventListener("change", onChange);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "rm";
    remove.textContent = "Remove trip";
    remove.addEventListener("click", () => {
      this.element.remove();
      onRemove(this);
    });
    this.element.append(remove);
    host.append(this.element);
  }

  get value(): TripInput {
    return { place: this.city.place, from: this.from.value, to: this.to.value, note: this.note.value };
  }

  get isEmpty(): boolean {
    return !this.city.input.value.trim() && !this.from.value && !this.to.value;
  }

  limitTo(year: number): void {
    for (const input of [this.from, this.to]) {
      input.min = `${year}-01-01`;
      input.max = `${year}-12-31`;
    }
  }

  focus(field: TripField = "place"): void {
    // An object as a lookup table. If TripField gains a new value, TypeScript complains here.
    const inputs: Record<TripField, HTMLInputElement> = { place: this.city.input, from: this.from, to: this.to };
    inputs[field].focus();
  }
}

function addInput(host: HTMLElement, label: string, type: "date" | "text", value = ""): HTMLInputElement {
  const box = document.createElement("div");
  const caption = document.createElement("label");
  const input = document.createElement("input");
  input.id = newId();
  input.type = type;
  input.value = value;
  caption.htmlFor = input.id;
  caption.textContent = label;
  box.append(caption, input);
  host.append(box);
  return input;
}
