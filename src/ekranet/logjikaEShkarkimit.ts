// All the free books of a restored shelf, one after another (rule 137). No React: tested in __tests__/ekranet-biblioteka-1-10.test.ts.
import { GabimDepoje } from '../kontrata/depo';
import type { Liber } from '../kontrata/modeli';

export const NDALO = 'Ndalo';
export const PO_NDALET = 'Po ndalet…';
export function butoniITeGjitheve(n: number): string { return `Shkarko përsëri librat falas (${n})`; }
export function hapiIShkarkimit(i: number, n: number): string { return `${i} nga ${n}`; }

export interface PerfundimiIShkarkimit { erdhen: number; /** Titles of the books that did not come. */ deshtuan: string[]; /** Why the last of them did not, when the app can say. */ arsyeja: string | null; ndalur: boolean }

/** One at a time; one that fails does not stop the rest; an abort stops and counts as no failure. */
export async function shkarkoNjeNgaNje(libra: readonly Liber[], veprimet: {
  /** Before each: shows which one it is. */ hapi: (i: number, l: Liber) => void;
  /** False when the book no longer needs it: removed meanwhile (a download would bring it back) or given a file. */ ende: (l: Liber) => Promise<boolean>;
  shkarko: (l: Liber) => Promise<unknown>; /** After each that came. */ pas: () => Promise<void>;
}, sinjali: AbortSignal): Promise<PerfundimiIShkarkimit> {
  const r: PerfundimiIShkarkimit = { erdhen: 0, deshtuan: [], arsyeja: null, ndalur: false };
  for (let i = 0; i < libra.length && !sinjali.aborted; i++) {
    const l = libra[i];
    veprimet.hapi(i + 1, l);
    try {
      if (!(await veprimet.ende(l)) || sinjali.aborted) continue;
      await veprimet.shkarko(l);
      r.erdhen++;
    } catch (e) {
      if (sinjali.aborted) break;
      console.warn('shkarkimi dështoi', e);
      r.deshtuan.push(l.titulli);
      if (e instanceof GabimDepoje && e.mesazhi) r.arsyeja = e.mesazhi;
      continue;
    }
    await veprimet.pas();
  }
  r.ndalur = sinjali.aborted;
  return r;
}

export function fjaliaEPerfundimit(r: PerfundimiIShkarkimit): string {
  const erdhen = r.erdhen === 0 ? '' : r.erdhen === 1 ? '1 libër u shkarkua dhe është gati.' : `${r.erdhen} libra u shkarkuan dhe janë gati.`;
  const emrat = r.deshtuan.map((t) => `«${t}»`).join(', ');
  const jo = r.deshtuan.length === 0 ? '' : `${r.deshtuan.length === 1 ? 'Nuk u shkarkua' : 'Nuk u shkarkuan'}: ${emrat}.`;
  return [r.ndalur ? 'Shkarkimi u ndal.' : '', erdhen, jo, r.deshtuan.length > 0 ? r.arsyeja ?? '' : ''].filter(Boolean).join(' ') || 'Asnjë libër nuk priste skedar.';
}
