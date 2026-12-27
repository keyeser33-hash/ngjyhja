// What the screen says and decides for a PDF alone: the numbers printed in the book, a scanned book, letters that cannot
// be read, a locked file. Pure; it imports nothing of this folder, logjika.ts reads it.

/** The book's own page numbers, one for each sheet ('' where it has none), as `gati` brings them. */
export type Etiketat = readonly string[] | null;
const FLETE_MAKS = 20_000, SHKRONJA_MAKS = 12;
/** Read from the page's message (it is not trusted): null when the list does not fit the book. */
export function etiketatNga(v: unknown, faqeGjithsej: number | null): string[] | null {
  if (!Array.isArray(v) || v.length !== faqeGjithsej || v.length > FLETE_MAKS || !v.every((x) => typeof x === 'string' && x.length <= SHKRONJA_MAKS)) return null;
  return v.some((x) => x !== '') ? v as string[] : null;
}
/** The number of a sheet for the eye: the printed one, else the sheet's own. What is stored, and every jump, keeps the sheet's. */
export function numriIFaqes(e: Etiketat, faqja: number): string { return e?.[faqja - 1] || String(faqja); }
/** "3 (7 / 12)" in the top bar: the printed number, then the sheet; "7 / 12" where they are the same. */
export function vendiIPdf(e: Etiketat, faqja: number, faqeGjithsej: number): string {
  const n = numriIFaqes(e, faqja), fleta = `${faqja} / ${faqeGjithsej}`;
  return n === String(faqja) ? fleta : `${n} (${fleta})`;
}
/** The sheet a typed page number leads to: the printed number comes first, as in the reader's own contents list; null when no sheet carries it. */
export function fletaPerNumrin(e: Etiketat, teksti: string): number | null {
  const t = teksti.replace(/\s+/g, ' ').trim().toLowerCase();
  const i = t === '' || !e ? -1 : e.findIndex((x) => x.toLowerCase() === t);
  return i < 0 ? null : i + 1;
}
/** What the field accepts: "i deri 296" by the printed numbers, "1 deri 304" by the sheets. */
export function kufijteEFaqeve(e: Etiketat, faqeGjithsej: number): string {
  const l = (e ?? []).filter((x) => x !== '');
  return l.length > 0 ? `${l[0]} deri ${l[l.length - 1]}` : `1 deri ${faqeGjithsej}`;
}
/** Numbers alone on the keyboard, unless the book also counts with letters (i, ii, A-1). */
export function vetemShifra(e: Etiketat): boolean { return !e || e.every((x) => /^\d*$/.test(x)); }

/** A book of pictures: said where the gesture would have been taught. */
export const LIBER_I_SKANUAR = { titulli: 'Ky libër është i skanuar.', teksti: 'Faqet janë fotografi, ndaj fjalitë nuk zgjidhen dot këtu.' } as const;
/** A font without its table of letters: the selection is a row of signs, and storing it would be a sentence nobody can read. */
export const SHKRONJA_TE_PALEXUESHME = 'Shkronjat e këtij PDF-i nuk lexohen dot, ndaj fjalia nuk kapet.';
export const FJALEKALIMI = {
  titulli: 'Ky PDF është i kyçur.', fusha: 'Fjalëkalimi i këtij PDF-i', teksti: 'Fjalëkalimi nuk ruhet në telefon, ndaj kërkohet sa herë që hapet libri.',
  gabuar: 'Fjalëkalimi nuk është i saktë. Provo përsëri.',
} as const;
