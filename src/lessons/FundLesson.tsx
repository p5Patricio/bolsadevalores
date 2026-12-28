import { useMemo, useState } from 'react';
import type { Copy } from '@/content/es';
import { fill, number } from '@/content/fill';
import { clock, CLOSE, fundPrice, valueAt } from '@/domain/day';
import { filled } from '@/ui/filled';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/FundScene');

export default function FundLesson({ t, ui, lang }: { t: Copy['funds']; ui: Copy['ui']; lang: string }) {
  const [minute, setMinute] = useState(120);
  const [order, setOrder] = useState<{ at: number; paid: number } | null>(null);
  const closed = minute >= CLOSE;
  const money = (v: number) => `$${number(lang, v, 2)}`;
  const etfNow = money(valueAt(minute));
  const state = useMemo(() => ({
    minute, ordered: order?.at ?? null,
    prices: { fund: closed ? money(fundPrice()) : '?', etf: etfNow },
    names: { fund: t.fund, etf: t.etf },
  }), [minute, order, closed, etfNow]);
  const gap = order ? Math.round((order.paid - fundPrice()) * 100) / 100 : 0;
  const summary = !order ? (closed ? t.late : t.start)
    : !closed ? fill(t.ordered, { time: clock(order.at) })
    : gap === 0 ? t.result.same : fill(gap < 0 ? t.result.cheaper : t.result.dearer, { diff: money(Math.abs(gap)) });

  return (
    <div className="lesson lesson--wide lesson--funds">
      <Stage load={load} state={state} failed={ui.failed} label={fill(t.label, { time: clock(minute) })} />
      <div className="day">
        <label htmlFor="day">{t.time}: <strong className="day__clock">{clock(minute)}</strong></label>
        {/* Going back to before the order undoes it. */}
        <input id="day" type="range" min={0} max={CLOSE} step={5} value={minute} style={filled(minute / CLOSE)} aria-valuetext={clock(minute)} onChange={(e) => { const m = +e.target.value; setMinute(m); if (order && m < order.at) setOrder(null); }} />
        <div className="row">
          {order
            ? <button type="button" className="press" onClick={() => { setMinute(order.at < 200 ? 270 : 120); setOrder(null); }}>{t.buyAgain}</button>
            : <button type="button" className="press press--buy" disabled={closed} onClick={() => setOrder({ at: minute, paid: valueAt(minute) })}>{t.buy}</button>}
          <p className="said" role="status">{summary}</p>
        </div>
      </div>
      <div className="versus">
        <div>
          <h3 className="panel__title">{t.fund}</h3>
          <p>{!order ? t.fundIdle : closed ? fill(t.fundPaid, { price: money(fundPrice()) }) : t.fundWaits}</p>
        </div>
        <div>
          <h3 className="panel__title">{t.etf}</h3>
          <p>{order ? fill(t.etfPaid, { price: money(order.paid), time: clock(order.at) }) : fill(t.etfIdle, { price: etfNow })}</p>
        </div>
      </div>
    </div>
  );
}
