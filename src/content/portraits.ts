import type { ImageMetadata } from 'astro';
import beurs from '@/assets/people/beurs.webp';
import beursFace from '@/assets/people/faces/beurs.webp';
import bogle from '@/assets/people/bogle.webp';
import bogleFace from '@/assets/people/faces/bogle.webp';
import buffett from '@/assets/people/buffett.webp';
import buffettFace from '@/assets/people/faces/buffett.webp';
import dow from '@/assets/people/dow.webp';
import dowFace from '@/assets/people/faces/dow.webp';
import fink from '@/assets/people/fink.webp';
import finkFace from '@/assets/people/faces/fink.webp';
import friedman from '@/assets/people/friedman.webp';
import friedmanFace from '@/assets/people/faces/friedman.webp';
import graham from '@/assets/people/graham.webp';
import grahamFace from '@/assets/people/faces/graham.webp';
import johnson from '@/assets/people/johnson.webp';
import johnsonFace from '@/assets/people/faces/johnson.webp';
import lemaire from '@/assets/people/lemaire.webp';
import lemaireFace from '@/assets/people/faces/lemaire.webp';
import siebert from '@/assets/people/siebert.webp';
import siebertFace from '@/assets/people/faces/siebert.webp';
import ticker from '@/assets/people/ticker.webp';
import tickerFace from '@/assets/people/faces/ticker.webp';

export interface Portrait {
  image: ImageMetadata;
  /** Square crop for the list. */
  face: ImageMetadata;
  /** Null when the author is not known. */
  author: string | null;
  license: 'public' | 'CC BY 2.0' | 'CC BY 4.0' | 'CC BY-SA 4.0';
  source: string;
  /** Set when the picture is not of the person. Its description lives in the copy under the same name. */
  stand?: 'tomb' | 'court' | 'ticker';
}
const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

/** Same order as `people.list`. Null: we found no picture we may use. */
export const PORTRAITS: readonly (Portrait | null)[] = [
  { image: lemaire, face: lemaireFace, author: 'C. W. Bruinvis', license: 'public', source: commons('Grafsteen_van_Isaac_Le_Maire_en_vrouw.png'), stand: 'tomb' },
  { image: beurs, face: beursFace, author: 'Emanuel de Witte', license: 'public', source: commons('Emanuel_de_Witte_-_De_binnenplaats_van_de_beurs_te_Amsterdam.jpg'), stand: 'court' },
  { image: ticker, face: tickerFace, author: 'Jaclyn Nash, Smithsonian', license: 'public', source: commons('Thomas_Edison_stock_ticker_NMAH-JN2014-3625.jpg'), stand: 'ticker' },
  { image: dow, face: dowFace, author: null, license: 'public', source: commons('Charles_Henry_Dow.jpg') },
  { image: graham, face: grahamFace, author: null, license: 'public', source: commons('Benjamin_Graham_(1894-1976)_portrait_on_23_March_1950.jpg') },
  { image: siebert, face: siebertFace, author: 'Lynn Gilbert', license: 'CC BY-SA 4.0', source: commons('Muriel_Siebert_%C2%A9Lynn_Gilbert.jpg') },
  { image: bogle, face: bogleFace, author: 'Bill Cramer', license: 'CC BY-SA 4.0', source: commons('Photo_of_a_John_C._Bogle_By_Bill_Cramer.jpg') },
  null,
  { image: buffett, face: buffettFace, author: 'USA International Trade Administration', license: 'public', source: commons('Warren_Buffett_at_the_2015_SelectUSA_Investment_Summit_(cropped).jpg') },
  { image: fink, face: finkFace, author: 'Kena Betancur, European Commission', license: 'CC BY 4.0', source: commons('Larry_Fink_with_Valdis_Dombrovskis_(cropped).jpg') },
  { image: johnson, face: johnsonFace, author: 'Village Global', license: 'CC BY 2.0', source: commons('Abigail_Johnson_at_Village_Global_(cropped).jpg') },
  { image: friedman, face: friedmanFace, author: 'Asalover2004', license: 'CC BY-SA 4.0', source: commons('Token2049_AdenaFriedman_08102026.jpg') },
  null,
];

export const LICENSES: Record<Portrait['license'], string | null> = {
  public: null,
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
};
