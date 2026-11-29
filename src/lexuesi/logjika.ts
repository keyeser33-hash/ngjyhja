// Pure logic of the reader: no React, no native modules. Unit-testable.
import type { Pozicioni } from '../kontrata/modeli';
import type { TemaLeximit } from '../kontrata/depo';
import { NGJYRA } from '../kontrata/tema';

export type LlojiSkedarit = 'pdf' | 'epub';

/** Page -> app. */
export type MesazhNgaFaqja =
  | { t: 'faqja_gati' }
  | { t: 'gati'; lloji: LlojiSkedarit; faqeGjithsej: number | null }
  | { t: 'pozicioni'; lloji: LlojiSkedarit; faqja: number | null; cfi: string | null; perqind: number; faqeGjithsej: number | null; fillestar?: true }
  | { t: 'zgjedhja'; teksti: string; faqja: number | null; cfi: string | null }
  | { t: 'gabim'; mesazhi: string }
  /** A late, non-fatal problem inside the open book: the screen only logs it. */
  | { t: 'shenim'; mesazhi: string }
  /** The page is still working on the book (parsing): the screen restarts its open timer. */
  | { t: 'ecuria' };

/** App -> page. */
export type MesazhPerFaqen =
  | { t: 'pjese'; i: number; d: string }
  | { t: 'hap'; lloji: LlojiSkedarit; nga?: { faqja?: number; cfi?: string } }
  | { t: 'faqja'; drejt: 'para' | 'mbrapa' }
  | { t: 'shko'; faqja?: number; cfi?: string }
  | { t: 'pamja'; tema: TemaLeximit; ngjyrat: NgjyratTemes; shkronjat: number; zmadhimi: number; paAnimacion: boolean };

export const MADHESIA_PJESES = 256 * 1024; // base64 characters per bridge message
export const GJATESIA_MAKS_ZGJEDHJES = 1000;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const numriOseNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const tekstiOseNull = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null);

/** Collapse whitespace, trim, cap the length. */
export function pastroZgjedhjen(teksti: string): string {
  const t = teksti.replace(/\s+/g, ' ').trim();
  return t.length > GJATESIA_MAKS_ZGJEDHJES ? t.slice(0, GJATESIA_MAKS_ZGJEDHJES) : t;
}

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
    case 'gati': return lloji ? { t: 'gati', lloji, faqeGjithsej: numriOseNull(m.faqeGjithsej) } : null;
    case 'pozicioni': {
      const perqind = numriOseNull(m.perqind);
      if (!lloji || perqind === null) return null;
      return { t: 'pozicioni', lloji, faqja: numriOseNull(m.faqja), cfi: tekstiOseNull(m.cfi), perqind: kufizo(perqind, 0, 1), faqeGjithsej: numriOseNull(m.faqeGjithsej), ...(m.fillestar === true ? { fillestar: true as const } : {}) };
    }
    case 'zgjedhja': {
      if (typeof m.teksti !== 'string') return null;
      const teksti = pastroZgjedhjen(m.teksti);
      return teksti ? { t: 'zgjedhja', teksti, faqja: numriOseNull(m.faqja), cfi: tekstiOseNull(m.cfi) } : null;
    }
    case 'gabim': return { t: 'gabim', mesazhi: typeof m.mesazhi === 'string' ? m.mesazhi : 'Gabim i panjohur' };
    case 'shenim': return { t: 'shenim', mesazhi: typeof m.mesazhi === 'string' ? m.mesazhi : 'Shënim i panjohur' };
    case 'ecuria': return { t: 'ecuria' };
    default: return null;
  }
}

export function kufizo(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Split base64 into bridge-sized messages, ending with the 'hap' command. */
export function mesazhetPerHapje(base64: string, lloji: LlojiSkedarit, nga?: { faqja?: number; cfi?: string }, madhesia = MADHESIA_PJESES): MesazhPerFaqen[] {
  return Array.from(gjeneroMesazhet(base64, lloji, nga, madhesia));
}

/** Same messages, produced one at a time so a big book is never sliced into a full second copy at once. */
export function* gjeneroMesazhet(base64: string, lloji: LlojiSkedarit, nga?: { faqja?: number; cfi?: string }, madhesia = MADHESIA_PJESES): Generator<MesazhPerFaqen> {
  if (!(madhesia > 0)) madhesia = MADHESIA_PJESES; // a zero or negative size would never advance
  for (let i = 0, k = 0; i < base64.length; i += madhesia, k++) yield { t: 'pjese', i: k, d: base64.slice(i, i + madhesia) };
  yield { t: 'hap', lloji, nga };
}

/** Tell PDF from EPUB by the first bytes (base64 of "%PDF" starts "JVBER"; a zip, so EPUB, starts "UEs"). */
export function llojiNgaBase64(base64: string): LlojiSkedarit | null {
  if (base64.startsWith('JVBER')) return 'pdf';
  if (base64.startsWith('UEsD')) return 'epub';
  return null;
}

/** Fraction 0..1 of a PDF page (first page = 0, last = 1). */
export function perqindjaPdf(faqja: number, faqeGjithsej: number): number {
  if (faqeGjithsej <= 1) return 1;
  return kufizo((faqja - 1) / (faqeGjithsej - 1), 0, 1);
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
  return `${Math.round(m.perqind * 100)}%`;
}

export const MADHESIA_MAKS_BAJTE = 40 * 1024 * 1024; // largest book we open
export const GABIM_SHUME_I_MADH = 'Ky libër është shumë i madh për tani (kufiri është 40 MB).';
export const GABIM_JO_LIBER = 'Ky skedar nuk është PDF ose EPUB.';
export const GABIM_FJALEKALIM = 'Ky PDF është i mbrojtur me fjalëkalim dhe nuk mund të hapet këtu.';
export const GABIM_I_DEMTUAR = 'Ky skedar duket i dëmtuar dhe nuk u hap.';
export const GABIM_LEXUESI_MBYLLUR = 'Lexuesi u mbyll nga telefoni, ndoshta libri është shumë i madh. Provo përsëri.';
export const GABIM_FAQJA = 'Lexuesi nuk u përgatit. Provo përsëri.';
export const GABIM_AFATI = 'Libri po vonon shumë për t\u2019u hapur. Provo përsëri.';
export const GABIM_PERGJITHSHEM = 'Libri nuk u hap. Provo përsëri ose zgjidh një skedar tjetër.';
const GABIMET_SHQIP = new Set([GABIM_SHUME_I_MADH, GABIM_JO_LIBER, GABIM_FJALEKALIM, GABIM_I_DEMTUAR, GABIM_LEXUESI_MBYLLUR, GABIM_FAQJA, GABIM_AFATI, GABIM_PERGJITHSHEM]);

/** Size cap. `madhesiaBajte` is the picker's size (null/undefined when unknown); `gjatesiaB64` is the base64 length after reading (null before reading). Returns the Albanian message when over the cap, else null. */
export function kontrolloMadhesine(madhesiaBajte: number | null | undefined, gjatesiaB64: number | null = null): string | null {
  if (typeof madhesiaBajte === 'number' && Number.isFinite(madhesiaBajte) && madhesiaBajte >= 0) {
    return madhesiaBajte > MADHESIA_MAKS_BAJTE ? GABIM_SHUME_I_MADH : null;
  }
  if (gjatesiaB64 !== null && Math.floor(gjatesiaB64 * 3 / 4) > MADHESIA_MAKS_BAJTE) return GABIM_SHUME_I_MADH;
  return null;
}

/** The raw detail of a failure (for console.warn only, never shown to the user). */
export function detajiGabimit(e: unknown): string {
  return e instanceof Error ? e.message : e === undefined || e === null ? '' : String(e);
}

/** One plain Albanian sentence for the user. Known cases get their own text; anything else gets the general sentence. */
export function mesazhiGabimit(e: unknown): string {
  const t = detajiGabimit(e);
  if (GABIMET_SHQIP.has(t)) return t;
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

export const SHKRONJA_MIN = 80;
export const SHKRONJA_MAKS = 160;
export const SHKRONJA_HAPI = 10;
/** PDF: 100 is fit-to-width (the base); every step above adds a quarter of the page width. Below 100 a PDF page is not readable, so it stops at 100. */
export const PDF_SHKRONJA_MIN = 100;
export const PDF_ZMADHIM_HAPI = 0.25;

/** Whatever was stored, as a valid font size: finite, a multiple of 10, within 80..160. Anything else gives 100. */
export function rregulloShkronjat(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 100;
  return kufizo(Math.round(v / SHKRONJA_HAPI) * SHKRONJA_HAPI, SHKRONJA_MIN, SHKRONJA_MAKS);
}

/** One step smaller (-1) or larger (+1), clamped. For a PDF the floor is 100 (fit-to-width). */
export function hapShkronjat(v: number, drejtimi: 1 | -1, lloji: LlojiSkedarit): number {
  const min = lloji === 'pdf' ? PDF_SHKRONJA_MIN : SHKRONJA_MIN;
  return kufizo(rregulloShkronjat(v) + drejtimi * SHKRONJA_HAPI, min, SHKRONJA_MAKS);
}

/** PDF zoom factor, 1 = page fits the width: 100 gives 1, 110 gives 1.25 ... 160 gives 2.5. */
export function zmadhimiPdf(shkronjat: number): number {
  const v = Math.max(rregulloShkronjat(shkronjat), PDF_SHKRONJA_MIN);
  return 1 + ((v - PDF_SHKRONJA_MIN) / SHKRONJA_HAPI) * PDF_ZMADHIM_HAPI;
}

/** The size as shown in the panel: "120%" for an EPUB font, "150%" for a PDF zoom. */
export function tekstiMadhesise(lloji: LlojiSkedarit, shkronjat: number): string {
  return `${lloji === 'pdf' ? Math.round(zmadhimiPdf(shkronjat) * 100) : rregulloShkronjat(shkronjat)}%`;
}

/** The place in the top bar: "42 / 110" for a PDF, "38%" for an EPUB. */
export function vendiNeShirit(m: Extract<MesazhNgaFaqja, { t: 'pozicioni' }> | null): string {
  if (!m) return '';
  if (m.lloji === 'pdf' && m.faqja !== null && m.faqeGjithsej !== null && m.faqeGjithsej > 0) return `${m.faqja} / ${m.faqeGjithsej}`;
  return `${Math.round(kufizo(m.perqind, 0, 1) * 100)}%`;
}

/** The place in the top bar as the screen shows it. A PDF shows nothing until its page count is known (never a percent), then "1 / 1"; an EPUB shows its percent. */
export function vendiPerShirit(m: Extract<MesazhNgaFaqja, { t: 'pozicioni' }> | null): string {
  if (!m) return '';
  if (m.lloji === 'pdf') return m.faqja !== null && m.faqeGjithsej !== null && m.faqeGjithsej > 0 ? `${m.faqja} / ${m.faqeGjithsej}` : '';
  return vendiNeShirit(m);
}

/** Where to open: the PDF page or the EPUB CFI of a saved position; undefined (start of the book) when nothing usable is saved. */
export function ngaPozicioni(p: Pozicioni | null, lloji: LlojiSkedarit): { faqja?: number; cfi?: string } | undefined {
  if (!p) return undefined;
  if (lloji === 'pdf') return typeof p.faqja === 'number' && Number.isFinite(p.faqja) && p.faqja >= 1 ? { faqja: Math.floor(p.faqja) } : undefined;
  return typeof p.cfi === 'string' && p.cfi.length > 0 ? { cfi: p.cfi } : undefined;
}

/** A short key of a position: the same key means "nothing new to save". The percentage is rounded to 1% so the exact value that arrives after the EPUB location map is built is still saved. */
export function celesiPozicionit(p: Pozicioni): string {
  return `${p.faqja ?? ''}|${p.cfi ?? ''}|${Math.round(kufizo(p.perqind, 0, 1) * 100)}`;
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
export const GABIM_DEPOJA = 'Libri nuk u mor nga rafti. Provo përsëri.';

/** The look message for the page: theme colours, EPUB font size, PDF zoom factor, reduced motion. */
export function krijoPamjen(c: { tema: TemaLeximit; madhesiaShkronjave: number }, paAnimacion: boolean): Extract<MesazhPerFaqen, { t: 'pamja' }> {
  const shkronjat = rregulloShkronjat(c.madhesiaShkronjave);
  return { t: 'pamja', tema: c.tema, ngjyrat: ngjyratETemes(c.tema), shkronjat, zmadhimi: zmadhimiPdf(shkronjat), paAnimacion };
}

/** The position shown before the page reports its own: built from what was saved. */
export function pozicioniFillestar(p: Pozicioni | null, lloji: LlojiSkedarit, faqeGjithsej: number | null): Extract<MesazhNgaFaqja, { t: 'pozicioni' }> | null {
  if (!p) return null;
  return { t: 'pozicioni', lloji, faqja: lloji === 'pdf' ? p.faqja : null, cfi: lloji === 'epub' ? p.cfi : null, perqind: kufizo(p.perqind, 0, 1), faqeGjithsej: lloji === 'pdf' ? faqeGjithsej : null };
}
