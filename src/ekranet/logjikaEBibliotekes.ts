// Pure logic of the shelf: the book in hand, what each bottle says, and a book without its file (phase 7).
import { eshtePaSkedar } from '../kontrata/kopja';
import type { LiberNeRaft } from '../kontrata/depo';
import type { Liber } from '../kontrata/modeli';
import { perqindjaPerKarten } from './logjika';

export const PA_SKEDAR = 'Pa skedar';

/** "Shkarko përsëri" is offered only for a free book (it has a `burimi`) that has no file. */
export function mundetTeShkarkohetPerseri(l: Liber): boolean {
  return eshtePaSkedar(l) && typeof l.burimi === 'string' && l.burimi !== '';
}

/** What a tap on the bottle does: a book without a file opens the actions sheet, never the reader. */
export function prekjaELibrit(l: Liber): 'lexo' | 'veprime' {
  return eshtePaSkedar(l) ? 'veprime' : 'lexo';
}

export function etiketaEPaSkedar(titulli: string): string {
  return `«${titulli}», pa skedar. Hap veprimet për ta shtuar.`;
}

/** Said aloud when a late result arrives (lesson 45). `mesazhi` null means it worked. */
export function njoftimIShkarkimitPerseri(titulli: string, mesazhi: string | null): string {
  return mesazhi === null ? `«${titulli}» u shkarkua dhe është gati.` : `«${titulli}» nuk u shkarkua. ${mesazhi}`;
}
export function njoftimIZgjedhjesSeSkedarit(titulli: string, mesazhi: string | null): string {
  return mesazhi === null ? `Skedari u shtua te «${titulli}».` : mesazhi;
}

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

/** What the screen reader hears on a bottle. */
export function etiketaNeRaft(x: LiberNeRaft): string {
  return eshtePaSkedar(x.liber) ? etiketaEPaSkedar(x.liber.titulli) : `Hap «${x.liber.titulli}», ${gjendjaNeRaft(x).tekst.toLowerCase()}`;
}

export function sasiaELibrave(n: number): string { return n === 1 ? '1 libër' : `${n} libra`; }
