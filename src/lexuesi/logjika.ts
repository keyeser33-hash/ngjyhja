// Pure logic of the reader: no React, no native modules. Unit-testable.
import type { Ide, Pozicioni } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import {
  CILESIMET_BAZE, GabimDepoje, KUFIJTE_E_SHKRONJAVE, KUFIJTE_E_ZMADHIMIT, MADHESIA_MAKS_LIBRIT,
  type CilesimetLeximit, type TemaLeximit,
} from '../kontrata/depo';
import { BAJTE_PER_LLOJIN, GABIM_JO_LIBER, GABIM_SHUME_I_MADH, VENDET, kufizo01, llojiNgaKoka, nePerqind } from '../kontrata/ndihmese';
import { PRAGU_I_MBARIMIT } from '../kontrata/plani';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, RREZE } from '../kontrata/tema';
import { etiketatNga, numriIFaqes, vendiIPdf, type Etiketat } from './pdf';

// The shared sentences live in src/kontrata/ndihmese.ts; they stay importable from here under the same names.
export { GABIM_JO_LIBER, GABIM_SHUME_I_MADH };

export type LlojiSkedarit = 'pdf' | 'epub';

/** Why the book moved without a page turn (rule 117): a look at something (a note, an idea), a move (a chapter, a page, a link that is not a
 *  note), or the way back to the place that was left. */
export type LlojiIKercimit = 'shiko' | 'shko' | 'kthim';
/** One line of the book's own list of chapters. `niveli` 0 is the outermost; `faqja` only for a PDF. */
export interface Kapitulli { titulli: string; niveli: number; faqja: number | null }

/** Page -> app. */
export type MesazhNgaFaqja =
  | { t: 'faqja_gati' }
  /** `etiketat` (PDF): the numbers printed in the book, one for each sheet, only when it has its own (pdf.ts). */
  | { t: 'gati'; lloji: LlojiSkedarit; faqeGjithsej: number | null; etiketat?: string[] }
  | { t: 'pozicioni'; lloji: LlojiSkedarit; faqja: number | null; cfi: string | null; perqind: number; faqeGjithsej: number | null; fillestar?: true; /** The first report after a jump. */ kercim?: LlojiIKercimit;
      /** A PDF of one tall page: how much of its way one screen is (kthimi.ts counts screens there). */ ekrani?: number }
  /** `kuti` (concept 6): where the selection sits in the reading area, when the page could measure it. Sent again while a PDF scrolls. */
  /** `fjalia` (rule 132): the selection is shorter than the sentence it lies in. `vazhdon`: that sentence (or the text, once extended) also
   *  takes words of the PDF page after, before, or both. `prere`: it is longer than what is kept, and `teksti` is only its beginning. */
  | { t: 'zgjedhja'; teksti: string; faqja: number | null; cfi: string | null; kuti?: KutiaEZgjedhjes; fjalia?: true; vazhdon?: Vazhdimi; prere?: true; /** A PDF whose letters mean nothing: said, never kept. */ palexueshme?: true }
  /** The selection became empty (main document or any EPUB content document). */
  | { t: 'zgjedhja_hiqet' }
  /** Concept 6: a PDF page scrolled with nothing selected; whatever stood next to a sentence no longer does. */
  | { t: 'rrotulloi' }
  /** The finger touched the page and turned nothing (yet): someone is reading. At most every ten seconds. */
  | { t: 'prekje' }
  /** A page turn found no page that way: the book begins or ends here. */
  | { t: 'skaj'; drejt: 'para' | 'mbrapa' }
  | { t: 'gabim'; mesazhi: string }
  /** A late, non-fatal problem inside the open book: the screen only logs it. */
  | { t: 'shenim'; mesazhi: string }
  /** The answer to `permbajtja`: the chapters as the book lists them, and which one is on the screen (null: before the first, or none). */
  | { t: 'permbajtja'; lista: Kapitulli[]; tani: number | null }
  /** The page is still working on the book (parsing): the screen restarts its open timer. */
  | { t: 'ecuria' }
  /** A PDF whose pages are pictures: no word of it can be selected. */
  | { t: 'skanuar' }
  /** The place asked for is not in this file: the page did not move, or the book opened at its start. `kthimi`: it was the way back. */
  | { t: 'pa_vend'; kthimi: boolean }
  /** A locked PDF waits for its password; `gabuar`: the last one was not it. */
  | { t: 'fjalekalim'; gabuar: boolean }
  /** Two fingers changed the zoom of a PDF: percent, as in the settings. The page has already drawn it. */
  | { t: 'zmadhimi'; v: number };

/** App -> page. */
export type MesazhPerFaqen =
  | { t: 'pjese'; i: number; d: string }
  /** `nga.perqind`: the saved percent. An EPUB lines its first estimate up with it until the exact map is built; a PDF of one tall page opens
   *  there. `nga.ide`: opened at a caught sentence. `fjalekalim`: this app can ask for a password. */
  | { t: 'hap'; lloji: LlojiSkedarit; nga?: VendiIHapjes; fjalekalim?: true }
  | { t: 'faqja'; drejt: 'para' | 'mbrapa' }
  /** A jump: to a page (PDF), a place, a chapter by its number in the last `permbajtja`, or a share of an EPUB (or, on the way back, of one tall PDF page). `ide`: the caught sentence to bring into view on that page. */
  | { t: 'shko'; si: LlojiIKercimit; ide?: string; faqja?: number; cfi?: string; kapitulli?: number; perqind?: number }
  /** Extend the selection to the whole sentence; the page reports the new selection as always. */
  | { t: 'gjithFjalia' }
  /** Send the chapters. */
  | { t: 'permbajtja' }
  /** Clear the selection everywhere (main document and every EPUB content document). */
  | { t: 'pastroZgjedhjen' }
  /** Replace every highlight this page added before with these, in the colour of their places: a CFI range each (EPUB), or the sheet and the words (PDF). */
  | { t: 'shenjat'; lista: ShenjeEIdes[] }
  /** `shkronjat`: EPUB font percent. `zmadhimi`: PDF zoom as a factor of fit-to-width (1 = fit, 2.5 = 250%). `zgjedhja`: colour of selected text (EPUB and the PDF text layer). */
  | { t: 'pamja'; tema: TemaLeximit; ngjyrat: NgjyratTemes; shkronjat: number; zmadhimi: number; zgjedhja: string; paAnimacion: boolean; pritAnet?: true }
  /** The password the reader typed. It is said to the page and kept nowhere. */
  | { t: 'fjalekalimi'; v: string };

export type Vazhdimi = 'para' | 'pas' | 'dyja';
/** What the pill says when the sentence is not all on this page. */
export function tekstiIVazhdimit(v: Vazhdimi): string {
  if (v === 'pas') return 'Vazhdon te faqja tjetër, merret e tëra.';
  // never "faqja para": on the same screen the button "Para" goes to the next page
  return v === 'para' ? 'Nis te faqja e mëparshme, merret e tëra.' : 'Nis te faqja e mëparshme dhe vazhdon te tjetra, merret e tëra.';
}
export const FJALIA_U_ZGJODH = 'U zgjodh e gjithë fjalia.';

export type ShenjeEIdes = { id: string; ngjyra: string } & ({ cfi: string } | { faqja: number; teksti: string });

/** Where the page opens a book. */
export type VendiIHapjes = { faqja?: number; cfi?: string; perqind?: number; /** At this caught sentence of that page; true: nobody said which, so the one that stands highest. */ ide?: string | true };

export const MADHESIA_PJESES = 256 * 1024; // base64 characters per bridge message
export const GJATESIA_MAKS_ZGJEDHJES = 1000;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const numriOseNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const tekstiOseNull = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

/** Concept 6: the box around the selected text, in the reading page's CSS pixels, which are the reading area's points
 *  (the page fills the area and is laid out at device width). `x`, `y`: top left corner; `w`, `h`: size. */
export interface KutiaEZgjedhjes { x: number; y: number; w: number; h: number }
const KUTIA_MAKS = 100_000;
/** A box from the page, or null when anything in it is not a usable number (the page is not trusted: lesson 9). */
export function kutiaNga(v: unknown): KutiaEZgjedhjes | null {
  if (!isObj(v)) return null;
  const [x, y, w, h] = [v.x, v.y, v.w, v.h].map(numriOseNull);
  if (x === null || y === null || w === null || h === null) return null;
  if (w < 0 || h < 0 || (w === 0 && h === 0) || Math.abs(x) > KUTIA_MAKS || Math.abs(y) > KUTIA_MAKS || w > KUTIA_MAKS || h > KUTIA_MAKS) return null;
  return { x, y, w, h };
}

const KAPITUJ_MAKS = 2000;
function kapitulliNga(v: unknown): Kapitulli | null {
  if (!isObj(v) || typeof v.t !== 'string') return null;
  const titulli = v.t.replace(/\s+/g, ' ').trim().slice(0, 200), niveli = numriOseNull(v.n), faqja = numriOseNull(v.f);
  if (!titulli) return null;
  return { titulli, niveli: niveli === null ? 0 : Math.min(4, Math.max(0, Math.floor(niveli))), faqja: faqja !== null && faqja >= 1 ? Math.floor(faqja) : null };
}

const nenjeRresht = (teksti: string): string => teksti.replace(/\s+/g, ' ').trim();
/** Collapse whitespace, trim, cap the length: after a whole word, never inside one (text without spaces is cut at the limit). */
export function pastroZgjedhjen(teksti: string): string {
  const t = nenjeRresht(teksti);
  if (t.length <= GJATESIA_MAKS_ZGJEDHJES) return t;
  const fundi = t.lastIndexOf(' ', GJATESIA_MAKS_ZGJEDHJES);
  return t.slice(0, fundi > 0 ? fundi : GJATESIA_MAKS_ZGJEDHJES);
}
/** What the pill says when the selection is longer than what is kept: the colour on the page covers all of it. */
export const ZGJEDHJA_U_PRE = `Ruhen vetëm ${GJATESIA_MAKS_ZGJEDHJES} shkronjat e para.`;

/** Parse what the reader page sent (a JSON string or an already parsed object). Returns null for anything that is not ours or is malformed. */
export function parsoMesazhin(raw: unknown): MesazhNgaFaqja | null {
  let m: unknown = raw;
  if (typeof raw === 'string') {
    try { m = JSON.parse(raw); } catch { return null; }
  }
  if (!isObj(m) || typeof m.t !== 'string') return null;
  const lloji = m.lloji === 'pdf' || m.lloji === 'epub' ? m.lloji : null;
  switch (m.t) {
    case 'faqja_gati': return { t: 'faqja_gati' };
    case 'gati': {
      if (!lloji) return null;
      const faqeGjithsej = numriOseNull(m.faqeGjithsej), etiketat = lloji === 'pdf' ? etiketatNga(m.etiketat, faqeGjithsej) : null;
      return { t: 'gati', lloji, faqeGjithsej, ...(etiketat ? { etiketat } : {}) };
    }
    case 'pozicioni': {
      const perqind = numriOseNull(m.perqind);
      if (!lloji || perqind === null) return null;
      return { t: 'pozicioni', lloji, faqja: numriOseNull(m.faqja), cfi: tekstiOseNull(m.cfi), perqind: kufizo01(perqind), faqeGjithsej: numriOseNull(m.faqeGjithsej), ...(m.fillestar === true ? { fillestar: true as const } : {}),
        ...(m.kercim === 'shiko' || m.kercim === 'shko' || m.kercim === 'kthim' ? { kercim: m.kercim } : {}),
        ...(typeof m.ekrani === 'number' && Number.isFinite(m.ekrani) && m.ekrani > 0 ? { ekrani: m.ekrani } : {}) };
    }
    case 'zgjedhja': {
      if (typeof m.teksti !== 'string') return null;
      const teksti = pastroZgjedhjen(m.teksti);
      const kuti = kutiaNga(m.kuti);
      const shtese = { ...(kuti ? { kuti } : {}), ...(m.fjalia === true ? { fjalia: true as const } : {}), ...(m.vazhdon === 'para' || m.vazhdon === 'pas' || m.vazhdon === 'dyja' ? { vazhdon: m.vazhdon as Vazhdimi } : {}),
        ...(nenjeRresht(m.teksti).length > GJATESIA_MAKS_ZGJEDHJES ? { prere: true as const } : {}), ...(m.palexueshme === true ? { palexueshme: true as const } : {}) };
      return teksti ? { t: 'zgjedhja', teksti, faqja: numriOseNull(m.faqja), cfi: tekstiOseNull(m.cfi), ...shtese } : null;
    }
    case 'zgjedhja_hiqet': return { t: 'zgjedhja_hiqet' };
    case 'rrotulloi': return { t: 'rrotulloi' };
    case 'prekje': return { t: 'prekje' };
    case 'skaj': return m.drejt === 'para' || m.drejt === 'mbrapa' ? { t: 'skaj', drejt: m.drejt } : null;
    case 'gabim': return { t: 'gabim', mesazhi: typeof m.mesazhi === 'string' ? m.mesazhi : 'Gabim i panjohur' };
    case 'shenim': return { t: 'shenim', mesazhi: typeof m.mesazhi === 'string' ? m.mesazhi : 'Shënim i panjohur' };
    case 'permbajtja': {
      // every line keeps its number, which is how the app names a chapter to the page: a line that cannot be used makes the list unusable
      const lista = Array.isArray(m.lista) ? m.lista.slice(0, KAPITUJ_MAKS).map(kapitulliNga) : [];
      const tani = numriOseNull(m.tani);
      if (lista.some((k) => k === null)) return { t: 'permbajtja', lista: [], tani: null };
      return { t: 'permbajtja', lista: lista as Kapitulli[], tani: tani !== null && Number.isInteger(tani) && tani >= 0 && tani < lista.length ? tani : null };
    }
    case 'ecuria': return { t: 'ecuria' };
    case 'skanuar': return { t: 'skanuar' };
    case 'pa_vend': return { t: 'pa_vend', kthimi: m.si === 'kthim' };
    case 'fjalekalim': return { t: 'fjalekalim', gabuar: m.gabuar === true };
    case 'zmadhimi': return typeof m.v === 'number' && Number.isFinite(m.v) ? { t: 'zmadhimi', v: rregulloZmadhimin(m.v) } : null;
    default: return null;
  }
}

export function kufizo(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Split base64 into bridge-sized messages, ending with the 'hap' command. */
export function mesazhetPerHapje(base64: string, lloji: LlojiSkedarit, nga?: VendiIHapjes, madhesia = MADHESIA_PJESES): MesazhPerFaqen[] {
  return Array.from(gjeneroMesazhet(base64, lloji, nga, madhesia));
}

/** Same messages, produced one at a time so a big book is never sliced into a full second copy at once. */
export function* gjeneroMesazhet(base64: string, lloji: LlojiSkedarit, nga?: VendiIHapjes, madhesia = MADHESIA_PJESES): Generator<MesazhPerFaqen> {
  if (!(madhesia > 0)) madhesia = MADHESIA_PJESES; // a zero or negative size would never advance
  for (let i = 0, k = 0; i < base64.length; i += madhesia, k++) yield { t: 'pjese', i: k, d: base64.slice(i, i + madhesia) };
  yield { t: 'hap', lloji, nga, ...(lloji === 'pdf' ? { fjalekalim: true as const } : {}) };
}

const ALFABETI_B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** The first `maks` bytes of a base64 string (no atob needed). Stops at padding or at a character that is not base64. */
export function bajtetENgaBase64(base64: string, maks: number): Uint8Array {
  const ge = Math.ceil(maks / 3) * 4; // base64 characters that cover `maks` bytes
  const jashte: number[] = [];
  let tamp = 0, bite = 0;
  for (let i = 0; i < base64.length && i < ge && jashte.length < maks; i++) {
    const v = ALFABETI_B64.indexOf(base64[i]);
    if (v < 0) break;
    tamp = ((tamp << 6) | v) & 0xffffff; bite += 6;
    if (bite >= 8) { bite -= 8; jashte.push((tamp >> bite) & 0xff); }
  }
  return Uint8Array.from(jashte.slice(0, maks));
}

/** PDF or EPUB from the base64 of a file: a thin wrapper over `llojiNgaKoka` (src/kontrata/ndihmese.ts) on the first BAJTE_PER_LLOJIN bytes.
 *  A plain zip is not an EPUB, so it gives null. */
export function llojiNgaBase64(base64: string): LlojiSkedarit | null {
  return llojiNgaKoka(bajtetENgaBase64(base64, BAJTE_PER_LLOJIN));
}

/** Fraction 0..1 of a PDF page (first page = 0, last = 1). */
export function perqindjaPdf(faqja: number, faqeGjithsej: number): number {
  if (faqeGjithsej <= 1) return 1;
  return kufizo01((faqja - 1) / (faqeGjithsej - 1));
}

/** Build the contract's Pozicioni from a page message. */
export function pozicioniNgaMesazhi(liberId: string, m: Extract<MesazhNgaFaqja, { t: 'pozicioni' }>, kur: Date = new Date()): Pozicioni {
  return {
    liberId,
    faqja: m.lloji === 'pdf' ? m.faqja : null,
    cfi: m.lloji === 'epub' ? m.cfi : null,
    perqind: m.perqind,
    ndryshuar: kur.toISOString(),
  };
}

/** "faqja 3 nga 120" for PDF, "42%" for EPUB. */
export function tekstiPozicionit(m: Extract<MesazhNgaFaqja, { t: 'pozicioni' }> | null): string {
  if (!m) return '';
  if (m.lloji === 'pdf' && m.faqja !== null && m.faqeGjithsej !== null) return `faqja ${m.faqja} nga ${m.faqeGjithsej}`;
  return `${nePerqind(m.perqind)}%`;
}

export const MADHESIA_MAKS_BAJTE = MADHESIA_MAKS_LIBRIT; // largest book we open (the contract's limit)
// The file itself is the trouble: trying again gives the same sentence, so each of these says the way out. Another file, not another book: the
// place, the sentences and the actions stay (rule 137).
const SKEDAR_TJETER = 'Te Biblioteka, prek tri pikat e librit dhe «Zgjidh një skedar tjetër».';
/** A file the shelf calls an EPUB that is not a real one (a plain zip that older versions accepted). */
export const GABIM_EPUB_I_PAVLEFSHEM = `Ky skedar nuk hapet si EPUB. ${SKEDAR_TJETER}`;
export const GABIM_I_DEMTUAR = `Ky skedar është i dëmtuar. ${SKEDAR_TJETER}`;
/** A book bought with a shop's lock (Adobe, Readium): its pages are encrypted. Another file, without the lock, is the only way. */
export const GABIM_I_KYCUR = `Ky libër është i kyçur nga dyqani ku u ble dhe nuk hapet këtu. ${SKEDAR_TJETER}`;
export const GABIM_FJALEKALIM = 'Ky PDF kërkon fjalëkalim dhe nuk hapet këtu. Ruaje pa fjalëkalim, pastaj te Biblioteka zgjidh skedarin e ri.';
/** A free book has no file of the reader's to choose: it comes again from where it came. */
export const GABIM_FALAS_I_DEMTUAR = 'Skedari i këtij libri është i dëmtuar. Te Biblioteka, hiqe nga rafti dhe shkarkoje përsëri.';
/** The sentence about a bad file, for the book it belongs to. */
export function gabimiPerLibrin(mesazhi: string, falas: boolean): string {
  return falas && [GABIM_EPUB_I_PAVLEFSHEM, GABIM_I_DEMTUAR].includes(mesazhi) ? GABIM_FALAS_I_DEMTUAR : mesazhi;
}
/** A chapter, a link or an old idea whose place is not in this file (another edition, a damaged table of contents). */
export const VENDI_NUK_U_GJET = 'Ky vend nuk u gjet në këtë skedar.';
export const GABIM_LEXUESI_MBYLLUR = 'Lexuesi u mbyll nga telefoni, ndoshta libri është shumë i madh. Provo përsëri.';
export const GABIM_FAQJA = 'Lexuesi nuk u përgatit. Provo përsëri.';
export const GABIM_AFATI = 'Libri po vonon shumë për t\u2019u hapur. Provo përsëri.';
export const GABIM_PERGJITHSHEM = 'Libri nuk u hap. Provo përsëri.';
const GABIMET_SHQIP = new Set([GABIM_SHUME_I_MADH, GABIM_JO_LIBER, GABIM_EPUB_I_PAVLEFSHEM, GABIM_FJALEKALIM, GABIM_I_KYCUR, GABIM_I_DEMTUAR, GABIM_FALAS_I_DEMTUAR, GABIM_LEXUESI_MBYLLUR, GABIM_FAQJA, GABIM_AFATI, GABIM_PERGJITHSHEM]);

/** Size cap. `madhesiaBajte` is the picker's size (null/undefined when unknown); `gjatesiaB64` is the base64 length after reading (null before reading). Returns the Albanian message when over the cap, else null. */
export function kontrolloMadhesine(madhesiaBajte: number | null | undefined, gjatesiaB64: number | null = null): string | null {
  if (typeof madhesiaBajte === 'number' && Number.isFinite(madhesiaBajte) && madhesiaBajte >= 0) {
    return madhesiaBajte > MADHESIA_MAKS_BAJTE ? GABIM_SHUME_I_MADH : null;
  }
  if (gjatesiaB64 !== null && Math.floor(gjatesiaB64 * 3 / 4) > MADHESIA_MAKS_BAJTE) return GABIM_SHUME_I_MADH;
  return null;
}

/** Is a retry worth offering? Not when the file itself is the trouble, and not when there is no file to read. GABIM_SHUME_I_MADH stays: it also
 *  stands for a phone short of memory, where a second try can help. */
export function mundetProvohet(mesazhi: string): boolean {
  return ![GABIM_JO_LIBER, GABIM_LIBER_LETRE].includes(mesazhi) && !zgjidhetNeBiblioteke(mesazhi);
}
/** The book's own sheet in Biblioteka is the way out: that is where it gets a file, another file, or is taken off the shelf (rule 206). */
export function zgjidhetNeBiblioteke(mesazhi: string): boolean {
  return [GABIM_PA_SKEDAR, GABIM_EPUB_I_PAVLEFSHEM, GABIM_I_DEMTUAR, GABIM_FJALEKALIM, GABIM_I_KYCUR, GABIM_FALAS_I_DEMTUAR].includes(mesazhi);
}

/** The raw detail of a failure (for console.warn only, never shown to the user). */
export function detajiGabimit(e: unknown): string {
  return e instanceof Error ? e.message : e === undefined || e === null ? '' : String(e);
}

/** One plain Albanian sentence for the user. Known cases get their own text; anything else gets the general sentence. */
export function mesazhiGabimit(e: unknown): string {
  const t = detajiGabimit(e);
  if (GABIMET_SHQIP.has(t)) return t;
  if (/epub i ky[cç]ur/i.test(t)) return GABIM_I_KYCUR;
  if (/epub i pavlef|invalid epub|not a valid epub/i.test(t)) return GABIM_EPUB_I_PAVLEFSHEM; // the page's own verdict that epub.js could not open the book
  if (/password|fjal[eë]kalim|encrypted/i.test(t)) return GABIM_FJALEKALIM;
  if (/pdf ose epub|not a pdf|not an epub/i.test(t)) return GABIM_JO_LIBER;
  if (/too large|shum[eë] i madh|out of memory|allocation|array buffer/i.test(t)) return GABIM_SHUME_I_MADH;
  if (/invalid pdf|invalidpdf|formaterror|missingpdf|corrupt|damaged|central directory|not a zip|bad zip|zip|unexpected|malformed/i.test(t)) return GABIM_I_DEMTUAR;
  return GABIM_PERGJITHSHEM;
}

// ---- Phase 1: the reading page (look, steps, position text, when to save)

/** Colours of one page theme, all taken from src/kontrata/tema.ts. The page gets them as data. */
export interface NgjyratTemes { fonu: string; teksti: string; zbehte: string; vija: string; aksenti: string; }

export function ngjyratETemes(tema: TemaLeximit): NgjyratTemes {
  switch (tema) {
    case 'erret': return { fonu: NGJYRA.nate, teksti: NGJYRA.vije, zbehte: NGJYRA.vijeZbehte, vija: NGJYRA.vijeHolle, aksenti: NGJYRA.horizont };
    case 'sepia': return { fonu: NGJYRA.sepia, teksti: NGJYRA.boje, zbehte: NGJYRA.bojeZbehte, vija: NGJYRA.vijeKrem, aksenti: NGJYRA.boje };
    default: return { fonu: NGJYRA.krem, teksti: NGJYRA.boje, zbehte: NGJYRA.bojeZbehte, vija: NGJYRA.vijeKrem, aksenti: NGJYRA.boje };
  }
}

export const TEMAT: ReadonlyArray<{ tema: TemaLeximit; emri: string }> = [
  { tema: 'krem', emri: 'Krem' }, { tema: 'erret', emri: 'E errët' }, { tema: 'sepia', emri: 'Sepia' },
];

/** Whatever was stored, as a valid EPUB font size: finite, a step of 10, within the contract's 80..160. Anything else gives the base (100). */
export function rregulloShkronjat(v: unknown): number {
  const k = KUFIJTE_E_SHKRONJAVE;
  if (typeof v !== 'number' || !Number.isFinite(v)) return CILESIMET_BAZE.madhesiaShkronjave;
  return kufizo(Math.round(v / k.hap) * k.hap, k.min, k.max);
}

/** Runs a write now, not a moment later: the screen that opens next reads what is stored, and must come after it. A throw becomes a refusal. */
export function nisTani<T>(f: () => T | Promise<T>): Promise<T> {
  return new Promise<T>((po) => { po(f()); });
}

/** The settings a book opens with. Until the reader has chosen a letter size in "Aa", the book's letters follow the phone's text size (never
 *  smaller than the base), like every other text in the app; from that choice on, theirs count. */
export function cilesimetEHapjes(c: CilesimetLeximit, shkalla: number): CilesimetLeximit {
  const r = rregulloCilesimet(c);
  if (c.paZgjedhur !== true) return r;
  return { ...r, madhesiaShkronjave: rregulloShkronjat(100 * (Number.isFinite(shkalla) ? Math.max(1, shkalla) : 1)), paZgjedhur: true };
}

/** The settings after a change in "Aa". A new theme or PDF zoom says nothing about the letters: those stay unchosen until their own buttons are used. */
export function cilesimetPasNdryshimit(tani: CilesimetLeximit, c: Partial<CilesimetLeximit>): CilesimetLeximit {
  const { paZgjedhur, pritAnet, ...te } = { ...tani, ...c };
  const re = pritAnet === true ? { ...te, pritAnet } : te; // off is absent (the contract)
  return paZgjedhur === true && c.madhesiaShkronjave === undefined ? { ...re, paZgjedhur: true } : re;
}

/** Whatever was stored, as a valid PDF zoom percent: finite, a step of 25, within the contract's 100..250. Anything else gives the base (100). */
export function rregulloZmadhimin(v: unknown): number {
  const k = KUFIJTE_E_ZMADHIMIT;
  if (typeof v !== 'number' || !Number.isFinite(v)) return CILESIMET_BAZE.zmadhimiPdf;
  return kufizo(Math.round(v / k.hap) * k.hap, k.min, k.max);
}

/** EPUB font size, one step smaller (-1) or larger (+1), clamped. */
export function hapShkronjat(v: number, drejtimi: 1 | -1): number {
  const k = KUFIJTE_E_SHKRONJAVE;
  return kufizo(rregulloShkronjat(v) + drejtimi * k.hap, k.min, k.max);
}

/** PDF zoom percent, one step smaller (-1) or larger (+1), clamped to 100..250. */
export function hapZmadhimin(v: number, drejtimi: 1 | -1): number {
  const k = KUFIJTE_E_ZMADHIMIT;
  return kufizo(rregulloZmadhimin(v) + drejtimi * k.hap, k.min, k.max);
}

/** PDF zoom as a factor of fit-to-width: 100 gives 1, 250 gives 2.5. */
export function faktoriZmadhimit(zmadhimiPdf: number): number {
  return rregulloZmadhimin(zmadhimiPdf) / 100;
}

/** The settings with every size made valid (what the screen keeps after reading the store). */
export function rregulloCilesimet(c: Partial<CilesimetLeximit> & { tema: TemaLeximit }): CilesimetLeximit {
  return { tema: c.tema, madhesiaShkronjave: rregulloShkronjat(c.madhesiaShkronjave), zmadhimiPdf: rregulloZmadhimin(c.zmadhimiPdf), ...(c.pritAnet === true ? { pritAnet: true } : {}) };
}

/** What the panel shows for a book: the PDF zoom percent for a PDF, the font percent for an EPUB. Never the other one. */
export function vleraEMadhesise(lloji: LlojiSkedarit, c: Pick<CilesimetLeximit, 'madhesiaShkronjave' | 'zmadhimiPdf'>): number {
  return lloji === 'pdf' ? rregulloZmadhimin(c.zmadhimiPdf) : rregulloShkronjat(c.madhesiaShkronjave);
}

/** The bounds of what the panel changes for a book. */
export function kufijteEMadhesise(lloji: LlojiSkedarit): { min: number; max: number } {
  return lloji === 'pdf' ? KUFIJTE_E_ZMADHIMIT : KUFIJTE_E_SHKRONJAVE;
}

/** The size as shown in the panel: "120%". */
export function tekstiMadhesise(lloji: LlojiSkedarit, c: Pick<CilesimetLeximit, 'madhesiaShkronjave' | 'zmadhimiPdf'>): string {
  return `${vleraEMadhesise(lloji, c)}%`;
}

/** What A− / A+ change: only the zoom for a PDF, only the font size for an EPUB (the other key is absent from the result). */
export function ndryshimiMadhesise(lloji: LlojiSkedarit, c: Pick<CilesimetLeximit, 'madhesiaShkronjave' | 'zmadhimiPdf'>, drejtimi: 1 | -1): Partial<Pick<CilesimetLeximit, 'madhesiaShkronjave' | 'zmadhimiPdf'>> {
  return lloji === 'pdf' ? { zmadhimiPdf: hapZmadhimin(c.zmadhimiPdf, drejtimi) } : { madhesiaShkronjave: hapShkronjat(c.madhesiaShkronjave, drejtimi) };
}

/** The place in the top bar: "42 / 110" for a PDF, "38%" for an EPUB. */
export function vendiNeShirit(m: Extract<MesazhNgaFaqja, { t: 'pozicioni' }> | null): string {
  if (!m) return '';
  if (m.lloji === 'pdf' && m.faqja !== null && m.faqeGjithsej !== null && m.faqeGjithsej > 0) return `${m.faqja} / ${m.faqeGjithsej}`;
  return `${nePerqind(m.perqind)}%`;
}

/** The place in the top bar as the screen shows it. A PDF shows nothing until its page count is known (never a percent), then "1 / 1", or
 *  "3 (7 / 12)" when the book has its own numbers; an EPUB shows its percent. */
export function vendiPerShirit(m: Extract<MesazhNgaFaqja, { t: 'pozicioni' }> | null, etiketat: Etiketat = null): string {
  if (!m) return '';
  if (m.lloji === 'pdf') return m.faqja !== null && m.faqeGjithsej !== null && m.faqeGjithsej > 0 ? vendiIPdf(etiketat, m.faqja, m.faqeGjithsej) : '';
  return vendiNeShirit(m);
}

/** Where to open: the PDF page, or the EPUB CFI with its saved percent; undefined (start of the book) when nothing usable is saved. */
export function ngaPozicioni(p: Pozicioni | null, lloji: LlojiSkedarit): VendiIHapjes | undefined {
  if (!p) return undefined;
  if (lloji === 'pdf') {
    if (typeof p.faqja !== 'number' || !Number.isFinite(p.faqja) || p.faqja < 1) return undefined;
    // the first page with a share of its own: a PDF of one tall page, read down to there
    return { faqja: Math.floor(p.faqja), ...(p.faqja < 2 && p.perqind > 0 && p.perqind < 1 ? { perqind: p.perqind } : {}) };
  }
  return typeof p.cfi === 'string' && p.cfi.length > 0 ? { cfi: p.cfi, perqind: kufizo01(p.perqind) } : undefined;
}

/** A short key of a position: the same key means "nothing new to save". The percentage is rounded to 1% so the exact value that arrives after the EPUB location map is built is still saved. */
export function celesiPozicionit(p: Pozicioni): string {
  return `${p.faqja ?? ''}|${p.cfi ?? ''}|${nePerqind(p.perqind)}`;
}

export const AFATI_RUAJTJES_MS = 1000;

/** Should this position be written to storage now? Never before the book has opened, never the same position twice;
 *  otherwise once the position has been still for `afatiMs`, or at once when `menjehere` (Mbaro, leaving the screen). */
export function duhetRuajtur(s: { gati: boolean; pozicioni: Pozicioni | null; celesiRuajtur: string | null; kaluarMs: number; menjehere?: boolean }, afatiMs: number = AFATI_RUAJTJES_MS): boolean {
  if (!s.gati || !s.pozicioni) return false;
  if (celesiPozicionit(s.pozicioni) === s.celesiRuajtur) return false;
  return s.menjehere === true || s.kaluarMs >= afatiMs;
}

export const GABIM_JO_NE_RAFT = 'Ky libër nuk është më në raft.';
export const GABIM_LIBER_LETRE = 'Ky libër është në letër dhe nuk ka skedar për t’u hapur këtu.';
export const GABIM_PA_SKEDAR = 'Ky libër nuk ka skedar në këtë telefon. Hape te Biblioteka dhe zgjidh skedarin.';

/** Why a book cannot be opened without reading its file: a paper book, or a PDF/EPUB restored from a backup without its file. null = openable. */
export function pengesaPaSkedar(l: { lloji: string; skedari: string | null }): string | null {
  if (l.lloji === 'leter') return GABIM_LIBER_LETRE;
  if (!l.skedari) return GABIM_PA_SKEDAR; // same rule as eshtePaSkedar in kontrata/kopja
  return null;
}
export const GABIM_DEPOJA = 'Libri nuk u mor nga rafti. Provo përsëri.';

/** The look message for the page: theme colours, EPUB font size, PDF zoom factor (from its own setting), selection colour, reduced motion. */
export function krijoPamjen(c: { tema: TemaLeximit; madhesiaShkronjave: number; zmadhimiPdf: number; pritAnet?: true }, paAnimacion: boolean): Extract<MesazhPerFaqen, { t: 'pamja' }> {
  return { t: 'pamja', tema: c.tema, ngjyrat: ngjyratETemes(c.tema), shkronjat: rregulloShkronjat(c.madhesiaShkronjave), zmadhimi: faktoriZmadhimit(c.zmadhimiPdf), zgjedhja: NGJYRA.zgjedhje, paAnimacion, ...(c.pritAnet === true ? { pritAnet: true } : {}) };
}

/** Should the place the book opened at be saved once? Only when the store had no position for the book (so the shelf shows it as started and "Vazhdo" appears).
 *  When a position existed, the opening place is not a reading step and never overwrites it. */
export function ruajHapjenFillestare(kaPozicionTeRuajtur: boolean, m: Pick<Extract<MesazhNgaFaqja, { t: 'pozicioni' }>, 'fillestar'>): boolean {
  return m.fillestar === true && !kaPozicionTeRuajtur;
}

/** The position shown before the page reports its own: built from what was saved. */
export function pozicioniFillestar(p: Pozicioni | null, lloji: LlojiSkedarit, faqeGjithsej: number | null): Extract<MesazhNgaFaqja, { t: 'pozicioni' }> | null {
  if (!p) return null;
  return { t: 'pozicioni', lloji, faqja: lloji === 'pdf' ? p.faqja : null, cfi: lloji === 'epub' ? p.cfi : null, perqind: kufizo01(p.perqind), faqeGjithsej: lloji === 'pdf' ? faqeGjithsej : null };
}

// ---- Phase 2: capture in the reader

/** The place's name from the contract ("Zemra"); an unknown place gives an empty string. */
export function emriVendit(v: Vendi): string {
  return VENDET.find((x) => x.vendi === v)?.emri ?? '';
}

/** The count in the top bar: "1 ide", "5 ide"; empty (button hidden) when there are none or the number is not usable. */
export function tekstiNumritTeIdeve(n: number): string {
  return typeof n === 'number' && Number.isFinite(n) && n >= 1 ? `${Math.floor(n)} ide` : '';
}

/** The notice after a capture: "U kap te Zemra". */
export function tekstiNjoftimit(v: Vendi): string {
  return `U kap te ${emriVendit(v)}`;
}
/** What the notice says, in its two lines. `nga` (the sentence had been caught before, so nothing new was stored): null when it lives in this very
 *  place, else the place it came from. No ink then: no new drop falls (rule 133). */
export function tekstetENjoftimit(v: Vendi, nga?: Vendi | null): { titulli: string; nentitulli: string } {
  if (nga === undefined) return { titulli: tekstiNjoftimit(v), nentitulli: tekstiBojes(v) };
  return nga === null ? { titulli: `Është tashmë te ${emriVendit(v)}`, nentitulli: 'Këtë fjali e ke kapur më parë.' }
    : { titulli: `Kaloi te ${emriVendit(v)}`, nentitulli: `Më parë ishte te ${emriVendit(nga)}.` };
}
/** Is this selection a sentence that was caught already: the same words at the same place of the book? */
export function eshteEKapur(i: Pick<Ide, 'teksti' | 'faqja' | 'cfi'>, z: { teksti: string; faqja: number | null; cfi: string | null }): boolean {
  return i.teksti === z.teksti && (z.cfi !== null ? i.cfi === z.cfi : z.faqja !== null && i.faqja === z.faqja);
}
export const AFATI_NJOFTIMIT_MS = 5000;
/** With a screen reader the notice must first be found, swipe by swipe, before "Zhbëj" can be pressed. */
export const AFATI_NJOFTIMIT_ME_ZE_MS = 45_000;
/** Shown and said aloud when a page button has no page to turn to. */
export function tekstiISkajit(drejt: 'para' | 'mbrapa'): string {
  return drejt === 'para' ? 'Je te fundi i librit.' : 'Je te fillimi i librit.';
}
/** How long that line stands; with "E mbarova" beside it, longer. */
export const AFATI_I_SKAJIT_MS = 4000;
export const AFATI_I_MBARIMIT_MS = 10_000;
/** "E mbarova" (rule 38: the app offers, only the reader says it): from PRAGU_I_MBARIMIT on, by the place that counts as reading, never by a jump
 *  (rule 117), and only while the book is not marked. */
export function ofrohetMbarimi(vendi: Pick<Pozicioni, 'perqind'> | null, mbaruar: boolean): boolean {
  return !mbaruar && vendi !== null && vendi.perqind >= PRAGU_I_MBARIMIT;
}
export const BUTONI_I_MBARIMIT = 'E mbarova';
/** The same words as in the plan. */
export function tekstiIMbarimit(titulli: string): string { return `«${titulli}» u shënua si i lexuar.`; }
export const GABIM_MBARIMI = 'Libri nuk u shënua. Provo përsëri.';
export const GABIM_KAPJA = 'Fjalia nuk u kap. Provo përsëri.';
/** A write that failed: the store's own sentence when it has one (a full phone says how much to free, rule 142), else ours. */
export function mesazhiIShkrimit(e: unknown, baze: string): string {
  return e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : baze;
}
/** "Shiko pikën te figura" on the closing card (rule 129). */
export function tekstiShikoPiken(ide: number): string {
  return ide > 1 ? 'Shiko pikat te figura' : 'Shiko pikën te figura';
}
/** The closing card, when the time or the place could not be stored. */
export const GABIM_LEXIMI = 'Leximi nuk u ruajt.';
export const LEXIMI_U_RUAJT = 'Leximi u ruajt.';
export const GABIM_ZHBERJA = 'Fjalia nuk u hoq. Provo përsëri.';
export const GABIM_SHENIMI = 'Shënimi nuk u ruajt. Provo përsëri.';

// ---- One caught sentence, from the list of this book

export const FJALIA_U_HOQ = 'Fjalia u hoq.';
export function njoftimIKalimit(v: Vendi): string { return `Fjalia kaloi te ${emriVendit(v)}.`; }
/** Before a sentence is taken away: everything that goes with it. Its actions stay (rule 28). */
export function pyetjaEHeqjes(i: Pick<Ide, 'shenimi'>): string {
  return i.shenimi ? 'Ta heq këtë fjali bashkë me shënimin tënd? Nuk kthehen më.' : 'Ta heq këtë fjali nga Thesari? Nuk kthehet më.';
}
/** The beginning of a sentence, for the name of a button that belongs to it. */
export function fillimiIFjalise(teksti: string, maks = 60): string {
  if (teksti.length <= maks) return teksti;
  const fundi = teksti.lastIndexOf(' ', maks);
  return `${teksti.slice(0, fundi > 0 ? fundi : maks).replace(/[\s.,;:!?…]+$/, '')}…`;
}

// ---- Concept 6 (20 Dec 2026): the capture pill next to the sentence, and the notice with the small figure

/** The second line of the notice: "Bukuria mori një pikë bojë" (the quality of the place took a drop of paint). */
export function tekstiBojes(v: Vendi): string {
  const c = VENDET.find((x) => x.vendi === v)?.cilesia ?? '';
  return c ? `${c.charAt(0).toUpperCase()}${c.slice(1)} mori një pikë bojë` : '';
}
/** What a place button in the pill says to a screen reader: before the capture it catches the sentence there; after it, the chosen
 *  place is marked and every other place moves the idea there. */
export function etiketaEVendit(v: Vendi, kapurTe: Vendi | null): string {
  const x = VENDET.find((y) => y.vendi === v);
  if (!x) return '';
  if (kapurTe === null) return `Kap te ${x.emri}: ${x.cilesia}`;
  return kapurTe === v ? `Kapur te ${x.emri}` : `Kaloje te ${x.emri}: ${x.cilesia}`;
}
export const GABIM_ZHVENDOSJA = 'Vendi nuk u ndryshua. Provo përsëri.';

/** The pill's measures. Below the sentence it leaves room for the selection handles (they hang under the last line on Android and iPhone);
 *  above it, the phone's own menu (Kopjo…) usually sits, so below comes first. */
export const PILULA = { anesia: HAPESIRA.l, poshte: 28, siper: HAPESIRA.m, kufiri: HAPESIRA.s, shigjeta: 7, lartesiaFillestare: 72 } as const;
/** Room kept at the bottom of the reading area for the notice, so the pill never has to move when the notice arrives. */
export const NJOFTIMI_LARTESIA_FILLESTARE = 76;

export interface VendiIPilules {
  /** Distance from the top of the reading area. */
  top: number;
  /** `poshte`/`siper`: below or above the sentence, with the arrow; `fund`: at the bottom of the area, no arrow (the box is unknown, off screen, or too tall). */
  ana: 'poshte' | 'siper' | 'fund';
  /** The arrow's centre, from the pill's left edge; null without an arrow. */
  shigjetaX: number | null;
}
/** Where the pill goes in a reading area of `gjeresia` × `lartesia` points. It never leaves the area and never covers the bottom
 *  `rezervaPoshte` points (the notice). Pure, so it is tested without a phone. */
export function vendiIPilules(p: { kuti: KutiaEZgjedhjes | null | undefined; gjeresia: number; lartesia: number; lartesiaPilules: number; rezervaPoshte: number }): VendiIPilules {
  const h = Number.isFinite(p.lartesiaPilules) && p.lartesiaPilules > 0 ? p.lartesiaPilules : PILULA.lartesiaFillestare;
  const rez = Number.isFinite(p.rezervaPoshte) && p.rezervaPoshte > 0 ? p.rezervaPoshte : 0;
  const lart = Number.isFinite(p.lartesia) ? p.lartesia : 0;
  const maksTop = Math.max(PILULA.kufiri, lart - rez - h);
  const fund: VendiIPilules = { top: maksTop, ana: 'fund', shigjetaX: null };
  const k = p.kuti;
  if (!k || lart <= 0 || !(p.gjeresia > 0)) return fund;
  if (k.y + k.h <= 0 || k.y >= lart) return fund; // scrolled out of the area
  const gjeresiaPilules = Math.max(0, p.gjeresia - 2 * PILULA.anesia);
  const qendra = k.x + k.w / 2 - PILULA.anesia;
  const kufiShigjetes = RREZE.l + PILULA.shigjeta;
  const shigjetaX = gjeresiaPilules > 2 * kufiShigjetes ? kufizo(qendra, kufiShigjetes, gjeresiaPilules - kufiShigjetes) : gjeresiaPilules / 2;
  const poshte = k.y + k.h + PILULA.poshte;
  if (poshte <= maksTop) return { top: poshte, ana: 'poshte', shigjetaX };
  const siper = Math.min(k.y - PILULA.siper - h, maksTop); // a sentence low on the page, behind where the notice goes: the pill stays above that room
  if (siper >= PILULA.kufiri) return { top: siper, ana: 'siper', shigjetaX };
  return fund;
}

/** Until it has been measured. */
export const KESHILLA_LARTESIA_FILLESTARE = 110;
/** Where the advice about the four places goes while a sentence is selected (rule 119): the distance from the top of the reading area; at the
 *  bottom, else at the top. Null where it would cover the sentence, its handles or the pill: then the pill alone stays. */
export function vendiIKeshilles(p: { kuti: KutiaEZgjedhjes | null | undefined; lartesia: number; pilula: Pick<VendiIPilules, 'top'>; lartesiaPilules: number; lartesiaKeshilles: number }): number | null {
  const h = p.lartesiaKeshilles, k = p.kuti;
  const zene: [number, number][] = [[p.pilula.top, p.pilula.top + p.lartesiaPilules]];
  if (k) zene.push([k.y, k.y + k.h + PILULA.poshte]);
  const lire = (top: number) => top >= HAPESIRA.s && top + h <= p.lartesia - HAPESIRA.s && zene.every(([a, b]) => top + h + HAPESIRA.xs <= a || b + HAPESIRA.xs <= top);
  return [p.lartesia - HAPESIRA.s - h, HAPESIRA.s].find(lire) ?? null;
}

/** Colour of a place for the highlight and the edge of a card. */
export function ngjyraEVendit(v: Vendi): string {
  return NGJYRA_E_VENDIT[v] ?? NGJYRA.boje;
}

/** The highlights the page should show: one per idea that has a CFI (EPUB ideas), in the colour of its place. Anything else is left out. */
export function shenjatNgaIdete(idete: ReadonlyArray<Pick<Ide, 'id' | 'vendi' | 'cfi'>>): ShenjeEIdes[] {
  const jashte: ShenjeEIdes[] = [];
  for (const i of idete) {
    if (!i || typeof i.id !== 'string' || typeof i.cfi !== 'string' || i.cfi.length === 0) continue;
    jashte.push({ id: i.id, cfi: i.cfi, ngjyra: ngjyraEVendit(i.vendi) });
  }
  return jashte;
}

/** The same for a PDF. The page finds them by their words, on the sheet they were caught on. */
export function shenjatPdf(idete: ReadonlyArray<Pick<Ide, 'id' | 'vendi' | 'faqja' | 'teksti'>>): ShenjeEIdes[] {
  return idete.filter((i) => typeof i.faqja === 'number' && Number.isFinite(i.faqja) && i.faqja >= 1 && i.teksti !== '')
    .map((i) => ({ id: i.id, faqja: Math.floor(i.faqja as number), teksti: i.teksti, ngjyra: ngjyraEVendit(i.vendi) }));
}

/** What the "back" button closes first. One at a time: the note sheet, the sheet of one idea, the ideas or the contents sheet, the capture bar, the "Aa" panel. Null when none is open (the shell takes the step). */
export type PjesaQeMbyllet = 'shenimi' | 'veprimet' | 'idete' | 'permbajtja' | 'shiriti' | 'paneli';
export function cilaMbyllet(s: { shenimi: boolean; veprimet?: boolean; idete: boolean; permbajtja?: boolean; shiriti: boolean; paneli: boolean }): PjesaQeMbyllet | null {
  if (s.shenimi) return 'shenimi';
  if (s.veprimet) return 'veprimet';
  if (s.idete) return 'idete';
  if (s.permbajtja) return 'permbajtja';
  if (s.shiriti) return 'shiriti';
  if (s.paneli) return 'paneli';
  return null;
}

/** Where a tap on an idea goes, or the way back: the 'shko' message for a page (PDF) or CFI (EPUB), or null when there is no usable place.
 *  The way back to a first page also brings its share: a PDF of one tall page is left and found somewhere down it. */
export function mesazhiShko(i: Pick<Ide, 'faqja' | 'cfi'> & { perqind?: number }, si: LlojiIKercimit = 'shiko'): Extract<MesazhPerFaqen, { t: 'shko' }> | null {
  if (typeof i.faqja === 'number' && Number.isFinite(i.faqja) && i.faqja >= 1) return { t: 'shko', si, faqja: Math.floor(i.faqja), ...(si === 'kthim' && i.faqja < 2 && i.perqind !== undefined ? { perqind: i.perqind } : {}) };
  if (typeof i.cfi === 'string' && i.cfi.length > 0) return { t: 'shko', si, cfi: i.cfi };
  return null;
}

/** The place a book opens at when the screen was given `te` (from Thesari): a PDF page (and which caught sentence of it) or an EPUB CFI, no percent (so no calibration).
 *  A `te` that does not fit the book (a CFI for a PDF, a page for an EPUB, nothing usable) gives undefined: the caller then uses the saved place. */
export function vendiNgaTe(te: { faqja?: number; cfi?: string; ide?: string } | undefined, lloji: LlojiSkedarit): VendiIHapjes | undefined {
  if (!te || typeof te !== 'object') return undefined;
  if (lloji === 'pdf') return typeof te.faqja === 'number' && Number.isFinite(te.faqja) && te.faqja >= 1 ? { faqja: Math.floor(te.faqja), ide: te.ide || true } : undefined;
  return typeof te.cfi === 'string' && te.cfi.length > 0 ? { cfi: te.cfi } : undefined;
}

/** Where the page opens: `te` when it fits the book, else the saved place (with its percent for the EPUB calibration, lesson 31). */
export function vendiIHapjes(te: { faqja?: number; cfi?: string; ide?: string } | undefined, p: Pozicioni | null, lloji: LlojiSkedarit): VendiIHapjes | undefined {
  return vendiNgaTe(te, lloji) ?? ngaPozicioni(p, lloji);
}

/** Taps on the "U kap" notice are ignored this long after it appears: it shows where the place buttons were. */
export const VONESA_E_NJOFTIMIT_MS = 450;

/** The place of a position without its percent: the key a jump is compared with (the exact EPUB percent arrives later and is not a move). */
export function vendiIKercimit(p: Pick<Pozicioni, 'faqja' | 'cfi'>): string {
  return `${p.faqja ?? ''}|${p.cfi ?? ''}`;
}

// ---- reading session (phase 3, rule 25): only active time counts

/** After this long without a page move or a capture, time stops counting until the next activity. */
export const SEANCA_IDLE_MS = 300_000;
/** While someone reads, the session is stored at most this often: an app that dies loses a minute, not the whole evening. */
export const RUAJTJA_E_SEANCES_MS = 60_000;
/** From this many active seconds on, "Mbaro" shows the closing card instead of closing at once. */
export const SEANCA_KARTA_MIN_SEKONDA = 60;

/** Immutable accumulator. `total`: counted ms up to `t`. `aktiv`: time of the last activity. `ne_plan`: the app is in the foreground. */
export interface Akumulatori { total: number; t: number; aktiv: number; nePlan: boolean }

/** Counts the time from `s.t` to `tani`, but never beyond `aktiv + IDLE`, and only while in the foreground. */
function avanco(s: Akumulatori, tani: number): Akumulatori {
  if (!(tani > s.t)) return s; // a clock that stands still or goes back adds nothing
  const shtuar = s.nePlan ? Math.max(0, Math.min(tani, s.aktiv + SEANCA_IDLE_MS) - s.t) : 0;
  return { ...s, total: s.total + shtuar, t: tani };
}
/** The book has just opened (counts as activity). `nePlan` false when the app is not in the foreground at that moment. */
export function nisSeancen(tani: number, nePlan = true): Akumulatori { return { total: 0, t: tani, aktiv: tani, nePlan }; }
/** A page move, a capture: the idle clock restarts. Activity while in the background is ignored for counting. */
export function aktivitet(s: Akumulatori, tani: number): Akumulatori {
  const a = avanco(s, tani);
  return a.nePlan ? { ...a, aktiv: Math.max(a.aktiv, tani) } : a; // a report that arrives in the background is not the reader's doing
}
/** The app left the foreground: nothing counts until `plan`. */
export function sfond(s: Akumulatori, tani: number): Akumulatori { return { ...avanco(s, tani), nePlan: false }; }
/** The app is back in the foreground. Coming back is not activity by itself: if the idle limit has passed, it still waits for a move. */
export function plan(s: Akumulatori, tani: number): Akumulatori {
  const a = avanco(s, tani);
  return { ...a, nePlan: true };
}
/** Whole active seconds so far. */
export function sekondatAktive(s: Akumulatori, tani: number): number { return Math.floor(avanco(s, tani).total / 1000); }

/** UUID v4 (crypto.randomUUID when present). The store replaces a session by id, so one id per opening. */
export function krijoIdSeance(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string; getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/**
 * Where the session started and ended. Choice (kept simple): `nga` is the saved place the book opened at (else the first reported place);
 * `deri` is the last REAL reading position. A jump to an idea (rule 21) is not reading, so it never sets `deri`; a reader who only jumped
 * ends where the saved place was (`deri` falls back to `nga`).
 */
export interface UdhetimiISeances { nga: number | null; deri: number | null; ngaFaqja: number | null; deriFaqja: number | null }
export const UDHETIMI_BOSH: UdhetimiISeances = { nga: null, deri: null, ngaFaqja: null, deriFaqja: null };
/** `ruajtur`: the saved place at opening (null for a book never read). `lexim`: true when this report is a real reading position, false for a jump landing. */
export function udhetimiPasPozicionit(u: UdhetimiISeances, m: { perqind: number; faqja: number | null }, ruajtur: { perqind: number; faqja: number | null } | null, lexim: boolean): UdhetimiISeances {
  const r = { ...u };
  if (r.nga === null) { const burimi = ruajtur ?? m; r.nga = kufizo01(burimi.perqind); r.ngaFaqja = burimi.faqja; }
  if (lexim) { r.deri = kufizo01(m.perqind); r.deriFaqja = m.faqja; }
  return r;
}

export interface SeancaPerRuajtje { id: string; liberId: string; filloi: string; mbaroi: string; sekonda: number; ngaPerqind: number; deriPerqind: number; ide: number }
export function ndertoSeancen(p: { id: string; liberId: string; filloi: number; mbaroi: number; sekonda: number; udhetimi: UdhetimiISeances; ide: number }): SeancaPerRuajtje {
  const nga = kufizo01(p.udhetimi.nga ?? 0);
  return {
    id: p.id, liberId: p.liberId, filloi: new Date(p.filloi).toISOString(), mbaroi: new Date(p.mbaroi).toISOString(),
    sekonda: Math.max(0, Math.floor(p.sekonda)), ngaPerqind: nga, deriPerqind: kufizo01(p.udhetimi.deri ?? nga), ide: Math.max(0, Math.floor(p.ide)),
  };
}

/** Texts of the closing card. "18 min" (never under a minute here), "nga 34% në 41%" (PDF with known pages: "nga f. 12 në f. 20", by the
 *  numbers printed in the book when it has them; the place alone when it did not move), "2 ide" or null. */
export function tekstetESeances(p: { sekonda: number; lloji: LlojiSkedarit | null; udhetimi: UdhetimiISeances; ide: number; etiketat?: Etiketat }): { koha: string; rruga: string; ide: string | null } {
  const u = p.udhetimi;
  const nga = u.nga ?? 0, deri = u.deri ?? nga;
  const meFaqe = p.lloji === 'pdf' && u.ngaFaqja !== null && (u.deriFaqja ?? u.ngaFaqja) !== null;
  // one tall page read further down: its number says nothing, the percent does
  const njeFaqe = meFaqe && u.ngaFaqja === (u.deriFaqja ?? u.ngaFaqja) && nePerqind(nga) !== nePerqind(deri);
  const [prej, tek] = meFaqe && !njeFaqe
    ? [u.ngaFaqja, u.deriFaqja ?? u.ngaFaqja].map((x) => `f. ${numriIFaqes(p.etiketat ?? null, x as number)}`)
    : [`${nePerqind(nga)}%`, `${nePerqind(deri)}%`];
  const rruga = prej === tek ? tek : `nga ${prej} në ${tek}`;
  return { koha: p.sekonda < 60 ? 'nën 1 min' : `${Math.floor(p.sekonda / 60)} min`, rruga, ide: p.ide > 0 ? `${p.ide} ide` : null };
}

/** Phase 8: whether a caught sentence vibrates. `null` = the preference was not read (yet) or failed: counts as on. */
export function duhetDridhur(dridhjet: boolean | null): boolean {
  return dridhjet !== false;
}
