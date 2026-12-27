// Pure logic of Thesari: the line about a copy (rule 128, __tests__/ekranet-thesari-kopja.test.ts), and what the page says about one sentence
// (__tests__/thesari-1-21.test.ts). No React.
import type { Preferencat } from '../kontrata/aplikacioni';
import type { IdeNeThesar } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import { bashkoPerZe } from '../kontrata/ndihmese';
import { gjurmaEKerkimit, kerkoIdete, nentituIIdese, type FiltriThesarit } from './logjika';
import { emriIVendit } from './logjikaEVendeve';

/** With no copy at all, the line waits until there is this much to lose. */
export const IDE_PER_KOPJE = 20;
const DITE_MS = 24 * 60 * 60 * 1000;
/** A copy older than this is old, and a closed line stays closed this long. */
export const PRITJA_E_KOPJES_MS = 30 * DITE_MS;

export const BUTONI_I_KOPJES = 'Ruaj një kopje';
export const MBYLL_RRESHTIN = 'Mbylle rreshtin për kopjen';

const MUAJT_E = ['janarit', 'shkurtit', 'marsit', 'prillit', 'majit', 'qershorit', 'korrikut', 'gushtit', 'shtatorit', 'tetorit', 'nëntorit', 'dhjetorit'] as const;

/** The line about a copy, or null when there is nothing to say. `prefs` null (they could not be read): nothing is claimed about the copy. */
export function rreshtiIKopjes(idete: readonly Pick<IdeNeThesar, 'ide'>[], prefs: Pick<Preferencat, 'kopjaEFundit' | 'kopjaMeVone'> | null, tani: Date): string | null {
  if (prefs === null || idete.length === 0) return null;
  const mbyllur = Date.parse(prefs.kopjaMeVone ?? '');
  // Either side of now: a phone whose clock was far ahead must not silence the line for good.
  if (Number.isFinite(mbyllur) && Math.abs(tani.getTime() - mbyllur) < PRITJA_E_KOPJES_MS) return null;
  const fundit = Date.parse(prefs.kopjaEFundit ?? '');
  if (!Number.isFinite(fundit)) return idete.length >= IDE_PER_KOPJE ? `Ke ${idete.length} fjali dhe asnjë kopje.` : null;
  // More than a day still to come: the clock of the phone was wrong when it was written, and no one knows when the copy was made.
  if (fundit - tani.getTime() > DITE_MS) return idete.length >= IDE_PER_KOPJE ? 'Data e kopjes së fundit nuk dihet. Ruaj një të re.' : null;
  if (tani.getTime() - fundit <= PRITJA_E_KOPJES_MS) return null;
  const tereja = idete.filter((i) => Date.parse(i.ide.kapur) > fundit).length;
  if (tereja === 0) return null;
  const d = new Date(fundit);
  const data = `${d.getDate()} ${MUAJT_E[d.getMonth()]}${d.getFullYear() === tani.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
  return `Kopja e fundit është e ${data}. Ke ${tereja} fjali ${tereja === 1 ? 'të re' : 'të reja'}.`;
}

// ---- What is said about one sentence

/** So many letters of a sentence tell it from the others where a button names it. */
const FILLIMI_MAKS = 40;
/** The first words of a sentence, cut between words. Without quotation marks: it stands inside « ». */
export function fillimiIFjalise(teksti: string): string {
  const t = teksti.replace(/[«»“”„"]/g, '').replace(/\s+/g, ' ').trim();
  if (t.length <= FILLIMI_MAKS) return t;
  const c = t.slice(0, FILLIMI_MAKS + 1), hapesira = c.lastIndexOf(' ');
  // A single long word is cut inside, but never through a two-part character.
  return `${(hapesira > FILLIMI_MAKS / 2 ? c.slice(0, hapesira) : c.slice(0, FILLIMI_MAKS)).replace(/[\ud800-\udbff]$/, '').replace(/[\s.,;:!?…–-]+$/, '')}…`;
}

/** A row of the list as the screen reader says it. */
export function etiketaEFjalise(i: IdeNeThesar, tani?: Date): string {
  return bashkoPerZe(i.ide.teksti, emriIVendit(i.ide.vendi), nentituIIdese(i, tani), i.ide.shenimi ? `Shënimi: ${i.ide.shenimi}` : null);
}

/** After a correction or a new note: what to say when the sentence leaves the list in front of the reader, because it lives elsewhere now or no
 *  longer holds what was searched. null: it is still there to be seen. */
export function pseIku(i: IdeNeThesar, filtri: FiltriThesarit, pyetja: string): string | null {
  const gjendet = kerkoIdete([i], [gjurmaEKerkimit(i)], pyetja).length === 1;
  if (filtri !== 'te-gjitha' && i.ide.vendi !== filtri) return `U ruajt. Tani është te ${emriIVendit(i.ide.vendi)}${gjendet ? '' : ' dhe nuk ka më fjalën që kërkove'}.`;
  return gjendet ? null : 'U ruajt. Nuk ka më fjalën që kërkove.';
}

// ---- Back from a book: the list opens at the sentence that led there (rule 205)

/** The height of each row as it was last drawn. A sentence corrected since keeps its last one: it stands in sight then, and another height is told at once. */
export interface MatjetERreshtave { /** The width and the text size they were drawn at. */ per: string; /** Goes up with every change. */ nr: number; /** What stands over the first row. */ kreu: number; rreshtat: Map<Id, number> }
export interface VendiIRreshtit { index: number; length: number; offset: number }

/** Remembers one row, or with `id` null what stands over the first one. True when that is news. Another width or text size starts from nothing. */
export function matRreshtin(m: MatjetERreshtave, per: string, id: Id | null, h: number): boolean {
  if (m.per !== per) { m.per = per; m.nr += 1; m.kreu = 0; m.rreshtat.clear(); }
  if ((id === null ? m.kreu : m.rreshtat.get(id)) === h) return false;
  if (id === null) m.kreu = h; else m.rreshtat.set(id, h);
  m.nr += 1;
  return true;
}

/** A row before any was drawn: three lines of a sentence and the line under them. */
const RRESHT_I_PAMATUR = 140;
/** How tall a row that was never drawn will be (a sentence caught in the book just now): by the length of its words, as the rows that were drawn tell
 *  it. Made once for each return: the list leaves that much room for the row until it comes into sight, so the answer must not change. */
export function vleresuesi(lista: readonly IdeNeThesar[], m: MatjetERreshtave, per: string): (i: IdeNeThesar) => number {
  const gjatesia = ({ ide }: IdeNeThesar) => ide.teksti.length + (ide.shenimi?.length ?? 0);
  const matur = lista.flatMap((i) => { const h = m.per === per ? m.rreshtat.get(i.ide.id) : undefined; return h === undefined ? [] : [{ g: gjatesia(i), h }]; });
  if (matur.length === 0) return () => RRESHT_I_PAMATUR;
  const mes = (f: (x: { g: number; h: number }) => number) => matur.reduce((a, x) => a + f(x), 0) / matur.length;
  const g = mes((x) => x.g), h = mes((x) => x.h), hapja = mes((x) => (x.g - g) ** 2);
  const perShkronje = hapja === 0 ? 0 : Math.max(0, mes((x) => (x.g - g) * (x.h - h)) / hapja); // the straight line closest to all of them
  const ulet = matur.reduce((a, x) => Math.min(a, x.h), Infinity);
  return (i) => Math.max(ulet, h + perShkronje * (gjatesia(i) - g));
}

/** Where each row of `lista` begins and how tall it is, with the line under it (`vija`; the last has none); `meKreu`: something stands over the
 *  first. `vlera` answers for a row that was never drawn. */
export function vendetERreshtave(lista: readonly IdeNeThesar[], m: MatjetERreshtave, per: string, meKreu: boolean, vija: number, vlera: (i: IdeNeThesar) => number): VendiIRreshtit[] {
  let offset = meKreu && m.per === per ? m.kreu : 0;
  return lista.map((i, index) => {
    const h = (m.per === per ? m.rreshtat.get(i.ide.id) : undefined) ?? vlera(i);
    const v = { index, length: h + (index < lista.length - 1 ? vija : 0), offset };
    offset += v.length;
    return v;
  });
}
