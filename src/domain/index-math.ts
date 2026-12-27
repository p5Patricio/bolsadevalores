/** Five made-up companies. A wide drum has many shares, a tall one has expensive shares. */
export interface Company { price: number; shares: number }
export const COMPANIES: readonly Company[] = [
  { price: 40, shares: 100 },
  { price: 200, shares: 5 },
  { price: 60, shares: 30 },
  { price: 90, shares: 20 },
  { price: 25, shares: 16 },
];
export type Method = 'size' | 'price' | 'equal';

export function weights(method: Method): number[] {
  const raw = COMPANIES.map((c) => (method === 'size' ? c.price * c.shares : method === 'price' ? c.price : 1));
  const total = raw.reduce((a, b) => a + b);
  return raw.map((r) => r / total);
}

/** `moves` holds each company's price against its starting price: 1.2 is a 20% rise. */
export const indexLevel = (method: Method, moves: number[]) =>
  100 * weights(method).reduce((sum, w, i) => sum + w * moves[i]!, 0);
