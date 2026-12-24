// Pure logic of the day's review on Sot: the portion (rule 134) and "Zhbëj" (rule 135). No React, no I/O. Tested in __tests__/ekranet-porcioni.test.ts.
import type { IdePerRikujtim, RikujtimetESotme } from '../kontrata/depo';
import { porcioniISotem, saPerSot, type Porcioni } from '../kontrata/porcioni';
import { tekstiBoshIIdeve } from './logjika';

export const MJAFTON_PER_SOT = 'Mjafton për sot.';
export const TE_TJERAT_VIJNE = 'Të tjerat vijnë vetë, në ditët që vijnë.';
export const EDHE_PAK = 'Edhe pak';
export const E_MESOVE = 'E mësove. Rri te Thesari.';
export const PERGJIGJJA_U_RUAJT = 'Përgjigjja u ruajt.';
export const ZHBEJ = 'Zhbëj';
export const PERGJIGJJA_U_ZHBE = 'Përgjigjja u zhbë.';
export const GABIM_ZHBERJA = 'Zhbërja nuk u bë. Provo përsëri.';
/** How long "Zhbëj" stands; with a screen reader much longer, as the reader's own notices do (finding it and getting there takes a while). */
export const AFATI_ZHBERJES_MS = 5000;
export const AFATI_ZHBERJES_ME_ZE_MS = 45_000;

/** What the idea's place on Sot shows: a sentence to answer, "enough for today" (more are due, the portion is done), or nothing due. */
export type DitaEIdese = { lloji: 'ide'; ide: IdePerRikujtim; numri: string | null } | { lloji: 'mjafton' } | { lloji: 'bosh' };

export function ditaEIdese(r: RikujtimetESotme, p: Porcioni | null, tani: Date): DitaEIdese {
  if (r.sot.length === 0) return { lloji: 'bosh' };
  const pret = saPerSot(r.sot.length, p, tani);
  if (pret === 0) return { lloji: 'mjafton' };
  // "2 nga 5" counts the portion, never the pile behind it.
  const { bere } = porcioniISotem(p, tani);
  return { lloji: 'ide', ide: r.sot[0], numri: bere + pret > 1 ? `${bere + 1} nga ${bere + pret}` : null };
}

/** Said aloud when another sentence (or none) stands where the answered one was. */
export function njoftimiIDites(r: RikujtimetESotme, p: Porcioni | null, tani: Date): string {
  const d = ditaEIdese(r, p, tani);
  if (d.lloji === 'bosh') return tekstiBoshIIdeve(r);
  if (d.lloji === 'mjafton') return `${MJAFTON_PER_SOT} ${TE_TJERAT_VIJNE}`;
  return `Ideja tjetër${d.numri === null ? '' : `, ${d.numri}`}. ${d.ide.ide.teksti}`;
}

/** The list after an answer is undone: the idea stands first again. */
export function listaPasZhberjes(r: RikujtimetESotme, i: IdePerRikujtim): RikujtimetESotme {
  return { sot: [i, ...r.sot.filter((x) => x.ide.id !== i.ide.id)], tjetra: r.tjetra, kaIde: true };
}
