// Contract: small pure helpers every folder needs. Owner: orchestrator. Folders import these instead of keeping their own copies.
import type { LlojiLibrit } from './modeli';

/** Clamp to 0..1; anything that is not a finite number becomes 0. */
export function kufizo01(v: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** A 0..1 fraction as a whole percent, 0..100. */
export function nePerqind(v: number): number { return Math.round(kufizo01(v) * 100); }

export const GABIM_SHUME_I_MADH = 'Ky libër është shumë i madh për tani (kufiri është 40 MB).';
export const GABIM_JO_LIBER = 'Ky skedar nuk është PDF ose EPUB.';

/** How many bytes of a file `llojiNgaKoka` needs. */
export const BAJTE_PER_LLOJIN = 58;

const MIMETYPE_EPUB = 'mimetypeapplication/epub+zip';

/** PDF or EPUB from the first bytes of a file, or null.
 *  PDF starts with "%PDF". An EPUB is a zip whose first entry is the stored file `mimetype` with the content
 *  `application/epub+zip`, which puts that text at byte 30. A plain zip (a .docx, an .apk) is not a book. */
export function llojiNgaKoka(b: Uint8Array): Exclude<LlojiLibrit, 'leter'> | null {
  if (b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return 'pdf';
  if (b.length < 30 + MIMETYPE_EPUB.length) return null;
  if (!(b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04)) return null;
  for (let i = 0; i < MIMETYPE_EPUB.length; i++) if (b[30 + i] !== MIMETYPE_EPUB.charCodeAt(i)) return null;
  return 'epub';
}
