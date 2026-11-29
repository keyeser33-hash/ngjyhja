// Pure logic for the Library and the empty places. No React, no native modules: tested on its own.
import type { Pozicioni } from '../kontrata/modeli';
import { NGJYRA } from '../kontrata/tema';

/** The four place colours, in the order the bottles cycle through them. */
export const NGJYRAT_E_SHISHEVE = [NGJYRA.koka, NGJYRA.zemra, NGJYRA.barku, NGJYRA.duart] as const;

/** Reading progress as a fraction 0..1; anything odd (NaN, out of range) becomes a safe value. */
export function pjesaELexuar(p: Pozicioni | null): number {
  if (!p || typeof p.perqind !== 'number' || !Number.isFinite(p.perqind)) return 0;
  return Math.min(1, Math.max(0, p.perqind));
}

/** "38%" for a book that was opened, "pa nisur" for one that never was. */
export function perqindjaTekst(p: Pozicioni | null): string {
  return p ? `${Math.round(pjesaELexuar(p) * 100)}%` : 'pa nisur';
}

/** Whole percent for the "Vazhdo" card. */
export function perqindjaPerKarten(p: Pozicioni | null): string {
  return `${Math.round(pjesaELexuar(p) * 100)}%`;
}

/** Height in px of the ink inside a bottle of `brendaLartesia` px. Never taller than the bottle; a started book shows at least 3 px. */
export function lartesiaEBlozes(pjesa: number, brendaLartesia: number): number {
  const h = Math.max(0, brendaLartesia);
  const f = Number.isFinite(pjesa) ? Math.min(1, Math.max(0, pjesa)) : 0;
  if (f === 0 || h === 0) return 0;
  return Math.min(h, Math.max(3, Math.round(f * h)));
}

/** Two columns on narrow phones, three from 400 px (so 360 gets two roomy cells and 412 gets three). */
export function numriIKolonave(gjeresia: number): 2 | 3 {
  return gjeresia >= 400 ? 3 : 2;
}

/** Shelf layout: two columns up to 480 px wide, three above. (`numriIKolonave` above is the older rule, kept because tests pin it.) */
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
  tepermadh: 'Ky libër është shumë i madh për tani (kufiri është 40 MB).',
} as const;

export const TEKSTET_E_VENDEVE = {
  sot: 'Këtu do të të presë çdo ditë një ide e vjetër dhe leximi i ditës.',
  thesari: 'Këtu do të mblidhen fjalitë që kap gjatë leximit, secila me ngjyrën e vendit të vet.',
  rruga: 'Këtu do të shfaqen planet e tua, një gur për çdo libër.',
} as const;
export const VJEN_ME_VONE = 'Vjen në një fazë të mëvonshme.';

export function confirmimiIHeqjes(titulli: string): string {
  return `Ta heq «${titulli}» nga rafti? Skedari yt origjinal nuk preket.`;
}
