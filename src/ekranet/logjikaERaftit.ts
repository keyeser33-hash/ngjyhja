// Pure logic for the free-books screen (phase 5). No React, no native modules: tested on its own.
import { GabimDepoje, type LiberNeRaft } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { Id } from '../kontrata/modeli';
import { EMRI_I_BURIMIT, type BurimiFalas, type LiberFalas, type SeksionIRaftit } from '../kontrata/rafti';

export const MESAZHET_E_RAFTIT = {
  gabimLidhjeje: 'Nuk u lidh dot. Provo përsëri.',
  gabimShkarkimi: 'Shkarkimi nuk u krye. Provo përsëri.',
  asgjeNukUGjet: 'Asnjë libër nuk u gjet.',
  poKerkohet: 'Po kërkohet…',
  poShkarkohet: 'Po shkarkohet…',
  // Gutenberg's `copyright: false` is the US status: the curated shelf is public domain in Albania too, a search result may not be.
  atribuimi: 'Librat vijnë nga Project Gutenberg dhe Wikisource. Rafti i zgjedhur ka vetëm libra në domen publik; për një libër të kërkuar, kontrollo ligjin e vendit tënd.',
} as const;

export const EMRAT_E_BURIMEVE: Record<BurimiFalas, string> = EMRI_I_BURIMIT;
export const BURIMET: readonly BurimiFalas[] = ['gutenberg', 'wikisource'];

/** key (`LiberFalas.celesi`) -> id of the book on the shelf. */
export type HartaERaftit = ReadonlyMap<string, Id>;

/** Books on the shelf that came from a free source and can be opened, keyed by their `burimi`. A book restored without its file is left
 *  out: its card says "Shkarko", and the download attaches the file to that same book. */
export function ndertoHartenERaftit(libra: readonly LiberNeRaft[]): Map<string, Id> {
  const h = new Map<string, Id>();
  for (const l of libra) {
    if (eshtePaSkedar(l.liber)) continue;
    const b = l.liber.burimi;
    if (typeof b === 'string' && b !== '') h.set(b, l.liber.id);
  }
  return h;
}

/** A new map with the downloaded book added (the old one is not changed). */
export function meLiberin(harta: HartaERaftit, celesi: string, liberId: Id): Map<string, Id> {
  const h = new Map(harta);
  h.set(celesi, liberId);
  return h;
}

/** What a card is doing. `shkarkimet` holds only the cards that are downloading or have failed. */
export type ShkarkimiIKartes = { lloji: 'shkarkim' } | { lloji: 'gabim'; mesazhi: string };
export type GjendjaEKartes =
  | { lloji: 'gati' }
  | { lloji: 'shkarkim' }
  | { lloji: 'gabim'; mesazhi: string }
  | { lloji: 'neRaft'; liberId: Id };

/** A book on the shelf is always "Lexo"; otherwise the card's own download state; otherwise "Shkarko". */
export function gjendjaEKartes(l: LiberFalas, harta: HartaERaftit, shkarkimet: Readonly<Record<string, ShkarkimiIKartes | undefined>>): GjendjaEKartes {
  const liberId = harta.get(l.celesi);
  if (liberId !== undefined) return { lloji: 'neRaft', liberId };
  const sh = shkarkimet[l.celesi];
  if (sh) return sh;
  return { lloji: 'gati' };
}

/** A new record with one card's state set (or removed with `null`); the other cards are untouched. */
export function meShkarkim(shkarkimet: Readonly<Record<string, ShkarkimiIKartes | undefined>>, celesi: string, sh: ShkarkimiIKartes | null): Record<string, ShkarkimiIKartes | undefined> {
  const r = { ...shkarkimet };
  if (sh === null) delete r[celesi]; else r[celesi] = sh;
  return r;
}

/** The message to show for a failure: the store's own Albanian message, else the fallback. */
export function mesazhiIGabimit(e: unknown, rezerva: string = MESAZHET_E_RAFTIT.gabimLidhjeje): string {
  if (e instanceof GabimDepoje && e.mesazhi.trim() !== '') return e.mesazhi;
  return rezerva;
}

/** "Marcus Aurelius · anglisht"; missing parts are left out; null when both are missing. */
export function rreshtiAutorGjuhe(autori: string | null, emriIGjuhes: string | null): string | null {
  const pjeset = [autori?.trim(), emriIGjuhes?.trim()].filter((x): x is string => !!x);
  return pjeset.length > 0 ? pjeset.join(' · ') : null;
}

/** Screen-reader label for a card button. */
export function etiketaEButonit(g: GjendjaEKartes, titulli: string): string {
  switch (g.lloji) {
    case 'neRaft': return `Lexo «${titulli}»`;
    case 'shkarkim': return `Po shkarkohet «${titulli}»`;
    case 'gabim': return `Provo ta shkarkosh përsëri «${titulli}»`;
    default: return `Shkarko «${titulli}»`;
  }
}

/** What the search area shows. `pyetja` null means "no search": the curated shelf. */
export type KerkimiIRaftit =
  | { lloji: 'kuruar' }
  | { lloji: 'ngarkim' }
  | { lloji: 'rezultate'; libra: LiberFalas[] }
  | { lloji: 'bosh' }
  | { lloji: 'gabim'; mesazhi: string };

/** What a screen reader is told when a search ends (iPhone has no live regions); null while loading or on the curated shelf. */
export function njoftimIKerkimit(k: KerkimiIRaftit): string | null {
  switch (k.lloji) {
    case 'rezultate': return k.libra.length === 1 ? 'U gjet 1 libër.' : `U gjetën ${k.libra.length} libra.`;
    case 'bosh': return MESAZHET_E_RAFTIT.asgjeNukUGjet;
    case 'gabim': return k.mesazhi;
    default: return null;
  }
}
/** What a screen reader is told when a download ends. */
export function njoftimIShkarkimit(titulli: string, gabimi: string | null): string {
  return gabimi === null ? `«${titulli}» u shtua në raft.` : gabimi;
}

export function kerkimiMeRezultate(libra: LiberFalas[]): KerkimiIRaftit {
  return libra.length === 0 ? { lloji: 'bosh' } : { lloji: 'rezultate', libra };
}

/** Query as the search uses it: trimmed; empty means "back to the curated shelf". */
export function pyetjaEPastruar(tekst: string): string {
  return tekst.trim();
}

/** Only the newest search counts: an answer for an older number is ignored. */
export function eVjeter(numriIPergjigjes: number, numriIFundit: number): boolean {
  return numriIPergjigjes !== numriIFundit;
}

/** The sections of the curated shelf that have books (no empty headings). */
export function seksionetEShfaqura(seksionet: readonly SeksionIRaftit[]): SeksionIRaftit[] {
  return seksionet.filter((x) => x.librat.length > 0).map((x) => ({ titulli: x.titulli, librat: [...x.librat] }));
}
