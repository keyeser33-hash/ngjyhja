// The list of chapters: what of it is shown, and where a typed page or percent leads. Pure.
import { kufizo01 } from '../kontrata/ndihmese';
import type { Kapitulli, LlojiSkedarit, MesazhPerFaqen } from './logjika';
import { fletaPerNumrin, type Etiketat } from './pdf';

/** `nr`: the chapter's number in the page's own list. */
export interface RreshtiIPermbajtjes { nr: number; titulli: string; niveli: number; faqja: number | null; tani: boolean }

/** More rows than this and the outer levels alone are shown: a list of two thousand paragraphs is no help, and slow. */
export const RRESHTA_MAKS = 400;

/** The rows of the list. When the deepest levels are left out, the chapter on the screen is the last shown one before it. */
export function rreshtatEPermbajtjes(lista: readonly Kapitulli[], tani: number | null): RreshtiIPermbajtjes[] {
  let niveli = Math.max(0, ...lista.map((k) => k.niveli));
  while (niveli > 0 && lista.filter((k) => k.niveli <= niveli).length > RRESHTA_MAKS) niveli--;
  const rreshtat = lista.map((k, nr) => ({ nr, titulli: k.titulli, niveli: k.niveli, faqja: k.faqja, tani: false })).filter((r) => r.niveli <= niveli);
  if (tani !== null) { for (let i = rreshtat.length - 1; i >= 0; i--) if (rreshtat[i].nr <= tani) { rreshtat[i].tani = true; break; } }
  return rreshtat;
}

/** Where a typed number leads: a page of a PDF (the number printed in the book first, then the sheet), a percent of an EPUB. A number past the end goes to the end; anything that is not a number, nowhere. */
export function mesazhiPerNumrin(teksti: string, lloji: LlojiSkedarit, faqeGjithsej: number | null, etiketat: Etiketat = null): Extract<MesazhPerFaqen, { t: 'shko' }> | null {
  const fleta = lloji === 'pdf' ? fletaPerNumrin(etiketat, teksti) : null;
  if (fleta !== null) return { t: 'shko', si: 'shko', faqja: fleta };
  const v = /^\s*(\d{1,6})(?:[.,]\d*)?\s*%?\s*$/.exec(teksti);
  if (!v) return null;
  const n = Number(v[1]);
  if (lloji === 'epub') return { t: 'shko', si: 'shko', perqind: kufizo01(n / 100) };
  if (n < 1) return null;
  return { t: 'shko', si: 'shko', faqja: faqeGjithsej !== null && faqeGjithsej >= 1 ? Math.min(n, faqeGjithsej) : n };
}

export const PA_KAPITUJ = 'Ky libër nuk ka listë kapitujsh.';
