/** The theme follows the system until the reader picks the other one. Only that choice is stored. */
export const KEY = 'bolsadevalores-theme';
/** Fired on `document` right after the theme changed, so the 3D scenes can repaint in the same frame. */
export const CHANGED = 'themechange';

const meta = () => document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
export const system = () => matchMedia('(prefers-color-scheme: dark)');

export function isDark() {
  const chosen = meta()?.content;
  return chosen === 'dark' || (chosen !== 'light' && system().matches);
}

/** Colours the browser's own bar, which cannot read our CSS. */
export function announce() {
  const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (bar) bar.content = getComputedStyle(document.body).backgroundColor;
  document.dispatchEvent(new Event(CHANGED));
}

export function flip() {
  const next = isDark() ? 'light' : 'dark';
  const same = system().matches === (next === 'dark');
  try {
    if (same) localStorage.removeItem(KEY); else localStorage.setItem(KEY, next);
  } catch { /* Without storage the theme still changes, it is just not remembered. */ }
  if (meta()) meta()!.content = same ? 'light dark' : next;
  announce();
}
