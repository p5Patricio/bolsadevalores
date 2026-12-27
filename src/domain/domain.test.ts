import { describe, expect, it } from 'vitest';
import { bestAsk, bestBid, newsFrames, openingBook, submit } from './book';
import { holding } from './share';
import { COMPANIES, indexLevel, weights } from './index-math';
import { CLOSE, fundPrice, valueAt } from './day';
import { CRASHES, valley } from './crashes';
import { freeSlot } from './slots';

describe('order book', () => {
  it('opens with a gap between the best buyer and the best seller', () => {
    const book = openingBook();
    expect(bestBid(book)).toBe(3);
    expect(bestAsk(book)).toBe(5);
  });

  it('a market buy takes the cheapest seller and sets the last price', () => {
    const before = openingBook();
    const { book, outcome, level } = submit(before, 'buy', null);
    expect([outcome, level, book.last]).toEqual(['traded', 5, 5]);
    expect(book.orders.length).toBe(before.orders.length - 1);
  });

  it('moves the price up a step only when a step runs out of sellers', () => {
    let book = openingBook();
    const levels = [1, 2, 3, 4].map(() => { const r = submit(book, 'buy', null); book = r.book; return r.level; });
    expect(levels).toEqual([5, 5, 5, 6]);
  });

  it('a limit order waits when nobody accepts its price, and trades at the better price when somebody does', () => {
    const waits = submit(openingBook(), 'buy', 4);
    expect(waits.outcome).toBe('waiting');
    expect(bestBid(waits.book)).toBe(4);
    const crosses = submit(openingBook(), 'buy', 8);
    expect([crosses.outcome, crosses.level]).toEqual(['traded', 5]);
  });

  it('serves whoever arrived first at a price', () => {
    const first = submit(openingBook(), 'buy', 4).book;
    const second = submit(first, 'buy', 4).book;
    const { trade } = submit(second, 'sell', null);
    expect(trade!.buyer).toBe(Math.min(...second.orders.filter((o) => o.level === 4).map((o) => o.id)));
  });

  it('does not trade when the other side is empty', () => {
    let book = openingBook();
    while (bestAsk(book) !== null) book = submit(book, 'buy', null).book;
    const last = book.last;
    const result = submit(book, 'buy', null);
    expect(result.outcome).toBe('nobody');
    expect(result.book.last).toBe(last);
  });

  it('news never leaves a buyer at or above a seller', () => {
    for (const news of ['good', 'bad', 'rumour', 'expected'] as const) {
      for (const book of newsFrames(news)) {
        const bid = bestBid(book), ask = bestAsk(book);
        if (bid !== null && ask !== null) expect(bid).toBeLessThan(ask);
      }
    }
  });

  it('each kind of news ends where it should', () => {
    const middle = (news: Parameters<typeof newsFrames>[0]) => {
      const book = newsFrames(news).at(-1)!;
      return (bestBid(book)! + bestAsk(book)!) / 2;
    };
    expect(middle('good')).toBe(6);
    expect(middle('bad')).toBe(2);
    expect(middle('rumour')).toBe(4);
    expect(middle('expected')).toBe(4);
    expect(newsFrames('expected').at(-1)!.last).toBe(4);
  });
});

describe('shares', () => {
  it('a split changes the price of a piece but not what you own', () => {
    const before = holding(8, 2, 1), after = holding(24, 6, 1);
    expect(after.price).toBeCloseTo(before.price / 3);
    expect(after.worth).toBe(before.worth);
    expect(after.percent).toBe(before.percent);
  });
});

describe('index', () => {
  it('weights always add up to one', () => {
    for (const m of ['size', 'price', 'equal'] as const) expect(weights(m).reduce((a, b) => a + b)).toBeCloseTo(1);
  });
  it('the same rise moves each index by the weight of that company', () => {
    const cloud = 0, mill = 1;
    const up = (i: number) => COMPANIES.map((_, n) => (n === i ? 1.2 : 1));
    expect(indexLevel('size', up(cloud))).toBeCloseTo(108.89, 1);
    expect(indexLevel('price', up(cloud))).toBeCloseTo(101.93, 1);
    expect(indexLevel('size', up(mill))).toBeCloseTo(102.22, 1);
    expect(indexLevel('price', up(mill))).toBeCloseTo(109.64, 1);
    expect(indexLevel('equal', up(mill))).toBeCloseTo(104);
  });
});

describe('fund day', () => {
  it('everyone in the fund pays the closing value, whatever the hour of the order', () => {
    expect(fundPrice()).toBe(valueAt(CLOSE));
    expect(valueAt(0)).not.toBe(valueAt(CLOSE));
  });
  it('waiting for the close is cheaper at some hours and dearer at others', () => {
    const gaps = Array.from({ length: CLOSE / 5 }, (_, i) => fundPrice() - valueAt(i * 5));
    expect(gaps.filter((g) => g > 0.01).length).toBeGreaterThan(15);
    expect(gaps.filter((g) => g < -0.01).length).toBeGreaterThan(15);
  });
});

describe('crashes', () => {
  it('measures depth and years back to the old peak', () => {
    const by = Object.fromEntries(CRASHES.map((c) => [c.id, valley(c)]));
    expect(by['1929']!.drop).toBeCloseTo(0.892, 2);
    expect(by['1929']!.recovery).toBeCloseTo(25.2, 1);
    expect(by['1989']!.drop).toBeCloseTo(0.819, 2);
    expect(by['1989']!.recovery).toBeCloseTo(34.1, 1);
    expect(by['2000']!.drop).toBeCloseTo(0.779, 2);
    expect(by['2007']!.recovery).toBeCloseTo(5.5, 1);
    expect(by['2020']!.recovery).toBeCloseTo(0.5, 1);
  });
});

describe('places on a step', () => {
  it('finds the next free place', () => {
    expect(freeSlot(new Set([2, 3]), 2, 4)).toBe(0);
  });
  it('shares a place when the step is full instead of searching for ever', () => {
    expect(freeSlot(new Set([0, 1, 2]), 1, 3)).toBe(1);
  });
});
