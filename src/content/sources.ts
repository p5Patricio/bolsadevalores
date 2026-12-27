import type { Copy } from './es';

export const EXCHANGES = [42.7, 33.2, 10.6, 8.5, 7.9];

export interface Source { chapter: keyof Copy['nav']; name: string; url: string; es: string; en: string }

/** Titles stay in the language they were published in. `es` and `en` say what each one backs. */
export const SOURCES: readonly Source[] = [
  { chapter: 'history', name: 'Lodewijk Petram, The World’s First IPO', url: 'https://worldsfirststockexchange.com/2020/10/15/the-worlds-first-ipo/', es: 'La VOC en 1602: 1,143 personas y 3.67 millones de florines.', en: 'The VOC in 1602: 1,143 people and 3.67 million guilders.' },
  { chapter: 'history', name: 'NYSE, The History of NYSE', url: 'https://www.nyse.com/history-of-nyse', es: 'El acuerdo de Buttonwood de 1792.', en: 'The Buttonwood Agreement of 1792.' },
  { chapter: 'history', name: 'Federal Reserve History, Stock Market Crash of 1929', url: 'https://www.federalreservehistory.org/essays/stock-market-crash-of-1929', es: 'El Dow Jones entre 1929 y 1954.', en: 'The Dow Jones between 1929 and 1954.' },
  { chapter: 'history', name: 'Library of Congress, American Stock Exchange and Nasdaq', url: 'https://webarchive.library.unt.edu/eot2008/20080922200030/http://www.loc.gov/rr/business/amex/amex.html', es: 'El inicio de Nasdaq en 1971.', en: 'The start of Nasdaq in 1971.' },
  { chapter: 'history', name: 'CFTC and SEC, report on the events of May 6, 2010', url: 'https://www.cftc.gov/PressRoom/PressReleases/pr5912-10.html', es: 'La caída relámpago de 2010.', en: 'The flash crash of 2010.' },
  { chapter: 'history', name: 'CNBC, Anthropic IPO tops SpaceX', url: 'https://www.cnbc.com/2026/11/18/anthropic-ipo-ai-offering-price.html', es: 'Las mayores salidas a bolsa de 2026.', en: 'The largest listings of 2026.' },
  { chapter: 'history', name: 'Harvard Law School Forum, extended trading on NYSE Arca and Nasdaq', url: 'https://corpgov.law.harvard.edu/2026/10/21/nyse-arca-and-nasdaq-to-launch-extended-trading-what-companies-should-consider/', es: 'El horario de 23 horas.', en: 'The 23-hour schedule.' },
  { chapter: 'history', name: 'BME, Historia de la Bolsa de Madrid', url: 'https://www.bolsasymercados.es/bme-exchange/docs/docsSubidos/Webs-Bolsas/Historia_BME.pdf', es: 'El último corro de Madrid, en 2009.', en: 'The last trading ring in Madrid, in 2009.' },

  { chapter: 'journey', name: 'KPMG, T+1 Settlement', url: 'https://kpmg.com/xx/en/our-insights/regulatory-insights/t-plus-1-settlement.html', es: 'Los plazos de entrega por país.', en: 'Delivery times by country.' },
  { chapter: 'journey', name: 'Reserve Bank of Australia, Central Counterparty Loss Allocation', url: 'https://www.rba.gov.au/publications/bulletin/2015/jun/9.html', es: 'El orden en que una cámara cubre un incumplimiento.', en: 'The order in which a clearing house covers a default.' },

  { chapter: 'funds', name: 'SEC, Characteristics of Mutual Funds and ETFs', url: 'https://www.sec.gov/oiea/investor-alerts-and-bulletins/investor-bulletin-characteristics-mutual-funds-and-exchange', es: 'En qué se diferencian un ETF y un fondo.', en: 'How an ETF and a mutual fund differ.' },
  { chapter: 'funds', name: 'Vanguard, 50th anniversary of the 500 Index Fund', url: 'https://corporate.vanguard.com/content/corporatesite/us/en/corp/who-we-are/pressroom/press-release-50th-anniversary-vanguard-500-index-fund-083126.html', es: 'El primer fondo índice para el público, de 1976.', en: 'The first index fund for the public, from 1976.' },
  { chapter: 'funds', name: 'State Street, The Story of the First US ETF', url: 'https://www.ssga.com/us/en/individual/insights/how-spy-reinvented-investing-story-of-first-us-etf', es: 'El nacimiento de SPY en 1993.', en: 'The birth of SPY in 1993.' },

  { chapter: 'crashes', name: 'Nippon.com, Nikkei Index Sets First Record High Since 1989', url: 'https://www.nippon.com/en/japan-data/h01927/nikkei-index-sets-first-record-high-since-1989.html', es: 'La cima del Nikkei en 1989 y su regreso en 2024.', en: 'The Nikkei peak of 1989 and its return in 2024.' },
  { chapter: 'crashes', name: 'Nikkei, close of March 10, 2009', url: 'https://indexes.nikkei.co.jp/en/nkave/archives/summary?dt=03102009', es: 'El fondo del Nikkei.', en: 'The bottom of the Nikkei.' },
  { chapter: 'crashes', name: 'Fox Business, Milestones for the Nasdaq Composite', url: 'https://www.foxbusiness.com/markets/milestones-for-the-nasdaq-composite', es: 'La cima de 2000 y el regreso de 2015.', en: 'The peak of 2000 and the return of 2015.' },
  { chapter: 'crashes', name: 'Advisor Perspectives, Bear Market Recoveries', url: 'https://www.advisorperspectives.com/dshort/updates/2025/10/06/bear-market-recoveries-q3-2025', es: 'Las caídas del S&P 500 en 2007 y 2020.', en: 'The S&P 500 falls of 2007 and 2020.' },
  { chapter: 'crashes', name: 'Investor.gov, Stock Market Circuit Breakers', url: 'https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-market-circuit-breakers', es: 'Los frenos de 7%, 13% y 20%.', en: 'The 7%, 13% and 20% halts.' },

  { chapter: 'people', name: 'NPR, The Spicy History of Short Selling Stocks', url: 'https://www.npr.org/2015/01/29/382463501/the-spicy-history-of-short-selling-stocks', es: 'Isaac Le Maire.', en: 'Isaac Le Maire.' },
  { chapter: 'people', name: 'Sefarad (CSIC), on Joseph Penso de la Vega', url: 'https://sefarad.revistas.csic.es/index.php/sefarad/article/download/915/1088/1587', es: 'Joseph de la Vega.', en: 'Joseph de la Vega.' },
  { chapter: 'people', name: 'National Inventors Hall of Fame, Edward Calahan', url: 'https://invent.org/inductees/edward-calahan', es: 'Edward Calahan. Esta fuente fecha el invento en 1863; la mayoría da 1867, el año en que se usó en Nueva York.', en: 'Edward Calahan. This source dates the invention to 1863; most give 1867, the year it was used in New York.' },
  { chapter: 'people', name: 'Encyclopedia.com, Charles Henry Dow', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/dow-charles-henry', es: 'Charles Dow.', en: 'Charles Dow.' },
  { chapter: 'people', name: 'Columbia Business School, History of Value Investing', url: 'https://business.columbia.edu/heilbrunn/about/valueinvestinghistory', es: 'Benjamin Graham.', en: 'Benjamin Graham.' },
  { chapter: 'people', name: 'Harvard Business School, Muriel Siebert', url: 'https://www.library.hbs.edu/special-collections-and-archives/exhibits/muriel-siebert/seat-on-the-new-york-stock-exchange-1967', es: 'Muriel Siebert.', en: 'Muriel Siebert.' },
  { chapter: 'people', name: 'Morningstar, The Index Fund Turns 50', url: 'https://www.morningstar.com/funds/index-fund-turns-50-how-jack-bogle-changed-investing-forever', es: 'John Bogle y su «locura».', en: 'John Bogle and his “folly”.' },
  { chapter: 'people', name: 'Financial Planning, Nate Most dies at 90', url: 'https://www.financial-planning.com/news/nate-most-creator-of-first-etf-dies-at-90', es: 'Nathan Most.', en: 'Nathan Most.' },
  { chapter: 'people', name: 'Berkshire Hathaway, 2026 news releases', url: 'https://www.berkshirehathaway.com/news/2026news.html', es: 'Warren Buffett.', en: 'Warren Buffett.' },
  { chapter: 'people', name: 'BlackRock, third quarter 2026 results', url: 'https://www.sec.gov/Archives/edgar/data/0002012383/000119312526420979/blk-ex99_1.htm', es: 'Larry Fink.', en: 'Larry Fink.' },
  { chapter: 'people', name: 'Fortune, Abigail P. Johnson', url: 'https://fortune.com/ranking/most-powerful-women/2026/abigail-p-johnson/', es: 'Abigail Johnson.', en: 'Abigail Johnson.' },
  { chapter: 'people', name: 'Nasdaq, Adena T. Friedman', url: 'https://www.nasdaq.com/about/our-people/adena-t-friedman', es: 'Adena Friedman.', en: 'Adena Friedman.' },
  { chapter: 'people', name: 'NYSE, testimony of Lynn Martin', url: 'https://www.nyse.com/publicdocs/Testimony_of_Lynn_Martin.pdf', es: 'Lynn Martin.', en: 'Lynn Martin.' },
  { chapter: 'people', name: 'MarketCapLens, Largest Stock Exchanges', url: 'https://www.marketcaplens.com/blog/largest-stock-exchanges', es: 'El tamaño de cada bolsa.', en: 'The size of each exchange.' },
];
