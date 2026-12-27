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

/** As many as the catalogue sends in one answer; when a list has this many, the screen says that there may be more. */
export const KERKIMI_MAKS = 32;
export const KOHA_MAKS_KERKIMIT_MS = 15_000;
/** Until the first bytes of a book arrive. */
export const KOHA_MAKS_SHKARKIMIT_MS = 120_000;
/** While they arrive, as long as it takes; this long without a single one ends it (rule 32). */
export const KOHA_PA_BAJT_MS = 30_000;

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

/** The curated shelf. The rule: everyone whose words are in the file (author, translator, writer of an introduction or notes) died more
 *  than 70 years ago, so the book is public domain in Albania and the EU too, not only in the USA (Gutendex's `copyright: false` is the US
 *  status). `docs/RAFTI.md` names those people with their years, book by book, and what was left out and why; a test holds the two lists
 *  together, so a book enters both or neither. On 22 Dec 2026 every Gutenberg file here was downloaded and its front matter read; the
 *  Wikisource pages were read, not their exported EPUB. Every subdivision of the plan (plani.ts) has at least one book.
 *  Gutenberg books are in English: translation is outside the plan for now (docs/PLANI.md). */
export const RAFTI_I_KURUAR: readonly SeksionIRaftit[] = [
  {
    titulli: 'Në shqip',
    librat: [
      wikisource('Bagëti e Bujqësija', 'Naim Frashëri', 'Poema e fshatit dhe e dashurisë për vendin (1886).', 'bota/natyra'),
      wikisource('Parajsa', 'Naim Frashëri', 'Vargje për dijen, virtytin dhe mëmëdheun (1894).', 'mendja/kuptimi'),
      wikisource('Fjalët e Qiririt', 'Naim Frashëri', 'Një vjershë e vetme: qiriri që digjet për të ndriçuar të tjerët.', 'mendja/kuptimi'),
      wikisource('Historia e Skënderbeut', 'Naim Frashëri', 'Epopeja e Naimit (1898). Te burimi janë vetëm pesë këngët e para.', 'bota/historia'),
    ],
  },
  {
    titulli: 'Mendja e qetë',
    librat: [
      gutenberg(2680, 'Meditations', 'Marcus Aurelius', 'Shënimet e një perandori për veten: si të jesh i qetë dhe i drejtë.', 'mendja/qetesia'),
      gutenberg(10661, 'Discourses (Selection) and Encheiridion', 'Epiktet', 'Doracaku i stoikëve dhe bisedat: dallo çfarë varet nga ti dhe çfarë jo.', 'mendja/qetesia'),
      gutenberg(64576, 'Minor Dialogues', 'Seneka', 'Për jetën e shkurtër, zemërimin dhe qetësinë e shpirtit.', 'mendja/qetesia'),
      gutenberg(216, 'The Tao Teh King', 'Lao Tzu', 'Libri i Rrugës: 81 pjesë të shkurtra për thjeshtësinë.', 'mendja/qetesia'),
      gutenberg(2017, 'The Dhammapada', 'Buda (sipas traditës)', 'Vargje të lashta për mendjen, zemërimin dhe lumturinë.', 'mendja/qetesia'),
      gutenberg(4507, 'As a Man Thinketh', 'James Allen', 'Libër i shkurtër: mendimet tona i japin formë jetës.', 'mendja/psikologjia'),
      gutenberg(75333, 'On Dreams', 'Sigmund Freud', 'Libër i shkurtër: çfarë mendonte Frojdi për ëndrrat.', 'mendja/psikologjia'),
      gutenberg(58585, 'The Prophet', 'Kahlil Gibran', 'Fjalë poetike për dashurinë, punën, fëmijët dhe lirinë.', 'mendja/kuptimi'),
    ],
  },
  {
    titulli: 'Koha dhe puna',
    librat: [
      gutenberg(2274, 'How to Live on 24 Hours a Day', 'Arnold Bennett', 'Si ta përdorësh kohën pas punës për të rritur mendjen.', 'produktiviteti/zakonet'),
      gutenberg(36338, 'Memoirs of Benjamin Franklin, Volume 1', 'Benjamin Franklin', 'Jeta e Franklinit nga dora e tij dhe plani me 13 virtyte.', 'produktiviteti/disiplina'),
      gutenberg(935, 'Self-Help', 'Samuel Smiles', 'Jetë njerëzish që ia dolën me punë dhe këmbëngulje.', 'produktiviteti/disiplina'),
      gutenberg(37423, 'How We Think', 'John Dewey', 'Si mendojmë dhe si mësohet të menduarit i kujdesshëm.', 'produktiviteti/te-mesuarit'),
      gutenberg(16287, 'Talks to Teachers on Psychology', 'William James', 'Vëmendja, zakoni dhe kujtesa, të shpjeguara për mësues.', 'produktiviteti/te-mesuarit'),
      gutenberg(2944, 'Essays — First Series', 'Ralph Waldo Emerson', 'Ese, mes tyre «Mbështetja te vetja» (Self-Reliance).', 'mendja/kuptimi'),
      gutenberg(205, 'Walden', 'Henry David Thoreau', 'Dy vjet pranë një liqeni: të jetosh thjesht dhe me vëmendje.', 'bota/natyra'),
    ],
  },
  {
    titulli: 'Trupi dhe pushimi',
    librat: [
      gutenberg(1022, 'Walking', 'Henry David Thoreau', 'Ese për ecjen e gjatë në natyrë.', 'trupi/levizja'),
      gutenberg(4337, 'Power Through Repose', 'Annie Payson Call', 'Si të pushosh dhe të flesh pa tension. Libër i vjetër, jo këshillë mjekësore.', 'trupi/gjumi'),
      gutenberg(30660, 'Discourses on a Sober and Temperate Life', 'Luigi Cornaro', 'Një venecian për të ngrënë pak dhe me masë. Libër i vjetër, jo këshillë mjekësore.', 'trupi/ushqimi'),
    ],
  },
  {
    titulli: 'Njerëzit afër',
    librat: [
      gutenberg(908, 'Parents and Children', 'George Bernard Shaw', 'Ese therëse: fëmija nuk është pronë e prindit.', 'njerezit/familja'),
      gutenberg(2808, 'On Friendship and Old Age', 'Ciceroni', 'Çfarë është miqësia e vërtetë dhe si plaket njeriu mirë.', 'njerezit/miqesia'),
      gutenberg(65638, 'The Principles of the Art of Conversation', 'J. P. Mahaffy', 'Çfarë e bën një bisedë të mirë, me dy veta dhe me shumë.', 'njerezit/komunikimi'),
      gutenberg(10731, 'The Art of Controversy', 'Arthur Schopenhauer', 'Dredhitë e debatit, që t’i njohësh kur t’i bëjnë.', 'njerezit/komunikimi'),
    ],
  },
  {
    titulli: 'Paraja dhe tregtia',
    librat: [
      gutenberg(43855, 'The Way to Wealth', 'Benjamin Franklin', 'Pak faqe me fjalë të urta për punën dhe kursimin.', 'paraja/kursimi'),
      gutenberg(636, 'Extraordinary Popular Delusions, Volume 1', 'Charles Mackay', 'Flluskat e mëdha të parasë, nga Misisipi te tulipanët.', 'paraja/investimi'),
      gutenberg(60979, 'Reminiscences of a Stock Operator', 'Edwin Lefèvre', 'Jeta e një lojtari burse: si fitohet e si humbet.', 'paraja/investimi'),
      gutenberg(34258, 'Acres of Diamonds', 'Russell H. Conwell', 'Fjalim i njohur: mundësia është shpesh aty ku je.', 'paraja/puna'),
      gutenberg(8581, 'The Art of Money Getting', 'P. T. Barnum', 'Rregulla të shkurtra për punën, borxhin dhe tregtinë.', 'paraja/puna'),
      gutenberg(29562, 'The Clock that Had no Hands', 'Herbert Kaufman', 'Njëzet ese të shkurtra për reklamën dhe shitjen.', 'biznesi/shitja'),
      gutenberg(6435, 'The Principles of Scientific Management', 'Frederick Winslow Taylor', 'Libri që nisi drejtimin e punës me matje.', 'biznesi/drejtimi'),
    ],
  },
  {
    titulli: 'Pushteti dhe qyteti',
    librat: [
      gutenberg(1232, 'The Prince', 'Niccolò Machiavelli', 'Si fitohet dhe si mbahet pushteti.', 'biznesi/drejtimi'),
      gutenberg(44024, 'The Book of War', 'Sun Tzu, Wu Tzu', 'Arti i luftës, në përkthimin e Calthrop-it.', 'biznesi/strategjia'),
      gutenberg(1497, 'The Republic', 'Platoni', 'Çfarë është drejtësia dhe si do të ishte qyteti i mirë.', 'mendja/kuptimi'),
    ],
  },
  {
    titulli: 'Shqipëria dhe bota',
    librat: [
      gutenberg(19669, 'Twenty Years of Balkan Tangle', 'Edith Durham', 'Ballkani dhe Shqipëria para Luftës së Parë, nga kush i pa vetë.', 'bota/historia'),
      gutenberg(39684, 'Albania: A Narrative of Recent Travel', 'E. F. Knight', 'Udhëtim nëpër Shqipëri, botuar më 1880.', 'bota/udhetimet'),
      gutenberg(3704, 'The Voyage of the Beagle', 'Charles Darwin', 'Pesë vjet rreth botës, me sytë e natyralistit të ri. Me vizatime.', 'bota/udhetimet'),
    ],
  },
];
