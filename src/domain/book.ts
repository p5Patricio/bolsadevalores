/** A small order book with price and time priority, the rule real exchanges use. One order is one share. */
export type Side = 'buy' | 'sell';
export interface Order { id: number; side: Side; level: number }
export interface Trade { buyer: number; seller: number; level: number }
export interface Book { orders: Order[]; last: number; nextId: number }
export type Outcome = 'traded' | 'waiting' | 'nobody';
export interface Result { book: Book; outcome: Outcome; level: number; trade?: Trade }

export const LEVELS = 9;
const FAIR = 4;
export const priceAt = (level: number) => 96 + level;

/** How many people stand one, two, three... steps away from the agreed price. */
const DEPTH = { buy: [3, 7, 10, 11], sell: [3, 9, 15, 22] };

export function openingBook(): Book {
  const orders: Order[] = [];
  for (const side of ['buy', 'sell'] as const) {
    DEPTH[side].forEach((count, i) => {
      const level = side === 'buy' ? FAIR - 1 - i : FAIR + 1 + i;
      for (let n = 0; n < count; n++) orders.push({ id: orders.length, side, level });
    });
  }
  return { orders, last: FAIR, nextId: orders.length };
}

const levelsOf = (book: Book, side: Side) => book.orders.filter((o) => o.side === side).map((o) => o.level);
export const bestBid = (book: Book) => (levelsOf(book, 'buy').length ? Math.max(...levelsOf(book, 'buy')) : null);
export const bestAsk = (book: Book) => (levelsOf(book, 'sell').length ? Math.min(...levelsOf(book, 'sell')) : null);

/** `limit` is the worst step the person accepts. Null means "at whatever price there is". */
export function submit(book: Book, side: Side, limit: number | null): Result {
  const id = book.nextId;
  const best = side === 'buy' ? bestAsk(book) : bestBid(book);
  const accepts = best !== null && (limit === null || (side === 'buy' ? best <= limit : best >= limit));
  if (accepts) {
    const other = book.orders.find((o) => o.side !== side && o.level === best)!;
    const trade = side === 'buy' ? { buyer: id, seller: other.id, level: best } : { buyer: other.id, seller: id, level: best };
    return {
      book: { orders: book.orders.filter((o) => o !== other), last: best, nextId: id + 1 },
      outcome: 'traded', level: best, trade,
    };
  }
  if (limit === null) return { book, outcome: 'nobody', level: book.last };
  return { book: { ...book, orders: [...book.orders, { id, side, level: limit }], nextId: id + 1 }, outcome: 'waiting', level: limit };
}

export type News = 'good' | 'bad' | 'rumour' | 'expected';
const TARGETS: Record<News, number[]> = { good: [6], bad: [2], rumour: [6, 4], expected: [4] };

/** Every state the pit goes through while people change their minds. */
export function newsFrames(news: News): Book[] {
  let book = openingBook();
  const frames = [book];
  const push = (next: Book) => { book = next; frames.push(book); };

  if (news === 'expected') {
    push(submit(book, 'buy', null).book);
    push(submit(book, 'sell', 5).book);
    push(submit(book, 'sell', null).book);
    push(submit(book, 'buy', 3).book);
    push(submit(book, 'buy', null).book);
    push(submit(book, 'sell', 5).book);
    push(submit(book, 'buy', 4).book);
    push(submit(book, 'sell', null).book);
    return frames;
  }

  for (const target of TARGETS[news]) {
    const up = target > book.last || (book.last === target && bestAsk(book)! <= target);
    const eager: Side = up ? 'buy' : 'sell';
    const shy: Side = up ? 'sell' : 'buy';
    const inTheWay = () => book.orders.filter((o) => o.side === shy && (up ? o.level <= target : o.level >= target));
    // Some of those in the way get their price. The rest leave to ask for a better one.
    for (let n = 0; inTheWay().length; n++) {
      if (n % 2 === 0) push(submit(book, eager, null).book);
      else {
        const leaving = inTheWay().sort((a, b) => (up ? b.level - a.level : a.level - b.level))[0]!;
        push({ ...book, orders: book.orders.filter((o) => o !== leaving) });
      }
    }
    for (const side of [eager, shy]) {
      DEPTH[side].slice(0, 2).forEach((count, i) => {
        const level = side === 'buy' ? target - 1 - i : target + 1 + i;
        while (book.orders.filter((o) => o.side === side && o.level === level).length < count) push(submit(book, side, level).book);
      });
    }
  }
  return frames;
}
