/** One invented trading day for one basket of shares, in minutes since the 9:30 opening. */
export const CLOSE = 390;
const PATH = [100, 98.4, 96.9, 99.1, 102.6, 104.2, 101.9, 100.4];

export function valueAt(minute: number): number {
  const at = (Math.min(CLOSE, Math.max(0, minute)) / CLOSE) * (PATH.length - 1);
  const i = Math.min(PATH.length - 2, Math.floor(at));
  const t = at - i, eased = t * t * (3 - 2 * t);
  return PATH[i]! + (PATH[i + 1]! - PATH[i]!) * eased;
}

/** A mutual fund has one price a day: the value of its basket at the close. */
export const fundPrice = () => valueAt(CLOSE);

export function clock(minute: number): string {
  const total = 9 * 60 + 30 + minute;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
