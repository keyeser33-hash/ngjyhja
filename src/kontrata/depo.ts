// Contract: on-device storage, phases 1 to 8. Owner: orchestrator. Implemented by src/te-dhenat/; screens receive a Depo as a prop.
import type { Id, Ide, Liber, Plan, Pozicioni, Rikujtim, Seanca } from './modeli';
import type { Vendi } from './mesazhet';
import type { KodiFushes, Vazo, VazoERe, VazoNeFushe } from './plani';
import type { Kur } from './modeli';
import type { Preferencat } from './aplikacioni';
import type { KopjaRezerve, PermbledhjaERikthimit } from './kopja';
import type { GjurmetELeximit } from './figura';

/** Largest book file the app accepts (same limit the reader enforces). */
export const MADHESIA_MAKS_LIBRIT = 40 * 1024 * 1024;

/** A file the user picked: `uri` on phones (from the document picker), `base64` on web. Exactly one of the two is set. */
export interface SkedarIZgjedhur { emri: string; madhesia: number | null; uri?: string; base64?: string; }

/** A book with where the reader stopped; `pozicioni` is null for a book never opened. */
export interface LiberNeRaft { liber: Liber; pozicioni: Pozicioni | null; }

/** How the reading page looks. Kept per device. */
export type TemaLeximit = 'krem' | 'erret' | 'sepia';
export interface CilesimetLeximit {
  tema: TemaLeximit;
  /** EPUB text size, percent of the base size: 80..160 in steps of 10. */
  madhesiaShkronjave: number;
  /** PDF zoom, percent of fit-to-width: 100..250 in steps of 25. Kept apart from the EPUB size so one does not disturb the other. */
  zmadhimiPdf: number;
  /** 1.10.0. PDF: the empty margins of the page are cut away, so the text is as wide as the screen (rule 131). Absent = the whole page. */
  pritAnet?: true;
  /** The letter size was never chosen: the book follows the phone's text size, and the value here is only what that gave. */
  paZgjedhur?: true;
}
export const KUFIJTE_E_SHKRONJAVE = { min: 80, max: 160, hap: 10 } as const;
export const KUFIJTE_E_ZMADHIMIT = { min: 100, max: 250, hap: 25 } as const;
export const CILESIMET_BAZE: CilesimetLeximit = { tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100 };

/** Phase 2. A sentence the reader caught, before it is stored. `faqja` for a PDF, `cfi` (a CFI range) for an EPUB. */
export interface IdeERe { liberId: Id; vendi: Vendi; teksti: string; faqja: number | null; cfi: string | null; }
/** An idea with the title of its book. `hequr` (rule 126): the book is no longer on the shelf, and `titulliLibrit` is what it was called; the idea
 *  has nowhere to be opened. `titulliLibrit` null: removed before 1.10.0, when no name was kept. Ask `neRaft` whether the book can be opened. */
export interface IdeNeThesar { ide: Ide; titulliLibrit: string | null; /** Null also when the book has no author. */ autoriLibrit: string | null; hequr?: true; }
/** The book of this row is on the shelf. */
export function neRaft(x: { titulliLibrit: string | null; hequr?: true }): boolean { return x.titulliLibrit !== null && x.hequr !== true; }
/** Longest caught sentence and longest note, in characters. Longer text is cut, never refused. */
export const GJATESIA_MAKS_IDES = 1000;
export const GJATESIA_MAKS_SHENIMIT = 2000;

/** Phase 3. An idea due for review, with its book title (null and `hequr` as in IdeNeThesar) and its review state. */
export interface IdePerRikujtim { ide: Ide; titulliLibrit: string | null; hequr?: true; rikujtim: Rikujtim; }
/** Ideas due now (oldest due first) and, when none is due, when the next one comes (null when there is none at all). */
export interface RikujtimetESotme { sot: IdePerRikujtim[]; tjetra: Kur | null; /** at least one idea exists (learnt ones included) */ kaIde: boolean; }
/** Daily reading goal in minutes. */
export const QELLIMET_DITORE = [10, 15, 20, 30, 45, 60] as const;
export const QELLIMI_BAZE = 20;

/** Phase 4. A new action. `veprimi` is trimmed and cut to GJATESIA_MAKS_VEPRIMIT; empty is refused. */
export interface PlanIRi { ideId: Id; veprimi: string; afati: Kur | null; }
/** An action with its source. `ide`: null when the idea was removed from Thesari. `liberId`: the book the idea came from, stored with the
 *  action when it is made, so it stays even after the idea is removed. `titulliLibrit` and `hequr` as in IdeNeThesar. */
export interface PlanNeRruge { plan: Plan; ide: Ide | null; liberId: Id | null; titulliLibrit: string | null; hequr?: true; }
export const GJATESIA_MAKS_VEPRIMIT = 200;

/** Phase 5. Where a downloaded book came from. `titulli` is trimmed and cut to GJATESIA_MAKS_TITULLIT (empty falls back to the file
 *  name); `autori` trimmed, empty becomes null; `burimi` is the free book's `celesi` (rafti.ts), never empty. */
export interface PrejardhjaELibrit { titulli: string; autori: string | null; burimi: string; }
export const GJATESIA_MAKS_TITULLIT = 200;
export const GJATESIA_MAKS_AUTORIT = 200;

/** 1.9.0. What the reader calls a book: `titulli` never empty, `autori` empty or null for none. */
export interface EmriILibrit { titulli: string; autori: string | null; }

/** 1.10.0. A file of the app, ready for the phone's own share list. `uri` lies in the app's cache. */
export interface SkedarPerNdarje { uri: string; emri: string; mime: string; }

/** A failure the user can be told about in plain Albanian. `mesazhi` is ready to show; `detaji` is for logs only. */
export class GabimDepoje extends Error {
  constructor(public readonly mesazhi: string, public readonly detaji?: string) { super(mesazhi); this.name = 'GabimDepoje'; }
}

export interface Depo {
  /** By the later of the last reading and the day it was added, newest first; a date more than a day ahead does not count. */
  listoLibrat(): Promise<LiberNeRaft[]>;
  /** Copies the file into the app's own folder (the original is untouched), detects PDF or EPUB with `llojiNgaKoka` (ndihmese.ts),
   *  refuses anything else and anything over MADHESIA_MAKS_LIBRIT. The title and the author are the ones an EPUB carries inside itself
   *  (rule 125); a PDF, and an EPUB that says nothing usable, starts with the file name without its extension and no author.
   *  Phase 5: with `prejardhja` (a downloaded book) the title and author come from it and `burimi` is kept with the book; when a book
   *  with the same `burimi` is already on the shelf, that book is returned and nothing is copied (also when two calls race).
   *  Phase 7: except when that book has no file (restored from a backup, `eshtePaSkedar`): the new file is then attached to it, as
   *  `vendosSkedarin` does, and the book is returned with its file.
   *  1.10.0: a book that was removed and left sentences or actions here (rule 126) comes back as itself, with its old id: the same free book
   *  (`burimi`), or the very same file. */
  shtoLiber(s: SkedarIZgjedhur, prejardhja?: PrejardhjaELibrit): Promise<Liber>;
  /** 1.9.0. A file another app opened with Ngjyhja or sent to it (rule 123): as shtoLiber, except that the very same file (every byte) of a book
   *  already on the shelf is that book: nothing is stored, and `iRi` is false. Since 1.23.0 the + button asks this too (rule 207): the file a book
   *  without one is waiting for goes to that book, and the same file twice is one book. */
  pranoSkedarin(s: SkedarIZgjedhur): Promise<{ liber: Liber; iRi: boolean }>;
  /** 1.9.0. The reader's own words for the title and the author, whitespace collapsed, trimmed, cut to GJATESIA_MAKS_TITULLIT and
   *  GJATESIA_MAKS_AUTORIT. An empty title and an unknown book are refused. The book's place in the plan carries the same name (rule 37). */
  ndryshoLibrin(id: Id, e: EmriILibrit): Promise<Liber>;
  /** 1.9.0. Once per phone: the EPUBs added before 1.9.0 under the name of their file get the title and the author they carry inside. Only a
   *  book the reader picked, without an author, whose title is still what it was when it was read. How many changed; never fails. */
  plotesoTitujt(): Promise<number>;
  /** Removes the book, its copied file and its position. The screen asks the user to confirm before calling this. Of a finished book the read mark
   *  is remembered (id and time only): its ring of gold stays on the water (rule 114). 1.10.0: while a sentence or an action of it is still
   *  here, its name is kept with them (rule 126); since 1.23.0 also while it has a place in the plan. */
  fshiLiber(id: Id): Promise<void>;
  /** The book file as base64, for the reader page. Phase 7: a book without a file is refused with GabimDepoje
   *  ("Ky libër nuk ka skedar në këtë telefon. Hape te Biblioteka dhe zgjidh skedarin."). */
  lexoSkedarin(id: Id): Promise<string>;
  merrPozicionin(liberId: Id): Promise<Pozicioni | null>;
  ruajPozicionin(p: Pozicioni): Promise<void>;
  merrCilesimet(): Promise<CilesimetLeximit>;
  ruajCilesimet(c: CilesimetLeximit): Promise<void>;

  // ---- Phase 2: caught sentences. Removing a book never removes its ideas: they are the reader's own work.
  /** Stores a new idea (`kapur` = now). Whitespace collapsed and trimmed, cut to GJATESIA_MAKS_IDES; empty text or an unknown book is refused
   *  with GabimDepoje. `shenimi` starts null. */
  shtoIde(i: IdeERe): Promise<Ide>;
  /** Newest caught first. Optional filters: one book, one place. */
  listoIdete(f?: { liberId?: Id; vendi?: Vendi }): Promise<IdeNeThesar[]>;
  /** For every book with ideas, the place that holds most of them: the colour of its ink on the shelf (rule 116). On a tie, the place of the
   *  newest idea among the tied ones. A book without ideas is not in the map. Counted by the store, without any text. */
  vendetELibrave(): Promise<ReadonlyMap<Id, Vendi>>;
  /** Trimmed, cut to GJATESIA_MAKS_SHENIMIT; empty becomes null. An unknown id is refused. */
  ndryshoShenimin(id: Id, shenimi: string | null): Promise<void>;
  /** 1.10.0. Corrects a caught sentence or its place (rule 133): the same idea, with its date, note, reviews and actions. The text follows the
   *  rules of `shtoIde`; empty text, an unknown place and an unknown id are refused. */
  ndryshoIden(id: Id, n: { teksti: string; vendi: Vendi }): Promise<Ide>;
  /** The screen asks the user to confirm first (except "Zhbëj" right after catching). An unknown id is not an error. */
  fshiIde(id: Id): Promise<void>;

  // ---- Phase 3: review and reading sessions.
  /** Ideas due today: their review time falls on the phone's local day of `tani` or earlier (rule 24; an idea without a stored row is due
   *  at kapur + 1 day). `tjetra`: the earliest review on a later local day. */
  rikujtimet(tani: Kur): Promise<RikujtimetESotme>;
  /** Stores the review state of one idea (one statement, insert or replace). An unknown idea is refused. */
  ruajRikujtimin(r: Rikujtim): Promise<void>;
  /** Stores a finished session. Sessions shorter than SEANCA_MIN_SEKONDA are not stored (resolves without writing). */
  ruajSeancen(s: Seanca): Promise<void>;
  /** Sessions that ended at or after `nga`, oldest first. */
  listoSeancat(nga: Kur): Promise<Seanca[]>;
  /** Daily goal in minutes, one of QELLIMET_DITORE (QELLIMI_BAZE when none stored or stored value is not allowed). */
  merrQellimin(): Promise<number>;
  ruajQellimin(minuta: number): Promise<void>;

  // ---- Phase 4: actions. Removing an idea or a book never removes an action (rule 28).
  /** Refuses empty text and an unknown idea (GabimDepoje). `kryer` and `siShkoi` start null. */
  shtoPlan(p: PlanIRi): Promise<Plan>;
  /** Every action, newest first. */
  listoPlanet(): Promise<PlanNeRruge[]>;
  /** Changes the text and the deadline (same rules as shtoPlan). Unknown id refused. */
  ndryshoPlanin(id: Id, n: { veprimi: string; afati: Kur | null }): Promise<void>;
  /** Marks done (`kryer` = a time) or open again (null; `siShkoi` is then kept). Unknown id refused. */
  shenoKryer(id: Id, kryer: Kur | null): Promise<void>;
  /** "Si shkoi?": trimmed, cut to GJATESIA_MAKS_SHENIMIT, empty -> null. Unknown id refused. */
  ruajSiShkoi(id: Id, siShkoi: string | null): Promise<void>;
  /** Unknown id is not an error. The screen confirms first. */
  fshiPlan(id: Id): Promise<void>;
  /** How many actions are done (each adds ink to Duart on the figure). */
  numeroPlanetEKryera(): Promise<number>;

  // ---- Phase 6: the development plan (plani.ts). Pots never remove books, and removing a book never removes its pot.
  /** Puts a book or a title in a field. Refuses an unknown field or subdivision, an unknown `liberId`, and a pot with no title.
   *  When the book (or its `celesiFalas`) already has a pot, that pot moves to the new place and is returned: one pot per book.
   *  1.23.0: a book placed where exactly one title for later has its name (and its author, or none) takes that pot (rule 208). */
  shtoVazo(v: VazoERe): Promise<Vazo>;
  /** Oldest first. Optional filter: one field. */
  listoVazot(f?: { fusha?: KodiFushes }): Promise<VazoNeFushe[]>;
  /** Moves a pot; an unknown id, field or subdivision is refused. */
  zhvendosVazon(id: Id, fusha: KodiFushes, nendarja: string): Promise<void>;
  /** 1.23.0. Gives a pot without a book the book it was waiting for (rule 208): the same pot, in its place, with the book's own title and author.
   *  An unknown pot or book, a pot whose book is on the shelf, and a book that already has a place are refused. */
  lidhVazon(id: Id, liberId: Id): Promise<Vazo>;
  /** 1.23.0. Corrects the title and the author of a pot for later; the rules of `shtoVazo` for the text. Refused for an unknown pot and for one that
   *  stands for a book on the shelf or for a free book: their name is the book's own. */
  ndryshoVazon(id: Id, e: EmriILibrit): Promise<Vazo>;
  /** Takes the pot out of the field. The book stays on the shelf. */
  fshiVazo(id: Id): Promise<void>;
  /** Marks a book read (`mbaruar` = kur) or not read (null), and its pot's copy (`Vazo.mbaruar`) in the same transaction. An unknown
   *  book is refused. */
  shenoTeLexuar(liberId: Id, kur: Kur | null): Promise<void>;

  // ---- Phase 7: ready for daily use (aplikacioni.ts, kopja.ts).
  /** The app's preferences; PREFERENCAT_BAZE for anything not stored or not valid (a bad time falls back with `oraEVlefshme`). */
  merrPreferencat(): Promise<Preferencat>;
  /** Changes only the parts given (`kujtesa` as a whole) and returns the result. */
  ndryshoPreferencat(n: Partial<Preferencat>): Promise<Preferencat>;
  /** Every row of the reader's work, for the backup file, read as one snapshot (one read transaction). `krijuar` = `tani`. */
  eksporto(tani: Kur): Promise<KopjaRezerve>;
  /** Restores from a parsed JSON value. Refuses with GabimDepoje anything that is not a backup ("Ky skedar nuk është kopje e
   *  Ngjyhjes.") and a newer version ("Kjo kopje është bërë nga një version më i ri i Ngjyhjes. Përditëso aplikacionin."). Then, in ONE
   *  transaction, adds only what is missing (rule 42): a book whose id is missing, or whose `burimi` matches a book already here (then
   *  its rows follow the book already here); positions and reviews only where none exist; ideas, sessions, actions and pots by id. A pot
   *  that would give a book a second place is skipped (`vazotMeVend`). Added PDF and EPUB books have no file. Damaged rows are skipped one
   *  by one. No other write of this store may land inside the restore: multi-statement writes wait in the store's one queue. */
  rikthe(k: unknown): Promise<PermbledhjaERikthimit>;
  /** Attaches a file to a book that has none. Same checks as shtoLiber (size, `llojiNgaKoka`); refuses an unknown book, a book that
   *  already has a file, and a file of the other kind ("Ky libër ishte PDF. Zgjidh skedarin PDF.", positions depend on the kind). */
  vendosSkedarin(liberId: Id, s: SkedarIZgjedhur): Promise<Liber>;
  /** 1.10.0. The same for a book that has a file already and it was the wrong one (rule 137): same checks and refusals, except the last file is
   *  replaced. The old file is removed only after the new one is stored. The saved place stays. */
  zevendesoSkedarin(liberId: Id, s: SkedarIZgjedhur): Promise<Liber>;
  /** 1.10.0. What the book's own file calls itself (an EPUB; read from inside it), or null when it says nothing usable, is a PDF or is missing.
   *  Never fails. */
  titulliNeSkedar(liberId: Id): Promise<string | null>;

  // ---- Phase 8: the living figure (figura.ts).
  /** The end of every stored session, the catch time and place of every idea, the time of every done action and the read mark of every finished
   *  book, also of one removed since, oldest first, without any text (cheap: read on every change of place). */
  merrGjurmetELeximit(): Promise<GjurmetELeximit>;
}
export const SEANCA_MIN_SEKONDA = 20;
