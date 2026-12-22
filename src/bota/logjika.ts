// Pure logic of the figure's screen (no React, no native modules): the messages the scene gets, and what a new event does. What the figure
// says (the thoughts, the sky, the body) is in logjikaEMendimeve.ts.
import type { Castja, GjendjaBaze } from '../kontrata/figura';
import { pastroBojen } from '../kontrata/mesazhet';
import type { Boja, MesazhPerSkenen } from '../kontrata/mesazhet';

/** The `boja` message for the scene, or null while the scene is not ready (nothing is ever sent before `gati`).
 *  Always all four places (lesson 8), cleaned so a bad value cannot reach the scene. Hidden is fine: the scene keeps the state. */
export function mesazhiIBojes(gati: boolean, aktiv: boolean, boja: Partial<Boja> | null): MesazhPerSkenen | null {
  // Not before ready; not while hidden (the new ink is the reward of coming back to the figure, so it drops in while the user watches);
  // not before the real counts are known (null), or the bridge would first empty the figure and then fill it again.
  return gati && aktiv && boja ? { t: 'boja', boja: pastroBojen(boja) } : null;
}

/** A stable key of the four values, so a new object with the same numbers does not resend. */
export function celesiIBojes(boja: Partial<Boja>): string {
  const b = pastroBojen(boja);
  return `${b.koka}|${b.zemra}|${b.barku}|${b.duart}`;
}

export interface NgjarjaEFigures { id: number; castja: Castja | null; damarIRi: boolean }
export interface PerNgjarjen { castja: Castja | null; dridh: boolean; damar: boolean }

/** What to do with a new event once the figure is shown and ready: play the moment once (a finished book wins: the contract gives one
 *  `castja`), vibrate only for a Kremtim and only when vibrations are on, and show the seam line. */
export function perNgjarjen(n: NgjarjaEFigures, dridhjet: boolean): PerNgjarjen {
  return { castja: n.castja, dridh: dridhjet && n.castja === 'kremtim', damar: n.damarIRi };
}

/** The `figura` message for the scene, or null while it is not ready. */
export function mesazhiIFigures(gati: boolean, f: { baza: GjendjaBaze; damare: number; tingulli: boolean }): MesazhPerSkenen | null {
  return gati ? { t: 'figura', baza: f.baza, damare: f.damare, tingulli: f.tingulli } : null;
}
/** The page of the figure again after this long is the phone taking memory back, not a page that cannot stand. */
export const RINISJA_PAS_RENIES_MS = 60_000;
/** The page died: start it again without a word? Only one that had opened, and not over and over. `fundit`: the last such start, null when none. */
export function rinisetVete(eGatshme: boolean, fundit: number | null, tani: number): boolean {
  return eGatshme && (fundit === null || tani - fundit > RINISJA_PAS_RENIES_MS);
}

export function celesiIFigures(f: { baza: GjendjaBaze; damare: number; tingulli: boolean }): string {
  return `${f.baza}|${f.damare}|${f.tingulli ? 1 : 0}`;
}
