import { flip } from './theme';

const TIME = 1150, FRAMES = 16, POINTS = 84, CRESTS = 7;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

/** A closed line around the button that ripples instead of being a perfect circle. */
function shore(x: number, y: number, radius: number, swell: number, phase: number) {
  const points: string[] = [];
  for (let i = 0; i <= POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    const r = Math.max(0, radius + swell * (Math.sin(a * CRESTS + phase) + 0.45 * Math.sin(a * (CRESTS * 2 - 1) - phase * 1.6)));
    points.push(`${(x + Math.cos(a) * r).toFixed(1)}px ${(y + Math.sin(a) * r).toFixed(1)}px`);
  }
  return points.join(',');
}

let running: ViewTransition | null = null;

/** Changes the theme as a wave that leaves the button and washes over the page. */
export function flipFrom(button: Element) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return flip();
  running?.skipTransition();

  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const water: string[] = [], foam: string[] = [];
  for (let f = 0; f <= FRAMES; f++) {
    const t = f / FRAMES, r = ease(t) * (reach + 90), swell = Math.min(20, r * 0.09), phase = t * 7;
    const edge = (more: number, late = 0) => shore(x, y, r + more, swell, phase - late);
    const thick = Math.min(r * 0.3, 14 + 34 * (1 - t));
    water.push(`polygon(${edge(0)})`);
    // The crest and a thinner ripple that runs ahead of it.
    foam.push(`polygon(evenodd, ${edge(-2)}, ${edge(thick)}, ${edge(thick * 1.9, 0.5)}, ${edge(thick * 2.2, 0.5)})`);
  }

  const crest = document.createElement('div');
  crest.className = 'wave';
  const transition = document.startViewTransition(() => {
    flip();
    document.body.append(crest);
  });
  running = transition;
  transition.ready.then(() => {
    const root = document.documentElement;
    root.animate({ clipPath: water }, { duration: TIME, pseudoElement: '::view-transition-new(root)', fill: 'both' });
    root.animate({ clipPath: foam }, { duration: TIME - 60, pseudoElement: '::view-transition-new(wave)', fill: 'both' })
      .finished.then(() => { crest.style.visibility = 'hidden'; }, () => undefined);
  }, () => undefined);
  transition.finished.finally(() => {
    crest.remove();
    if (running === transition) running = null;
  });
}
