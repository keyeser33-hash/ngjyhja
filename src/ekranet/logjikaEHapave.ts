// Pure logic of the first steps (phase 7): the four steps, the way back, and what is said aloud.
import type { EmriIIkones } from '../kontrata/pamja';
import { NGJYRA } from '../kontrata/tema';

export const NUMRI_I_HAPAVE = 4;
export type Hapi = 1 | 2 | 3 | 4;
/** Opened again from Cilësimet there are three: the question about the first book is for whoever is just starting (rule 211). */
export function saHapa(perseri = false): number { return perseri ? NUMRI_I_HAPAVE - 1 : NUMRI_I_HAPAVE; }

export const TITUJT_E_HAPAVE: Record<Hapi, string> = {
  1: 'Kjo figurë je ti.',
  2: 'Vendet dalin nga koka.',
  3: 'Pak çdo ditë.',
  4: 'Libri i parë.',
};

/** Step 2 where the home is a list: for someone who hears the screen, and on a phone that does not show the figure. */
export const TITULLI_I_LISTES = 'Vendet janë një listë.';
export const VENDET_ME_ZE = 'Te ekrani i parë vendet janë një listë: libri, Rruga, Biblioteka, Thesari dhe Cilësimet. Fjalitë që kap i gjen te Thesari.';

export const TEKSTET_E_HAPAVE: Record<1 | 2, string> = {
  1: 'Kur një fjali të prek, mbaj shtypur një fjalë të saj, prek «Gjithë fjalinë» dhe zgjidh ku jeton: Koka (qetësia), Zemra (bukuria), Barku (disiplina), Duart (çfarë zbaton). Aty bie një pikë bojë. Me muaj, figura bëhet portreti i mendjes sate.',
  2: 'Rrëshqit lart mbi figurë, ose prek dritën e vogël mbi kokë. Rrëshqit gjatë, mbaje gishtin një çast dhe lëshoje: hapet libri që po lexon. Prek trupin dhe dalin fjalitë që ke kapur.',
};

/** The four places of ink, with the colours of the figure. */
export const PIKAT_E_BOJES: readonly { emri: string; kuptimi: string; ngjyra: string }[] = [
  { emri: 'Koka', kuptimi: 'qetësia', ngjyra: NGJYRA.koka },
  { emri: 'Zemra', kuptimi: 'bukuria', ngjyra: NGJYRA.zemra },
  { emri: 'Barku', kuptimi: 'disiplina', ngjyra: NGJYRA.barku },
  { emri: 'Duart', kuptimi: 'çfarë zbaton', ngjyra: NGJYRA.duart },
];

/** The five thoughts over the head (step 2), as they stand on the arc from left to right. */
export const VENDET_NGA_KOKA: readonly { ikona: EmriIIkones; emri: string; pershkrimi: string }[] = [
  { ikona: 'rruga', emri: 'Rruga', pershkrimi: 'leximi i sotëm dhe çfarë zbaton' },
  { ikona: 'biblioteka', emri: 'Biblioteka', pershkrimi: 'librat e tu' },
  { ikona: 'libri', emri: 'Libri yt', pershkrimi: 'aty ku e le' },
  { ikona: 'thesari', emri: 'Thesari', pershkrimi: 'fjalitë që ke kapur' },
  { ikona: 'ingranazhi', emri: 'Cilësimet', pershkrimi: 'kujtesa, kopja rezervë' },
];

export function hapiTjeter(h: Hapi, sa = NUMRI_I_HAPAVE): Hapi { return (h < sa ? h + 1 : h) as Hapi; }
export function hapiMbrapa(h: Hapi): Hapi { return (h > 1 ? h - 1 : h) as Hapi; }
export const ESHTE_HAPI_I_FUNDIT = (h: Hapi): boolean => h === NUMRI_I_HAPAVE;

/** Android back: steps 2 to 4 go one step back; step 1 skips. */
export type MbrapaNeHapa = { lloji: 'kthe'; hapi: Hapi } | { lloji: 'kapercen' };
export function mbrapaNeHapa(h: Hapi): MbrapaNeHapa {
  return h > 1 ? { lloji: 'kthe', hapi: hapiMbrapa(h) } : { lloji: 'kapercen' };
}

export function titulliIHapit(h: Hapi, neListe = false): string { return h === 2 && neListe ? TITULLI_I_LISTES : TITUJT_E_HAPAVE[h]; }
/** "Hapi 2 nga 4. Vendet dalin nga koka." Said when the step changes. */
export function njoftimIHapit(h: Hapi, neListe = false, sa = NUMRI_I_HAPAVE): string {
  return `${etiketaEPikave(h, sa)}. ${titulliIHapit(h, neListe)}`;
}
export function etiketaEPikave(h: Hapi, sa = NUMRI_I_HAPAVE): string { return `Hapi ${h} nga ${sa}`; }
