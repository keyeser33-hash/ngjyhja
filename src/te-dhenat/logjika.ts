// Pure storage logic: no device, no database, no file system. Everything here can be tested in Node.
import {
  CILESIMET_BAZE,
  KUFIJTE_E_SHKRONJAVE,
  KUFIJTE_E_ZMADHIMIT,
  MADHESIA_MAKS_LIBRIT,
  GabimDepoje,
  GJATESIA_MAKS_IDES,
  GJATESIA_MAKS_SHENIMIT,
  GJATESIA_MAKS_AUTORIT, GJATESIA_MAKS_TITULLIT,
  type PrejardhjaELibrit,
  GJATESIA_MAKS_VEPRIMIT,
  type PlanNeRruge,
  type CilesimetLeximit,
  type EmriILibrit,
  type IdeNeThesar,
  type IdePerRikujtim,
  type RikujtimetESotme,
  QELLIMET_DITORE,
  QELLIMI_BAZE,
  SEANCA_MIN_SEKONDA,
  type LiberNeRaft,
  type TemaLeximit,
} from '../kontrata/depo';
import { HAPAT_E_RIKUJTIMIT, type Id, type Ide, type Kur, type Liber, type LlojiLibrit, type Plan, type Pozicioni, type Rikujtim, type Seanca } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import { eshteNendarje, fushaMeKod, type KodiFushes, type Vazo, type VazoERe, type VazoNeFushe } from '../kontrata/plani';
import { GABIM_SHUME_I_MADH, ditaVendore, kufizo01, nePerqind, rikujtimiFillestar } from '../kontrata/ndihmese';
import { DAMARET_MAKS, type FiguraEPare, type GjurmetELeximit } from '../kontrata/figura';
import { PREFERENCAT_BAZE, VERSIONI_I_APLIKACIONIT, oraEVlefshme, type Preferencat } from '../kontrata/aplikacioni';
import { LLOJI_I_KOPJES, VERSIONI_I_KOPJES, type KopjaRezerve, type LiberIHequr, type LiberNeKopje, type PermbledhjaERikthimit, type PlanNeKopje, type TitulliIHequr } from '../kontrata/kopja';
import { pamjaEVlefshme } from '../kontrata/pamjaEZgjedhur';
import { porcioniIVlefshem } from '../kontrata/porcioni';
import { GABIME_MAKS, VENDI_PER_NJE_SHKRIM, eshtePaVend, mesazhiPaVend, pastroMesazhin, rrugaEGabimit, type GabimIShenuar, type RegjistriIGabimeve } from '../kontrata/gabimet';

export const TITULLI_BOSH = 'Libër pa titull';
export const TEMAT: readonly TemaLeximit[] = ['krem', 'erret', 'sepia'];

/** Row shapes as stored (snake_case columns). The web store keeps the same shapes. */
export interface RreshtiLiber {
  id: string; titulli: string; autori: string | null; lloji: string; skedari: string | null;
  faqe_gjithsej: number | null; shtuar: string; mbaruar: string | null;
  /** Phase 5: the free book's key; null or missing for a picked file (rows from before version 5 have no such field). */
  burimi?: string | null;
}
export interface RreshtiPozicion {
  liber_id: string; faqja: number | null; cfi: string | null; perqind: number; ndryshuar: string;
}

/** The name of a file without its folder and its extension. */
function emriPaPrapashtese(emri: string): string {
  let t = String(emri ?? '');
  t = t.slice(Math.max(t.lastIndexOf('/'), t.lastIndexOf('\\')) + 1);
  const pika = t.lastIndexOf('.');
  const prapashtesa = t.slice(pika + 1);
  if ((pika > 0 && /^[A-Za-z0-9]{1,5}$/.test(prapashtesa)) || (pika === 0 && /^(pdf|epub)$/i.test(prapashtesa))) t = t.slice(0, pika);
  return t.trim();
}
const meHapesira = (t: string, vizat: boolean): string => {
  const r = t.replace(vizat ? /[_-]+/g : /_+/g, ' ').replace(/\s+/g, ' ').trim();
  return /[^\s-]/.test(r) ? r : TITULLI_BOSH;
};
/** File name -> title: no folder, no extension, `_` runs become one space, trimmed. A `-` becomes a space only in a name without any space of its
 *  own, where it stands for one ("marcus-aurelius-meditations"); in "Vetë-shërimi 1912-1939" it belongs to the words. Empty -> 'Libër pa titull'. */
export function pastroTitullin(emri: string): string {
  const t = emriPaPrapashtese(emri);
  return meHapesira(t, !/\s/.test(t));
}
/** The title a file gives, and the one it gave before 1.21.0, when every `-` became a space: books on the shelf may still carry that one. */
function titujtESkedarit(emri: string): string[] { return [...new Set([pastroTitullin(emri), meHapesira(emriPaPrapashtese(emri), true)])]; }

/** A title no other book on the shelf has: the same file added twice, or a PDF and an EPUB with one name, become "Emri" and "Emri (2)".
 *  Compared without case and surrounding spaces. */
export function titullUnik(titulli: string, ekzistuesit: readonly string[]): string {
  const zene = new Set(ekzistuesit.map((t) => String(t ?? '').trim().toLowerCase()));
  if (!zene.has(titulli.trim().toLowerCase())) return titulli;
  for (let n = 2; ; n++) {
    const prove = `${titulli} (${n})`;
    if (!zene.has(prove.toLowerCase())) return prove;
  }
}

/** Decodes the first `n` bytes of a base64 string without decoding the rest. */
export function bajtatENjeBase64(b64: string, n: number): number[] {
  const alfabeti = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const dalje: number[] = [];
  let bufer = 0;
  let bite = 0;
  for (let i = 0; i < b64.length && dalje.length < n; i++) {
    const ch = b64[i];
    if (ch === '=') break;
    const v = alfabeti.indexOf(ch);
    if (v < 0) continue; // whitespace or a data-URL-ish stray character
    bufer = (bufer << 6) | v;
    bite += 6;
    if (bite >= 8) {
      bite -= 8;
      dalje.push((bufer >> bite) & 0xff);
      bufer &= (1 << bite) - 1;
    }
  }
  return dalje;
}

/** Real size in bytes of a base64 string (whitespace ignored). */
export function madhesiaBase64(b64: string): number {
  let gjatesia = 0;
  for (let i = 0; i < b64.length; i++) { const k = b64.charCodeAt(i); if (k > 32 && k !== 61) gjatesia++; }
  return Math.floor((gjatesia * 3) / 4);
}

/** Throws the "too big" error when a size is over the limit; null/undefined sizes pass (the real size is checked later). */
export function kontrolloMadhesine(madhesia: number | null | undefined): void {
  if (typeof madhesia === 'number' && Number.isFinite(madhesia) && madhesia > MADHESIA_MAKS_LIBRIT) {
    throw new GabimDepoje(GABIM_SHUME_I_MADH, `madhesia=${madhesia}`);
  }
}

/** UUID v4: crypto.randomUUID when present, else getRandomValues, else Math.random. */
export function krijoId(): Id {
  const c = (globalThis as { crypto?: { randomUUID?: () => string; getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function tani(): Kur { return new Date().toISOString(); }

export function librinERi(id: Id, emri: string, lloji: 'pdf' | 'epub', skedari: string, shtuar: Kur = tani()): Liber {
  return { id, titulli: pastroTitullin(emri), autori: null, lloji, skedari, faqeGjithsej: null, shtuar, mbaruar: null, burimi: null };
}

function llojiNgaRreshti(v: string): LlojiLibrit { return v === 'pdf' || v === 'epub' || v === 'leter' ? v : 'pdf'; }

/** Phase 5. A new book from a download: the title and author come from `p` when they say something, else the file-name rule applies.
 *  Title: whitespace collapsed (Gutenberg titles carry line breaks), trimmed, cut to GJATESIA_MAKS_TITULLIT. Author: trimmed, empty -> null. */
export function librinERiMePrejardhje(id: Id, emri: string, lloji: 'pdf' | 'epub', skedari: string, p: PrejardhjaELibrit, shtuar: Kur = tani()): Liber {
  const liber = librinERi(id, emri, lloji, skedari, shtuar);
  const titulli = String(p.titulli ?? '').replace(/\s+/g, ' ').trim().slice(0, GJATESIA_MAKS_TITULLIT).trim();
  if (titulli !== '') liber.titulli = titulli;
  const autori = typeof p.autori === 'string' ? p.autori.trim() : '';
  liber.autori = autori === '' ? null : autori;
  liber.burimi = p.burimi;
  return liber;
}

export const GABIM_TITULLI_BOSH = 'Shkruaj titullin e librit.';
/** 1.9.0. The reader's own name for a book: one line each, cut at a whole letter; an empty title is refused, an empty author is none. */
export function pastroEmrin(e: EmriILibrit): EmriILibrit {
  const rresht = (v: unknown, n: number) => pritNe(typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '', n).trim();
  const titulli = rresht(e.titulli, GJATESIA_MAKS_TITULLIT);
  if (titulli === '') throw new GabimDepoje(GABIM_TITULLI_BOSH, 'titulli bosh');
  return { titulli, autori: rresht(e.autori, GJATESIA_MAKS_AUTORIT) || null };
}
/** 1.9.0. A picked file named by what the EPUB says inside itself; what it does not say stays as the file's name gave it. */
export function meEmrinEVet(l: Liber, t: { titulli: string | null; autori: string | null } | null): Liber {
  return { ...l, titulli: t?.titulli ?? l.titulli, autori: t?.autori ?? l.autori };
}
/** 1.9.0. The books that plotesoTitujt looks into: an EPUB the reader picked, with its file, and with no author yet. */
export function priteTitullin(r: RreshtiLiber): boolean {
  return r.lloji === 'epub' && !!r.skedari && (r.burimi ?? null) === null && (r.autori ?? null) === null;
}
export interface EmriIRi { id: Id; para: string; titulli: string; autori: string | null; }
/** What a book says inside itself, and the title it had on the shelf when that was read. */
export interface EmriILexuar { para: string; titulli: string | null; autori: string | null; }
/** What changes on the shelf. `libra` is the whole shelf as it is now: a book named by hand meanwhile stays so, and no two titles come out the same. */
export function emratERinj(libra: readonly RreshtiLiber[], lexuar: ReadonlyMap<Id, EmriILexuar>): EmriIRi[] {
  const titujt = new Map(libra.map((l) => [l.id, l.titulli]));
  const dalje: EmriIRi[] = [];
  for (const l of libra) {
    const t = lexuar.get(l.id);
    if (!t || t.para !== l.titulli || !priteTitullin(l)) continue;
    const tjeret = [...titujt].filter(([id]) => id !== l.id).map(([, x]) => x);
    const titulli = t.titulli === null ? l.titulli : titullUnik(t.titulli, tjeret);
    if (titulli === l.titulli && t.autori === null) continue;
    titujt.set(l.id, titulli);
    dalje.push({ id: l.id, para: l.titulli, titulli, autori: t.autori });
  }
  return dalje;
}
/** The " (2)" that titullUnik puts after a title. Only on titles from the shelf: in a file's own name it may be the number of the volume. */
const NUMRI_I_DYTE = / \((?:[2-9]|[1-9]\d)\)$/;
/** 1.9.0. Is `titulli` letter for letter the name of this file, with or without the "(2)" of the shelf? A book that gets its file back then takes
 *  the name it carries inside; any other title was given by the reader or by the book itself, and stays. */
export function eshteEmriISkedarit(titulli: string, emriISkedarit: string): boolean {
  return titujtESkedarit(emriISkedarit).some((emri) => titulli === emri || titulli.replace(NUMRI_I_DYTE, '') === emri);
}
/** Books from before this day were added by an older version, which never looked inside: their title is the name of the file, and "no author" means
 *  "nobody looked". From 1.9.0 on it means that the book itself does not say. */
const LEXOHET_BRENDA_NGA: Kur = '2026-12-24T00:00:00.000Z';
const siEmer = (t: string | null | undefined) => String(t ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
/** 1.9.0. A file from another app may be the one a book on the shelf has been waiting for since a restore ("Pa skedar"): the book that is called
 *  what this file would be called if it were added now, title and author both. Only when exactly one fits, so of two volumes with one name
 *  neither is guessed, and only for an EPUB: a PDF says too little about itself, and the wrong pages under someone's sentences are worse than a
 *  second book. A book that an older version added is known by the name of its file. */
export function libriQePretSkedarin(libra: readonly RreshtiLiber[], lloji: 'pdf' | 'epub', emriISkedarit: string, t: { titulli: string | null; autori: string | null } | null): RreshtiLiber | null {
  if (lloji !== 'epub') return null;
  const titujt = (t?.titulli ? [t.titulli] : titujtESkedarit(emriISkedarit)).map(siEmer).filter((x) => x !== siEmer(TITULLI_BOSH)), autori = siEmer(t?.autori);
  const paSkedar = libra.filter((r) => !r.skedari && r.lloji === 'epub' && (r.burimi ?? null) === null);
  let qePresin = paSkedar.filter((r) => siEmer(r.autori) === autori
    && (titujt.includes(siEmer(r.titulli)) || titujt.includes(siEmer(r.titulli).replace(NUMRI_I_DYTE, ''))));
  if (qePresin.length === 0 && pastroTitullin(emriISkedarit) !== TITULLI_BOSH) {
    qePresin = paSkedar.filter((r) => (r.autori ?? null) === null && r.shtuar < LEXOHET_BRENDA_NGA && eshteEmriISkedarit(r.titulli, emriISkedarit));
  }
  return qePresin.length === 1 ? qePresin[0] : null;
}

export function rreshtNeLiber(r: RreshtiLiber): Liber {
  return {
    id: r.id, titulli: r.titulli, autori: r.autori ?? null, lloji: llojiNgaRreshti(r.lloji), skedari: r.skedari ?? null,
    faqeGjithsej: r.faqe_gjithsej ?? null, shtuar: r.shtuar, mbaruar: r.mbaruar ?? null, burimi: r.burimi ?? null,
  };
}
export function liberNeRresht(l: Liber): RreshtiLiber {
  return {
    id: l.id, titulli: l.titulli, autori: l.autori, lloji: l.lloji, skedari: l.skedari,
    faqe_gjithsej: l.faqeGjithsej, shtuar: l.shtuar, mbaruar: l.mbaruar, burimi: l.burimi ?? null,
  };
}
export function rreshtNePozicion(r: RreshtiPozicion): Pozicioni {
  return { liberId: r.liber_id, faqja: r.faqja ?? null, cfi: r.cfi ?? null, perqind: kufizo01(r.perqind), ndryshuar: r.ndryshuar };
}
/** Clamps the percent on the way in, so the store never holds a value outside 0..1. */
export function pozicionNeRresht(p: Pozicioni): RreshtiPozicion {
  return { liber_id: p.liberId, faqja: p.faqja ?? null, cfi: p.cfi ?? null, perqind: kufizo01(p.perqind), ndryshuar: p.ndryshuar };
}

const DITE_MS = 86_400_000;
/** The book touched last first: by the later of "last read" and "added", so a new book stands beside today's. A time more than a day ahead of
 *  `tani` was written by a wrong clock and does not count (rule 115 for the figure); up to a day is believed, for a clock that is minutes off.
 *  Ties by the day it was added, then by id. Does not mutate. */
export function renditLibrat(lista: readonly LiberNeRaft[], tani: number = Date.now()): LiberNeRaft[] {
  const kufiri = new Date(tani + DITE_MS).toISOString();
  const eFundit = (x: LiberNeRaft): Kur => [x.pozicioni?.ndryshuar ?? '', x.liber.shtuar].reduce((m, k) => (k > m && k <= kufiri ? k : m), '');
  return [...lista].sort((a, b) => {
    const ka = eFundit(a), kb = eFundit(b);
    if (ka !== kb) return ka < kb ? 1 : -1;
    if (a.liber.shtuar !== b.liber.shtuar) return a.liber.shtuar < b.liber.shtuar ? 1 : -1;
    return a.liber.id < b.liber.id ? -1 : a.liber.id > b.liber.id ? 1 : 0;
  });
}

/** Rounds to the nearest step counted from `min`, then clamps to the bounds. Not a finite number -> `baza`. */
function kufizoHapin(v: unknown, k: { min: number; max: number; hap: number }, baza: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return baza;
  const i = Math.round((v - k.min) / k.hap);
  return Math.min(k.max, Math.max(k.min, k.min + i * k.hap));
}

/** Clamps stored or incoming settings to the contract's bounds. A missing field (older stored settings) takes its default. */
export function kufizoCilesimet(c: Partial<CilesimetLeximit> | null | undefined): CilesimetLeximit {
  const tema = c && TEMAT.includes(c.tema as TemaLeximit) ? (c.tema as TemaLeximit) : CILESIMET_BAZE.tema;
  const zmadhimiPdf = kufizoHapin(c?.zmadhimiPdf, KUFIJTE_E_ZMADHIMIT, CILESIMET_BAZE.zmadhimiPdf);
  // Letters never chosen are not stored as a size: what the phone asked for that day must not stay for good.
  const anet = c?.pritAnet === true ? { pritAnet: true as const } : {};
  if (c?.paZgjedhur === true) return { tema, madhesiaShkronjave: CILESIMET_BAZE.madhesiaShkronjave, zmadhimiPdf, ...anet, paZgjedhur: true };
  return { tema, madhesiaShkronjave: kufizoHapin(c?.madhesiaShkronjave, KUFIJTE_E_SHKRONJAVE, CILESIMET_BAZE.madhesiaShkronjave), zmadhimiPdf, ...anet };
}

/** Reads the stored settings text; anything missing or damaged gives the defaults. */
export function pareCilesimet(tekst: string | null | undefined): CilesimetLeximit {
  if (!tekst) return { ...CILESIMET_BAZE, paZgjedhur: true };
  try { return kufizoCilesimet(JSON.parse(tekst) as Partial<CilesimetLeximit>); } catch { return { ...CILESIMET_BAZE }; }
}

/** Wraps any thrown value: a GabimDepoje passes through, anything else becomes one with the raw error as `detaji`. */
export function gabim(mesazhi: string, e: unknown): GabimDepoje {
  if (e instanceof GabimDepoje) return e;
  const detaji = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  return new GabimDepoje(mesazhi, detaji);
}

// ---- Phase 2: ideas

export const VENDET_E_IDEVE: readonly Vendi[] = ['koka', 'zemra', 'barku', 'duart'];
export const GABIM_IDE_BOSHE = 'Fjalia nuk u kap. Provo përsëri.';
export const GABIM_LIBRI_MUNGON = 'Ky libër nuk është më në raft.';
export const GABIM_VENDI = 'Vendi nuk njihet. Provo përsëri.';
export const GABIM_IDEJA_MUNGON = 'Kjo ide nuk është më këtu.';
/** 1.10.0: the reader is editing, so nothing was "caught" (GABIM_IDE_BOSHE). */
export const GABIM_FJALIA_BOSHE = 'Shkruaj fjalinë.';

export interface RreshtiIde {
  id: string; liber_id: string; vendi: string; teksti: string; shenimi: string | null;
  faqja: number | null; cfi: string | null; kapur: string;
}

export function vendiIVlefshem(v: unknown): v is Vendi { return typeof v === 'string' && (VENDET_E_IDEVE as readonly string[]).includes(v); }

/** Cuts to `n` characters without splitting a surrogate pair. */
export function pritNe(t: string, n: number): string {
  if (t.length <= n) return t;
  let fund = n;
  const k = t.charCodeAt(fund - 1);
  if (k >= 0xd800 && k <= 0xdbff) fund -= 1;
  return t.slice(0, fund);
}

/** A caught sentence: whitespace runs become one space, trimmed, cut to GJATESIA_MAKS_IDES. Not a string -> ''. */
export function pastroIdene(t: unknown): string {
  if (typeof t !== 'string') return '';
  return pritNe(t.replace(/\s+/g, ' ').trim(), GJATESIA_MAKS_IDES).trim();
}

/** A note: trimmed (inner line breaks kept), cut to GJATESIA_MAKS_SHENIMIT, empty -> null. */
export function pastroShenimin(t: unknown): string | null {
  if (typeof t !== 'string') return null;
  const r = pritNe(t.trim(), GJATESIA_MAKS_SHENIMIT).trim();
  return r === '' ? null : r;
}

function numerIPlote(v: number | null | undefined): number | null { return typeof v === 'number' && Number.isFinite(v) ? v : null; }

export function ideNeRresht(i: Ide): RreshtiIde {
  return { id: i.id, liber_id: i.liberId, vendi: i.vendi, teksti: i.teksti, shenimi: i.shenimi, faqja: numerIPlote(i.faqja), cfi: i.cfi ?? null, kapur: i.kapur };
}
export function rreshtNeIde(r: RreshtiIde): Ide {
  return {
    id: r.id, liberId: r.liber_id, vendi: vendiIVlefshem(r.vendi) ? r.vendi : 'koka', teksti: r.teksti,
    shenimi: r.shenimi ?? null, faqja: r.faqja ?? null, cfi: r.cfi ?? null, kapur: r.kapur,
  };
}

/** How many ideas of a book live in a place, and when the newest of them was caught. */
export interface RreshtiINumrave { liber_id: string; vendi: string; n: number; e_fundit: string; }

/** The place with the most ideas of each book; on a tie the one with the newest idea, then the order of the body. Rows of the same book and
 *  place are added up, so a store that cannot group may give one row per idea. A damaged place counts for Koka, as in `rreshtNeIde`. */
export function vendetNgaNumrat(rreshtat: readonly RreshtiINumrave[]): Map<Id, Vendi> {
  const librat = new Map<Id, Partial<Record<Vendi, { n: number; eFundit: string }>>>();
  for (const r of rreshtat) {
    const vendi = vendiIVlefshem(r.vendi) ? r.vendi : 'koka';
    const libri = librat.get(r.liber_id) ?? {};
    const deriTani = libri[vendi];
    libri[vendi] = { n: (deriTani?.n ?? 0) + r.n, eFundit: deriTani && deriTani.eFundit > r.e_fundit ? deriTani.eFundit : r.e_fundit };
    librat.set(r.liber_id, libri);
  }
  const fituesit = new Map<Id, Vendi>();
  for (const [id, libri] of librat) {
    let kryeson: Vendi | null = null;
    for (const v of VENDET_E_IDEVE) {
      const ky = libri[v], ai = kryeson && libri[kryeson];
      if (ky && (!ai || ky.n > ai.n || (ky.n === ai.n && ky.eFundit > ai.eFundit))) kryeson = v;
    }
    if (kryeson) fituesit.set(id, kryeson);
  }
  return fituesit;
}

/** Newest caught first; ties by id ascending. Does not mutate. */
export function renditIdete(lista: readonly IdeNeThesar[]): IdeNeThesar[] {
  return [...lista].sort((a, b) => {
    if (a.ide.kapur !== b.ide.kapur) return a.ide.kapur < b.ide.kapur ? 1 : -1;
    return a.ide.id < b.ide.id ? -1 : a.ide.id > b.ide.id ? 1 : 0;
  });
}

// ---- Phase 3: reviews, sessions, daily goal

export const GABIM_IDEJA_PA_RIKUJTIM = 'Ideja nuk u gjet.';
export const GABIM_QELLIMI = 'Qëllimi nuk u ruajt.';

export interface RreshtiRikujtim { ide_id: string; hapi: number; radha_tjeter: string | null; }
export interface RreshtiSeance {
  id: string; liber_id: string; filloi: string; mbaroi: string; sekonda: number; nga_perqind: number; deri_perqind: number; ide: number;
}
/** An idea row joined with its book title and its review row (null when it has none). */
export interface IdeMeRikujtim { ide: Ide; titulliLibrit: string | null; hequr?: true; rikujtim: RreshtiRikujtim | null; }

/** Whole number in lo..hi; not a finite number -> lo. */
function numerIKufizuar(v: unknown, lo: number, hi: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, Math.floor(v)));
}
function kohaValide(v: unknown): Kur | null {
  return typeof v === 'string' && Number.isFinite(Date.parse(v)) ? v : null;
}

export function rikujtimNeRresht(r: Rikujtim): RreshtiRikujtim {
  return { ide_id: r.ideId, hapi: numerIKufizuar(r.hapi, 0, 4), radha_tjeter: kohaValide(r.radhaTjeter) };
}
export function rreshtNeRikujtim(r: RreshtiRikujtim): Rikujtim {
  return { ideId: r.ide_id, hapi: numerIKufizuar(r.hapi, 0, 4) as Rikujtim['hapi'], radhaTjeter: kohaValide(r.radha_tjeter) };
}

/** Review rows to store: hapi clamped to 0..4 (whole), an unreadable due time becomes null. */
export function pastroRikujtimin(r: Rikujtim): RreshtiRikujtim { return rikujtimNeRresht(r); }

/** Due ideas and the next due time, computed from rows (rule 27: an idea without a row is { hapi 0, due kapur + 1 day }).
 *  Due = radhaTjeter <= tani. First those answered "Përsërite" (a stored row back at step 0): they were promised for the next day, and Sot shows
 *  only a few of a long list (rule 134). Oldest due first in each group (ties by kapur, then id). An idea that would wait longer than its own step
 *  was dated by a wrong clock and is due now. `tjetra` = the earliest radhaTjeter after `tani` among ideas that are not learnt, always computed
 *  (null when there is none), whether or not `sot` is empty. Does not mutate. */
export function llogaritRikujtimet(rreshtat: readonly IdeMeRikujtim[], tani: Kur): RikujtimetESotme {
  // Due by the phone's local day, not to the minute (rule 24): an idea caught at 21:00 is there the next morning.
  const diteSot = ditaVendore(tani);
  const taniMs = Date.parse(tani);
  const perseritur: IdePerRikujtim[] = [], teTjerat: IdePerRikujtim[] = [];
  let tjetra: Kur | null = null;
  let tjetraMs = Infinity;
  for (const r of rreshtat) {
    const rikujtim = r.rikujtim ? rreshtNeRikujtim(r.rikujtim) : rikujtimiFillestar(r.ide.id, r.ide.kapur);
    if (rikujtim.radhaTjeter === null) continue; // learnt
    const ms = Date.parse(rikujtim.radhaTjeter);
    const ngaOraEGabuar = ms - taniMs > (((HAPAT_E_RIKUJTIMIT as readonly number[])[rikujtim.hapi] ?? 0) + 1) * DITE_MS;
    if (!Number.isFinite(ms) || ngaOraEGabuar || ditaVendore(rikujtim.radhaTjeter) <= diteSot) {
      (r.rikujtim && rikujtim.hapi === 0 ? perseritur : teTjerat).push({ ide: r.ide, titulliLibrit: r.titulliLibrit, ...(r.hequr ? { hequr: true as const } : {}), rikujtim });
    }
    else if (ms < tjetraMs) { tjetraMs = ms; tjetra = rikujtim.radhaTjeter; }
  }
  const meTeVjetratPara = (a: IdePerRikujtim, b: IdePerRikujtim): number => {
    const ka = Date.parse(a.rikujtim.radhaTjeter as string), kb = Date.parse(b.rikujtim.radhaTjeter as string);
    if (ka !== kb) return ka - kb;
    if (a.ide.kapur !== b.ide.kapur) return a.ide.kapur < b.ide.kapur ? -1 : 1;
    return a.ide.id < b.ide.id ? -1 : a.ide.id > b.ide.id ? 1 : 0;
  };
  return { sot: [...perseritur.sort(meTeVjetratPara), ...teTjerat.sort(meTeVjetratPara)], tjetra, kaIde: rreshtat.length > 0 };
}

/** Sessions shorter than SEANCA_MIN_SEKONDA are not stored. */
export function seancaRuhet(s: Seanca): boolean { return typeof s.sekonda === 'number' && Number.isFinite(s.sekonda) && s.sekonda >= SEANCA_MIN_SEKONDA; }

/** Percents clamped to 0..1, seconds and ideas to whole non-negative numbers. */
export function seancaNeRresht(s: Seanca): RreshtiSeance {
  return {
    id: s.id, liber_id: s.liberId, filloi: s.filloi, mbaroi: s.mbaroi,
    sekonda: numerIKufizuar(s.sekonda, 0, Number.MAX_SAFE_INTEGER), nga_perqind: kufizo01(s.ngaPerqind), deri_perqind: kufizo01(s.deriPerqind),
    ide: numerIKufizuar(s.ide, 0, Number.MAX_SAFE_INTEGER),
  };
}
export function rreshtNeSeance(r: RreshtiSeance): Seanca {
  return {
    id: r.id, liberId: r.liber_id, filloi: r.filloi, mbaroi: r.mbaroi, sekonda: r.sekonda,
    ngaPerqind: kufizo01(r.nga_perqind), deriPerqind: kufizo01(r.deri_perqind), ide: r.ide,
  };
}
/** Oldest end first, ties by id. Does not mutate. */
export function renditSeancat(lista: readonly Seanca[]): Seanca[] {
  return [...lista].sort((a, b) => (a.mbaroi !== b.mbaroi ? (a.mbaroi < b.mbaroi ? -1 : 1) : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
/** Sessions that ended at or after `nga` (compared as moments), oldest first. */
export function seancatNga(lista: readonly Seanca[], nga: Kur): Seanca[] {
  const n = Date.parse(nga);
  return renditSeancat(lista.filter((s) => Date.parse(s.mbaroi) >= n));
}

export function qellimIVlefshem(v: unknown): v is number { return typeof v === 'number' && (QELLIMET_DITORE as readonly number[]).includes(v); }
/** Reads the stored goal text; anything missing or not in QELLIMET_DITORE gives QELLIMI_BAZE. */
export function pareQellimin(tekst: string | null | undefined): number {
  if (typeof tekst !== 'string' || !/^\d+$/.test(tekst.trim())) return QELLIMI_BAZE;
  const n = Number(tekst.trim());
  return qellimIVlefshem(n) ? n : QELLIMI_BAZE;
}

// ---- Phase 4: actions (plans). `krijuar` is a storage column only (ordering); Plan has no such field.

export const GABIM_VEPRIMI_BOSH = 'Shkruaj çfarë do të bësh.';
export const GABIM_PLANI_IDEJA_MUNGON = 'Ideja nuk u gjet.';
export const GABIM_VEPRIMI_MUNGON = 'Veprimi nuk u gjet.';

export interface RreshtiPlan {
  id: string; ide_id: string; liber_id: string; veprimi: string; afati: string | null; kryer: string | null; si_shkoi: string | null; krijuar: string;
}
/** An action row joined with its idea row (null when gone) and the title of the book stored on the row (null when the book is gone). */
export interface PlanMeIde { rreshti: RreshtiPlan; ide: Ide | null; titulliLibrit: string | null; hequr?: true; }

/** An action text: whitespace runs become one space, trimmed, cut to GJATESIA_MAKS_VEPRIMIT. Not a string -> ''. */
export function pastroVeprimin(t: unknown): string {
  if (typeof t !== 'string') return '';
  return pritNe(t.replace(/\s+/g, ' ').trim(), GJATESIA_MAKS_VEPRIMIT).trim();
}
/** A time to store: only a readable time is kept, anything else is null. */
export function pastroKohen(v: unknown): Kur | null { return kohaValide(v); }

export function planNeRresht(p: Plan, krijuar: Kur, liberId: Id): RreshtiPlan {
  return { id: p.id, ide_id: p.ideId, liber_id: liberId, veprimi: p.veprimi, afati: kohaValide(p.afati), kryer: kohaValide(p.kryer), si_shkoi: p.siShkoi ?? null, krijuar };
}
export function rreshtNePlan(r: RreshtiPlan): Plan {
  return { id: r.id, ideId: r.ide_id, veprimi: r.veprimi, afati: kohaValide(r.afati), kryer: kohaValide(r.kryer), siShkoi: r.si_shkoi ?? null };
}
/** Newest created first; ties by id ascending. Does not mutate. */
export function renditPlanet(lista: readonly PlanMeIde[]): PlanNeRruge[] {
  return [...lista]
    .sort((a, b) => {
      if (a.rreshti.krijuar !== b.rreshti.krijuar) return a.rreshti.krijuar < b.rreshti.krijuar ? 1 : -1;
      return a.rreshti.id < b.rreshti.id ? -1 : a.rreshti.id > b.rreshti.id ? 1 : 0;
    })
    .map((x) => ({ plan: rreshtNePlan(x.rreshti), ide: x.ide, liberId: x.rreshti.liber_id, titulliLibrit: x.titulliLibrit, ...(x.hequr ? { hequr: true as const } : {}) }));
}

// ---- Phase 6: pots (vazot) in the development plan. A pot has no foreign key to the books: it outlives its book (rule 37).

export const GABIM_VAZO_FUSHA = 'Fusha nuk njihet. Provo përsëri.';
export const GABIM_VAZO_NENDARJA = 'Nënndarja nuk i përket kësaj fushe.';
export const GABIM_VAZO_TITULLI_BOSH = 'Shkruaj titullin e librit.';
export const GABIM_VAZO_MUNGON = 'Ky libër nuk është më në plan.';
export const GABIM_VAZO_LIBRI_MUNGON = 'Ky libër nuk është më në raft.';
export const GABIM_KOHA_E_LEXUAR = 'Koha e leximit nuk u kuptua.';
export const GABIM_VENDI_KA_LIBER = 'Ky vend në plan e ka tashmë librin e vet.';
export const GABIM_LIBRI_KA_VEND = 'Ky libër ka tashmë një vend në plan.';
export const GABIM_TITULLI_I_RAFTIT = 'Ky libër është në raft. Ndryshoje titullin te Biblioteka.';
export const GABIM_TITULLI_FALAS = 'Ky është libër falas dhe e mban titullin e vet.';

export interface RreshtiVazo {
  id: string; fusha: string; nendarja: string; liber_id: string | null; titulli: string; autori: string | null; celesi_falas: string | null; shtuar: string;
  /** Copy of the book's read mark (Vazo.mbaruar). Rows stored before the column existed read as null. */
  mbaruar: string | null;
}

/** Refuses an unknown field or a subdivision that is not in the field. */
export function kontrolloVendinEVazos(fusha: string, nendarja: string): void {
  if (!fushaMeKod(fusha)) throw new GabimDepoje(GABIM_VAZO_FUSHA, `fusha=${String(fusha)}`);
  if (!eshteNendarje(fusha, nendarja)) throw new GabimDepoje(GABIM_VAZO_NENDARJA, `fusha=${fusha} nendarja=${String(nendarja)}`);
}

/** A pot title: whitespace collapsed, trimmed, cut to GJATESIA_MAKS_TITULLIT. Not a string -> ''. */
export function pastroTitullinEVazos(t: unknown): string {
  if (typeof t !== 'string') return '';
  return pritNe(t.replace(/\s+/g, ' ').trim(), GJATESIA_MAKS_TITULLIT).trim();
}
function tekstOseNull(t: unknown): string | null {
  if (typeof t !== 'string') return null;
  const x = t.trim();
  return x === '' ? null : x;
}

/** The new pot as it will be stored. With a book, the title, author and key default to the book's (an empty or null value counts as "not given").
 *  Throws GabimDepoje for an unknown field/subdivision, or an empty title when there is no book. `liber` is the book row for `v.liberId` (null when none). */
export function vazoERe(v: VazoERe, liber: RreshtiLiber | null, id: Id, shtuar: Kur): RreshtiVazo {
  kontrolloVendinEVazos(v.fusha, v.nendarja);
  const titulli = pastroTitullinEVazos(v.titulli) || (liber ? pastroTitullinEVazos(liber.titulli) : '');
  if (titulli === '') throw new GabimDepoje(GABIM_VAZO_TITULLI_BOSH, 'titulli bosh pa liber');
  return {
    id, fusha: v.fusha, nendarja: v.nendarja, liber_id: liber ? liber.id : null, titulli,
    autori: tekstOseNull(v.autori) ?? (liber ? tekstOseNull(liber.autori) : null),
    celesi_falas: tekstOseNull(v.celesiFalas) ?? (liber ? tekstOseNull(liber.burimi) : null),
    shtuar, mbaruar: liber ? liber.mbaruar ?? null : null,
  };
}
export function rreshtNeVazo(r: RreshtiVazo): Vazo {
  return {
    id: r.id, fusha: (fushaMeKod(r.fusha)?.kodi ?? r.fusha) as KodiFushes, nendarja: r.nendarja, liberId: r.liber_id ?? null,
    titulli: r.titulli, autori: r.autori ?? null, celesiFalas: r.celesi_falas ?? null, shtuar: r.shtuar, mbaruar: r.mbaruar ?? null,
  };
}
/** A pot with the id of the book it stands for: its own book when still on the shelf, else the book whose `burimi` is its key, else null. */
export interface VazoMeLiber { rreshti: RreshtiVazo; liberiIVet: Id | null; liberiNgaCelesi: Id | null; }
/** Oldest first (`shtuar`, then id). Does not mutate. */
export function renditVazot(lista: readonly VazoMeLiber[]): VazoNeFushe[] {
  return [...lista]
    .sort((a, b) => (a.rreshti.shtuar !== b.rreshti.shtuar ? (a.rreshti.shtuar < b.rreshti.shtuar ? -1 : 1) : a.rreshti.id < b.rreshti.id ? -1 : a.rreshti.id > b.rreshti.id ? 1 : 0))
    .map((x) => ({ vazo: rreshtNeVazo(x.rreshti), liberId: x.liberiIVet ?? x.liberiNgaCelesi ?? null }));
}
/** Does this pot stand for this book: by its id, or by the key of the free book? */
const eshteVazoE = (v: RreshtiVazo, l: RreshtiLiber): boolean => v.liber_id === l.id || (!!v.celesi_falas && v.celesi_falas === l.burimi);
/** The pot with its book: the book's own name, key and read mark, in the pot's place. */
const vazoMeLibrin = (v: RreshtiVazo, l: RreshtiLiber): RreshtiVazo =>
  ({ ...v, liber_id: l.id, titulli: l.titulli, autori: l.autori ?? null, celesi_falas: l.burimi ?? null, mbaruar: l.mbaruar ?? null });
/** Rule 208. A book without a place is put in a field where one title has waited for it: that pot as it will be stored with it. It has no book on the
 *  shelf, is not a free book's, and carries the same title and the same author, or no author. Two that fit are not guessed between: null. */
export function vazoQePret(ku: { liberId: Id; fusha: string; nendarja: string }, vazot: readonly RreshtiVazo[], libra: readonly RreshtiLiber[]): RreshtiVazo | null {
  const l = libra.find((x) => x.id === ku.liberId);
  if (!l || vazot.some((v) => eshteVazoE(v, l))) return null;
  const qePresin = vazot.filter((v) => v.fusha === ku.fusha && !v.celesi_falas && !libra.some((x) => eshteVazoE(v, x)) && siEmer(v.titulli) === siEmer(l.titulli)
    && (tekstOseNull(v.autori) === null || siEmer(v.autori) === siEmer(l.autori)));
  return qePresin.length === 1 ? { ...vazoMeLibrin(qePresin[0], l), nendarja: ku.nendarja } : null;
}
/** Rule 208, by hand. The pot as it will be stored with this book. */
export function lidhjaEVazos(id: Id, liberId: Id, vazot: readonly RreshtiVazo[], libra: readonly RreshtiLiber[]): RreshtiVazo {
  const v = vazot.find((x) => x.id === id), l = libra.find((x) => x.id === liberId);
  if (!v) throw new GabimDepoje(GABIM_VAZO_MUNGON, `id=${id}`);
  if (!l) throw new GabimDepoje(GABIM_VAZO_LIBRI_MUNGON, `liber_id=${liberId}`);
  if (libra.some((x) => eshteVazoE(v, x))) throw new GabimDepoje(GABIM_VENDI_KA_LIBER, `id=${id}`);
  if (vazot.some((x) => eshteVazoE(x, l))) throw new GabimDepoje(GABIM_LIBRI_KA_VEND, `liber_id=${liberId}`); // rule 36
  return vazoMeLibrin(v, l);
}
/** The pot for later under its corrected name. */
export function emriIVazos(id: Id, e: EmriILibrit, v: RreshtiVazo | null, libra: readonly RreshtiLiber[]): RreshtiVazo {
  if (!v) throw new GabimDepoje(GABIM_VAZO_MUNGON, `id=${id}`);
  if (libra.some((x) => eshteVazoE(v, x))) throw new GabimDepoje(GABIM_TITULLI_I_RAFTIT, `id=${id}`);
  if (v.celesi_falas) throw new GabimDepoje(GABIM_TITULLI_FALAS, `id=${id}`);
  const titulli = pastroTitullinEVazos(e.titulli);
  if (titulli === '') throw new GabimDepoje(GABIM_VAZO_TITULLI_BOSH, 'titulli bosh');
  return { ...v, titulli, autori: tekstOseNull(e.autori) };
}
/** The time to store as "read": null (not read) or a readable time; anything else is refused rather than silently turned into "not read". */
export function kohaELexuar(kur: unknown): Kur | null {
  if (kur === null) return null;
  const k = pastroKohen(kur);
  if (k === null) throw new GabimDepoje(GABIM_KOHA_E_LEXUAR, `kur=${String(kur)}`);
  return k;
}

// ---- Phase 7: preferences

export const GABIM_PREFERENCA = 'Preferenca nuk u kuptua.';

const eshteObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function pastroKujtesen(x: unknown): Preferencat['kujtesa'] {
  const o = eshteObjekt(x) ? x : {};
  return { ndezur: o.ndezur === true, ora: oraEVlefshme(o.ora) };
}

/** Phase 8. What the figure last showed: valid only with a non-negative whole `ide` (and `veprime`, when it is there), a whole `damare` 0..4,
 *  `mbaruar` null or a time that can be read, and, when they are there, a `kur` that can be read and a known `baza` (of `parakohe` only the times that can be read stay); anything else is null (the present is then taken as seen, nothing plays). */
export function pastroFiguren(x: unknown): FiguraEPare | null {
  if (!eshteObjekt(x)) return null;
  const { ide, damare, mbaruar, veprime, kur, baza } = x;
  const parakohe = Array.isArray(x.parakohe) ? x.parakohe.filter((k): k is Kur => typeof k === 'string' && kohaValide(k) !== null) : null;
  if (!Number.isInteger(ide) || (ide as number) < 0) return null;
  if (veprime !== undefined && (!Number.isInteger(veprime) || (veprime as number) < 0)) return null;
  if (!Number.isInteger(damare) || (damare as number) < 0 || (damare as number) > DAMARET_MAKS) return null;
  if (mbaruar !== null && (typeof mbaruar !== 'string' || kohaValide(mbaruar) === null)) return null;
  if (kur !== undefined && (typeof kur !== 'string' || kohaValide(kur) === null)) return null;
  if (baza !== undefined && baza !== 'qetesi' && baza !== 'perqendrim' && baza !== 'pritje') return null;
  return { ide: ide as number, damare: damare as number, mbaruar: mbaruar as Kur | null, ...(veprime === undefined ? {} : { veprime: veprime as number }),
    ...(kur === undefined ? {} : { kur: kur as Kur }), ...(baza === undefined ? {} : { baza }), ...(parakohe ? { parakohe } : {}) };
}

/** 1.11.0: the look chosen by hand; a choice that says nothing is not kept. */
function pjesa1110(pamja: unknown): Pick<Preferencat, 'pamja'> {
  const p = pamjaEVlefshme(pamja);
  return p && (p.lenda !== null || p.ora !== null) ? { pamja: p } : {};
}
/** 1.10.0: each only when it is what it says; otherwise absent. */
function pjeset1100(kopjaMeVone: unknown, porcioni: unknown): Pick<Preferencat, 'kopjaMeVone' | 'porcioni'> {
  const k = kohaValide(kopjaMeVone), p = porcioniIVlefshem(porcioni);
  return { ...(k === null ? {} : { kopjaMeVone: k }), ...(p ? { porcioni: p } : {}) };
}

/** Reads the stored preferences text. Every part that is missing or not valid falls back to PREFERENCAT_BAZE on its own; a time through `oraEVlefshme`. */
export function parePreferencat(tekst: string | null | undefined): Preferencat {
  let o: Record<string, unknown> = {};
  if (typeof tekst === 'string') { try { const j: unknown = JSON.parse(tekst); if (eshteObjekt(j)) o = j; } catch { /* damaged: defaults */ } }
  return {
    kujtesa: eshteObjekt(o.kujtesa) ? pastroKujtesen(o.kujtesa) : { ...PREFERENCAT_BAZE.kujtesa, ora: { ...PREFERENCAT_BAZE.kujtesa.ora } },
    hapatEPare: kohaValide(o.hapatEPare),
    kopjaEFundit: kohaValide(o.kopjaEFundit),
    tingulli: typeof o.tingulli === 'boolean' ? o.tingulli : PREFERENCAT_BAZE.tingulli,
    dridhjet: typeof o.dridhjet === 'boolean' ? o.dridhjet : PREFERENCAT_BAZE.dridhjet,
    figura: pastroFiguren(o.figura),
    ...(kohaValide(o.kapjaUMesua) === null ? {} : { kapjaUMesua: o.kapjaUMesua as Kur }), ...(o.hapatPresin === true ? { hapatPresin: true } : {}),
    ...pjeset1100(o.kopjaMeVone, o.porcioni), ...pjesa1110(o.pamja),
  };
}

/** Applies only the parts given (`kujtesa` as a whole). A time that cannot be read is refused rather than turned into "never". */
export function bashkoPreferencat(aktuale: Preferencat, n: Partial<Preferencat>): Preferencat {
  const dalje: Preferencat = { kujtesa: { ...aktuale.kujtesa, ora: { ...aktuale.kujtesa.ora } }, hapatEPare: aktuale.hapatEPare, kopjaEFundit: aktuale.kopjaEFundit,
    tingulli: aktuale.tingulli, dridhjet: aktuale.dridhjet, figura: aktuale.figura ? { ...aktuale.figura } : null, ...(aktuale.kapjaUMesua === undefined ? {} : { kapjaUMesua: aktuale.kapjaUMesua }),
    ...(aktuale.hapatPresin || n.hapatPresin ? { hapatPresin: true } : {}), ...pjeset1100(aktuale.kopjaMeVone, aktuale.porcioni), ...pjesa1110(n.pamja === undefined ? aktuale.pamja : n.pamja) };
  if (n.pamja !== undefined && !pamjaEVlefshme(n.pamja)) throw new GabimDepoje(GABIM_PREFERENCA, 'pamja');
  if (n.kopjaMeVone !== undefined) {
    if (kohaValide(n.kopjaMeVone) === null) throw new GabimDepoje(GABIM_PREFERENCA, `kopjaMeVone=${String(n.kopjaMeVone)}`);
    dalje.kopjaMeVone = n.kopjaMeVone;
  }
  if (n.porcioni !== undefined) {
    const p = porcioniIVlefshem(n.porcioni);
    if (!p) throw new GabimDepoje(GABIM_PREFERENCA, 'porcioni');
    dalje.porcioni = p;
  }
  if (n.kujtesa !== undefined) dalje.kujtesa = pastroKujtesen(n.kujtesa);
  for (const celesi of ['hapatEPare', 'kopjaEFundit'] as const) {
    const v = n[celesi];
    if (v === undefined) continue;
    if (v !== null && kohaValide(v) === null) throw new GabimDepoje(GABIM_PREFERENCA, `${celesi}=${String(v)}`);
    dalje[celesi] = v;
  }
  if (n.kapjaUMesua !== undefined) {
    if (kohaValide(n.kapjaUMesua) === null) throw new GabimDepoje(GABIM_PREFERENCA, `kapjaUMesua=${String(n.kapjaUMesua)}`);
    dalje.kapjaUMesua = n.kapjaUMesua;
  }
  for (const celesi of ['tingulli', 'dridhjet'] as const) {
    const v = n[celesi];
    if (v === undefined) continue;
    if (typeof v !== 'boolean') throw new GabimDepoje(GABIM_PREFERENCA, `${celesi}=${String(v)}`);
    dalje[celesi] = v;
  }
  if (n.figura !== undefined) {
    const f = n.figura === null ? null : pastroFiguren(n.figura);
    if (n.figura !== null && f === null) throw new GabimDepoje(GABIM_PREFERENCA, 'figura');
    dalje.figura = f;
  }
  return dalje;
}

// ---- Phase 7: the backup

export const GABIM_NUK_ESHTE_KOPJE = 'Ky skedar nuk është kopje e Ngjyhjes. Emri i kopjes nis zakonisht me «ngjyhja-kopje».';
export const GABIM_KOPJA_E_RE = 'Kjo kopje është bërë nga një version më i ri i Ngjyhjes. Përditëso aplikacionin.';
export const GABIM_SKEDARI_PA_LIBER = 'Libri nuk u gjet.';
export const GABIM_KA_SKEDAR = 'Ky libër ka tashmë skedar.';
export const GABIM_LIBRI_NE_LETER = 'Ky libër është në letër dhe nuk ka skedar.';
export const GABIM_PA_SKEDAR = 'Ky libër nuk ka skedar në këtë telefon. Hape te Biblioteka dhe zgjidh skedarin.';

export const GABIM_EPUB_I_KYCUR = 'Ky libër është i kyçur nga dyqani ku u ble dhe nuk hapet këtu.';
export const GABIM_EPUB_I_DEMTUAR = 'Ky skedar EPUB është i dëmtuar ose nuk u shkarkua i tëri. Zgjidh një skedar tjetër.';
export const GABIM_SHKARKIMI_I_PRERE = 'Libri nuk u shkarkua i tëri. Provo përsëri.';
/** An EPUB that is refused before it reaches the shelf. The app's own download can be tried again; a picked file cannot get better. */
export function gabimEpubi(pengesa: 'demtuar' | 'kycur', shkarkim: boolean): GabimDepoje {
  return new GabimDepoje(pengesa === 'kycur' ? GABIM_EPUB_I_KYCUR : shkarkim ? GABIM_SHKARKIMI_I_PRERE : GABIM_EPUB_I_DEMTUAR, `EPUB ${pengesa}`);
}

/** "Ky libër ishte PDF. Zgjidh skedarin PDF." The kind of the book decides where its position makes sense. */
export function gabimLlojiTjeter(lloji: 'pdf' | 'epub'): string {
  const emri = lloji === 'pdf' ? 'PDF' : 'EPUB';
  return `Ky libër ishte ${emri}. Zgjidh skedarin ${emri}.`;
}

const TABELAT_E_KOPJES = ['libra', 'pozicionet', 'idete', 'rikujtimet', 'seancat', 'planet', 'vazot'] as const;
export type RreshtatEKopjes = Record<(typeof TABELAT_E_KOPJES)[number], unknown[]> & { tehequrit?: unknown; titujtEHequr?: unknown };

/** The envelope of a backup: an object of our kind with the seven lists. A newer version is refused first (it may keep its lists elsewhere). */
export function kontrolloKopjen(k: unknown): RreshtatEKopjes {
  if (!eshteObjekt(k) || k.lloji !== LLOJI_I_KOPJES || typeof k.versioni !== 'number' || !Number.isFinite(k.versioni)) throw new GabimDepoje(GABIM_NUK_ESHTE_KOPJE, 'zarfi');
  if (k.versioni > VERSIONI_I_KOPJES) throw new GabimDepoje(GABIM_KOPJA_E_RE, `versioni=${k.versioni}`);
  for (const t of TABELAT_E_KOPJES) if (!Array.isArray(k[t])) throw new GabimDepoje(GABIM_NUK_ESHTE_KOPJE, `mungon lista ${t}`);
  return k as unknown as RreshtatEKopjes;
}

export interface RreshtatPerEksport {
  tehequrit: LiberIHequr[];
  titujtEHequr?: TitulliIHequr[];
  libra: RreshtiLiber[]; pozicionet: RreshtiPozicion[]; idete: RreshtiIde[]; rikujtimet: RreshtiRikujtim[];
  seancat: RreshtiSeance[]; planet: RreshtiPlan[]; vazot: RreshtiVazo[];
}
const sipasId = <T>(f: (x: T) => string) => (a: T, b: T): number => (f(a) < f(b) ? -1 : f(a) > f(b) ? 1 : 0);

/** The backup file's content from the stored rows: books without `skedari`, every list in a fixed order (by id). */
export function ndertoKopjen(kur: Kur, r: RreshtatPerEksport): KopjaRezerve {
  const perdorur = new Set([...r.idete, ...r.planet, ...r.vazot].flatMap((x) => x.liber_id ?? []));
  const titujt = titujtNePerdorim(r.titujtEHequr ?? [], perdorur, new Set(r.libra.map((l) => l.id)));
  return {
    lloji: LLOJI_I_KOPJES, versioni: VERSIONI_I_KOPJES, krijuar: kur, aplikacioni: VERSIONI_I_APLIKACIONIT,
    libra: r.libra.map((x): LiberNeKopje => {
      const l = rreshtNeLiber(x);
      return { id: l.id, titulli: l.titulli, autori: l.autori, lloji: l.lloji, faqeGjithsej: l.faqeGjithsej, shtuar: l.shtuar, mbaruar: l.mbaruar, burimi: l.burimi ?? null };
    }).sort(sipasId((l) => l.id)),
    pozicionet: r.pozicionet.map(rreshtNePozicion).sort(sipasId((p) => p.liberId)),
    idete: r.idete.map(rreshtNeIde).sort(sipasId((i) => i.id)),
    rikujtimet: r.rikujtimet.map(rreshtNeRikujtim).sort(sipasId((x) => x.ideId)),
    seancat: r.seancat.map(rreshtNeSeance).sort(sipasId((s) => s.id)),
    planet: r.planet.map((x): PlanNeKopje => ({ plan: rreshtNePlan(x), liberId: x.liber_id, krijuar: x.krijuar })).sort(sipasId((p) => p.plan.id)),
    vazot: r.vazot.map(rreshtNeVazo).sort(sipasId((v) => v.id)),
    ...(r.tehequrit.length ? { tehequrit: [...r.tehequrit].sort(sipasId((l) => l.id)) } : {}),
    ...(titujt.length ? { titujtEHequr: [...titujt].sort(sipasId((l) => l.id)) } : {}),
  };
}

/** What is on the phone now, read inside the restore transaction. */
export interface GjendjaERikthimit {
  /** `[id, burimi, row]` of every book. Without the row no book of the copy is joined by its name (rule 127) and no place left as it is is counted. */
  libra: Iterable<readonly [string, string | null, RreshtiLiber?]>;
  /** `[book id, percent]` of every position. */
  pozicionet: Iterable<readonly [string, number]>;
  ideteId: Iterable<string>;
  /** Idea ids with a review row. */
  rikujtimet: Iterable<string>;
  seancatId: Iterable<string>;
  planetId: Iterable<string>;
  /** `[id, liberId, celesiFalas]` of every pot. */
  vazot: Iterable<readonly [string, string | null, string | null]>;
  tehequrit: LiberIHequr[];
  /** 1.10.0: the names kept on this phone, and the book ids its ideas, actions and pots point to. */
  titujtEHequr?: TitulliIHequr[];
  lidhjet?: Iterable<string>;
}
/** What to add, as rows ready for the INSERT statements, and what it adds up to. */
export interface PlaniIRikthimit {
  libra: RreshtiLiber[]; pozicionet: RreshtiPozicion[]; idete: RreshtiIde[]; rikujtimet: RreshtiRikujtim[];
  seancat: RreshtiSeance[]; planet: RreshtiPlan[]; vazot: RreshtiVazo[];
  /** Read marks for books that stand here without one and were never opened here: written only where there is none, on the book and on its pot. */
  mbaruar: { id: string; kur: Kur }[];
  /** The whole list to keep from now on, or null when it stays as it is. */
  tehequrit: LiberIHequr[] | null;
  /** The same for the names of removed books. */
  titujtEHequr: TitulliIHequr[] | null;
  permbledhja: PermbledhjaERikthimit;
}

const DAMAGED = Symbol('damaged');
type OseDamaged<T> = T | typeof DAMAGED;
const idEVlefshme = (x: unknown): x is string => typeof x === 'string' && x !== '';
/** Missing or null -> null; a string that is a time -> itself; anything else is damaged. */
function kohaOpsionale(x: unknown): OseDamaged<Kur | null> {
  if (x === undefined || x === null) return null;
  const k = kohaValide(x);
  return k === null ? DAMAGED : k;
}
function tekstOpsional(x: unknown): OseDamaged<string | null> {
  if (x === undefined || x === null) return null;
  return typeof x === 'string' ? x : DAMAGED;
}
function numerOpsional(x: unknown): OseDamaged<number | null> {
  if (x === undefined || x === null) return null;
  return typeof x === 'number' && Number.isFinite(x) ? x : DAMAGED;
}
const eshteNumer = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

function leroLiber(x: unknown): RreshtiLiber | null {
  if (!eshteObjekt(x) || !idEVlefshme(x.id) || (x.lloji !== 'pdf' && x.lloji !== 'epub' && x.lloji !== 'leter')) return null;
  if (typeof x.titulli !== 'string') return null;
  const autori = tekstOpsional(x.autori), faqe = numerOpsional(x.faqeGjithsej), mbaruar = kohaOpsionale(x.mbaruar), burimi = tekstOpsional(x.burimi), shtuar = kohaValide(x.shtuar);
  if (autori === DAMAGED || faqe === DAMAGED || mbaruar === DAMAGED || burimi === DAMAGED || shtuar === null) return null;
  const titulli = pastroTitullinEVazos(x.titulli) || TITULLI_BOSH; // same cut as a title from a download
  return { id: x.id, titulli, autori, lloji: x.lloji, skedari: null, faqe_gjithsej: faqe, shtuar, mbaruar, burimi: burimi === null || burimi.trim() === '' ? null : burimi };
}
function leroPozicion(x: unknown): RreshtiPozicion | null {
  if (!eshteObjekt(x) || !idEVlefshme(x.liberId) || !eshteNumer(x.perqind)) return null;
  const faqja = numerOpsional(x.faqja), cfi = tekstOpsional(x.cfi), ndryshuar = kohaValide(x.ndryshuar);
  if (faqja === DAMAGED || cfi === DAMAGED || ndryshuar === null) return null;
  return { liber_id: x.liberId, faqja, cfi, perqind: kufizo01(x.perqind), ndryshuar };
}
function leroIde(x: unknown): RreshtiIde | null {
  if (!eshteObjekt(x) || !idEVlefshme(x.id) || !idEVlefshme(x.liberId) || !vendiIVlefshem(x.vendi)) return null;
  const teksti = pastroIdene(x.teksti);
  const shenimi = tekstOpsional(x.shenimi), faqja = numerOpsional(x.faqja), cfi = tekstOpsional(x.cfi), kapur = kohaValide(x.kapur);
  if (teksti === '' || shenimi === DAMAGED || faqja === DAMAGED || cfi === DAMAGED || kapur === null) return null;
  return { id: x.id, liber_id: x.liberId, vendi: x.vendi, teksti, shenimi: pastroShenimin(shenimi), faqja, cfi, kapur };
}
function leroRikujtim(x: unknown): RreshtiRikujtim | null {
  if (!eshteObjekt(x) || !idEVlefshme(x.ideId) || !Number.isInteger(x.hapi) || (x.hapi as number) < 0 || (x.hapi as number) > 4) return null;
  const radha = kohaOpsionale(x.radhaTjeter);
  if (radha === DAMAGED) return null;
  return { ide_id: x.ideId, hapi: x.hapi as number, radha_tjeter: radha };
}
function leroSeance(x: unknown): RreshtiSeance | null {
  if (!eshteObjekt(x) || !idEVlefshme(x.id) || !idEVlefshme(x.liberId)) return null;
  const filloi = kohaValide(x.filloi), mbaroi = kohaValide(x.mbaroi);
  if (filloi === null || mbaroi === null || !eshteNumer(x.sekonda) || !eshteNumer(x.ngaPerqind) || !eshteNumer(x.deriPerqind) || !eshteNumer(x.ide)) return null;
  return seancaNeRresht({ id: x.id, liberId: x.liberId, filloi, mbaroi, sekonda: x.sekonda, ngaPerqind: x.ngaPerqind, deriPerqind: x.deriPerqind, ide: x.ide });
}
function leroPlan(x: unknown): RreshtiPlan | null {
  if (!eshteObjekt(x) || !eshteObjekt(x.plan) || !idEVlefshme(x.liberId)) return null;
  const p = x.plan;
  if (!idEVlefshme(p.id) || !idEVlefshme(p.ideId)) return null;
  const veprimi = pastroVeprimin(p.veprimi);
  const afati = kohaOpsionale(p.afati), kryer = kohaOpsionale(p.kryer), siShkoi = tekstOpsional(p.siShkoi), krijuar = kohaValide(x.krijuar);
  if (veprimi === '' || afati === DAMAGED || kryer === DAMAGED || siShkoi === DAMAGED || krijuar === null) return null;
  return { id: p.id, ide_id: p.ideId, liber_id: x.liberId, veprimi, afati, kryer, si_shkoi: pastroShenimin(siShkoi), krijuar };
}
function leroVazo(x: unknown): RreshtiVazo | null {
  if (!eshteObjekt(x) || !idEVlefshme(x.id) || typeof x.fusha !== 'string' || typeof x.nendarja !== 'string' || !eshteNendarje(x.fusha, x.nendarja)) return null;
  const titulli = pastroTitullinEVazos(x.titulli);
  const liberId = tekstOpsional(x.liberId), autori = tekstOpsional(x.autori), celesi = tekstOpsional(x.celesiFalas), mbaruar = kohaOpsionale(x.mbaruar), shtuar = kohaValide(x.shtuar);
  if (titulli === '' || liberId === DAMAGED || autori === DAMAGED || celesi === DAMAGED || mbaruar === DAMAGED || shtuar === null) return null;
  return {
    id: x.id, fusha: x.fusha, nendarja: x.nendarja, liber_id: liberId === '' ? null : liberId, titulli,
    autori: tekstOseNull(autori), celesi_falas: tekstOseNull(celesi), shtuar, mbaruar,
  };
}

/** What tells two copies of the reader's own EPUB apart from two books with one name: the title and a written author. null: never joined by name. A PDF
 *  says too little about itself (rule 123), and a book without an author, or without a title, could be any. */
function emriPerBashkim(l: RreshtiLiber): string | null {
  const titulli = siEmer(l.titulli), autori = siEmer(l.autori);
  return l.lloji !== 'epub' || l.burimi || autori === '' || titulli === '' || titulli === siEmer(TITULLI_BOSH) ? null : `${titulli}\n${autori}`;
}

/** Decides what a restore adds, row by row, from the backup and what is on the phone (rule 42: only what is missing, never a change; a read mark
 *  is missing where the book of the copy stands here as another row that has none).
 *  A row whose id is already here is left alone and not counted. A damaged row, and a pot that would give a book a second place, is
 *  skipped (a pot with a place already here is counted in `vazotMeVend`, a damaged row in `teAnashkaluara`); nothing here throws for a row. A position, review or session whose parent is missing is
 *  left out without a count (the parent was never on this phone). Pure: the caller writes the rows in one transaction. */
export function planifikoRikthimin(kopja: RreshtatEKopjes, g: GjendjaERikthimit): PlaniIRikthimit {
  const plan: PlaniIRikthimit = {
    libra: [], pozicionet: [], idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [], mbaruar: [], tehequrit: null, titujtEHequr: null,
    permbledhja: { libra: 0, idete: 0, planet: 0, seancat: 0, vazot: 0, libraPaSkedar: 0, vazotMeVend: 0, teAnashkaluara: 0 },
  };
  const p = plan.permbledhja;
  const libraId = new Set<string>(), sipasBurimit = new Map<string, string>();
  const neTelefon: LiberIShenuar[] = [], rreshtatKetu = new Map<string, RreshtiLiber>();
  for (const [id, burimi, rreshti] of g.libra) { libraId.add(id); if (burimi) sipasBurimit.set(burimi, id); neTelefon.push({ id, burimi }); if (rreshti) rreshtatKetu.set(id, rreshti); }
  const perqindjaKetu = new Map(g.pozicionet), kaPozicion = new Set(perqindjaKetu.keys()), ideteId = new Set(g.ideteId), kaRikujtim = new Set(g.rikujtimet);
  const seancatId = new Set(g.seancatId), planetId = new Set(g.planetId);
  const vazotId = new Set<string>(), vazotLiber = new Set<string>(), vazotCelesi = new Set<string>();
  for (const [id, liberId, celesi] of g.vazot) { vazotId.add(id); if (liberId) vazotLiber.add(liberId); if (celesi) vazotCelesi.add(celesi); }

  /** backup book id -> the id of the book here that stands for it */
  const hartaId = new Map<string, string>();
  const harta = (id: string): string => hartaId.get(id) ?? id;
  const titujtKetu = g.titujtEHequr ?? [], lidhurKetu = new Set(g.lidhjet ?? []);

  const libraEKopjes = kopja.libra.map(leroLiber);
  /** The book here that this one of the copy clearly is: the only one with its name on each side, and not a book that the copy holds itself. A join
   *  cannot be undone, so with any doubt there are two books. */
  const sipasEmrit = (l: RreshtiLiber): string | undefined => {
    const emri = emriPerBashkim(l);
    if (emri === null || lidhurKetu.has(l.id) || titujtKetu.some((t) => t.id === l.id)) return undefined;
    const ketu = [...rreshtatKetu.values()].filter((r) => emriPerBashkim(r) === emri), neKopje = libraEKopjes.filter((r) => r && emriPerBashkim(r) === emri);
    return ketu.length === 1 && neKopje.length === 1 && !libraEKopjes.some((r) => r?.id === ketu[0].id) ? ketu[0].id : undefined;
  };
  /** Books of this phone whose place, or whose being unread, stays although the copy was ahead (rule 42). */
  const teLena = new Set<string>();
  const unazat = [...g.tehequrit]; // the rings that no book on the shelf says for itself
  for (const l of libraEKopjes) {
    if (!l) { p.teAnashkaluara++; continue; }
    const njejti = libraId.has(l.id) ? l.id : (l.burimi ? sipasBurimit.get(l.burimi) : undefined) ?? sipasEmrit(l);
    if (njejti !== undefined) {
      hartaId.set(l.id, njejti);
      const ketu = rreshtatKetu.get(njejti);
      if (l.mbaruar !== null && ketu && !ketu.mbaruar) {
        const hapur = kaPozicion.has(njejti);
        if (hapur) teLena.add(njejti);
        // The same id speaks for itself: it may have been marked unread after the copy was made. Another row of the same book (by key or by name) never
        // had the mark. Not opened here yet, it takes it as it takes the place; opened here, it goes on unread and only the ring is kept, as when a
        // finished book is added again (rule 127).
        if (njejti !== l.id && !unazat.some((x) => iNjejtiLiber(x, ketu))) {
          if (hapur) unazat.push({ id: njejti, mbaruar: l.mbaruar, ...(ketu.burimi ? { burimi: ketu.burimi } : {}) });
          else plan.mbaruar.push({ id: njejti, kur: l.mbaruar });
        }
      }
      continue;
    }
    // A book that was removed here comes back as itself, with its old id and the name it has here (rule 127), as when it is added again. The file's
    // own id wins when something on this phone still points at it: a restore moves no row that is here already (rule 42).
    const falas = l.burimi && !lidhurKetu.has(l.id) ? l.burimi : null;
    const emri = titujtKetu.find((t) => t.id === l.id) ?? (falas ? titujtKetu.find((t) => t.burimi === falas && !libraId.has(t.id)) : undefined);
    const id = emri?.id ?? (falas ? idEMbaruar(g.tehequrit, falas, (x) => libraId.has(x)) : null) ?? l.id;
    plan.libra.push({ ...l, id, ...(emri ? { titulli: emri.titulli, autori: emri.autori } : {}) });
    libraId.add(id); hartaId.set(l.id, id);
    if (l.burimi) sipasBurimit.set(l.burimi, id);
    p.libra++;
    if (l.lloji !== 'leter') p.libraPaSkedar++;
  }
  // A removed book's name from the file (rule 126). When its free book stands here under another id, or the name of the same book (the free one,
  // or the very same file) is kept here under one, the rows follow that id, as the rows of `libra` do. A name kept here under its own id stays
  // apart: one file can stand twice on a shelf.
  const nga = pastroTitujtEHequr(kopja.titujtEHequr);
  p.teAnashkaluara += nga.demtuar;
  for (const t of nga.titujt) {
    if (libraId.has(t.id) || hartaId.has(t.id) || titujtKetu.some((x) => x.id === t.id)) continue;
    const tjeter = (t.burimi ? sipasBurimit.get(t.burimi) : undefined)
      ?? titujtKetu.find((x) => (t.burimi ? x.burimi === t.burimi : !!t.gjurma && x.gjurma === t.gjurma && x.lloji === t.lloji))?.id;
    if (tjeter !== undefined) hartaId.set(t.id, tjeter);
  }
  for (const x of kopja.pozicionet) {
    const r = leroPozicion(x);
    if (!r) { p.teAnashkaluara++; continue; }
    const id = harta(r.liber_id), ketu = perqindjaKetu.get(id);
    if (ketu !== undefined && nePerqind(r.perqind) > nePerqind(ketu)) teLena.add(id);
    if (!libraId.has(id) || kaPozicion.has(id)) continue;
    kaPozicion.add(id);
    plan.pozicionet.push({ ...r, liber_id: id });
  }
  for (const x of kopja.idete) {
    const r = leroIde(x);
    if (!r) { p.teAnashkaluara++; continue; }
    if (ideteId.has(r.id)) continue;
    ideteId.add(r.id);
    plan.idete.push({ ...r, liber_id: harta(r.liber_id) });
    p.idete++;
  }
  for (const x of kopja.rikujtimet) {
    const r = leroRikujtim(x);
    if (!r) { p.teAnashkaluara++; continue; }
    if (!ideteId.has(r.ide_id) || kaRikujtim.has(r.ide_id)) continue;
    kaRikujtim.add(r.ide_id);
    plan.rikujtimet.push(r);
  }
  for (const x of kopja.seancat) {
    const r = leroSeance(x);
    if (!r) { p.teAnashkaluara++; continue; }
    if (seancatId.has(r.id)) continue;
    seancatId.add(r.id);
    plan.seancat.push({ ...r, liber_id: harta(r.liber_id) });
    p.seancat++;
  }
  for (const x of kopja.planet) {
    const r = leroPlan(x);
    if (!r) { p.teAnashkaluara++; continue; }
    if (planetId.has(r.id)) continue; // an action may point to an idea that is not here (rule 28)
    planetId.add(r.id);
    plan.planet.push({ ...r, liber_id: harta(r.liber_id) });
    p.planet++;
  }
  for (const x of kopja.vazot) {
    const r = leroVazo(x);
    if (!r) { p.teAnashkaluara++; continue; }
    if (vazotId.has(r.id)) continue;
    const liberId = r.liber_id === null ? null : harta(r.liber_id);
    if ((liberId !== null && vazotLiber.has(liberId)) || (r.celesi_falas !== null && vazotCelesi.has(r.celesi_falas))) { p.vazotMeVend++; continue; } // rule 36
    vazotId.add(r.id);
    if (liberId !== null) vazotLiber.add(liberId);
    if (r.celesi_falas !== null) vazotCelesi.add(r.celesi_falas);
    plan.vazot.push({ ...r, liber_id: liberId });
    p.vazot++;
  }
  if (teLena.size > 0) p.vendetELena = teLena.size;
  // A book that stands on this phone's shelf says for itself whether it was read (rule 114).
  const teRinj = pastroTeHequrit(kopja.tehequrit).map((l) => ({ ...l, id: harta(l.id) })).filter((l) => !g.tehequrit.some((x) => iNjejtiLiber(x, l)) && !neTelefon.some((x) => iNjejtiLiber(x, l)));
  if (unazat.length + teRinj.length > g.tehequrit.length) plan.tehequrit = [...unazat, ...teRinj];
  // Names: a book that is on the shelf now needs none; one from the file is taken only for a book that has rows here and no name yet.
  const perdorur = new Set([...(g.lidhjet ?? []), ...plan.idete.map((r) => r.liber_id), ...plan.planet.map((r) => r.liber_id), ...plan.vazot.flatMap((r) => r.liber_id ?? [])]);
  const mbeten = titujtKetu.filter((t) => !libraId.has(t.id) || !!t.gjurma);
  const teMarre = nga.titujt.filter((t) => !libraId.has(t.id) && harta(t.id) === t.id && perdorur.has(t.id) && !mbeten.some((x) => x.id === t.id));
  if (teMarre.length || mbeten.length !== titujtKetu.length) plan.titujtEHequr = [...mbeten, ...teMarre];
  return plan;
}

// ---- Phase 8: reading traces

/** One book on the shelf and off it: the same id, or for a free book the same key (downloaded again it has a new id). */
type LiberIShenuar = { id: string; burimi?: string | null };
const iNjejtiLiber = (a: LiberIShenuar, b: LiberIShenuar): boolean => a.id === b.id || (!!a.burimi && a.burimi === b.burimi);

/** The finished books that left the shelf, from a backup or from the stored text; a damaged one is passed over, and each book counts once. */
export function pastroTeHequrit(x: unknown): LiberIHequr[] {
  if (!Array.isArray(x)) return [];
  const dalje: LiberIHequr[] = [], celesat = new Set<string>();
  for (const l of x) {
    if (!eshteObjekt(l) || !idEVlefshme(l.id) || kohaValide(l.mbaruar) === null) continue;
    const burimi = typeof l.burimi === 'string' && l.burimi ? l.burimi : null, te = [`i:${l.id}`, ...(burimi ? [`b:${burimi}`] : [])];
    if (te.some((c) => celesat.has(c))) continue;
    te.forEach((c) => celesat.add(c));
    dalje.push({ id: l.id, mbaruar: l.mbaruar as Kur, ...(burimi ? { burimi } : {}) });
  }
  return dalje;
}
export function lexoTeHequrit(tekst: string | null | undefined): LiberIHequr[] {
  if (typeof tekst !== 'string') return [];
  try { return pastroTeHequrit(JSON.parse(tekst)); } catch { return []; }
}
/** The list after a book left the shelf, as text to store; null when it stays as it is (the book was not finished). Its own mark is the newer word. */
export function meTeHequrin(tekst: string | null | undefined, r: LiberIShenuar & { mbaruar: Kur | null }): string | null {
  if (r.mbaruar === null || kohaValide(r.mbaruar) === null) return null;
  return JSON.stringify([...lexoTeHequrit(tekst).filter((l) => !iNjejtiLiber(l, r)), { id: r.id, mbaruar: r.mbaruar, ...(r.burimi ? { burimi: r.burimi } : {}) }]);
}
/** The list once a book on the shelf was marked read or unread, or null when it was not in it: from then on the book itself says whether it has a ring. */
export function paTeHequrin(tekst: string | null | undefined, r: LiberIShenuar): string | null {
  const te = lexoTeHequrit(tekst), mbeten = te.filter((l) => !iNjejtiLiber(l, r));
  return mbeten.length === te.length ? null : JSON.stringify(mbeten);
}

/** A pot of the plan whose book was read, as the book it stands for; null when it was not read or names no book. */
export type VazoELexuar = Pick<RreshtiVazo, 'liber_id' | 'celesi_falas' | 'mbaruar'>;
export function liberiIVazos(v: VazoELexuar): LiberIHequr | null {
  const id = v.liber_id ?? v.celesi_falas;
  return id && typeof v.mbaruar === 'string' ? { id, mbaruar: v.mbaruar, ...(v.celesi_falas ? { burimi: v.celesi_falas } : {}) } : null;
}

/** The traces for the figure from the time columns, the ideas with their place, the finished books on the shelf and those that left it: oldest
 *  first, nothing else. Unreadable times stay (the figure ignores them); an idea whose place cannot be read lives in Koka, as everywhere else
 *  (`rreshtNeIde`). A book that is on the shelf again (from a backup) speaks for itself. `mbaruarTeHequr`: the books of `tehequrit` that count,
 *  without those that a read pot of the plan names. */
export function gjurmetNgaKolonat(seancat: readonly unknown[], idete: readonly { kapur: unknown; vendi: unknown }[], veprimet: readonly unknown[], librat: readonly (LiberIShenuar & { mbaruar: unknown })[], tehequrit: readonly LiberIHequr[], vazot: readonly VazoELexuar[] = []): GjurmetELeximit {
  const krahaso = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const rendit = (v: readonly unknown[]): Kur[] => v.filter((x): x is string => typeof x === 'string').sort(krahaso);
  const ide = idete.flatMap(({ kapur, vendi }) => (typeof kapur === 'string' ? [{ kur: kapur, vendi: vendiIVlefshem(vendi) ? vendi : 'koka' } as const] : []));
  // Each book once: the shelf first, then the list of those that left it, then the plan (a book taken off the shelf before 1.7.0 is known only there).
  const libratEMbaruar: (LiberIShenuar & { mbaruar: unknown })[] = [...librat];
  const shto = (lista: readonly LiberIHequr[]) => lista.filter((l) => !libratEMbaruar.some((x) => iNjejtiLiber(x, l)) && !!libratEMbaruar.push(l));
  const teHequr = shto(tehequrit), tePlanit = vazot.flatMap((v) => liberiIVazos(v) ?? []);
  const ngaPlani = shto(tePlanit).map((l) => l.mbaruar);
  const mbaruarTeHequr = teHequr.filter((l) => !tePlanit.some((x) => iNjejtiLiber(x, l))).map((l) => ({ id: l.id, kur: l.mbaruar, ...(l.burimi ? { burimi: l.burimi } : {}) })).sort((a, b) => krahaso(a.kur, b.kur));
  return { seancat: rendit(seancat), idete: ide.sort((a, b) => krahaso(a.kur, b.kur)), veprimet: rendit(veprimet),
    mbaruar: rendit(libratEMbaruar.map((l) => l.mbaruar)), ...(ngaPlani.length ? { ngaPlani } : {}), ...(mbaruarTeHequr.length ? { mbaruarTeHequr } : {}) };
}

// ---- 1.10.0: the names of removed books (rules 126 and 127)

const GJURMA_E_VLEFSHME = /^[0-9a-f]{64}$/;

/** The kept names, from a backup or from the stored text. A damaged entry is passed over and counted; each book counts once. */
export function pastroTitujtEHequr(x: unknown): { titujt: TitulliIHequr[]; demtuar: number } {
  const titujt: TitulliIHequr[] = [], idet = new Set<string>();
  let demtuar = 0;
  for (const t of Array.isArray(x) ? x : []) {
    const o = eshteObjekt(t) ? t : {};
    const titulli = pastroTitullinEVazos(o.titulli), autori = tekstOpsional(o.autori), burimi = tekstOpsional(o.burimi), gjurma = tekstOpsional(o.gjurma);
    if (!idEVlefshme(o.id) || titulli === '' || autori === DAMAGED || burimi === DAMAGED || gjurma === DAMAGED
      || (gjurma !== null && !GJURMA_E_VLEFSHME.test(gjurma)) || (o.lloji !== 'pdf' && o.lloji !== 'epub' && o.lloji !== 'leter')) { demtuar++; continue; }
    if (idet.has(o.id)) continue;
    idet.add(o.id);
    titujt.push({ id: o.id, titulli, autori: tekstOseNull(autori), lloji: o.lloji, ...(burimi ? { burimi } : {}), ...(gjurma ? { gjurma } : {}) });
  }
  return { titujt, demtuar };
}
export function lexoTitujtEHequr(tekst: string | null | undefined): TitulliIHequr[] {
  if (typeof tekst !== 'string') return [];
  try { return pastroTitujtEHequr(JSON.parse(tekst)).titujt; } catch { return []; }
}

export function titulliIHequrNga(r: RreshtiLiber, gjurma?: string): TitulliIHequr {
  return { id: r.id, titulli: r.titulli, autori: r.autori ?? null, lloji: llojiNgaRreshti(r.lloji), ...(r.burimi ? { burimi: r.burimi } : {}), ...(gjurma ? { gjurma } : {}) };
}

/** Only the names that are still needed: the book has a sentence, an action or a place in the plan here and is not on the shelf. */
export function titujtNePerdorim(titujt: readonly TitulliIHequr[], perdorur: ReadonlySet<string>, neRaft: ReadonlySet<string>): TitulliIHequr[] {
  return titujt.filter((t) => perdorur.has(t.id) && !neRaft.has(t.id));
}

/** The book a row points to, as the screens say it: from the shelf, else from the kept name (`hequr`), else nameless as before 1.10.0. */
export function emriILidhjes(liberId: string, neRaft: { titulli: string | null | undefined; autori?: string | null }, titujt: ReadonlyMap<string, TitulliIHequr>): { titulliLibrit: string | null; autoriLibrit: string | null; hequr?: true } {
  if (typeof neRaft.titulli === 'string') return { titulliLibrit: neRaft.titulli, autoriLibrit: neRaft.autori ?? null };
  const t = titujt.get(liberId);
  return t ? { titulliLibrit: t.titulli, autoriLibrit: t.autori, hequr: true } : { titulliLibrit: null, autoriLibrit: null };
}
export function sipasIdse(titujt: readonly TitulliIHequr[]): Map<string, TitulliIHequr> { return new Map(titujt.map((t) => [t.id, t])); }

/** The removed book that this new copy is (rule 127): a download by its key, a picked file by its very bytes. Never one whose id or free book
 *  is on the shelf already. */
export function gjejTeHequrin(titujt: readonly TitulliIHequr[], i: { burimi?: string; gjurma?: string; lloji: 'pdf' | 'epub' }, libra: readonly RreshtiLiber[]): TitulliIHequr | null {
  return titujt.find((t) => !libra.some((l) => l.id === t.id || (!!t.burimi && l.burimi === t.burimi))
    && (i.burimi ? t.burimi === i.burimi : !!i.gjurma && t.gjurma === i.gjurma && t.lloji === i.lloji)) ?? null;
}

/** The book without a file that had these very bytes on this phone. */
export function qePretGjurmen(titujt: readonly TitulliIHequr[], libra: readonly RreshtiLiber[], lloji: 'pdf' | 'epub', gjurma: string | undefined): RreshtiLiber | null {
  return (gjurma && libra.find((l) => !l.skedari && l.lloji === lloji && titujt.some((t) => t.id === l.id && t.gjurma === gjurma))) || null;
}

/** The old id of a free book that was finished here and removed without a sentence or an action, so that no name of it was kept: its reading time and
 *  its ring still know it (rule 127). An entry that only the plan had has the key itself for an id, and that is no book's id. */
export function idEMbaruar(tehequrit: readonly LiberIHequr[], burimi: string | undefined, neRaft: (id: string) => boolean): string | null {
  return (burimi && tehequrit.find((l) => l.burimi === burimi && l.id !== burimi && !neRaft(l.id))?.id) || null;
}

/** The new book as the old one: its id and the name it had. It starts from the beginning, unfinished; the file keeps its own name on disk. */
export function ringjall(liber: Liber, t: TitulliIHequr): Liber {
  return { ...liber, id: t.id, titulli: t.titulli, autori: t.autori, burimi: t.burimi ?? liber.burimi ?? null };
}

// ---- 1.10.0: a full phone or browser (rule 142)

export const GABIM_PA_VEND_UEB = 'S’ka vend në shfletues. Hiq një libër dhe provo përsëri.';
export { VENDI_PER_NJE_SHKRIM, eshtePaVend, mesazhiPaVend };
export function eshteKuotaEPlote(e: unknown): boolean {
  return /quota/i.test(e instanceof GabimDepoje ? e.detaji ?? '' : e instanceof Error || (typeof e === 'object' && e !== null) ? `${(e as Error).name}: ${(e as Error).message}` : String(e));
}

// ---- 1.10.0: the errors the app caught (rule 139)

const prejTekstit = (x: unknown): string => (typeof x === 'string' ? x : '');

/** The stored list; anything damaged is left out. Never throws. */
export function pareGabimet(tekst: string | null | undefined): GabimIShenuar[] {
  let v: unknown;
  try { v = JSON.parse(tekst ?? ''); } catch { return []; }
  if (!Array.isArray(v)) return [];
  return v.flatMap((x): GabimIShenuar[] => {
    if (!eshteObjekt(x) || kohaValide(x.kur) === null || typeof x.mesazhi !== 'string') return [];
    return [{
      kur: x.kur as Kur, vendi: prejTekstit(x.vendi), mesazhi: x.mesazhi, versioni: prejTekstit(x.versioni),
      rruga: Array.isArray(x.rruga) ? x.rruga.filter((r): r is string => typeof r === 'string') : [],
      sa: Number.isInteger(x.sa) && (x.sa as number) > 0 ? (x.sa as number) : 1,
    }];
  }).slice(0, GABIME_MAKS);
}

/** Newest first. The same place and message in a row is one row, counted. Only what `pastroMesazhin` and `rrugaEGabimit` leave is kept. */
export function shtoGabimin(lista: readonly GabimIShenuar[], vendi: string, e: unknown, kur: Kur, versioni: string): GabimIShenuar[] {
  const g: GabimIShenuar = { kur, vendi: pastroMesazhin(String(vendi)).slice(0, 40), mesazhi: pastroMesazhin(e), rruga: rrugaEGabimit(e), versioni, sa: 1 };
  const [i, ...tjeret] = lista;
  if (i && i.vendi === g.vendi && i.mesazhi === g.mesazhi) return [{ ...g, sa: i.sa + 1 }, ...tjeret];
  return [g, ...lista].slice(0, GABIME_MAKS);
}

/** One write at the most in this time: a drawing that fails in a loop must not write the file dozens of times a second. */
export const GABIMET_PUSHIMI_MS = 1000;

/** The list itself, over one stored text. The first error is written at once (the app may die), the rest of a burst once, at the end of the
 *  pause. Never throws, whatever `lexo` and `shkruaj` do. */
export function regjistriMbi(lexo: () => string | null, shkruaj: (tekst: string) => void, versioni: string): RegjistriIGabimeve {
  let lista: GabimIShenuar[] | null = null;
  let shkruarMe = -Infinity;
  let pritja: ReturnType<typeof setTimeout> | null = null;
  const merr = (): GabimIShenuar[] => {
    if (lista === null) { try { lista = pareGabimet(lexo()); } catch { lista = []; } }
    return lista;
  };
  const tani_ = (): void => {
    if (pritja !== null) { clearTimeout(pritja); pritja = null; }
    shkruarMe = Date.now();
    try { shkruaj(JSON.stringify(lista ?? [])); } catch (e) { console.warn('gabimet nuk u ruajtën:', e); }
  };
  return {
    shto(vendi, e) {
      try {
        lista = shtoGabimin(merr(), vendi, e, tani(), versioni);
        if (pritja !== null) return;
        const mbetet = shkruarMe + GABIMET_PUSHIMI_MS - Date.now();
        if (mbetet <= 0) tani_(); else pritja = setTimeout(tani_, Math.min(mbetet, GABIMET_PUSHIMI_MS));
      } catch { /* the error being written down matters more than this one */ }
    },
    async lista() { return merr().map((g) => ({ ...g, rruga: [...g.rruga] })); },
    async pastro() { lista = []; tani_(); },
  };
}
