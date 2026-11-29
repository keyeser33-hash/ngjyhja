// Contract: on-device storage, phase 1. Owner: orchestrator. Implemented by src/te-dhenat/; screens receive a Depo as a prop.
import type { Id, Liber, Pozicioni } from './modeli';

/** Largest book file the app accepts (same limit the reader enforces). */
export const MADHESIA_MAKS_LIBRIT = 40 * 1024 * 1024;

/** A file the user picked: `uri` on phones (from the document picker), `base64` on web. Exactly one of the two is set. */
export interface SkedarIZgjedhur { emri: string; madhesia: number | null; uri?: string; base64?: string; }

/** A book with where the reader stopped; `pozicioni` is null for a book never opened. */
export interface LiberNeRaft { liber: Liber; pozicioni: Pozicioni | null; }

/** How the reading page looks. Kept per device. */
export type TemaLeximit = 'krem' | 'erret' | 'sepia';
export interface CilesimetLeximit { tema: TemaLeximit; /** 80..160, percent of the base size */ madhesiaShkronjave: number; }
export const CILESIMET_BAZE: CilesimetLeximit = { tema: 'krem', madhesiaShkronjave: 100 };

/** A failure the user can be told about in plain Albanian. `mesazhi` is ready to show; `detaji` is for logs only. */
export class GabimDepoje extends Error {
  constructor(public readonly mesazhi: string, public readonly detaji?: string) { super(mesazhi); this.name = 'GabimDepoje'; }
}

export interface Depo {
  /** Newest reading first, then newest added. */
  listoLibrat(): Promise<LiberNeRaft[]>;
  /** Copies the file into the app's own folder (the original is untouched), detects PDF or EPUB from its first bytes,
   *  refuses anything else and anything over MADHESIA_MAKS_LIBRIT. The title starts as the file name without its extension. */
  shtoLiber(s: SkedarIZgjedhur): Promise<Liber>;
  /** Removes the book, its copied file and its position. The screen asks the user to confirm before calling this. */
  fshiLiber(id: Id): Promise<void>;
  /** The book file as base64, for the reader page. */
  lexoSkedarin(id: Id): Promise<string>;
  merrPozicionin(liberId: Id): Promise<Pozicioni | null>;
  ruajPozicionin(p: Pozicioni): Promise<void>;
  /** The book read most recently, for "Vazhdo aty ku e le"; null when nothing has been opened yet. */
  libriIFundit(): Promise<LiberNeRaft | null>;
  merrCilesimet(): Promise<CilesimetLeximit>;
  ruajCilesimet(c: CilesimetLeximit): Promise<void>;
}
