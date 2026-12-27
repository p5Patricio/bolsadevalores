import { useMemo, useState } from 'react';
import type { Copy } from '@/content/es';
import { fill } from '@/content/fill';
import { LICENSES, PORTRAITS } from '@/content/portraits';
import { Choices } from '@/ui/Choices';
import { Stage } from '@/ui/Stage';

const load = () => import('@/scene/scenes/PeopleScene');
const TODAY = 9;

function Picture({ t, chosen }: { t: Copy['people']; chosen: number }) {
  const name = t.list[chosen]!.name;
  const p = PORTRAITS[chosen];
  if (!p) return null;
  const terms = LICENSES[p.license];
  return (
    <figure className="portrait">
      <img key={chosen} src={p.image.src} width={p.image.width} height={p.image.height} loading="lazy"
        alt={p.stand ? t.stands[p.stand].alt : fill(t.portrait, { name })} />
      <figcaption>
        {p.stand && <p className="portrait__note">{t.stands[p.stand].note}</p>}
        <p className="credit">
          <a href={p.source} rel="noopener">{p.author ?? t.unknown}</a>, {terms ? <a href={terms} rel="noopener license">{p.license}</a> : t.publicDomain}. {t.cropped}
        </p>
      </figcaption>
    </figure>
  );
}

export default function PeopleLesson({ t, ui }: { t: Copy['people']; ui: Copy['ui'] }) {
  const [chosen, setChosen] = useState(5);
  const state = useMemo(() => ({ chosen }), [chosen]);
  const now = t.list[chosen]!;
  const items = t.list.map((p, value) => ({ value, name: p.name, picture: PORTRAITS[value]?.face.src ?? null }));
  return (
    <div className="lesson lesson--people">
      <div className="lesson__view">
        <Stage load={load} state={state} failed={ui.failed} onPick={setChosen} label={fill(t.label, { name: now.name })} />
        <div className="person">
          <Picture t={t} chosen={chosen} />
          <div aria-live="polite">
            <h3 className="panel__title">{now.name}</h3>
            <p className="person__life">{now.life}</p>
            <p>{now.text}</p>
            {!PORTRAITS[chosen] && <p className="credit">{t.noPicture}</p>}
          </div>
        </div>
      </div>
      <div className="panel">
        <Choices className="names" legend={t.then} chosen={chosen < TODAY ? chosen : null} onChoose={setChosen} items={items.slice(0, TODAY)} />
        <Choices className="names" legend={t.now} chosen={chosen >= TODAY ? chosen : null} onChoose={setChosen} items={items.slice(TODAY)} />
        <p className="small">{t.figures}</p>
      </div>
    </div>
  );
}
