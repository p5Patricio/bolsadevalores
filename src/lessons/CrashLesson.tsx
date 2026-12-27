import { useMemo, useState } from 'react';
import type { Copy } from '@/content/es';
import { fill, number } from '@/content/fill';
import { CRASHES, valley } from '@/domain/crashes';
import { Choices } from '@/ui/Choices';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/CrashScene');

export default function CrashLesson({ t, ui, lang }: { t: Copy['crashes']; ui: Copy['ui']; lang: string }) {
  const [chosen, setChosen] = useState(0);
  const ticks = useMemo(() => Array.from({ length: 8 }, (_, i) => (i ? fill(t.years, { n: i * 5 }) : '0')), [t]);
  const state = useMemo(() => ({ chosen, ticks }), [chosen, ticks]);
  const item = t.items[chosen]!, crash = CRASHES[chosen]!, v = valley(crash);
  const drop = Math.round(v.drop * 100);
  const time = v.recovery < 1 ? fill(t.months, { n: Math.round(v.recovery * 12) }) : fill(t.years, { n: number(lang, v.recovery, v.recovery < 10 ? 1 : 0) });
  return (
    <div className="lesson lesson--wide lesson--crash">
      <Choices className="track" legend={t.pick} hideLegend chosen={chosen} onChoose={setChosen} items={t.items.map((c, value) => ({ value, name: c.name }))} />
      <Stage load={load} state={state} failed={ui.failed} turnable={false} label={fill(t.label, { name: item.name, drop, time })} />
      <div className="crash__facts" aria-live="polite">
        <dl className="figures figures--big">
          <div><dt>{t.fell}</dt><dd>{drop}%</dd></div>
          <div><dt>{t.took}</dt><dd>{time}</dd></div>
        </dl>
        <div>
          <h3 className="panel__title">{item.index}, {crash.peak[0].slice(0, 4)}</h3>
          <p>{item.text}</p>
        </div>
      </div>
    </div>
  );
}
