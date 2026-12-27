// Pure logic of "Për këtë javë", the order of the stones and the rows of Rruga (rules 136, 203, 205, 210). No React, no I/O. Tested in
// __tests__/ekranet-javes.test.ts and __tests__/rruga-1-21.test.ts.
import type { PlanNeRruge } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import { ditaEAfatit } from '../kontrata/ndihmese';
import { guraEVeprimeve, tekstiQellimit, type Guri } from './logjika';

export const PER_KETE_JAVE = 'Për këtë javë';

/** What the reader ticked or unticked during this visit, and whether it was open before that. */
export type Preket = ReadonlyMap<Id, boolean>;

export function mePrekjen(x: Preket, id: Id, ishteHapur: boolean): Preket {
  return x.has(id) ? x : new Map(x).set(id, ishteHapur);
}

/** The actions with a deadline up to the end of this local week (Sunday), past ones included: first today and the days that come, then the ones
 *  whose day has passed, the latest of them first, so that an old one never stands over today's. The open ones, and the ones just ticked,
 *  which stay where the finger left them. */
export function veprimetEJaves(lista: readonly PlanNeRruge[], tani: Date, preket: Preket): PlanNeRruge[] {
  // The first moment of today and of next Monday; the date arithmetic keeps a clock change out of it.
  const sot = new Date(tani.getFullYear(), tani.getMonth(), tani.getDate()).getTime();
  const fundi = new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() + ((7 - tani.getDay()) % 7) + 1).getTime();
  return lista
    .map((p) => ({ p, kur: p.plan.afati === null ? NaN : ditaEAfatit(p.plan.afati).getTime() }))
    .filter((x) => x.kur < fundi && (x.p.plan.kryer === null || preket.has(x.p.plan.id))) // NaN (no deadline, or unreadable) is never smaller
    .sort((a, b) => {
      const vjenA = a.kur >= sot, vjenB = b.kur >= sot;
      return vjenA !== vjenB ? (vjenA ? -1 : 1) : vjenA ? a.kur - b.kur : b.kur - a.kur;
    })
    .map((x) => x.p);
}

/** Stones with open actions before the closed ones; the order inside each group stays. Judged as the visit found them, so a stone never
 *  jumps away from under a tick. */
export function renditGurat(gurat: readonly Guri[], preket: Preket): Guri[] {
  const iHapur = (g: Guri) => g.veprimet.some((v) => preket.get(v.plan.id) ?? v.plan.kryer === null);
  return [...gurat.filter(iHapur), ...gurat.filter((g) => !iHapur(g))];
}

/** The stone that stands open when the place opens: the first one, but none when "Për këtë javë" already shows what is due, or the same action
 *  would stand twice on the first screen. Asked once a visit: nothing opens by itself under the reader's eyes. */
export function guriINisjes(lista: readonly PlanNeRruge[], tani: Date): string | null {
  const asnje: Preket = new Map();
  return veprimetEJaves(lista, tani, asnje).length > 0 ? null : renditGurat(guraEVeprimeve(lista), asnje)[0]?.celesi ?? null;
}

/** One row of the page. The actions of an open stone are rows of their own, so that only what is near the screen is drawn. `shtegu`: what goes
 *  on beside an action: nothing ("Për këtë javë"), the path to the next stone, or its empty column (under the last stone). */
export type RreshtiIRruges =
  | { celesi: string; lloji: 'java' }
  | { celesi: string; lloji: 'permbledhja' }
  | { celesi: string; lloji: 'guri'; g: Guri; nr: number; iFundit: boolean; hapur: boolean }
  | { celesi: string; lloji: 'veprimi'; pn: PlanNeRruge; shtegu: 'pa' | 'vije' | 'bosh'; mbyll: boolean };

/** The page from top to bottom: this week's actions, the summary, then each stone with its actions when it is the open one. */
export function rreshtatERruges(javes: readonly PlanNeRruge[], gurat: readonly Guri[], hapur: string | null): RreshtiIRruges[] {
  const r: RreshtiIRruges[] = [];
  if (javes.length > 0) r.push({ celesi: 'java', lloji: 'java' });
  for (const pn of javes) r.push({ celesi: `java-${pn.plan.id}`, lloji: 'veprimi', pn, shtegu: 'pa', mbyll: false });
  r.push({ celesi: 'permbledhja', lloji: 'permbledhja' });
  gurat.forEach((g, nr) => {
    const iFundit = nr === gurat.length - 1, eHapur = g.celesi === hapur;
    r.push({ celesi: `guri-${g.celesi}`, lloji: 'guri', g, nr, iFundit, hapur: eHapur });
    if (eHapur) g.veprimet.forEach((pn, j) => r.push({ celesi: `v-${pn.plan.id}`, lloji: 'veprimi', pn, shtegu: iFundit ? 'bosh' : 'vije', mbyll: j === g.veprimet.length - 1 }));
  });
  return r;
}

/** Beside the row that leads to Sot. A goal that is reached is not told as "35 nga 20 min". */
export function vleraESotme(s: { minuta: number; qellimi: number }): string {
  return s.minuta >= s.qellimi ? `${s.minuta} min` : tekstiQellimit(s.minuta, s.qellimi);
}

const BOSH_PA_FJALI = 'Kap një fjali gjatë leximit dhe ktheje në veprim. Çdo veprim i kryer shton bojë te Duart.';
/** Empty Rruga while there is no sentence at all: Thesari would be empty too, so the way forward is the book in hand, or Biblioteka
 *  (rule 210). null: there are sentences, or it is not known yet, and the usual words stay. */
export function boshPaFjali(kaIde: boolean | null | undefined, titulliNeDore: string | null): { teksti: string; veprimi: string } | null {
  if (kaIde !== false) return null;
  return { teksti: BOSH_PA_FJALI, veprimi: titulliNeDore === null ? 'Hap Bibliotekën' : `Vazhdo «${titulliNeDore.trim() || 'Pa titull'}»` };
}

/** Room for the words of an action that is only named beside something else. */
const EMRI_MAKS = 60;
function shkurto(t: string): string {
  const x = t.trim().replace(/\s+/g, ' ');
  if (x.length <= EMRI_MAKS) return x;
  const prerja = x.slice(0, EMRI_MAKS), fundi = prerja.lastIndexOf(' ');
  return `${(fundi > EMRI_MAKS / 2 ? prerja.slice(0, fundi) : prerja).replace(/[\s,;:.–-]+$/, '')}…`;
}
/** "Ka tashmë: «Pesë minuta lexim…» dhe 1 tjetër." for a sentence that already has actions: the newest open one is named, or the newest done
 *  one. `lista` is the store's own order, newest first. null when it has none. */
export function tekstiIVeprimeveTeTjera(lista: readonly Pick<PlanNeRruge, 'plan'>[], ideId: Id): string | null {
  const eSaj = lista.filter((x) => x.plan.ideId === ideId);
  if (eSaj.length === 0) return null;
  const hapur = eSaj.find((x) => x.plan.kryer === null), tjeter = eSaj.length - 1;
  return `${hapur ? 'Ka tashmë' : 'Ke bërë tashmë'}: «${shkurto((hapur ?? eSaj[0]).plan.veprimi)}»${tjeter === 0 ? '' : ` dhe ${tjeter} ${tjeter === 1 ? 'tjetër' : 'të tjera'}`}.`;
}
