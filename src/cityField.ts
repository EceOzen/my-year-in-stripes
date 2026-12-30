// A text box that suggests cities while you type. It works with the keyboard and with screen readers.
import { newId } from "./id";
import { searchCities, type CityResult } from "./openMeteo";
import type { Place } from "./types";

export class CityField {
  readonly input = document.createElement("input");
  /** The chosen city, or null while the text is only text. */
  place: Place | null;

  // "private" means: only code inside this class may touch these
  private readonly list = document.createElement("ul");
  private results: CityResult[] = [];
  private active = -1;
  private timer = 0;
  private lastSearch = 0;

  /** "private readonly onPick" in the parameters also creates a field of that name. */
  constructor(host: HTMLElement, label: string, place: Place | null, private readonly onPick: () => void) {
    this.place = place;
    const id = newId();

    const caption = document.createElement("label");
    caption.htmlFor = id;
    caption.textContent = label;

    this.input.id = id;
    this.input.value = place?.name ?? "";
    this.input.placeholder = "Start typing a city";
    this.input.setAttribute("role", "combobox");
    this.input.setAttribute("aria-autocomplete", "list");
    this.input.setAttribute("aria-expanded", "false");
    this.input.setAttribute("aria-controls", `${id}-list`);

    this.list.id = `${id}-list`;
    this.list.className = "list";
    this.list.hidden = true;
    this.list.setAttribute("role", "listbox");

    const box = document.createElement("div");
    box.className = "city";
    box.append(caption, this.input, this.list);
    host.append(box);

    this.input.addEventListener("input", () => this.onType());
    this.input.addEventListener("keydown", (event) => this.onKey(event));
    this.input.addEventListener("blur", () => this.close());
  }

  private onType(): void {
    this.place = null;
    const query = this.input.value.trim();
    // Number each search, so a slow old answer cannot replace a newer one
    const search = ++this.lastSearch;
    clearTimeout(this.timer);
    this.results = [];
    this.close();
    if (query.length < 2) return;
    // Wait for a short pause in typing before asking the server
    this.timer = window.setTimeout(() => void this.search(query, search), 250);
  }

  private async search(query: string, search: number): Promise<void> {
    try {
      const results = await searchCities(query);
      if (search !== this.lastSearch) return;
      this.results = results;
      if (results.length === 0) this.showMessage("No city found. Check the spelling.");
      else this.showResults();
    } catch {
      if (search === this.lastSearch) this.showMessage("City search is not responding. Try again in a moment.");
    }
  }

  private showResults(): void {
    const items = this.results.map((city, i) => {
      const item = document.createElement("li");
      item.id = `${this.list.id}-${i}`;
      item.setAttribute("role", "option");
      const region = document.createElement("small");
      region.textContent = city.region;
      item.append(city.name, region);
      // Keep the focus in the text box, or "blur" would close the list before the click arrives
      item.addEventListener("mousedown", (event) => event.preventDefault());
      item.addEventListener("click", () => this.pick(city));
      return item;
    });
    this.list.replaceChildren(...items);
    this.list.hidden = false;
    this.input.setAttribute("aria-expanded", "true");
    this.highlight(0);
  }

  private showMessage(text: string): void {
    const item = document.createElement("li");
    item.textContent = text;
    this.list.replaceChildren(item);
    this.list.hidden = false;
  }

  private onKey(event: KeyboardEvent): void {
    const count = this.results.length;
    if (this.list.hidden || count === 0) return;
    const chosen = this.results[this.active];
    if (event.key === "ArrowDown") this.highlight((this.active + 1) % count);
    else if (event.key === "ArrowUp") this.highlight((this.active - 1 + count) % count);
    else if (event.key === "Enter" && chosen) this.pick(chosen);
    else if (event.key === "Escape") this.close();
    else return;
    event.preventDefault();
  }

  private highlight(index: number): void {
    this.active = index;
    [...this.list.children].forEach((item, i) => item.setAttribute("aria-selected", String(i === index)));
    const item = this.list.children[index];
    if (!item) return;
    this.input.setAttribute("aria-activedescendant", item.id);
    item.scrollIntoView({ block: "nearest" });
  }

  private pick({ name, lat, lon }: CityResult): void {
    this.lastSearch++;
    this.place = { name, lat, lon };
    this.input.value = name;
    this.close();
    this.onPick();
  }

  private close(): void {
    this.list.hidden = true;
    this.active = -1;
    this.input.setAttribute("aria-expanded", "false");
    this.input.removeAttribute("aria-activedescendant");
  }
}
