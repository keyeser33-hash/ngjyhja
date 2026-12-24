// Contract: 1.11.0, the look of the figure chosen by hand. Owner: orchestrator. The scene holds all of it already (its states, its eighteen
// materials, its hours); until here the app gave no place to choose. What is not chosen follows the reading and the sun, as always.
import type { Castja, GjendjaBaze } from './figura';

/** A state chosen by hand. It lasts until the reader reads again or something new falls into the figure (rule 145). `kremtim` is a moment: it plays once. */
export type GjendjaEZgjedhur = GjendjaBaze | Castja;
export const GJENDJET: readonly { celesi: GjendjaEZgjedhur; emri: string; pershkrimi: string }[] = [
  { celesi: 'qetesi', emri: 'Qetësi', pershkrimi: 'Ujë i qetë, si pasi ke lexuar sot.' },
  { celesi: 'perqendrim', emri: 'Përqendrim', pershkrimi: 'Koka e ulur dhe deti si pasqyrë.' },
  { celesi: 'frymezim', emri: 'Frymëzim', pershkrimi: 'Avull rreth trupit, si kur kap një ide.' },
  { celesi: 'pritje', emri: 'Pritje', pershkrimi: 'Akull, si pas tri ditësh pa lexuar.' },
  { celesi: 'kremtim', emri: 'Kremtim', pershkrimi: 'Tri unaza drite, si kur mbaron një libër. Luhet një herë.' },
];

/** The scene's own materials, by its own keys, water first. A test holds them against the scene. */
export const LENDET_E_FIGURES = [
  { celesi: 'w', emri: 'Ujë' }, { celesi: 'q', emri: 'Qelq' }, { celesi: 'k', emri: 'Kristal' }, { celesi: 'd', emri: 'Diamant' }, { celesi: 'r', emri: 'Rubin' },
  { celesi: 'f', emri: 'Safir' }, { celesi: 't', emri: 'Topaz' }, { celesi: 's', emri: 'Smerald' }, { celesi: 'l', emri: 'Llavë' }, { celesi: 'm', emri: 'Metal' },
  { celesi: 'h', emri: 'Hekur i nxehtë' }, { celesi: 'u', emri: 'Dru' }, { celesi: 'b', emri: 'Borë' }, { celesi: 'n', emri: 'Rërë' }, { celesi: 'a', emri: 'Baltë' },
  { celesi: 'o', emri: 'Lule' }, { celesi: 'j', emri: 'Gjethe' }, { celesi: 'e', emri: 'Erë' },
] as const;
export type LendaEFigures = (typeof LENDET_E_FIGURES)[number]['celesi'];

/** The hours that can be chosen: the scene's own lights, each by an hour that falls inside it (`oraNeTeme`, src/bota/ura.ts). */
export const DRITAT = [{ ore: 7, emri: 'Mëngjes' }, { ore: 12, emri: 'Ditë' }, { ore: 19, emri: 'Muzg' }, { ore: 23, emri: 'Natë' }] as const;
export type OraEDrites = (typeof DRITAT)[number]['ore'];

/** What stays chosen between two starts. null: the material follows the reading (water, and the stone it earns), the light follows the sun. */
export interface PamjaEZgjedhur { lenda: LendaEFigures | null; ora: OraEDrites | null }
export const PAMJA_SIPAS_LEXIMIT: PamjaEZgjedhur = { lenda: null, ora: null };

/** Reads a stored choice: a part that is not known any more falls back to the reading. null when it is no choice at all. */
export function pamjaEVlefshme(v: unknown): PamjaEZgjedhur | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as { lenda?: unknown; ora?: unknown };
  return { lenda: LENDET_E_FIGURES.find((l) => l.celesi === o.lenda)?.celesi ?? null, ora: DRITAT.find((d) => d.ore === o.ora)?.ore ?? null };
}

/** What stands under "Pamja e figurës" in the settings: what is chosen now, or what can be chosen. */
export function rreshtiIPamjes(pamja: PamjaEZgjedhur, gjendja: GjendjaEZgjedhur | null): string {
  const te = [
    GJENDJET.find((g) => g.celesi === gjendja)?.emri, LENDET_E_FIGURES.find((l) => l.celesi === pamja.lenda)?.emri, DRITAT.find((d) => d.ore === pamja.ora)?.emri,
  ].filter((x): x is string => x !== undefined);
  return te.length > 0 ? te.join(' · ') : 'Zgjidh gjendjen, lëndën dhe orën';
}
