// Contract: the development plan, phase 6. Owner: orchestrator. Stored by src/te-dhenat/ (table `vazot`); shown by src/ekranet/.
// The seven fields, their order and their subdivisions are the owner's own (the "Kodra" sketches, D6: one terrace = one field, a moss
// island = a subdivision, a pot = a book). The sketches call the subdivision names proposals; they are fixed here until the owner
// changes them. This phase does NOT link the 3D Kodra to the app (the owner decides that): it is the plan as lists.
import type { Id, Kur, Liber, Pozicioni } from './modeli';

export type KodiFushes = 'mendja' | 'produktiviteti' | 'trupi' | 'biznesi' | 'njerezit' | 'paraja' | 'bota';
export interface Nendarje { kodi: string; emri: string; }
export interface Fusha {
  kodi: KodiFushes; emri: string; nendarjet: readonly Nendarje[];
  /** Open from the start (D6: four open, three in mist). A field in mist opens with its first book, and is in mist again only when its last
   *  book is taken out. */
  hapurQeNeFillim: boolean;
}

const n = (kodi: string, emri: string): Nendarje => ({ kodi, emri });
/** From the bottom of the hill to the top, as in D6. */
export const FUSHAT: readonly Fusha[] = [
  { kodi: 'mendja', emri: 'Mendja', hapurQeNeFillim: true, nendarjet: [n('qetesia', 'Qetësia'), n('psikologjia', 'Psikologjia'), n('kuptimi', 'Kuptimi')] },
  { kodi: 'produktiviteti', emri: 'Produktiviteti', hapurQeNeFillim: true, nendarjet: [n('zakonet', 'Zakonet'), n('disiplina', 'Disiplina'), n('te-mesuarit', 'Të mësuarit')] },
  { kodi: 'trupi', emri: 'Trupi', hapurQeNeFillim: true, nendarjet: [n('levizja', 'Lëvizja'), n('gjumi', 'Gjumi'), n('ushqimi', 'Ushqimi')] },
  { kodi: 'biznesi', emri: 'Biznesi', hapurQeNeFillim: true, nendarjet: [n('strategjia', 'Strategjia'), n('shitja', 'Shitja'), n('drejtimi', 'Drejtimi')] },
  { kodi: 'njerezit', emri: 'Njerëzit', hapurQeNeFillim: false, nendarjet: [n('familja', 'Familja'), n('miqesia', 'Miqësia'), n('komunikimi', 'Komunikimi')] },
  { kodi: 'paraja', emri: 'Paraja', hapurQeNeFillim: false, nendarjet: [n('kursimi', 'Kursimi'), n('investimi', 'Investimi'), n('puna', 'Puna')] },
  { kodi: 'bota', emri: 'Bota', hapurQeNeFillim: false, nendarjet: [n('historia', 'Historia'), n('natyra', 'Natyra'), n('udhetimet', 'Udhëtimet')] },
];
export const KODET_E_FUSHAVE: readonly KodiFushes[] = FUSHAT.map((f) => f.kodi);

/** The field with this code; undefined for an unknown code. */
export function fushaMeKod(kodi: string): Fusha | undefined { return FUSHAT.find((f) => f.kodi === kodi); }
/** true when `nendarja` is one of the field's subdivisions. */
export function eshteNendarje(fusha: string, nendarja: string): boolean {
  return !!fushaMeKod(fusha)?.nendarjet.some((x) => x.kodi === nendarja);
}

/** A book placed in a field: a pot on the terrace. A book is in at most one field.
 *  `liberId` null: a title to read later that is not on the shelf ("Në radhë"). The title and author are copied when the pot is made, so a
 *  pot outlives its book (removing a book from the shelf turns its pot back into "Në radhë"; nothing is removed with it). */
export interface Vazo {
  id: Id; fusha: KodiFushes; nendarja: string; liberId: Id | null;
  titulli: string; autori: string | null;
  /** The free book's key (rafti.ts `celesi`) when the title came from the free shelf, or the book on the shelf was downloaded from it.
   *  A pot with a key finds its book again after a new download. */
  celesiFalas: string | null;
  shtuar: Kur;
  /** A copy of the book's read mark (`Liber.mbaruar`), written together with it by `shenoTeLexuar`. It stays when the book is removed
   *  from the shelf, so tidying the shelf never erases what was read (the pot still says "I lexuar" and the history still counts it). */
  mbaruar: Kur | null;
}
/** A new pot. With `liberId` the title and author come from the book unless given, and `celesiFalas` from the book's `burimi`.
 *  Without `liberId`, `titulli` is required (trimmed, cut to GJATESIA_MAKS_TITULLIT of depo.ts; empty is refused). */
export interface VazoERe {
  fusha: KodiFushes; nendarja: string; liberId?: Id | null; titulli?: string; autori?: string | null; celesiFalas?: string | null;
}
/** A pot with the book it stands for on the shelf now: its own `liberId` when that book is still there, else the book whose `burimi`
 *  equals `celesiFalas`, else null. */
export interface VazoNeFushe { vazo: Vazo; liberId: Id | null; }

/** Where a book stands in the plan. `perqind` 0..1 while reading. */
export type GjendjaELibrit = { lloji: 'radhe' } | { lloji: 'lexim'; perqind: number } | { lloji: 'lexuar'; kur: Kur };

/** "I lexuar" only when the reader said so (`Liber.mbaruar`, or the pot's copy `mbaruarIVazos` when the book is no longer on the
 *  shelf); a book opened at least once is "Në lexim"; anything else is "Në radhë". */
export function gjendjaELibrit(liber: Liber | null, pozicioni: Pozicioni | null, mbaruarIVazos: Kur | null = null): GjendjaELibrit {
  if (liber?.mbaruar) return { lloji: 'lexuar', kur: liber.mbaruar };
  if (!liber && mbaruarIVazos) return { lloji: 'lexuar', kur: mbaruarIVazos };
  if (liber && pozicioni) return { lloji: 'lexim', perqind: Math.min(1, Math.max(0, Number.isFinite(pozicioni.perqind) ? pozicioni.perqind : 0)) };
  return { lloji: 'radhe' };
}
/** From this much read, the field suggests "E mbarova". */
export const PRAGU_I_MBARIMIT = 0.95;
/** A field with books where nothing was read for this many days is named as an invitation, never a reproach (D6 sketches: the deer). */
export const DITE_PA_LEXUAR_PER_FTESE = 21;
/** Weeks in the reading-history chart. */
export const JAVE_NE_HISTORI = 12;
