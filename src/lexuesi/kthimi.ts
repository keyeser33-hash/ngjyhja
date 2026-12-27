// The place in the book after a jump (rules 21 and 117). A note, an old idea or a chapter tapped in the list takes the reader away from
// where they were reading; until they are really reading somewhere else, that place stays the saved one, and a button leads back to it.
// Pure: the screen feeds it every place the page reports.
import type { Pozicioni } from '../kontrata/modeli';
import { nePerqind } from '../kontrata/ndihmese';
import { vendiIKercimit, type LlojiIKercimit } from './logjika';
import { numriIFaqes, type Etiketat } from './pdf';

export interface Kthimi {
  /** Where the reader was. Null when nobody knows (opened at an idea, with no saved place): nothing to go back to, and still nothing to save. */
  vendi: Pozicioni | null;
  si: Exclude<LlojiIKercimit, 'kthim'>;
  /** Pages turned since the landing. */
  kthesa: number;
  /** The page on the screen, as `vendiIKercimit` gives it ('' before the landing is reported): the same page again (its exact percent arriving later) is no turn.
   *  In a PDF of one tall page: also the share of it, where the last screen that counted stood. */
  tani: string;
}

/** From how many page turns on it is reading, not looking. A note may run over a page or two; whoever chose a chapter and turned a page is there. */
export const KTHESA_PER_LEXIM: Record<Kthimi['si'], number> = { shiko: 3, shko: 1 };
/** The button leaves after this many pages: by then the reader has stayed. */
export const KTHESA_ME_BUTON = 3;

/** The start of a jump from `vendi`, before its landing is reported (a book opened at an idea). */
export function nisKercimin(vendi: Pozicioni | null): Kthimi { return { vendi, si: 'shiko', kthesa: 0, tani: '' }; }

const eshteLexim = (k: Kthimi): boolean => k.kthesa >= KTHESA_PER_LEXIM[k.si];
/** One tall page has one number for every place in it, so there a screen counts as a page: from three quarters of one on it is a turn, and
 *  within half of one it is the same place. */
const KTHESE_NE_EKRANE = 0.75, NJESOJ_NE_EKRANE = 0.5;

/** What a reported place means. `para`: the last place that counted as reading. `ekrani` (one tall page): how much of its way one screen is.
 *  `lexim`: this place counts, and may be saved. */
export function pasVendit(k: Kthimi | null, para: Pozicioni | null, m: { pz: Pozicioni; fillestar?: boolean; kercim?: LlojiIKercimit; ekrani?: number }): { kthimi: Kthimi | null; lexim: boolean } {
  const { ekrani } = m, faqja = vendiIKercimit(m.pz);
  const larg = (sa: number) => Math.abs(sa - m.pz.perqind) / (ekrani ?? 1); // in screens
  const tani = ekrani === undefined ? faqja : k && !m.kercim && k.tani !== '' && larg(Number(k.tani.split('@')[1])) < KTHESE_NE_EKRANE ? k.tani : `${faqja}@${m.pz.perqind}`;
  const njesoj = (a: Pozicioni | null, celesi: string): boolean => a !== null && (ekrani === undefined ? vendiIKercimit(a) === celesi : larg(a.perqind) < NJESOJ_NE_EKRANE);
  if (m.kercim === 'kthim') return { kthimi: null, lexim: true };
  if (m.kercim) {
    const vendi = k && !eshteLexim(k) ? k.vendi : para; // a jump from a jump: the place is still the first one
    if (njesoj(vendi, tani)) return { kthimi: null, lexim: true }; // back where they were (a note's own way back), or a link that led nowhere
    return { kthimi: { vendi, si: m.kercim, kthesa: 0, tani }, lexim: false };
  }
  if (!k) return { kthimi: null, lexim: m.fillestar !== true };
  if (m.fillestar && njesoj(k.vendi, tani)) return { kthimi: null, lexim: false }; // the idea stands on the saved page itself
  if (m.fillestar || k.tani === '' || k.tani === tani) return { kthimi: k.tani === tani ? k : { ...k, tani }, lexim: !m.fillestar && k.tani !== '' && eshteLexim(k) };
  if (njesoj(k.vendi, tani)) return { kthimi: null, lexim: true };
  const re: Kthimi = { ...k, kthesa: k.kthesa + 1, tani };
  const lexim = eshteLexim(re);
  return { kthimi: lexim && re.kthesa >= KTHESA_ME_BUTON ? null : re, lexim };
}

/** "Kthehu te 7%", "Kthehu te faqja 42"; the same number as the one above the page would lead nowhere, so then "Kthehu ku ishe" (always in a PDF
 *  of one page, `njeFaqe`). */
export function tekstiIKthimit(vendi: Pick<Pozicioni, 'faqja' | 'perqind'>, perqindTani: number | null, etiketat: Etiketat = null, njeFaqe = false): string {
  if (vendi.faqja !== null) return njeFaqe ? 'Kthehu ku ishe' : `Kthehu te faqja ${numriIFaqes(etiketat, vendi.faqja)}`;
  const p = nePerqind(vendi.perqind);
  return perqindTani !== null && nePerqind(perqindTani) === p ? 'Kthehu ku ishe' : `Kthehu te ${p}%`;
}
