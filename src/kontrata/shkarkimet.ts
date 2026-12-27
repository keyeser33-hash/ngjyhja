// Contract: a download the reader started goes on when they walk away (rule 204). Owner: orchestrator. Implemented by src/rafti/shkarkimet.ts;
// the shell makes one for the app and gives it to every screen that downloads. Leaving a screen no longer stops anything; only "Ndalo" does,
// and closing the app. Nothing starts by itself: every entry here was asked for with a touch (rule 31).
import type { Liber } from './modeli';
import type { KodiFushes } from './plani';
import type { LiberFalas } from './rafti';

/** How a download ended. `vendi`: where in the plan it was asked for; `vendosur` false: the book is on the shelf and that place could not be
 *  written. `ndalur`: stopped by the reader, so nobody says it as a failure. */
export type FundiIShkarkimit =
  | { lloji: 'gati'; celesi: string; liber: Liber; vendi?: { fusha: KodiFushes; nendarja: string }; vendosur: boolean }
  | { lloji: 'gabim'; celesi: string; titulli: string; mesazhi: string }
  | { lloji: 'ndalur'; celesi: string };

export interface Shkarkimet {
  /** Starts the download, or joins the one already running for the same `celesi`. With `vendi` the book is also placed in the plan before the end
   *  is told (one place per book, rule 36). Never rejects: a failure is an end too. */
  nis(l: LiberFalas, vendi?: { fusha: KodiFushes; nendarja: string }): Promise<FundiIShkarkimit>;
  /** Stops it; no effect when it is not running or already being written to the shelf. */
  ndalo(celesi: string): void;
  neVazhdim(celesi: string): boolean;
  /** Called at every start and every end; the end comes along, a start brings null. Returns the way to stop listening. A screen listens while it is
   *  drawn, and shows as busy, from its first drawing, whatever `neVazhdim` says. */
  degjo(f: (fundi: FundiIShkarkimit | null) => void): () => void;
}
