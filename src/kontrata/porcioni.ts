// Contract: how much of the review one day asks for (rule 134). Owner: orchestrator. Two weeks away can leave seventy ideas waiting; the page then
// says five, and the rest wait calmly for the days after. Pure helpers: Sot, the row in Rruga and the sentence in the sky count with the same ones.
import { ditaVendore } from './ndihmese';

/** One day's portion: the local day it belongs to, how many were answered on it, and how many the reader wanted (more only with "Edhe pak"). */
export interface Porcioni { dita: string; bere: number; leje: number; }
export const PORCIONI_I_DITES = 5;

const numer = (x: unknown, rezerva: number): number => (typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 100000 ? x : rezerva);

/** A stored value as it may be used; null when it is not a portion. */
export function porcioniIVlefshem(x: unknown): Porcioni | null {
  if (!x || typeof x !== 'object') return null;
  const { dita, bere, leje } = x as { dita?: unknown; bere?: unknown; leje?: unknown };
  if (typeof dita !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dita)) return null;
  return { dita, bere: numer(bere, 0), leje: Math.max(PORCIONI_I_DITES, numer(leje, PORCIONI_I_DITES)) };
}

/** The portion of the local day of `tani`: the stored one, or a fresh one when that belongs to another day. */
export function porcioniISotem(p: Porcioni | null | undefined, tani: Date): Porcioni {
  const dita = ditaVendore(tani);
  return p && p.dita === dita ? p : { dita, bere: 0, leje: PORCIONI_I_DITES };
}

/** How many of the `neRadhe` ideas that are due the day still asks for. 0 with ideas due means: the portion is done. */
export function saPerSot(neRadhe: number, p: Porcioni | null | undefined, tani: Date): number {
  const x = porcioniISotem(p, tani);
  return Math.max(0, Math.min(neRadhe, x.leje - x.bere));
}

/** After an answer (either one). */
export function pasPergjigjes(p: Porcioni | null | undefined, tani: Date): Porcioni {
  const x = porcioniISotem(p, tani);
  return { ...x, bere: x.bere + 1 };
}
/** After "Zhbëj" of an answer. */
export function pasZhberjes(p: Porcioni | null | undefined, tani: Date): Porcioni {
  const x = porcioniISotem(p, tani);
  return { ...x, bere: Math.max(0, x.bere - 1) };
}
/** "Edhe pak": one more portion from here. */
export function edhePak(p: Porcioni | null | undefined, tani: Date): Porcioni {
  const x = porcioniISotem(p, tani);
  return { ...x, leje: Math.max(x.leje, x.bere) + PORCIONI_I_DITES };
}
