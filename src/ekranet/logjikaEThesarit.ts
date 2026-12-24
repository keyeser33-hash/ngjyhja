// Pure logic of Thesari's line about a copy (rule 128) No React: tested in __tests__/ekranet-thesari-kopja.test.ts.
import type { Preferencat } from '../kontrata/aplikacioni';
import type { IdeNeThesar } from '../kontrata/depo';

/** With no copy at all, the line waits until there is this much to lose. */
export const IDE_PER_KOPJE = 20;
const DITE_MS = 24 * 60 * 60 * 1000;
/** A copy older than this is old, and a closed line stays closed this long. */
export const PRITJA_E_KOPJES_MS = 30 * DITE_MS;

export const BUTONI_I_KOPJES = 'Ruaj një kopje';
export const MBYLL_RRESHTIN = 'Mbylle rreshtin për kopjen';

const MUAJT_E = ['janarit', 'shkurtit', 'marsit', 'prillit', 'majit', 'qershorit', 'korrikut', 'gushtit', 'shtatorit', 'tetorit', 'nëntorit', 'dhjetorit'] as const;

/** The line about a copy, or null when there is nothing to say. `prefs` null (they could not be read): nothing is claimed about the copy. */
export function rreshtiIKopjes(idete: readonly Pick<IdeNeThesar, 'ide'>[], prefs: Pick<Preferencat, 'kopjaEFundit' | 'kopjaMeVone'> | null, tani: Date): string | null {
  if (prefs === null || idete.length === 0) return null;
  const mbyllur = Date.parse(prefs.kopjaMeVone ?? '');
  // Either side of now: a phone whose clock was far ahead must not silence the line for good.
  if (Number.isFinite(mbyllur) && Math.abs(tani.getTime() - mbyllur) < PRITJA_E_KOPJES_MS) return null;
  const fundit = Date.parse(prefs.kopjaEFundit ?? '');
  if (!Number.isFinite(fundit)) return idete.length >= IDE_PER_KOPJE ? `Ke ${idete.length} fjali dhe asnjë kopje.` : null;
  if (tani.getTime() - fundit <= PRITJA_E_KOPJES_MS) return null;
  const tereja = idete.filter((i) => Date.parse(i.ide.kapur) > fundit).length;
  if (tereja === 0) return null;
  const d = new Date(fundit);
  const data = `${d.getDate()} ${MUAJT_E[d.getMonth()]}${d.getFullYear() === tani.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
  return `Kopja e fundit është e ${data}. Ke ${tereja} fjali ${tereja === 1 ? 'të re' : 'të reja'}.`;
}
