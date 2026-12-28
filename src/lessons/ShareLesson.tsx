import { useMemo, useState, type ReactNode } from 'react';
import type { Copy } from '@/content/es';
import { fill, number } from '@/content/fill';
import { holding } from '@/domain/share';
import { filled } from '@/ui/filled';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/ShareScene');
interface Props { t: Copy['share']; ui: Copy['ui']; lang: string; children?: ReactNode }

export default function ShareLesson({ t, ui, lang, children }: Props) {
  const [pieces, setPieces] = useState(8);
  const [mine, setMine] = useState(2);
  const [growth, setGrowth] = useState(1);
  const [note, setNote] = useState(t.notes.start);
  const state = useMemo(() => ({ pieces, mine, growth }), [pieces, mine, growth]);
  const own = holding(pieces, mine, growth);
  const split = pieces === 24;

  return (
    <div className="lesson lesson--share">
      <Stage load={load} state={state} failed={ui.failed} label={fill(t.label, { pieces, mine })} />
      <div className="panel">
        {children}
        <label htmlFor="share-mine">{t.mine}: <strong>{mine}</strong></label>
        <input id="share-mine" type="range" min={split ? 3 : 1} step={split ? 3 : 1} max={pieces} value={mine} style={filled((mine - (split ? 3 : 1)) / (pieces - (split ? 3 : 1)))} aria-valuetext={`${mine} / ${pieces}`} onChange={(e) => { setMine(+e.target.value); if (!split) setNote(t.notes.start); }} />
        <dl className="figures">
          <div><dt>{t.own}</dt><dd>{number(lang, own.percent, own.percent % 1 ? 1 : 0)}%</dd></div>
          <div><dt>{t.each}</dt><dd>${number(lang, own.price)}</dd></div>
          <div><dt>{t.worth}</dt><dd>${number(lang, own.worth)}</dd></div>
        </dl>
        <div className="row">
          <button type="button" className="press press--line" onClick={() => {
            setPieces(split ? 8 : 24);
            setMine(split ? mine / 3 : mine * 3);
            setNote(split ? t.notes.start : t.notes.cut);
          }}>{split ? t.uncut : t.cut}</button>
          <button type="button" className="press press--line" onClick={() => {
            setGrowth(growth === 1 ? 1.5 : 1);
            setNote(growth === 1 ? t.notes.grow : t.notes.start);
          }}>{growth === 1 ? t.grow : t.shrink}</button>
        </div>
        <p className="said" role="status">{note}</p>
      </div>
    </div>
  );
}
