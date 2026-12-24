// Does the chosen file call itself clearly something else than the book (rule 137)? When unsure the answer is no: a needless question costs
// more trust than a missed one. No React: tested in __tests__/ekranet-biblioteka-1-10.test.ts.
import { perKerkim } from './logjika';

export const ESHTE_KY = 'Është ky';
export const ZGJIDH_TJETRIN = 'Zgjidh tjetrin';
export function pyetjaEEmrit(emri: string): string { return `Ky skedar e quan veten «${emri}». Nëse nuk është ky, zgjidh tjetrin.`; }

/** Words too common to tell two books apart. */
const FJALE_TE_RENDOMTA = new Set(['the', 'and', 'for', 'libri', 'dhe', 'per', 'nga', 'vellimi', 'volume', 'vol', 'selection']);

const fjalet = (t: string): string[] => perKerkim(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** A name that is plainly the name of a file, not of a book. */
const emerSkedari = (t: string): boolean => /_|\.(epub|pdf|docx?|txt|mobi)\s*$/i.test(t) || (!/\s/.test(t.trim()) && /-.*-/.test(t));

/** The ways one title may be written: whole, and without what follows a colon or a dash; in each, without the author's name. */
function trajtat(titulli: string, autori: ReadonlySet<string>): string[][] {
  return [titulli, titulli.split(/:|\s[-–—]\s/)[0]]
    .map((t) => fjalet(t).filter((f) => !autori.has(f)))
    .filter((f) => f.length > 0);
}

/** The name the file gives itself when it is clearly another book's, else null. `skedari`: the name of the chosen file. */
export function emriNdryshe(liber: { titulli: string; autori: string | null }, neSkedar: string | null, skedari: string): string | null {
  const emri = neSkedar?.trim() ?? '';
  // The shelf adds " (2)" to a second book of one name: that number is not part of it (lesson 168).
  const titulli = liber.titulli.replace(/\s*\(\d+\)\s*$/, '').trim();
  if (emri === '' || emerSkedari(titulli) || emerSkedari(emri)) return null;
  // A book named after the file it was given says nothing to compare with.
  if (fjalet(titulli).join(' ') === fjalet(skedari.replace(/\.[a-z0-9]+$/i, '')).join(' ')) return null;
  const autori = new Set(fjalet(liber.autori ?? ''));
  const a = trajtat(titulli, autori), b = trajtat(emri, autori);
  if (a.length === 0 || b.length === 0) return null;
  for (const x of a) {
    for (const y of b) {
      const xs = x.join(''), ys = y.join('');
      if (xs.includes(ys) || ys.includes(xs)) return null;
      const kryesore = (f: string[]) => new Set(f.filter((w) => w.length >= 3 && !FJALE_TE_RENDOMTA.has(w)));
      const kx = kryesore(x), ky = kryesore(y);
      const tePerbashketa = [...kx].filter((w) => ky.has(w)).length;
      if (tePerbashketa > 0 && tePerbashketa * 2 >= Math.min(kx.size, ky.size)) return null;
    }
  }
  return emri;
}
