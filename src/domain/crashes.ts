/** Closing prices, before dividends and inflation. Only these three points of each fall are real data. */
export interface Crash {
  id: '1929' | '1989' | '2000' | '2007' | '2020';
  peak: [date: string, close: number];
  bottom: [date: string, close: number];
  /** First close above the old peak. */
  back: string;
}
export const CRASHES: readonly Crash[] = [
  { id: '1929', peak: ['1929-09-03', 381.17], bottom: ['1932-07-08', 41.22], back: '1954-11-23' },
  { id: '1989', peak: ['1989-12-29', 38915.87], bottom: ['2009-03-10', 7054.98], back: '2024-02-22' },
  { id: '2000', peak: ['2000-03-10', 5048.62], bottom: ['2002-10-09', 1114.11], back: '2015-04-23' },
  { id: '2007', peak: ['2007-10-09', 1565.15], bottom: ['2009-03-09', 676.53], back: '2013-03-28' },
  { id: '2020', peak: ['2020-02-19', 3386.15], bottom: ['2020-03-23', 2237.4], back: '2020-08-18' },
];

const years = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / (365.25 * 86_400_000);

export const valley = (c: Crash) => ({
  drop: 1 - c.bottom[1] / c.peak[1],
  fall: years(c.peak[0], c.bottom[0]),
  recovery: years(c.peak[0], c.back),
});
