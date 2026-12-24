// Pure logic of "Për këtë javë" and the order of the stones in Rruga (rule 136). No React, no I/O. Tested in __tests__/ekranet-javes.test.ts.
import type { PlanNeRruge } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import type { Guri } from './logjika';

export const PER_KETE_JAVE = 'Për këtë javë';

/** What the reader ticked or unticked during this visit, and whether it was open before that. */
export type Preket = ReadonlyMap<Id, boolean>;

export function mePrekjen(x: Preket, id: Id, ishteHapur: boolean): Preket {
  return x.has(id) ? x : new Map(x).set(id, ishteHapur);
}

/** The actions with a deadline up to the end of this local week (Sunday), past ones included, the earliest first: the open ones, and the
 *  ones just ticked, which stay where the finger left them. */
export function veprimetEJaves(lista: readonly PlanNeRruge[], tani: Date, preket: Preket): PlanNeRruge[] {
  // The first moment of next Monday; the date arithmetic keeps a clock change out of it.
  const fundi = new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() + ((7 - tani.getDay()) % 7) + 1).getTime();
  return lista
    .map((p) => ({ p, kur: p.plan.afati === null ? NaN : new Date(p.plan.afati).getTime() }))
    .filter((x) => x.kur < fundi && (x.p.plan.kryer === null || preket.has(x.p.plan.id))) // NaN (no deadline, or unreadable) is never smaller
    .sort((a, b) => a.kur - b.kur)
    .map((x) => x.p);
}

/** Stones with open actions before the closed ones; the order inside each group stays. Judged as the visit found them, so a stone never
 *  jumps away from under a tick. */
export function renditGurat(gurat: readonly Guri[], preket: Preket): Guri[] {
  const iHapur = (g: Guri) => g.veprimet.some((v) => preket.get(v.plan.id) ?? v.plan.kryer === null);
  return [...gurat.filter(iHapur), ...gurat.filter((g) => !iHapur(g))];
}
