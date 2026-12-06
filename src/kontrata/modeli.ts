// Contract: the data model of version 1. Owner: orchestrator. Storage (SQLite, later Supabase) is built from these shapes in phase 1.
import type { Vendi } from './mesazhet';

export type Id = string; // UUID v4, made on the device
export type Kur = string; // ISO 8601, UTC

export type LlojiLibrit = 'pdf' | 'epub' | 'leter';

export interface Liber {
  id: Id; titulli: string; autori: string | null; lloji: LlojiLibrit;
  /** Path inside the app's own folder; null for a paper book. */
  skedari: string | null;
  faqeGjithsej: number | null; shtuar: Kur; mbaruar: Kur | null;
  /** Phase 5: the free book's key (`gutenberg:2680`, `wikisource:mul:<title>`) for a downloaded book; absent or null for a file the
   *  user picked. */
  burimi?: string | null;
}

/** Where the reader is. PDF: page number. EPUB: a CFI string. Paper: page number typed by hand. `perqind` is a fraction 0..1 (0.38 is shown as "38%"). */
export interface Pozicioni { liberId: Id; faqja: number | null; cfi: string | null; perqind: number; ndryshuar: Kur; }

export interface Ide {
  id: Id; liberId: Id; vendi: Vendi; teksti: string;
  /** The reader's own word about it; optional. */
  shenimi: string | null; faqja: number | null; cfi: string | null; kapur: Kur;
}

/** An action made from an idea (phase 4). `afati`: a soft deadline (end of that local day), null = none. `kryer`: when it was done, null = open. */
export interface Plan { id: Id; ideId: Id; veprimi: string; afati: Kur | null; kryer: Kur | null; siShkoi: string | null; }

/** Spaced review: the idea comes back after 1, 7, 30 and 90 days. */
export const HAPAT_E_RIKUJTIMIT = [1, 7, 30, 90] as const;
/** `hapi`: reviews done (0 = none yet). `radhaTjeter`: when the idea comes back; null once all four steps are done (learnt).
 *  An idea with no stored Rikujtim behaves as { hapi: 0, radhaTjeter: kapur + 1 day } (phase 3). */
export interface Rikujtim { ideId: Id; hapi: 0 | 1 | 2 | 3 | 4; radhaTjeter: Kur | null; }

/** One reading session (phase 3). `sekonda`: active reading time only. `ngaPerqind`/`deriPerqind`: 0..1. */
export interface Seanca { id: Id; liberId: Id; filloi: Kur; mbaroi: Kur; sekonda: number; ngaPerqind: number; deriPerqind: number; ide: number; }
