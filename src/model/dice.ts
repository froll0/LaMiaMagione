/** Generatore di numeri in [0, 1). Iniettabile per rendere i test deterministici. */
export type Rng = () => number;

export const defaultRng: Rng = Math.random;

export function roll(sides: number, rng: Rng = defaultRng): number {
  return Math.floor(rng() * sides) + 1;
}

export function rollMany(count: number, sides: number, rng: Rng = defaultRng): number[] {
  return Array.from({ length: count }, () => roll(sides, rng));
}

/** d100 come due d10: decine (00–90) e unità (0–9). "00" + "0" vale 100. */
export function rollD100(rng: Rng = defaultRng): { tens: number; units: number; total: number } {
  const tens = (roll(10, rng) - 1) * 10;
  const units = roll(10, rng) - 1;
  const total = tens + units === 0 ? 100 : tens + units;
  return { tens, units, total };
}
