// Contract: the places of the app, phases 1 and 2. Owner: orchestrator. The shell (App.tsx) owns the current place and the back button.
import type { Vendi } from './mesazhet';
import type { Id } from './modeli';
import type { KodiFushes } from './plani';
import type { BurimiFalas, LiberFalas } from './rafti';

/** A place inside a book: a PDF page or an EPUB CFI. `ide`: the caught sentence it is the place of; a PDF page may hold more than one, and the
 *  reader brings this one into view. */
export type VendiNeLiber = { faqja?: number; cfi?: string; ide?: Id };

/** The four places. Since 22 Dec 2026 they have no bar: Rruga, Biblioteka and Thesari are thoughts over the figure's head, Sot is the
 *  sentence in the sky and the first row of Rruga. Each opens as a sheet over the figure. */
export type Ana = 'sot' | 'thesari' | 'rruga' | 'biblioteka';

export type Vendndodhja =
  | { ku: 'bota' }
  | { ku: 'rruga' }
  /** `shto`: opened by "Shto librin tim" of the first steps, so the phone's file list opens at once, once (rule 141). `libri`: the sheet of this
   *  book opens at once, once: it has no file here, and that sheet is where one is given to it (rule 206). */
  | { ku: 'biblioteka'; shto?: true; libri?: Id }
  /** `nga`: opened from its row in Rruga, so back returns there; from the sky it returns to the figure. */
  | { ku: 'sot'; nga?: 'rruga' }
  /** `vendi`: opened from a place of the body, showing only the sentences that live there. `kerkimi`: what was being looked for, when the
   *  reader comes back from a book. `ideja`: the sentence that led to the book; the list stands at it again (rule 205). */
  | { ku: 'thesari'; vendi?: Vendi; kerkimi?: string; ideja?: Id }
  /** Phase 5: the free shelf, opened from Biblioteka; back returns to Biblioteka. */
  | { ku: 'rafti' }
  /** Phase 6: the development plan (from Biblioteka), one field (from the plan), the reading history (from Sot). Back goes one step up. */
  | { ku: 'plani' }
  | { ku: 'fusha'; fusha: KodiFushes }
  /** `nga: 'bota'`: opened from the rings of the figure (rule 140), so back returns to the figure. */
  | { ku: 'historia'; nga?: 'rruga' | 'bota' }
  /** Phase 7: settings, one of the five thoughts; back returns to the figure. `nga`: opened by the line about a copy in Thesari (rule 128): it
   *  stands at the copy, and back returns to Thesari. 'hapat': opened by "Kam një kopje" of the first steps; the same, and back goes to the figure. */
  | { ku: 'cilesimet'; nga?: 'thesari' | 'hapat' }
  /** 1.11.0: the look of the figure chosen by hand (rule 144), the first row of the settings; back returns there. */
  | { ku: 'pamja' }
  /** `te`: open at a caught idea instead of the saved place (phase 2, from Thesari). Not a reading step: it never overwrites the saved place. */
  | { ku: 'lexim'; liberId: Id; te?: VendiNeLiber };

export const EMRAT_E_ANEVE: Record<Ana, string> = { sot: 'Sot', thesari: 'Thesari', rruga: 'Rruga', biblioteka: 'Biblioteka' };

/** One step back towards the figure. Reading goes back to where it was opened from (the shell keeps that). */
export function njeHapMbrapa(v: Vendndodhja): Vendndodhja {
  switch (v.ku) {
    case 'rafti': case 'plani': return { ku: 'biblioteka' };
    case 'fusha': return { ku: 'plani' };
    case 'pamja': return { ku: 'cilesimet' };
    case 'historia': return v.nga === 'bota' ? { ku: 'bota' } : v.nga ? { ku: 'sot', nga: v.nga } : { ku: 'sot' };
    case 'sot': return v.nga ? { ku: v.nga } : { ku: 'bota' };
    case 'cilesimet': return v.nga === 'thesari' ? { ku: 'thesari' } : { ku: 'bota' };
    default: return { ku: 'bota' };
  }
}

/** How deep a place stands under the figure: 1 for the first sheet, one more for each place inside it. Deeper arrives from the right. */
export function thellesia(v: Vendndodhja): number {
  if (v.ku === 'lexim') return 0;
  let n = 0;
  for (let x: Vendndodhja = v; x.ku !== 'bota' && n < 6; x = njeHapMbrapa(x)) n += 1;
  return n;
}

// ---- What a place keeps while the reader is in a book opened from it (rule 205). The shell holds it, in memory only, gives it back when the way
// returns from that book, and forgets it when the place is left in any other way.

/** Rruga: the stone that stood open (null: none) and how far the page was scrolled. */
export interface KthimiNeRruge { guri: string | null; y: number }
/** Libra falas: the words, the source, the results that had come (a search never runs again by itself, rule 31) and the scroll. `libra` null: the
 *  shelf of our choosing was showing. */
export interface KthimiNeRaft { teksti: string; burimi: BurimiFalas; kerkuar: { pyetja: string; burimi: BurimiFalas; libra: LiberFalas[] } | null; y: number }
/** One line the shell says at the figure for something that ended after its place was closed: a book added, a download done or failed. */
export interface LajmiPerFiguren { teksti: string; gabim: boolean }
