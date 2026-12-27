// Pure logic for the free-books screen (phase 5). No React, no native modules: tested on its own.
import { GabimDepoje, type LiberNeRaft } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { Id } from '../kontrata/modeli';
import { GABIM_SHUME_I_MADH } from '../kontrata/ndihmese';
import { EMRI_I_BURIMIT, KERKIMI_MAKS, type BurimiFalas, type LiberFalas, type SeksionIRaftit } from '../kontrata/rafti';
import { perKerkim } from './logjika';

export const MESAZHET_E_RAFTIT = {
  gabimLidhjeje: 'Nuk u lidh dot. Provo përsëri.',
  gabimShkarkimi: 'Shkarkimi nuk u krye. Provo përsëri.',
  poShkarkohet: 'Po shkarkohet…',
  uNdal: 'Shkarkimi u ndal.',
  ngaRaftiYne: 'Nga rafti ynë',
  // Gutenberg's `copyright: false` is the US status: the curated shelf is public domain in Albania too, a search result may not be.
  atribuimi: 'Librat vijnë nga Project Gutenberg dhe Wikisource. Rafti i zgjedhur ka vetëm libra në domen publik; për një libër të kërkuar, kontrollo ligjin e vendit tënd.',
} as const;

export const EMRAT_E_BURIMEVE: Record<BurimiFalas, string> = EMRI_I_BURIMIT;
export const BURIMET: readonly BurimiFalas[] = ['gutenberg', 'wikisource'];
export const burimiTjeter = (b: BurimiFalas): BurimiFalas => (b === 'gutenberg' ? 'wikisource' : 'gutenberg');
/** Where a key comes from: "gutenberg:2680", "wikisource:mul:Parajsa". */
export function burimiNgaCelesi(celesi: string): BurimiFalas | null {
  return BURIMET.find((b) => celesi.startsWith(`${b}:`)) ?? null;
}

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

/** Can another try help (rule 90)? Not when the file is over the limit, is gone from its source, or was never one we can ask for. */
export function mundetPerseri(mesazhi: string): boolean {
  return mesazhi !== GABIM_SHUME_I_MADH && !/^Ky libër nuk (?:gjendet më te|mund të shkarkohet)/.test(mesazhi);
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

/** What the search area shows. */
export type KerkimiIRaftit =
  | { lloji: 'kuruar' }
  | { lloji: 'ngarkim' }
  | { lloji: 'rezultate'; libra: LiberFalas[] }
  | { lloji: 'bosh' }
  | { lloji: 'gabim'; mesazhi: string };

/** The words that were searched, and where. */
export interface Kerkuar { pyetja: string; burimi: BurimiFalas }

const fjalet = (t: string): string[] => perKerkim(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Books of our own shelf whose title or author has every searched word, each at the start of a word ("nai" finds Naim). They need no network,
 *  and the shelf writes names as Albanian does (Seneka, Ciceroni), which the catalogues do not know. */
export function kerkoNeRaftinTone(seksionet: readonly SeksionIRaftit[], pyetja: string): LiberFalas[] {
  const kerkohen = fjalet(pyetja);
  if (kerkohen.length === 0) return [];
  return seksionet.flatMap((x) => x.librat).filter((l) => {
    const te = fjalet(`${l.titulli} ${l.autori ?? ''}`);
    return kerkohen.every((f) => te.some((x) => x.startsWith(f)));
  });
}
/** What the source found and our own shelf does not already show above it. */
export function paTeRaftit(libra: readonly LiberFalas[], ngaRafti: readonly LiberFalas[]): LiberFalas[] {
  return libra.filter((l) => !ngaRafti.some((x) => x.celesi === l.celesi));
}

const SA_LIBRA = (n: number): string => (n === 1 ? '1 libër' : `${n} libra`);
/** An empty answer says where it looked and what to try: the catalogue holds English titles, so an Albanian one finds nothing there. */
export function tekstiPaRezultate(k: Kerkuar): string {
  const provo = k.burimi === 'gutenberg' ? 'titullin në anglisht' : 'një fjalë të titullit';
  return `Asnjë libër me «${k.pyetja}» te ${EMRI_I_BURIMIT[k.burimi]}. Provo mbiemrin e autorit ose ${provo}.`;
}
/** Under a long list: a missing title does not mean that the book is not there. A full one was cut. One a little shorter may have been too: the
 *  source counts what is left out here (an audio book, one with no EPUB) among those it sends, and how many it sent is not known. */
export function kufiriIKerkimit(k: KerkimiIRaftit): string | null {
  if (k.lloji !== 'rezultate' || k.libra.length < KERKIMI_MAKS / 2) return null;
  return `${k.libra.length >= KERKIMI_MAKS ? `Këta janë ${KERKIMI_MAKS} të parët.` : 'Mund të ketë edhe të tjerë.'} Shto një fjalë që ta ngushtosh.`;
}
/** Everything that came stands in our own shelf already. */
export function tekstiVetemTanet(k: Kerkuar): string { return `${EMRI_I_BURIMIT[k.burimi]} nuk ka libra të tjerë me «${k.pyetja}».`; }

/** What the source is doing or did, over our own hits (the list of the source is below them, out of sight). */
export function tekstiDukeKerkuar(k: Kerkuar): string { return `Po kërkohet te ${EMRI_I_BURIMIT[k.burimi]}…`; }
export function tekstiISaUGjeten(n: number, k: Kerkuar): string { return `${n === 1 ? 'U gjet' : 'U gjetën'} ${SA_LIBRA(n)} te ${EMRI_I_BURIMIT[k.burimi]}.`; }
/** Back from a book opened while the web was still being asked: nothing is asked again by itself (rule 205). */
export function tekstiIPambaruar(b: BurimiFalas): string { return `Kërkimi te ${EMRI_I_BURIMIT[b]} nuk mbaroi.`; }

/** Said when the search starts and our own shelf has already answered. */
export function njoftimINgaRafti(sa: number): string | null { return sa === 0 ? null : `${MESAZHET_E_RAFTIT.ngaRaftiYne}: ${SA_LIBRA(sa)}.`; }
/** What a screen reader is told when a search ends (iPhone has no live regions), in the words that show; null while loading or on the curated
 *  shelf. `ngaRafti`: the books that already stand above, from our own shelf. */
export function njoftimIKerkimit(k: KerkimiIRaftit, kerkuar: Kerkuar, ngaRafti: readonly LiberFalas[] = []): string | null {
  switch (k.lloji) {
    case 'rezultate': {
      const n = paTeRaftit(k.libra, ngaRafti).length;
      if (n === 0) return tekstiVetemTanet(kerkuar);
      return [ngaRafti.length > 0 ? tekstiISaUGjeten(n, kerkuar) : n === 1 ? 'U gjet 1 libër.' : `U gjetën ${n} libra.`, kufiriIKerkimit(k)].filter(Boolean).join(' ');
    }
    case 'bosh': return tekstiPaRezultate(kerkuar);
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
