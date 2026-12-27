import { useMemo, useState, type ReactNode } from 'react';
import type { Copy } from '@/content/es';
import { fill, number } from '@/content/fill';
import { Choices } from '@/ui/Choices';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/GlueScene');
const PRICE = [100, 101.2, 101.2, 100];
interface Props { t: Copy['funds']['glue']; ui: Copy['ui']; lang: string; children?: ReactNode }

export default function GlueLesson({ t, ui, lang, children }: Props) {
  const [step, setStep] = useState(0);
  const etf = `$${number(lang, PRICE[step]!, 2)}`, value = `$${number(lang, 100, 2)}`;
  const state = useMemo(() => ({ step, etf, basket: value, names: { etf: t.etfPrice, basket: t.basket } }), [step, etf, value, t]);
  const now = t.steps[step]!;
  return (
    <div className="lesson lesson--glue">
      <div className="panel">
        {children}
        <Choices className="stack stack--steps" legend={t.title} hideLegend chosen={step} onChoose={setStep} items={t.steps.map((s, i) => ({ value: i, name: `${i + 1}. ${s.name}` }))} />
        <p className="said" aria-live="polite">{now.text}</p>
      </div>
      <Stage load={load} state={state} failed={ui.failed} label={fill(t.label, { etf, basket: value, step: now.name })} />
    </div>
  );
}
