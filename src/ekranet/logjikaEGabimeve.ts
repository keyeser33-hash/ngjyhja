// The words of the list of errors under "Për provën" (rule 139). Pure: tested in __tests__/ekranet-cilesimet-1-10.test.ts.
import type { GabimIShenuar } from '../kontrata/gabimet';
import { dataMeVit } from './logjika';

export const PA_GABIME = 'Asnjë gabim i shënuar.';
export const DERGO_LISTEN = 'Dërgo listën';
export const FSHI_LISTEN = 'Fshi listën';
export const LISTA_U_FSHI = 'Lista u fshi.';
export const GABIM_LISTA = 'Lista nuk u hap. Provo përsëri.';
export const GABIM_FSHIRJA = 'Lista nuk u fshi. Provo përsëri.';
/** On the screen only the newest; all of them are sent. */
export const GABIME_NE_EKRAN = 5;

export function titulliIGabimeve(n: number): string { return `Gabimet e shënuara: ${n}`; }

function kurGabimit(kur: string, tani: Date): string {
  const d = new Date(kur);
  if (!Number.isFinite(d.getTime())) return '';
  return `${dataMeVit(kur, tani)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** "24 dhj 10:05 · biblioteka · TypeError: x · 3 herë". */
export function rreshtiIGabimit(g: GabimIShenuar, tani: Date = new Date()): string {
  return [kurGabimit(g.kur, tani), g.vendi, g.mesazhi, g.sa > 1 ? `${g.sa} herë` : ''].filter(Boolean).join(' · ');
}

/** What "Dërgo listën" hands to the phone: the version, the phone's system and the rows. Nothing of the reader's. */
export function tekstiPerTuDerguar(lista: readonly GabimIShenuar[], versioni: string, platforma: string): string {
  return [
    `Ngjyhja ${versioni} · ${platforma}`,
    ...lista.map((g) => [`${g.kur} · ${g.vendi} · ${g.versioni} · ${g.mesazhi}${g.sa > 1 ? ` (×${g.sa})` : ''}`, ...g.rruga.map((r) => `  ${r}`)].join('\n')),
  ].join('\n');
}
