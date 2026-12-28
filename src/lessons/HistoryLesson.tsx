import { useMemo, useState } from 'react';
import type { Copy } from '@/content/es';
import { Arrow } from '@/ui/Arrow';
import { Choices } from '@/ui/Choices';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/HistoryScene');

export default function HistoryLesson({ t, ui }: { t: Copy['history']; ui: Copy['ui'] }) {
  const [event, setEvent] = useState(0);
  const state = useMemo(() => ({ event }), [event]);
  const now = t.events[event]!;
  return (
    <div className="lesson lesson--history">
      <Choices className="years" legend={t.pick} hideLegend chosen={event} onChoose={setEvent} items={t.events.map((e, value) => ({ value, name: e.year }))} />
      <Stage load={load} state={state} failed={ui.failed} label={now.scene} />
      <div className="panel" aria-live="polite">
        <h3 className="panel__title">{now.title}</h3>
        <p>{now.text}</p>
      </div>
      <div className="row steps__move">
        <button type="button" className="press press--line" disabled={event === 0} onClick={() => setEvent(event - 1)}>{ui.back}</button>
        <button type="button" className="press" disabled={event === t.events.length - 1} onClick={() => setEvent(event + 1)}>{ui.next}<Arrow /></button>
      </div>
    </div>
  );
}
