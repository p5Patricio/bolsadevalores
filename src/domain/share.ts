/** A made-up company worth 12,000 on the day the page opens. */
export const COMPANY_VALUE = 12_000;

export function holding(pieces: number, mine: number, growth: number) {
  const value = COMPANY_VALUE * growth;
  return { price: value / pieces, percent: (mine / pieces) * 100, worth: (value * mine) / pieces };
}
