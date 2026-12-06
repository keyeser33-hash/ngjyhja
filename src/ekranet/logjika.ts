// Pure logic for the Library and the empty places. No React, no native modules: tested on its own.
import type { Ide, Pozicioni } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import type { IdeNeThesar } from '../kontrata/depo';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { kufizo01, nePerqind } from '../kontrata/ndihmese';
import { NGJYRA } from '../kontrata/tema';

/** The four place colours, in the order the bottles cycle through them. */
export const NGJYRAT_E_SHISHEVE = [NGJYRA.koka, NGJYRA.zemra, NGJYRA.barku, NGJYRA.duart] as const;

/** Reading progress as a fraction 0..1; anything odd (NaN, out of range) becomes a safe value. */
export function pjesaELexuar(p: Pozicioni | null): number {
  if (!p || typeof p.perqind !== 'number' || !Number.isFinite(p.perqind)) return 0;
  return kufizo01(p.perqind);
}

/** "38%" for a book that was opened, "pa nisur" for one that never was. */
export function perqindjaTekst(p: Pozicioni | null): string {
  return p ? `${nePerqind(pjesaELexuar(p))}%` : 'pa nisur';
}

/** Whole percent for the "Vazhdo" card. */
export function perqindjaPerKarten(p: Pozicioni | null): string {
  return `${nePerqind(pjesaELexuar(p))}%`;
}

/** Height in px of the ink inside a bottle of `brendaLartesia` px. Never taller than the bottle; a started book shows at least 3 px. */
export function lartesiaEBlozes(pjesa: number, brendaLartesia: number): number {
  const h = Math.max(0, brendaLartesia);
  const f = kufizo01(pjesa);
  if (f === 0 || h === 0) return 0;
  return Math.min(h, Math.max(3, Math.round(f * h)));
}

/** Shelf layout: two columns up to 480 px wide, three above. */
export function kolonatERafit(gjeresia: number): 2 | 3 {
  return gjeresia > 480 ? 3 : 2;
}

/** Splits a list into rows of `n`; the last row may be shorter. */
export function ndajNeRreshta<T>(lista: readonly T[], n: number): T[][] {
  const k = Math.max(1, Math.floor(n));
  const r: T[][] = [];
  for (let i = 0; i < lista.length; i += k) r.push(lista.slice(i, i + k));
  return r;
}

/** Bottle width in a cell: 58 percent of the cell, height 1.45 times the width. */
export function permasatEShishes(gjeresiaCelules: number): { gjeresia: number; lartesia: number } {
  const gjeresia = Math.max(0, Math.round(gjeresiaCelules * 0.58));
  return { gjeresia, lartesia: Math.round(gjeresia * 1.45) };
}

/** Width of one cell given the screen width, the side padding, the gap and the number of columns. */
export function gjeresiaECelules(gjeresia: number, kolonat: number, anesore: number, hendeku: number): number {
  return Math.floor((gjeresia - 2 * anesore - hendeku * (kolonat - 1)) / kolonat);
}

/** Colour of the ink for the book at `indeksi`, cycling through the four place colours. */
export function ngjyraEShishes(indeksi: number): string {
  const n = NGJYRAT_E_SHISHEVE.length;
  const i = Number.isFinite(indeksi) ? Math.trunc(indeksi) : 0;
  return NGJYRAT_E_SHISHEVE[((i % n) + n) % n];
}

export const MESAZHET = {
  gabimShtimi: 'Libri nuk u shtua. Provo përsëri.',
  gabimHeqjeje: 'Libri nuk u hoq. Provo përsëri.',
  gabimNgarkimi: 'Rafti nuk u hap. Provo përsëri.',
  shtimiNeRrjedhe: 'Po shtohet libri…',
} as const;

export const TEKSTET_E_VENDEVE = {
  sot: 'Këtu do të të presë çdo ditë një ide e vjetër dhe leximi i ditës.',
  thesari: 'Këtu do të mblidhen fjalitë që kap gjatë leximit, secila me ngjyrën e vendit të vet.',
  rruga: 'Këtu do të shfaqen planet e tua, një gur për çdo libër.',
} as const;
export const VJEN_ME_VONE = 'Vjen në një fazë të mëvonshme.';

export function konfirmimiIHeqjes(titulli: string): string {
  return `Ta heq «${titulli}» nga rafti? Skedari yt origjinal nuk preket. Fjalitë që ke kapur nga ky libër mbeten në Thesar.`;
}

// ---- Thesari (phase 2)

const MUAJT_E_SHKURTER = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'korr', 'gush', 'sht', 'tet', 'nën', 'dhj'] as const;

/** "5 dhj" from a `kapur` value (ISO text or a timestamp). Anything that is not a date gives an empty string. */
export function dataShkurter(kapur: unknown): string {
  if (typeof kapur !== 'string' && typeof kapur !== 'number') return '';
  const d = new Date(kapur);
  const t = d.getTime();
  if (!Number.isFinite(t)) return '';
  return `${d.getDate()} ${MUAJT_E_SHKURTER[d.getMonth()]}`;
}

export type FiltriThesarit = 'te-gjitha' | Vendi;

/** Counts for the chips: the total and each place. */
export function numratEFiltrave(idete: readonly IdeNeThesar[]): Record<FiltriThesarit, number> {
  const n: Record<FiltriThesarit, number> = { 'te-gjitha': 0, koka: 0, zemra: 0, barku: 0, duart: 0 };
  for (const i of idete) {
    n['te-gjitha']++;
    if (i.ide.vendi in n) n[i.ide.vendi]++;
  }
  return n;
}

export function filtroIdete(idete: readonly IdeNeThesar[], f: FiltriThesarit): IdeNeThesar[] {
  return f === 'te-gjitha' ? [...idete] : idete.filter((i) => i.ide.vendi === f);
}

export const LIBER_I_HEQUR = 'Libër i hequr nga rafti';

/** "titulli · f. 42 · 5 dhj"; the page only for a PDF idea; a removed book reads "Libër i hequr nga rafti". */
export function nentituIIdese(i: IdeNeThesar): string {
  const pjeset: string[] = [i.titulliLibrit === null ? LIBER_I_HEQUR : (i.titulliLibrit.trim() || 'Pa titull')];
  if (typeof i.ide.faqja === 'number' && Number.isFinite(i.ide.faqja)) pjeset.push(`f. ${i.ide.faqja}`);
  const d = dataShkurter(i.ide.kapur);
  if (d) pjeset.push(d);
  return pjeset.join(' · ');
}

/** Where "Hap te libri" goes, or null when the book is gone or the idea has no place in it. */
export function vendiPerHapje(i: IdeNeThesar): VendiNeLiber | null {
  if (i.titulliLibrit === null) return null;
  if (typeof i.ide.faqja === 'number' && Number.isFinite(i.ide.faqja)) return { faqja: i.ide.faqja };
  if (typeof i.ide.cfi === 'string' && i.ide.cfi) return { cfi: i.ide.cfi };
  return null;
}

export function tekstiIThesaritBosh(f: FiltriThesarit): string {
  if (f === 'te-gjitha') return 'Thesari është bosh. Kur lexon, mbaj shtypur një fjali dhe zgjidh ku jeton.';
  const emri = f === 'koka' ? 'Koka' : f === 'zemra' ? 'Zemra' : f === 'barku' ? 'Barku' : 'Duart';
  return `Asnjë ide te ${emri} ende.`;
}

export const KONFIRMIMI_I_IDES = 'Ta heq këtë fjali nga Thesari?';

export type FletaThesarit = { lloji: 'veprime' | 'shenim' | 'konfirmo'; ide: Ide };

/** What Android back does: with a sheet open it is always consumed (rule 15); the sheet closes unless a save or removal is running. */
export function mbrapaNeThesar(f: FletaThesarit | null, zene: boolean): { konsumo: boolean; mbyll: boolean } {
  if (f === null) return { konsumo: false, mbyll: false };
  return { konsumo: true, mbyll: !zene };
}

// ---- Sot (phase 3). Days are local days (rule 24); no guilt wording (rule 26).

import type { Seanca } from '../kontrata/modeli';
import type { IdePerRikujtim, RikujtimetESotme } from '../kontrata/depo';
import { ditaVendore } from '../kontrata/ndihmese';

/** How many days before the start of the week the session list reaches back (enough for a streak this long and a bit more). */
export const DITE_PARA_JAVES = 400; // far enough back that a streak is never cut short by the window

/** Local calendar day `n` days before `d` (n may be negative), at noon so no DST edge moves it. */
function ditaPara(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12, 0, 0, 0);
}

/** Midnight of the Monday of the local week of `tani`. */
export function henaEJaves(tani: Date): Date {
  const pas = (tani.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
  return new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() - pas, 0, 0, 0, 0);
}

/** From where `listoSeancat` should read: the start of the week minus DITE_PARA_JAVES days (ISO text). */
export function ngaPerSeancat(tani: Date): string {
  const h = henaEJaves(tani);
  return new Date(h.getFullYear(), h.getMonth(), h.getDate() - DITE_PARA_JAVES, 0, 0, 0, 0).toISOString();
}

/** Active seconds per local day ("YYYY-MM-DD"), by the day a session ended. Bad numbers and bad dates are skipped. */
export function sekondatSipasDites(seancat: readonly Seanca[]): Record<string, number> {
  const r: Record<string, number> = {};
  for (const s of seancat) {
    const t = new Date(s.mbaroi);
    if (!Number.isFinite(t.getTime())) continue;
    const sek = typeof s.sekonda === 'number' && Number.isFinite(s.sekonda) && s.sekonda > 0 ? s.sekonda : 0;
    const d = ditaVendore(t);
    r[d] = (r[d] ?? 0) + sek;
  }
  return r;
}

/** Whole minutes (rounded down) from seconds. */
export function minutatNgaSekondat(sek: number): number {
  return typeof sek === 'number' && Number.isFinite(sek) && sek > 0 ? Math.floor(sek / 60) : 0;
}

/** Minutes read on the local day of `tani`. */
export function minutatESotme(seancat: readonly Seanca[], tani: Date): number {
  return minutatNgaSekondat(sekondatSipasDites(seancat)[ditaVendore(tani)] ?? 0);
}

/** Days in a row with any stored session, counting back from today; a today without reading does not break a streak that ended yesterday. */
export function diteRresht(seancat: readonly Seanca[], tani: Date): number {
  const ditet = sekondatSipasDites(seancat);
  const ka = (d: Date): boolean => ditet[ditaVendore(d)] !== undefined;
  let nga = ka(tani) ? 0 : 1;
  let n = 0;
  while (ka(ditaPara(tani, nga + n)) && n < 3660) n++;
  return n;
}

/** "3 ditë rresht" from 2 days on; nothing before. */
export function tekstiDiteveRresht(n: number): string | null {
  return n >= 2 ? `${n} ditë rresht` : null;
}

/** "12 nga 20 min". */
export function tekstiQellimit(minuta: number, qellimi: number): string {
  return `${minuta} nga ${qellimi} min`;
}

/** Filled part of the goal bar, 0..1. */
export function pjesaEQellimit(minuta: number, qellimi: number): number {
  if (!(qellimi > 0)) return 0;
  return kufizo01(minuta / qellimi);
}

export interface ShtyllaEJaves { dita: string; etiketa: string; minuta: number; sot: boolean; }
const ETIKETAT_E_JAVES = ['H', 'M', 'M', 'E', 'P', 'S', 'D'] as const;
const EMRAT_E_DITEVE = ['e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë', 'e diel'] as const;

/** Seven bars, Monday to Sunday of the local week of `tani`. */
export function shtyllatEJaves(seancat: readonly Seanca[], tani: Date): ShtyllaEJaves[] {
  const ditet = sekondatSipasDites(seancat);
  const h = henaEJaves(tani);
  const sot = ditaVendore(tani);
  return ETIKETAT_E_JAVES.map((etiketa, i) => {
    const dita = ditaVendore(new Date(h.getFullYear(), h.getMonth(), h.getDate() + i, 12, 0, 0, 0));
    return { dita, etiketa, minuta: minutatNgaSekondat(ditet[dita] ?? 0), sot: dita === sot };
  });
}

/** Screen-reader text of one bar: "e hënë, 12 min", "sot" added for today. */
export function etiketaEShtylles(sh: ShtyllaEJaves, indeksi: number): string {
  return `${EMRAT_E_DITEVE[indeksi] ?? ''}, ${sh.minuta} min${sh.sot ? ', sot' : ''}`;
}

/** Tallest bar in minutes, at least 1 so a division is safe. */
export function maksimumiIJaves(sh: readonly ShtyllaEJaves[]): number {
  return Math.max(1, ...sh.map((x) => x.minuta));
}

/** Height 0..1 of a bar; any reading shows at least a sliver. */
export function lartesiaEShtylles(minuta: number, maks: number): number {
  if (!(minuta > 0)) return 0;
  return Math.max(0.06, kufizo01(minuta / Math.max(1, maks)));
}

export const GABIM_LEXIMI = 'Leximi i sotëm nuk u hap. Provo përsëri.';
export const GABIM_IDEJE = 'Idetë nuk u hapën. Provo përsëri.';
export const GABIM_RIKUJTIMI = 'Nuk u ruajt. Provo përsëri.';
export const GABIM_QELLIMI = 'Qëllimi nuk u ruajt. Provo përsëri.';
export const BOSH_PA_IDE = 'Kap fjalinë e parë gjatë leximit dhe ajo do të të presë këtu.';

/** The idea shown now: the first due one, with "1 nga 3" only when several are due. Null when none is due. */
export function ideaESotme(r: RikujtimetESotme): { ide: IdePerRikujtim; numri: string | null } | null {
  if (r.sot.length === 0) return null;
  return { ide: r.sot[0], numri: r.sot.length > 1 ? `1 nga ${r.sot.length}` : null };
}

export const BOSH_TE_MESUARA = 'Të gjitha idetë e tua janë mësuar. Kap të reja gjatë leximit.';
/** Text when nothing is due: the next date, the invitation when there are no ideas at all, or "all learnt". */
export function tekstiBoshIIdeve(r: RikujtimetESotme): string {
  if (r.tjetra === null) return r.kaIde ? BOSH_TE_MESUARA : BOSH_PA_IDE;
  const d = dataShkurter(r.tjetra);
  return d ? `Asnjë ide për sot. E radhës vjen më ${d}.` : 'Asnjë ide për sot.';
}

/** After one review is saved: the list without that idea. */
export function pasRikujtimitLista(r: RikujtimetESotme, ideId: string): RikujtimetESotme {
  return { sot: r.sot.filter((x) => x.ide.id !== ideId), tjetra: r.tjetra, kaIde: r.kaIde };
}

/** Where "Hap te libri" goes for a due idea (same rule as the Thesari). */
export function vendiPerRikujtim(i: IdePerRikujtim): VendiNeLiber | null {
  return vendiPerHapje({ ide: i.ide, titulliLibrit: i.titulliLibrit });
}

/** Android back with the goal sheet: consumed while it is open (rule 15), closed unless a save is running. */
export function mbrapaNeQellim(hapur: boolean, zene: boolean): { konsumo: boolean; mbyll: boolean } {
  return hapur ? { konsumo: true, mbyll: !zene } : { konsumo: false, mbyll: false };
}
