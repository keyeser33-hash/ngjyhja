// Contract: phase 7, the backup file. Owner: orchestrator. A backup is one JSON file with every row the reader made. It holds no book
// files (they are large and the user still has the originals, or can download a free book again) and no device preferences.
import type { Id, Ide, Kur, Liber, Plan, Pozicioni, Rikujtim, Seanca } from './modeli';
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
}

/** What a restore added. Restoring only adds what is missing: it never changes or removes a row that is already on the phone.
 *  `libraPaSkedar`: books added without their file (PDF or EPUB): they wait in Biblioteka for "Zgjidh skedarin" or "Shkarko përsëri".
 *  `vazotMeVend`: pots left out because their book already has a place in the plan on this phone (rule 36). Not damage.
 *  `teAnashkaluara`: rows in the file that were damaged (wrong types, unreadable dates, unknown field), skipped one by one. */
export interface PermbledhjaERikthimit {
  libra: number; idete: number; planet: number; seancat: number; vazot: number;
  libraPaSkedar: number;
  vazotMeVend: number;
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
