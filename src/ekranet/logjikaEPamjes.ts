// The sheet "Pamja e figurës" (rules 144 and 145), without React: what each row offers and what a touch changes.
import { DRITAT, GJENDJET, LENDET_E_FIGURES, type GjendjaEZgjedhur, type LendaEFigures, type PamjaEZgjedhur } from '../kontrata/pamjaEZgjedhur';

export const TITULLI_I_PAMJES = 'Pamja e figurës';
export const SIPAS_LEXIMIT = 'Sipas leximit';
export const SIPAS_DIELLIT = 'Sipas diellit';
export const FJALIA_E_PAMJES = 'Gjendja që zgjedh zgjat derisa të lexosh përsëri. Lënda dhe ora mbeten. Kur ndërron orën, figura hapet nga e para.';
export const FJALIA_PA_FIGURE = 'Figura 3D nuk është hapur në këtë telefon, prandaj ndryshimet nuk duken tani.';

/** One choice in a row of pictures. `celesi` null: the choice that leaves it to the reading. */
export interface Pllaka<K extends string> { celesi: K | null; emri: string; etiketa: string }
export const pllakatEGjendjes = (): Pllaka<GjendjaEZgjedhur>[] => [
  { celesi: null, emri: SIPAS_LEXIMIT, etiketa: 'Sipas leximit. Gjendja vjen vetë nga leximi yt.' },
  ...GJENDJET.map((g) => ({ celesi: g.celesi, emri: g.emri, etiketa: `${g.emri}. ${g.pershkrimi}` })),
];
export const pllakatELendes = (): Pllaka<LendaEFigures>[] => [
  { celesi: null, emri: SIPAS_LEXIMIT, etiketa: 'Sipas leximit. Ujë, dhe guri që fiton me ide.' },
  ...LENDET_E_FIGURES.map((l) => ({ celesi: l.celesi, emri: l.emri, etiketa: l.emri })),
];
export const oretEPamjes = (): { ore: PamjaEZgjedhur['ora']; emri: string }[] => [{ ore: null, emri: SIPAS_DIELLIT }, ...DRITAT.map((d) => ({ ore: d.ore, emri: d.emri }))];

/** Where a row starts so that the chosen picture is in sight, with a part of the one before it. */
export function fillimiIRreshtit(vendi: number, hapi: number): number { return Math.max(0, vendi * hapi - hapi / 2); }
