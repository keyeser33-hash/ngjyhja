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

/** The height of each row as it was last drawn, with the words it held then: a sentence corrected since has another height. */
export interface MatjetERreshtave { /** The width and the text size they were drawn at. */ per: string; /** Goes up with every change. */ nr: number; /** What stands over the first row. */ kreu: number; rreshtat: Map<Id, { h: number; teksti: string; shenimi: string | null }> }
export interface VendiIRreshtit { index: number; length: number; offset: number }

/** Remembers one row, or with `i` null what stands over the first one. Another width or text size starts from nothing. */
export function matRreshtin(m: MatjetERreshtave, per: string, i: IdeNeThesar | null, h: number): void {
  if (m.per !== per) { m.per = per; m.nr += 1; m.kreu = 0; m.rreshtat.clear(); }
  if (i === null) { if (m.kreu !== h) { m.kreu = h; m.nr += 1; } return; }
  const { id, teksti, shenimi } = i.ide, r = m.rreshtat.get(id);
  if (r && r.h === h && r.teksti === teksti && r.shenimi === shenimi) return;
  m.rreshtat.set(id, { h, teksti, shenimi });
  m.nr += 1;
}

/** A row before any was drawn: three lines of a sentence and the line under them. */
const RRESHT_I_PAMATUR = 140;
/** Where each row of `lista` begins and how tall it is, with the line under it (`vija`; the last has none); `meKreu`: something stands over the first. A row that was never drawn as it is now
 *  gets the middle height of the others: only then the rows above the sentence settle while they come into sight. */
export function vendetERreshtave(lista: readonly IdeNeThesar[], m: MatjetERreshtave, per: string, meKreu: boolean, vija: number): VendiIRreshtit[] {
  const h = lista.map(({ ide }) => { const r = m.per === per ? m.rreshtat.get(ide.id) : undefined; return r && r.teksti === ide.teksti && r.shenimi === ide.shenimi ? r.h : null; });
  const njohur = h.filter((x) => x !== null);
  const mes = njohur.length === 0 ? RRESHT_I_PAMATUR : njohur.reduce((a, x) => a + x, 0) / njohur.length;
  let offset = meKreu && m.per === per ? m.kreu : 0;
  return h.map((x, index) => {
    const v = { index, length: (x ?? mes) + (index < h.length - 1 ? vija : 0), offset };
    offset += v.length;
    return v;
  });
}
