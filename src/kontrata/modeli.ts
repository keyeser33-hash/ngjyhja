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
}

/** Where the reader is. PDF: page number. EPUB: a CFI string. Paper: page number typed by hand. `perqind` is a fraction 0..1 (0.38 is shown as "38%"). */
export interface Pozicioni { liberId: Id; faqja: number | null; cfi: string | null; perqind: number; ndryshuar: Kur; }

export interface Ide {
  id: Id; liberId: Id; vendi: Vendi; teksti: string;
  /** The reader's own word about it; optional. */
  shenimi: string | null; faqja: number | null; cfi: string | null; kapur: Kur;
}

export interface Plan { id: Id; ideId: Id; veprimi: string; afati: Kur | null; kryer: Kur | null; siShkoi: string | null; }

/** Spaced review: the idea comes back after 1, 7, 30 and 90 days. */
export const HAPAT_E_RIKUJTIMIT = [1, 7, 30, 90] as const;
export interface Rikujtim { ideId: Id; hapi: 0 | 1 | 2 | 3 | 4; radhaTjeter: Kur | null; }
