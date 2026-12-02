export function parseLocalizedNumber(value: string): number {
  return Number(value.trim().replace(",", "."));
}
