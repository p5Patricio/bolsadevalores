import { useMemo, useState, type CSSProperties } from 'react';
import type { Copy } from '@/content/es';
import { fill, number } from '@/content/fill';
import { indexLevel, weights, type Method } from '@/domain/index-math';
import { Choices } from '@/ui/Choices';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/IndexScene');
const START = [1, 1, 1, 1, 1];

export default function IndexLesson({ t, ui, lang }: { t: Copy['index']; ui: Copy['ui']; lang: string }) {
  const [moves, setMoves] = useState(START);
  const [recipe, setRecipe] = useState(0);
  const method = t.methods[recipe]!.id as Method;
  const level = number(lang, indexLevel(method, moves), 1);
  const state = useMemo(() => ({ moves, method, level, names: t.companies }), [moves, method, level, t]);
  const toggle = (i: number) => setMoves((m) => m.map((v, n) => (n === i ? (v === 1 ? 1.2 : 1) : v)));
  const w = weights(method);
  return (
    <div className="lesson lesson--index">
      <div className="lesson__view">
        <Stage load={load} state={state} failed={ui.failed} onPick={toggle} label={fill(t.label, { level })} />
        <p className="small center">{t.hint}</p>
      </div>
      <div className="panel">
        <Choices className="segments" legend={t.method} chosen={recipe} onChoose={setRecipe} items={t.methods.map((m, value) => ({ value, name: m.name }))} />
        <p className="said">{t.methods[recipe]!.text}</p>
        <h3 className="panel__title">{t.try}</h3>
        <ul className="companies" aria-label={t.weight}>
          {t.companies.map((name, i) => (
            <li key={name}>
              <button type="button" aria-pressed={moves[i] !== 1} onClick={() => toggle(i)} data-company={i}>
                <span className="companies__name">{name}{moves[i] !== 1 && <em>+20%</em>}</span>
                <span className="weight" style={{ '--w': w[i] } as CSSProperties}>{Math.round(w[i]! * 100)}%</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="reading" role="status">{t.level}: <strong>{level}</strong></p>
        <button type="button" className="press press--line press--small" disabled={moves.every((m) => m === 1)} onClick={() => setMoves(START)}>{t.reset}</button>
        <p className="small">{t.same}</p>
      </div>
    </div>
  );
}
