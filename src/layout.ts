// Keeping the city labels from covering each other.

/**
 * Takes where each label would like to be (top to bottom) and returns where it can be:
 * at least "gap" apart and between "top" and "bottom".
 */
export function spreadLabels(wanted: number[], gap: number, top: number, bottom: number): number[] {
  const y = [...wanted];
  // Push touching neighbours apart by half each, again and again, until nothing moves
  for (let round = 0; round < 400; round++) {
    let moved = false;
    for (let i = 1; i < y.length; i++) {
      const overlap = gap - (y[i]! - y[i - 1]!);
      if (overlap > 0.05) {
        y[i - 1]! -= overlap / 2;
        y[i]! += overlap / 2;
        moved = true;
      }
    }
    for (let i = 0; i < y.length; i++) y[i] = Math.max(top, Math.min(bottom, y[i]!));
    if (!moved) break;
  }
  // Labels squeezed against an edge may still touch: one strict pass down, one up
  for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i]!, y[i - 1]! + gap);
  for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i]!, i === y.length - 1 ? bottom : y[i + 1]! - gap);
  return y;
}
