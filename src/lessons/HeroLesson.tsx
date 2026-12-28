import { useMemo, useState } from 'react';
import type { Copy } from '@/content/es';
import { fill } from '@/content/fill';
import { bestAsk, bestBid, openingBook, priceAt, submit, type Side } from '@/domain/book';
import { Quote } from '@/ui/Quote';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/PitScene');

export default function HeroLesson({ t, ui }: { t: Copy['hero']; ui: Copy['ui'] }) {
  const [book, setBook] = useState(openingBook);
  const [said, setSaid] = useState(t.start);
  const state = useMemo(() => ({ orders: book.orders, last: book.last }), [book]);

  function trade(side: Side) {
    const result = submit(book, side, null);
    setBook(result.book);
    if (result.outcome === 'nobody') return setSaid(side === 'buy' ? t.nobodySells : t.nobodyBuys);
    const next = side === 'buy' ? bestAsk(result.book) : bestBid(result.book);
    setSaid(fill(side === 'buy' ? t.bought : t.sold, { price: priceAt(result.level) }) + (next !== result.level ? ` ${t.emptied}` : ''));
  }

  const count = (side: Side) => book.orders.filter((o) => o.side === side).length;
  return (
    <section className="hero" id="corro" aria-labelledby="title">
      <div className="hero__text">
        <h1 id="title">{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <Quote book={book} t={t.quote} />
        <div className="row">
          <button type="button" className="press press--buy" onClick={() => trade('buy')}>{t.buy}</button>
          <button type="button" className="press press--sell" onClick={() => trade('sell')}>{t.sell}</button>
        </div>
        <p className="hero__said" role="status">{said}</p>
        <button type="button" className="press press--line press--small" disabled={book.nextId === openingBook().nextId} onClick={() => { setBook(openingBook()); setSaid(t.start); }}>{t.reset}</button>
      </div>
      <Stage load={load} state={state} failed={ui.failed} className="hero__stage"
        label={fill(t.label, { bids: count('buy'), asks: count('sell'), price: priceAt(book.last) })} />
    </section>
  );
}
