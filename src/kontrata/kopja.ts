// Contract: phase 7, the backup file. Owner: orchestrator. A backup is one JSON file with every row the reader made. It holds no book
// files (they are large and the user still has the originals, or can download a free book again) and no device preferences.
import type { Id, Ide, Kur, Liber, LlojiLibrit, Plan, Pozicioni, Rikujtim, Seanca } from './modeli';
import type { Vazo } from './plani';

export const LLOJI_I_KOPJES = 'ngjyhja-kopje';
/** Bumped only when an older app could no longer read the file correctly. A newer version is refused with a plain message. */
export const VERSIONI_I_KOPJES = 1;
/** A file larger than this is not read (a real backup with years of ideas stays far below it). */
export const MADHESIA_MAKS_KOPJES = 20 * 1024 * 1024;

/** A book without its device path: `skedari` is never written to the file. */
export type LiberNeKopje = Omit<Liber, 'skedari'>;
/** An action with the book it came from (kept with the action since phase 4, so it survives removing the idea) and when it was made. */
export interface PlanNeKopje { plan: Plan; liberId: Id; krijuar: Kur; }

/** A finished book that was taken off the shelf: only which one it was and when it was marked read. A free book is known by its key (`burimi`)
 *  too: downloaded again it gets a new id, and it is still the same book. Never a title. */
export interface LiberIHequr { id: Id; mbaruar: Kur; burimi?: string; }

/** 1.10.0. What a book that was taken off the shelf was called, kept only while a sentence or an action of it is still here (rule 126).
 *  `gjurma`: SHA-256 of its file in lower-case hex, when it had one: the very same file added again is this same book, and so is the same free
 *  book (`burimi`). Apart from `LiberIHequr`, which never holds a title. */
export interface TitulliIHequr { id: Id; titulli: string; autori: string | null; lloji: LlojiLibrit; burimi?: string; gjurma?: string; }

export interface KopjaRezerve {
  lloji: typeof LLOJI_I_KOPJES;
  versioni: number;
  krijuar: Kur;
  /** VERSIONI_I_APLIKACIONIT of the app that made it. Information only. */
  aplikacioni: string;
  libra: LiberNeKopje[];
  pozicionet: Pozicioni[];
  idete: Ide[];
  rikujtimet: Rikujtim[];
  seancat: Seanca[];
  planet: PlanNeKopje[];
  vazot: Vazo[];
  /** Since 1.7.0: finished books that are no longer on the shelf, for their rings (rule 114). Missing in an older file; an older app passes over it. */
  tehequrit?: LiberIHequr[];
  /** Since 1.10.0: the names of the books that are no longer on the shelf and still have sentences, actions or a place in the plan here. Missing in an older file; an
   *  older app passes over it. */
  titujtEHequr?: TitulliIHequr[];
}

/** What a restore added. Restoring only adds what is missing: it never changes or removes a row that is already on the phone. The one thing it
 *  fills in is a missing read mark, on a book that stands here as another row and was never opened here.
 *  `libraPaSkedar`: books added without their file (PDF or EPUB): they wait in Biblioteka for "Zgjidh skedarin" or "Shkarko përsëri".
 *  `vazotMeVend`: pots left out because their book already has a place in the plan on this phone (rule 36). Not damage.
 *  `vendetELena`: books that have a place of their own on this phone, which stayed as it is although the copy was further on or had them read
 *  (rule 42). Not damage.
 *  `teAnashkaluara`: rows in the file that were damaged (wrong types, unreadable dates, unknown field), skipped one by one. */
export interface PermbledhjaERikthimit {
  libra: number; idete: number; planet: number; seancat: number; vazot: number;
  libraPaSkedar: number;
  vazotMeVend: number;
  vendetELena?: number;
  teAnashkaluara: number;
}

/** "ngjyhja-kopje-2026-12-06.json", from the phone's local date of `kur`. */
export function emriISkedaritTeKopjes(kur: Date): string {
  const d = (n: number) => String(n).padStart(2, '0');
  return `ngjyhja-kopje-${kur.getFullYear()}-${d(kur.getMonth() + 1)}-${d(kur.getDate())}.json`;
}

/** A PDF or EPUB with no file on this phone (restored from a backup). A paper book never has a file and is not "without" one. */
export function eshtePaSkedar(l: Liber): boolean {
  return l.lloji !== 'leter' && !l.skedari;
}
