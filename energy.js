export const PAD_RADIUS = 1.4;
export const PAD_RESERVE = 2;
export const PAD_RATE = 0.75;
export const FIELD_RATE = 2.5;
export const PAD_EFFICIENCY = 0.85;

export function transferEnergy(reserve, step, robots, rate=PAD_RATE) {
  const present = robots.map(({ x, y, battery, wear }) =>
    battery > 0 && wear < 1 && Math.hypot(x, y) <= PAD_RADIUS);
  const occupants = present.filter(Boolean).length;
  if (!occupants || reserve <= 0) {
    return { reserve, received: robots.map(() => 0) };
  }

  const share = Math.min(reserve, rate * step) / occupants;
  const drawn = robots.map(({ battery, capacity }, i) =>
    present[i] ? Math.min(share, Math.max(0, capacity - battery) / PAD_EFFICIENCY) : 0);
  const total = drawn.reduce((sum, amount) => sum + amount, 0);
  return {
    reserve: Math.max(0, reserve - total),
    received: drawn.map((amount) => amount * PAD_EFFICIENCY),
  };
}
