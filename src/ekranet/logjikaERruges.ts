// Pure logic of "Për këtë javë", the order of the stones and the rows of Rruga (rules 136, 203, 205, 210). No React, no I/O. Tested in
// __tests__/ekranet-javes.test.ts and __tests__/rruga-1-21.test.ts.
import type { PlanNeRruge } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import type { KthimiNeRruge } from '../kontrata/navigimi';
import { ditaEAfatit, ditaVendore } from '../kontrata/ndihmese';
import { HAPESIRA, PREKJA_MIN, SHKRONJA } from '../kontrata/tema';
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

/** What the place leaves with the shell while a book is open (rule 205), besides the stone and the scroll: what was ticked and the sentences that
 *  stood open. Without them the rows would come back in another order, or lower, and the same scroll would show other rows. */
export interface KthimiIRruges extends KthimiNeRruge { preket?: Preket; fjalite?: ReadonlySet<string>; /** The local day they were ticked on. */ dita?: string }

/** The ticks to begin with. Another day begins without them, as it does with the page open. */
export function preketNeKthim(k: KthimiIRruges | null, tani: Date): Preket {
  return (k?.dita === ditaVendore(tani) ? k.preket : undefined) ?? new Map();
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

// ---- The sheets with a field, above the keyboard (rule 209)

/** The room between the strip over a sheet and the keyboard, the width inside the sheet, and the text size (never under 1). */
export interface VendiMbiTastiere { lartesia: number; gjeresia: number; shkalla: number }
/** `rreshta`: lines of the title. `siper`: what only explains stands over the field; false: under it, a scroll away. `krah`: the two buttons in
 *  one row, with their text no larger than this; null: as `Cifti` draws them. */
export interface RenditjaMbiTastiere { rreshta: number; siper: boolean; krah: number | null }

export const HAPI_I_BUTONAVE = HAPESIRA.s + 2;
/** The room one of two buttons asks for before they stack, as in `Cifti`. */
export const gjysmaEButonit = (shkalla: number): number => Math.round(120 * shkalla);
/** Heights as the shared parts draw them, at text size 1: a line of the title, of a small text, and of a field or a button. */
const RRESHTI_I_TITULLIT = 25, RRESHTI_I_VOGEL = 21, RRESHTI_I_SHKRUAR = 19.4;
/** The widest label of the two ("Po ruhet…"), in letter sizes: with room for it, neither button changes its height while it saves. */
const FJALA_E_BUTONIT = 5.1;
const lartesiaESqarimit = (t: string, gjeresia: number, k: number): number => Math.ceil((t.length * SHKRONJA.madhesi.s * 0.54 * k) / Math.max(1, gjeresia)) * RRESHTI_I_VOGEL * k;

/** What stands where, so that the field is in sight while it is written in. First everything over it, as long as `titulli.min` lines of the title
 *  still fit; when they do not, what only explains goes under it and the buttons share one row. `fusha`: the lines the field shows and its lowest
 *  height. `gabimi`: a message that stands over the buttons. */
export function renditjaMbiTastiere(v: VendiMbiTastiere, p: { fusha: { rreshta: number; min: number }; titulli: { min: number; maks: number }; sqarimet: readonly string[]; gabimi: string | null }): RenditjaMbiTastiere {
  const k = v.shkalla, titulli = RRESHTI_I_TITULLIT * k;
  const buton = (sh: number) => Math.max(PREKJA_MIN, HAPESIRA.l + 2 + RRESHTI_I_SHKRUAR * sh);
  const fusha = Math.max(p.fusha.min, 2 * HAPESIRA.m + 2 + p.fusha.rreshta * RRESHTI_I_SHKRUAR * k);
  const gabimi = p.gabimi === null ? 0 : lartesiaESqarimit(p.gabimi, v.gjeresia - 2 * HAPESIRA.l, k) + 3 * HAPESIRA.m;
  /** What is left for the title and the rest, once the edges, the field and the foot have theirs. */
  const mbetet = (butonat: number) => v.lartesia - HAPESIRA.xl - HAPESIRA.m - fusha - (1 + HAPESIRA.m + gabimi + butonat + HAPESIRA.l);
  const thyer = 2 * gjysmaEButonit(k) + HAPI_I_BUTONAVE > v.gjeresia;
  const rreshta = Math.floor((mbetet(thyer ? 2 * buton(k) + HAPI_I_BUTONAVE : buton(k)) - p.sqarimet.reduce((x, t) => x + lartesiaESqarimit(t, v.gjeresia, k) + HAPESIRA.m, 0)) / titulli);
  if (rreshta >= p.titulli.min) return { rreshta: Math.min(rreshta, p.titulli.maks), siper: true, krah: null };
  const vendiIFjales = (v.gjeresia - HAPI_I_BUTONAVE) / 2 - 2 * HAPESIRA.s - 2;
  const krah = thyer ? Math.max(1, Math.min(k, Math.floor((vendiIFjales / (FJALA_E_BUTONIT * SHKRONJA.madhesi.m)) * 100) / 100)) : null;
  return { rreshta: Math.max(1, Math.min(p.titulli.min, Math.floor(mbetet(buton(krah ?? k)) / titulli))), siper: false, krah };
}
