# Bolsa de valores

An interactive page that explains the stock market with 3D scenes you can operate: what a share is, how an order travels, how a price appears, what an index weighs, how an ETF differs from a mutual fund, and who built it all. Spanish at `/`, English at `/en/`.

Live at <https://p5patricio.github.io/bolsadevalores/>. The trading pit that opens the page is called "El corro" in Spanish and "The pit" in English.

Portfolio piece by [Symmetrical Code](https://www.symmetricalcode.com/).

## Run it

Needs Node 24 and pnpm 11.

```sh
pnpm install
pnpm dev      # http://localhost:4321
pnpm test     # domain rules
pnpm check    # types
pnpm build    # static site in dist/
```

Set `SITE_URL` when building so canonical and language links point to the real domain, and `BASE_PATH` when the site lives in a subfolder.

## Publish it

`.github/workflows/pages.yml` tests and builds every push to `main`, with the right address for GitHub Pages. Each push that passes is published.

The subdomain reserved for this project is `bolsadevalores.symmetricalcode.com`. It is not configured yet. When it is, set `SITE_URL` to it in the workflow and remove `BASE_PATH`.

## How it is organised

| Folder | What lives there |
| --- | --- |
| `src/domain` | Market rules without any UI: order book, index maths, fund day, crashes. Tested. |
| `src/scene` | three.js. `engine.ts` draws every scene with one WebGL context; `scenes/` has one file per lesson. |
| `src/lessons` | React islands that join a domain rule, its copy and its scene. |
| `src/content` | Copy (`es.ts`, `en.ts`), sources and portrait credits. English is typed from Spanish, so a missing text fails `pnpm check`. |
| `src/ui` | Shared controls, the theme (`theme.ts`) and the wave that changes it (`wave.ts`). |

## Rules worth keeping

- Blue means buying and amber means selling. Do not use them for anything else; quiet details are brass.
- Controls follow the agency's button: only the top left and bottom right corners are cut (`.press` in `global.css`). One filled button per view, the rest are outlined.
- A scene only renders while it is on screen and something moves. `step()` returns `false` when it settles.
- With reduced motion, scenes jump to their result.
- Company names and prices in the lessons are invented. Historical figures are listed with their source at the end of the page (`src/content/sources.ts`); review them when updating the page, above all "who runs it today" and the exchange ranking.
- Colours come from `light-dark()` tokens in `global.css`. In 3D, colours and materials (stone, walnut, brass, cloth) come from `paint()` in `materials.ts`; use `paint(PAINT.ink)` for dark objects and the colour `'page'` for labels that lie on the page, so both repaint with the theme.
- Never hardcode an address: `path()` adds the subfolder.

## Pictures

Portraits come from Wikimedia Commons, cropped. Author, licence and source are in `src/content/portraits.ts` and appear next to each picture. Pictures under CC BY-SA keep that licence. Where no free portrait exists, the page says so and shows a related object, or nothing.
