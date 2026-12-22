// Pure logic of the first steps (phase 7): the four steps, the way back, and what is said aloud.
import type { Ana } from '../kontrata/navigimi';
import { NGJYRA } from '../kontrata/tema';

export const NUMRI_I_HAPAVE = 4;
export type Hapi = 1 | 2 | 3 | 4;

export const TITUJT_E_HAPAVE: Record<Hapi, string> = {
  1: 'Kjo figurë je ti.',
  2: 'Katër vende poshtë saj.',
  3: 'Pak çdo ditë.',
  4: 'Libri i parë.',
};

export const TEKSTET_E_HAPAVE: Record<1 | 2, string> = {
  1: 'Çdo fjali që kap gjatë leximit lëshon bojë në trupin e saj: Koka (qetësia), Zemra (bukuria), Barku (disiplina), Duart (çfarë zbaton). Me muaj, figura bëhet portreti i mendjes sate.',
  2: 'Janë gjithmonë në shiritin poshtë figurës. Prek një prej tyre për ta hapur.',
};

/** The four places of ink, with the colours of the figure. */
export const PIKAT_E_BOJES: readonly { emri: string; kuptimi: string; ngjyra: string }[] = [
  { emri: 'Koka', kuptimi: 'qetësia', ngjyra: NGJYRA.koka },
  { emri: 'Zemra', kuptimi: 'bukuria', ngjyra: NGJYRA.zemra },
  { emri: 'Barku', kuptimi: 'disiplina', ngjyra: NGJYRA.barku },
  { emri: 'Duart', kuptimi: 'çfarë zbaton', ngjyra: NGJYRA.duart },
];

/** The four places of the bar under the figure (step 2), in the bar's order; `ana` is also the name of the bar's icon. */
export const VENDET_NE_SHIRIT: readonly { ana: Ana; emri: string; pershkrimi: string }[] = [
  { ana: 'sot', emri: 'Sot', pershkrimi: 'ideja e ditës dhe leximi i sotëm' },
  { ana: 'thesari', emri: 'Thesari', pershkrimi: 'fjalitë që ke kapur' },
  { ana: 'rruga', emri: 'Rruga', pershkrimi: 'çfarë zbaton' },
  { ana: 'biblioteka', emri: 'Biblioteka', pershkrimi: 'librat e tu' },
];

export function hapiTjeter(h: Hapi): Hapi { return (h < NUMRI_I_HAPAVE ? h + 1 : h) as Hapi; }
export function hapiMbrapa(h: Hapi): Hapi { return (h > 1 ? h - 1 : h) as Hapi; }
export const ESHTE_HAPI_I_FUNDIT = (h: Hapi): boolean => h === NUMRI_I_HAPAVE;

/** Android back: steps 2 to 4 go one step back; step 1 skips. */
export type MbrapaNeHapa = { lloji: 'kthe'; hapi: Hapi } | { lloji: 'kapercen' };
export function mbrapaNeHapa(h: Hapi): MbrapaNeHapa {
  return h > 1 ? { lloji: 'kthe', hapi: hapiMbrapa(h) } : { lloji: 'kapercen' };
}

/** "Hapi 2 nga 4. Katër vende poshtë saj." Said when the step changes. */
export function njoftimIHapit(h: Hapi): string {
  return `Hapi ${h} nga ${NUMRI_I_HAPAVE}. ${TITUJT_E_HAPAVE[h]}`;
}
export function etiketaEPikave(h: Hapi): string { return `Hapi ${h} nga ${NUMRI_I_HAPAVE}`; }
