// Contract: the free shelf, phase 5 (and `shkarkoPerseri`, phase 7). Owner: orchestrator. Implemented by src/rafti/ (owner te-dhenat); the screen is src/ekranet/.
// Sources checked on 6 Dec 2026: Gutenberg file links `https://www.gutenberg.org/ebooks/<id>.epub3.images`; the Gutendex catalogue
// `https://gutendex.com/books?search=`; Albanian works live on the multilingual wikisource.org (no sq. subdomain), searched through
// `https://wikisource.org/w/api.php` and exported as EPUB by WS Export: `https://ws-export.wmcloud.org/?format=epub-3&lang=mul&page=<title>`
// (only `page` starts an export; `title` alone shows the form).
import type { Liber } from './modeli';
import type { KodiFushes } from './plani';

export type BurimiFalas = 'gutenberg' | 'wikisource';
export const EMRI_I_BURIMIT: Record<BurimiFalas, string> = { gutenberg: 'Gutenberg', wikisource: 'Wikisource' };

/** A free book, from the curated shelf or from a search. */
export interface LiberFalas {
  /** Stable key, stored as `Liber.burimi` once downloaded: `gutenberg:<id>` or `wikisource:mul:<page title with spaces>`. */
  celesi: string;
  burimi: BurimiFalas;
  titulli: string;
  /** "Marcus Aurelius" (given name first); null when the source does not say. */
  autori: string | null;
  /** ISO 639-1 code of the text ('en', 'sq', ...); null when unknown. Shown with `emriIGjuhes`. */
  gjuha: string | null;
  /** Curated books only: one Albanian line on why it is worth reading. */
  pershkrimi?: string;
  /** The book's page on the source's site, for a person to open in the browser when the download fails. */
  faqja: string;
  /** Curated books only (phase 6): the field and subdivision the book belongs to, for the plan's suggestions. */
  vendi?: { fusha: KodiFushes; nendarja: string };
}

export interface SeksionIRaftit { titulli: string; librat: LiberFalas[]; }

/** Searching and downloading. Every failure is a GabimDepoje (depo.ts) with a message ready to show. */
export interface RaftiFalas {
  /** Trimmed query; empty gives []. At most KERKIMI_MAKS results. Gutenberg: only public-domain books that have an EPUB.
   *  Wikisource: main pages only (no "Title/Chapter" subpages). A `sinjali` that aborts rejects with GabimDepoje too. */
  kerko(burimi: BurimiFalas, pyetja: string, sinjali?: AbortSignal): Promise<LiberFalas[]>;
  /** Downloads the EPUB and puts it on the shelf with `depo.shtoLiber(skedari, { titulli, autori, burimi: celesi })`.
   *  A book already on the shelf with the same `celesi` is returned as it is, with no second download, unless it has no file
   *  (phase 7, restored from a backup): then the file is downloaded and attached to that book.
   *  Refuses a file over MADHESIA_MAKS_LIBRIT and anything that is not an EPUB (an HTML page, a bot check) before touching the store. */
  shkarko(l: LiberFalas, sinjali?: AbortSignal): Promise<Liber>;
  /** Phase 7: "Shkarko përsëri" in Biblioteka, for a free book that came back from a backup without its file. Same as `shkarko` for
   *  the book's `burimi`, keeping its title and author. Refuses (GabimDepoje) a book without `burimi`. */
  shkarkoPerseri(liber: Liber, sinjali?: AbortSignal): Promise<Liber>;
}

export const KERKIMI_MAKS = 20;
export const KOHA_MAKS_KERKIMIT_MS = 15_000;
export const KOHA_MAKS_SHKARKIMIT_MS = 120_000;

const GJUHET: Record<string, string> = {
  sq: 'shqip', en: 'anglisht', it: 'italisht', fr: 'frëngjisht', de: 'gjermanisht', es: 'spanjisht',
  el: 'greqisht', la: 'latinisht', pt: 'portugalisht', ru: 'rusisht', tr: 'turqisht',
};
/** 'en' -> 'anglisht'; an unknown code is shown as it is, in capitals; null -> null. */
export function emriIGjuhes(kodi: string | null): string | null {
  if (!kodi) return null;
  return GJUHET[kodi.toLowerCase()] ?? kodi.toUpperCase();
}

type Ku = `${KodiFushes}/${string}`;
const vendiNga = (ku: Ku) => { const [fusha, nendarja] = ku.split('/'); return { fusha: fusha as KodiFushes, nendarja }; };
const gutenberg = (id: number, titulli: string, autori: string, pershkrimi: string, ku: Ku): LiberFalas => ({
  celesi: `gutenberg:${id}`, burimi: 'gutenberg', titulli, autori, gjuha: 'en', pershkrimi, faqja: `https://www.gutenberg.org/ebooks/${id}`, vendi: vendiNga(ku),
});
const wikisource = (faqja: string, autori: string, pershkrimi: string, ku: Ku): LiberFalas => ({
  celesi: `wikisource:mul:${faqja}`, burimi: 'wikisource', titulli: faqja, autori, gjuha: 'sq', pershkrimi,
  faqja: `https://wikisource.org/wiki/${encodeURIComponent(faqja.replace(/ /g, '_'))}`, vendi: vendiNga(ku),
});

/** The curated shelf. Every Gutenberg number was checked against its catalogue page on 6 Dec 2026; the Wikisource titles are pages of
 *  wikisource.org found the same day. Only books whose author and translator died more than 70 years ago: public domain in Albania and
 *  the EU too, not only in the USA (Gutendex's `copyright: false` is the US status). Siddhartha (Hesse, d. 1962) and Giles' Art of War
 *  (d. 1958) were left out for that reason. Gutenberg books are in English: translation is outside the plan for now (docs/PLANI.md). */
export const RAFTI_I_KURUAR: readonly SeksionIRaftit[] = [
  {
    titulli: 'Në shqip',
    librat: [
      wikisource('Bagëti e Bujqësija', 'Naim Frashëri', 'Poema e fshatit dhe e dashurisë për vendin (1886).', 'bota/natyra'),
      wikisource('Fjalët e Qiririt', 'Naim Frashëri', 'Qiriri që digjet për të ndriçuar të tjerët.', 'mendja/kuptimi'),
      wikisource('Historia e Skënderbeut', 'Naim Frashëri', 'Epopeja e Naimit për Skënderbeun (1898).', 'bota/historia'),
    ],
  },
  {
    titulli: 'Mendja e qetë',
    librat: [
      gutenberg(2680, 'Meditations', 'Marcus Aurelius', 'Shënimet e një perandori për veten: si të jesh i qetë dhe i drejtë.', 'mendja/qetesia'),
      gutenberg(45109, 'The Enchiridion', 'Epiktet', 'Doracaku i stoikëve: dallo çfarë varet nga ti dhe çfarë jo.', 'mendja/qetesia'),
      gutenberg(4507, 'As a Man Thinketh', 'James Allen', 'Libër i shkurtër: mendimet tona i japin formë jetës.', 'mendja/psikologjia'),
    ],
  },
  {
    titulli: 'Koha dhe puna',
    librat: [
      gutenberg(2274, 'How to Live on 24 Hours a Day', 'Arnold Bennett', 'Si ta përdorësh kohën pas punës për të rritur mendjen.', 'produktiviteti/zakonet'),
      gutenberg(148, 'The Autobiography of Benjamin Franklin', 'Benjamin Franklin', 'Jeta e Franklinit dhe plani i tij me 13 virtyte.', 'produktiviteti/disiplina'),
      gutenberg(2944, 'Essays — First Series', 'Ralph Waldo Emerson', 'Ese, mes tyre "Mbështetja te vetja" (Self-Reliance).', 'mendja/kuptimi'),
      gutenberg(205, 'Walden', 'Henry David Thoreau', 'Dy vjet pranë një liqeni: të jetosh thjesht dhe me vëmendje.', 'bota/natyra'),
    ],
  },
  {
    titulli: 'Pushteti dhe qyteti',
    librat: [
      gutenberg(1232, 'The Prince', 'Niccolò Machiavelli', 'Si fitohet dhe si mbahet pushteti.', 'biznesi/drejtimi'),
      gutenberg(1497, 'The Republic', 'Platoni', 'Çfarë është drejtësia dhe si do të ishte qyteti i mirë.', 'mendja/kuptimi'),
    ],
  },
];
