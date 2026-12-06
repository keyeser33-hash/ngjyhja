// Pure logic of the shelf for a book without its file (phase 7).
import { eshtePaSkedar } from '../kontrata/kopja';
import type { Liber } from '../kontrata/modeli';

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
