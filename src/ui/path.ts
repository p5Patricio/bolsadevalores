/** Address of a page or public file, also when the site lives in a subfolder such as GitHub Pages. */
export const path = (to: string, base: string = import.meta.env.BASE_URL) => `${base.replace(/\/+$/, '')}/${to.replace(/^\/+/, '')}`;
