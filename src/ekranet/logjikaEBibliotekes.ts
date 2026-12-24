// Pure logic of the shelf: the book in hand, what each bottle says, and a book without its file (phase 7).
import { eshtePaSkedar } from '../kontrata/kopja';
import type { LiberNeRaft } from '../kontrata/depo';
import type { Liber } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import { perqindjaPerKarten } from './logjika';
import { emriIVendit } from './logjikaEVendeve';

export const PA_SKEDAR = 'Pa skedar';

/** "Shkarko përsëri" is offered only for a free book (it has a `burimi`) that has no file. */
export function mundetTeShkarkohetPerseri(l: Liber): boolean {
  return eshtePaSkedar(l) && typeof l.burimi === 'string' && l.burimi !== '';
}

/** What a tap on the bottle does: a book without a file opens the actions sheet, never the reader. */
export function prekjaELibrit(l: Liber): 'lexo' | 'veprime' {
  return eshtePaSkedar(l) ? 'veprime' : 'lexo';
}

export function etiketaEPaSkedar(titulli: string, boja: string | null = null): string {
  return `${[`«${titulli}»`, 'pa skedar', boja].filter(Boolean).join(', ')}. Hap veprimet për të shtuar skedarin.`;
}

/** What the colour of the ink says, in words (rules 62 and 116): the place with the most ideas from this book, `null` for a book without any,
 *  `undefined` when the ideas could not be read (then nothing is said). The words name the colour and never claim a count: two places may be
 *  equal; nor do they speak of grey ink: a book not started has none in its bottle. */
export type VendiILibrit = Vendi | null | undefined;
export function fjaliaEBojes(vendi: VendiILibrit): string | null {
  if (vendi === undefined) return null;
  return vendi === null ? 'Ende pa ide nga ky libër.' : `Ngjyra: ${emriIVendit(vendi)}, nga idetë e këtij libri.`;
}

/** Said aloud when it worked (rule 84); a failure is said by the message that shows it. */
export function njoftimIShkarkimitPerseri(titulli: string): string { return `«${titulli}» u shkarkua dhe është gati.`; }
export function njoftimIZgjedhjesSeSkedarit(titulli: string): string { return `Skedari u shtua te «${titulli}».`; }
export function njoftimIEmrit(titulli: string): string { return `Titulli u ruajt: «${titulli}».`; }
export function njoftimIHeqjesNgaRafti(titulli: string): string { return `«${titulli}» u hoq nga rafti.`; }

/** The book in hand: the first of the list (newest reading first) that has been started, is not finished and can be opened. Its index, or
 *  null when there is none. */
export function libriNeDore(libra: readonly LiberNeRaft[]): number | null {
  const i = libra.findIndex((x) => x.pozicioni !== null && x.liber.mbaruar === null && !eshtePaSkedar(x.liber));
  return i < 0 ? null : i;
}

/** The line under a bottle. A finished book says so instead of a percent; one without its file says that first, because it cannot be opened. */
export function gjendjaNeRaft(x: LiberNeRaft): { tekst: string; lexuar: boolean } {
  if (eshtePaSkedar(x.liber)) return { tekst: PA_SKEDAR, lexuar: false };
  if (x.liber.mbaruar !== null) return { tekst: 'I lexuar', lexuar: true };
  return { tekst: x.pozicioni === null ? 'Pa nisur' : perqindjaPerKarten(x.pozicioni), lexuar: false };
}

/** What the screen reader hears on a bottle: also the author, which tells two books of the same name apart. */
export function etiketaNeRaft(x: LiberNeRaft, vendi?: VendiILibrit): string {
  const boja = vendi === undefined ? null : vendi === null ? 'ende pa ide' : `ngjyra: ${emriIVendit(vendi)}`;
  if (eshtePaSkedar(x.liber)) return etiketaEPaSkedar(x.liber.titulli, boja);
  return [`Hap «${x.liber.titulli}»`, x.liber.autori?.trim(), gjendjaNeRaft(x).tekst.toLowerCase(), boja].filter(Boolean).join(', ');
}

export function sasiaELibrave(n: number): string { return n === 1 ? '1 libër' : `${n} libra`; }
