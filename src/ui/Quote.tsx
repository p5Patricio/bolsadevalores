import type { Copy } from '@/content/es';
import { bestAsk, bestBid, priceAt, type Book } from '@/domain/book';

/** The three numbers every trader looks at first. */
export function Quote({ book, t }: { book: Book; t: Copy['hero']['quote'] }) {
  const show = (level: number | null) => (level === null ? '-' : priceAt(level));
  return (
    <dl className="quote">
      <div className="quote__last"><dt>{t.last}</dt><dd>{show(book.last)}</dd></div>
      <div className="quote__bid"><dt>{t.bid}</dt><dd>{show(bestBid(book))}</dd></div>
      <div className="quote__ask"><dt>{t.ask}</dt><dd>{show(bestAsk(book))}</dd></div>
    </dl>
  );
}
