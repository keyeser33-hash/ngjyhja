// Pure logic of the figure's screen (no React, no native modules): the messages the scene gets, and when its page may start again. What the
// figure says (the thoughts, the sky, the body) is in logjikaEMendimeve.ts.
import type { NgjarjaEFigures, PamjaEFigures } from '../kontrata/figura';
import type { MesazhPerSkenen } from '../kontrata/mesazhet';
import { pikatNeKode } from './ura';

/** The figure the scene shows, and whether its sound is on. */
export type FiguraESkenes = PamjaEFigures & { tingulli: boolean };

/** Stable keys, so a new object with the same figure is not sent again. */
export function celesiIBojes(f: Pick<PamjaEFigures, 'pikat'>): string { return pikatNeKode(f.pikat); }
export function celesiIFigures(f: Omit<FiguraESkenes, 'pikat'>): string { return `${f.baza}|${f.damare}|${f.unaza}|${f.tingulli ? 1 : 0}`; }

export const mesazhiIBojes = (f: PamjaEFigures): MesazhPerSkenen => ({ t: 'boja', pikat: f.pikat });
export const mesazhiIFigures = (f: FiguraESkenes): MesazhPerSkenen => ({ t: 'figura', baza: f.baza, damare: f.damare, unaza: f.unaza, tingulli: f.tingulli });
/** The event as the scene takes it: only ideas lift the figure in steam, and only a drop that stays can lay the new gold. */
export function mesazhiINgjarjes(n: NgjarjaEFigures, pas: PamjaEFigures): MesazhPerSkenen {
  return { t: 'ngjarja', bien: n.bien, avull: n.frymezim, ari: n.damarIRi && n.bien.some((p) => p.mbetet), castja: n.castja, pas };
}

/** The figure comes to rest before the reader's eyes; only then something falls into it. */
export const PRITJA_E_NGJARJES_MS = 1100;

/** The page of the figure again after this long is the phone taking memory back, not a page that cannot stand. */
export const RINISJA_PAS_RENIES_MS = 60_000;
/** The page died: start it again without a word? Only one that had opened, and not over and over. `fundit`: the last such start, null when none. */
export function rinisetVete(uHap: boolean, fundit: number | null, tani: number): boolean {
  return uHap && (fundit === null || tani - fundit > RINISJA_PAS_RENIES_MS);
}
