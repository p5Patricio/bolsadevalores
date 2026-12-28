import { useEffect, useMemo, useRef, useState } from 'react';
import type { Copy } from '@/content/es';
import { fill } from '@/content/fill';
import { bestAsk, bestBid, newsFrames, openingBook, priceAt, submit, type Book, type News } from '@/domain/book';
import { filled } from '@/ui/filled';
import { Choices } from '@/ui/Choices';
import { Quote } from '@/ui/Quote';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/PitScene');

export default function PriceLesson({ t, ui, quote }: { t: Copy['price']; ui: Copy['ui']; quote: Copy['hero']['quote'] }) {
  const [book, setBook] = useState<Book>(openingBook);
  const [limit, setLimit] = useState(4);
  const [news, setNews] = useState<number | null>(null);
  const [said, setSaid] = useState(t.limitHint);
  const timer = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);

  const state = useMemo(() => ({ orders: book.orders, last: book.last }), [book]);
  const show = (level: number | null) => (level === null ? '-' : priceAt(level));
  const prices = { bid: show(bestBid(book)), ask: show(bestAsk(book)), price: priceAt(book.last) };

  function send() {
    clearInterval(timer.current);
    const result = submit(book, 'buy', limit);
    setBook(result.book);
    setNews(null);
    const price = priceAt(result.level);
    setSaid(result.outcome === 'waiting' ? fill(t.wait, { price }) : fill(result.level === limit ? t.tradeExact : t.trade, { price, limit: priceAt(limit) }));
  }

  function release(i: number) {
    clearInterval(timer.current);
    setNews(i);
    setSaid(t.limitHint);
    // Order numbers restart with each story, so people of the previous one must not be mistaken for these.
    const frames = newsFrames(t.news[i]!.id as News);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setBook(frames.at(-1)!);
    let n = 0;
    setBook(frames[0]!);
    timer.current = window.setInterval(() => {
      n++;
      setBook(frames[n]!);
      if (n === frames.length - 1) clearInterval(timer.current);
    }, 170);
  }

  return (
    <div className="lesson lesson--price">
      <div className="lesson__view">
        <Quote book={book} t={quote} />
        <Stage load={load} state={state} failed={ui.failed} label={fill(t.label, prices)} />
      </div>
      <div className="panel">
        <h3 className="panel__title">{t.newsTitle}</h3>
        <Choices className="stack" legend={t.newsTitle} hideLegend replay chosen={news} onChoose={release} items={t.news.map((n, value) => ({ value, name: n.name }))} />
        <p className="said" role="status">{news === null ? '' : t.news[news]!.text}</p>
      </div>
      <div className="panel">
        <h3 className="panel__title">{t.limitTitle}</h3>
        <label htmlFor="limit">{t.limit}: <strong>{priceAt(limit)}</strong></label>
        <input id="limit" type="range" min={0} max={8} value={limit} style={filled(limit / 8)} aria-valuetext={String(priceAt(limit))} onChange={(e) => setLimit(+e.target.value)} />
        <button type="button" className="press press--buy" onClick={send}>{t.send}</button>
        <p className="said" role="status">{said}</p>
        <p className="small">{t.spread}</p>
      </div>
    </div>
  );
}
