import { useMemo, useState } from 'react';
import type { Copy } from '@/content/es';
import { fill } from '@/content/fill';
import { Arrow } from '@/ui/Arrow';
import { Choices } from '@/ui/Choices';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/JourneyScene');

export default function JourneyLesson({ t, ui }: { t: Copy['journey']; ui: Copy['ui'] }) {
  const [step, setStep] = useState(0);
  const [fails, setFails] = useState(false);
  const state = useMemo(() => ({
    step, fails,
    names: [t.you, t.broker, t.exchange, t.broker, t.seller, t.house, t.vault] as [string, string, string, string, string, string, string],
  }), [step, fails, t]);
  const now = t.steps[step]!;
  const go = (n: number) => { setStep(n); setFails(false); };
  return (
    <div className="lesson lesson--wide">
      <Stage load={load} state={state} failed={ui.failed} label={fill(t.label, { step: now.name })} />
      <Choices className="track" legend={t.title} hideLegend chosen={step} onChoose={go} items={t.steps.map((s, value) => ({ value, name: `${value + 1}. ${s.name}` }))} />
      <div className="under">
        <div className="panel" aria-live="polite">
          <h3 className="panel__title">{now.name}</h3>
          <p>{fails ? t.failOn : now.text}</p>
        </div>
        <div className="row steps__move">
          <button type="button" className="press press--line" disabled={step === 0} onClick={() => go(step - 1)}>{ui.back}</button>
          {step < t.steps.length - 1
            ? <button type="button" className="press" onClick={() => go(step + 1)}>{ui.next}<Arrow /></button>
            : <button type="button" className="press" onClick={() => setFails(!fails)}>{fails ? t.failOff : t.fail}</button>}
        </div>
      </div>
    </div>
  );
}
