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
