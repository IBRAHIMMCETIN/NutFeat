/** Makrolar 1 ondalık hassasiyetle yuvarlanır: `Math.round(val * 10) / 10`. */
export function roundMacro(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Kalori tam sayıya yuvarlanır. */
export function roundKcal(value: number): number {
  return Math.round(value);
}

/** Yüzdeler tam sayıya yuvarlanır. */
export function roundPct(value: number): number {
  return Math.round(value);
}
