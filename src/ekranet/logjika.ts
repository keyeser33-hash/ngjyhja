// Pure logic for the Library and the empty places. No React, no native modules: tested on its own.
import type { Ide, Pozicioni } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import { neRaft, type IdeNeThesar } from '../kontrata/depo';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { kufizo01, minutatESotme, minutatNgaSekondat, nePerqind, sekondatSipasDites } from '../kontrata/ndihmese';
import { NGJYRA, NGJYRA_E_VENDIT } from '../kontrata/tema';

/** Reading progress as a fraction 0..1; anything odd (NaN, out of range) becomes a safe value. */
export function pjesaELexuar(p: Pozicioni | null): number {
  if (!p || typeof p.perqind !== 'number' || !Number.isFinite(p.perqind)) return 0;
  return kufizo01(p.perqind);
}

/** A caught sentence up to this length stands large when it is the one big thing of a page; a longer one keeps the reading size. */
export const FJALI_E_SHKURTER = 140;

/** Whole percent of what is read. */
export function perqindjaPerKarten(p: Pozicioni | null): string {
  return `${nePerqind(pjesaELexuar(p))}%`;
}

/** Height in px of the ink inside a bottle of `brendaLartesia` px. Never taller than the bottle; a started book shows at least 3 px. */
export function lartesiaEBlozes(pjesa: number, brendaLartesia: number): number {
  const h = Math.max(0, brendaLartesia);
  const f = kufizo01(pjesa);
  if (f === 0 || h === 0) return 0;
  return Math.min(h, Math.max(3, Math.round(f * h)));
}

/** Shelf layout: three bottles side by side on a phone, four on a tablet, two on a narrow phone or with large text (the titles need the room). */
export function kolonatERafit(gjeresia: number, shkalla = 1): 2 | 3 | 4 {
  if (shkalla > 1.3 || gjeresia < 350) return 2;
  return gjeresia > 560 ? 4 : 3;
}

/** Splits a list into rows of `n`; the last row may be shorter. */
export function ndajNeRreshta<T>(lista: readonly T[], n: number): T[][] {
  const k = Math.max(1, Math.floor(n));
  const r: T[][] = [];
  for (let i = 0; i < lista.length; i += k) r.push(lista.slice(i, i + k));
  return r;
}

/** Bottle width in a cell: 58 percent of the cell, height 1.45 times the width. */
export function permasatEShishes(gjeresiaCelules: number): { gjeresia: number; lartesia: number } {
  const gjeresia = Math.max(0, Math.round(gjeresiaCelules * 0.58));
  return { gjeresia, lartesia: Math.round(gjeresia * 1.45) };
}

/** Width of one cell given the screen width, the side padding, the gap and the number of columns. */
export function gjeresiaECelules(gjeresia: number, kolonat: number, anesore: number, hendeku: number): number {
  return Math.floor((gjeresia - 2 * anesore - hendeku * (kolonat - 1)) / kolonat);
}

/** Colour of a book's ink: of the place where it gave the most ideas, grey while it has none (rule 116). */
export function ngjyraEShishes(vendi: Vendi | null | undefined): string {
  return vendi ? NGJYRA_E_VENDIT[vendi] : NGJYRA.bojePaVend;
}

export const MESAZHET = {
  gabimShtimi: 'Libri nuk u shtua. Provo përsëri.',
  /** The phone's file list gave nothing back, and does not say because of which file. */
  gabimZgjedhjeje: 'Asnjë skedar nuk u shtua. Provo përsëri, ose zgjidh më pak skedarë njëherësh.',
  gabimHeqjeje: 'Libri nuk u hoq. Provo përsëri.',
  gabimNgarkimi: 'Rafti nuk u hap. Provo përsëri.',
  shtimiNeRrjedhe: 'Po shtohet libri…',
} as const;

/** What is asked before a book is taken off the shelf: first what is lost, then what stays, and only what is true for this book. `perqind`: where
 *  the reader stands, 0..1. `kaIde` missing: the ideas could not be read, so nobody says that there are none. `skedari`: the reader's own file, a
 *  free book, or neither (a paper book, or one without its file). */
export function konfirmimiIHeqjes(titulli: string, l: { perqind?: number; mbaruar?: boolean; kaIde?: boolean; skedari?: 'imi' | 'falas' | null; kaVendNePlan?: boolean } = {}): string {
  const p = nePerqind(l.perqind ?? 0);
  return [
    `Ta heq «${titulli}» nga rafti?`,
    l.mbaruar ? 'Po ta shtosh përsëri, nis nga fillimi, si i palexuar.' : p > 0 && `Vendi ku e le (${p}%) nuk ruhet.`,
    l.kaIde !== false && 'Fjalitë e kapura mbeten te Thesari, me titullin e librit.',
    l.skedari === 'imi' && 'Skedari yt në telefon nuk preket.',
    l.skedari === 'falas' && 'Mund ta shkarkosh përsëri te «Libra falas».',
    l.kaVendNePlan && 'Vendi i tij në plan mbetet.',
  ].filter(Boolean).join(' ');
}

// ---- Thesari (phase 2)

export const MUAJT_E_SHKURTER = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'korr', 'gush', 'sht', 'tet', 'nën', 'dhj'] as const;

/** "5 dhj" from a `kapur` value (ISO text or a timestamp). Anything that is not a date gives an empty string. */
export function dataShkurter(kapur: unknown): string {
  if (typeof kapur !== 'string' && typeof kapur !== 'number') return '';
  const d = new Date(kapur);
  const t = d.getTime();
  if (!Number.isFinite(t)) return '';
  return `${d.getDate()} ${MUAJT_E_SHKURTER[d.getMonth()]}`;
}

/** The same with the year, when it is not this one: "5 dhj 2025". */
export function dataMeVit(kapur: unknown, tani: Date = new Date()): string {
  const d = dataShkurter(kapur), viti = d === '' ? 0 : new Date(kapur as string | number).getFullYear();
  return d === '' || viti === tani.getFullYear() ? d : `${d} ${viti}`;
}

export type FiltriThesarit = 'te-gjitha' | Vendi;

/** Counts for the chips: the total and each place. */
export function numratEFiltrave(idete: readonly IdeNeThesar[]): Record<FiltriThesarit, number> {
  const n: Record<FiltriThesarit, number> = { 'te-gjitha': 0, koka: 0, zemra: 0, barku: 0, duart: 0 };
  for (const i of idete) {
    n['te-gjitha']++;
    if (i.ide.vendi in n) n[i.ide.vendi]++;
  }
  return n;
}

export function filtroIdete(idete: readonly IdeNeThesar[], f: FiltriThesarit): IdeNeThesar[] {
  return f === 'te-gjitha' ? [...idete] : idete.filter((i) => i.ide.vendi === f);
}

/** What a search compares: no capitals, no marks on letters ("zemer" finds "Zemër"), one kind of apostrophe, single spaces, and nothing a book
 *  hides inside its words (a joined "ﬁ" of a PDF, a soft hyphen of an EPUB). */
export function perKerkim(t: string): string {
  // The marks that stand for an apostrophe first: NFKD would take ´ apart into a space and an accent.
  return t.replace(/[\u2018\u2019\u02bc\u2032`\u00b4]/g, '\'').normalize('NFKD').replace(/[\u0300-\u036f\u00ad\u200b-\u200d\ufeff]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
/** Where a sentence is found: in itself, in its note, in the title of its book and in the author's name. A word with an apostrophe stands there
 *  without it too: on a phone "S’ka" is typed "ska". */
export function gjurmaEKerkimit(i: IdeNeThesar): string {
  const g = perKerkim([i.ide.teksti, i.ide.shenimi, i.titulliLibrit, i.autoriLibrit].filter(Boolean).join(' \n '));
  return g.includes('\'') ? `${g} ${g.replace(/'/g, '')}` : g;
}
/** A word with an apostrophe also finds the one typed without it, but only whole: "s'ka" finds "ska", not "maska". */
function eshteTe(gjurma: string, fjala: string): boolean {
  if (gjurma.includes(fjala)) return true;
  const pa = fjala.replace(/'/g, '');
  return pa !== fjala && pa !== '' && gjurma.split(/[^\p{L}\p{N}]+/u).includes(pa);
}
/** The punctuation around a typed word: two spaces become a full stop on a phone's keyboard, and a dash stands between an author and a title. The
 *  signs inside a word stay ("vetë-mbështetja"), and so do an emoji of a note, "C++", and the apostrophe, which has its own rule above. */
const SHENJAT_ANASH = /^[^\P{P}']+|[^\P{P}']+$/gu;
/** The sentences that hold every word of `pyetja`, in any order. `gjurmet[i]` belongs to `idete[i]`. Nothing written, or only signs, finds everything. */
export function kerkoIdete(idete: readonly IdeNeThesar[], gjurmet: readonly string[], pyetja: string): IdeNeThesar[] {
  const fjalet = perKerkim(pyetja).split(' ').map((f) => f.replace(SHENJAT_ANASH, '')).filter(Boolean);
  return fjalet.length === 0 ? [...idete] : idete.filter((_, j) => fjalet.every((f) => eshteTe(gjurmet[j], f)));
}
export function njoftimIKerkimit(sa: number): string { return sa === 0 ? 'Asnjë fjali.' : `${sa} fjali.`; }

/** The message of "Dërgoje": the sentence, then who wrote it and where. Never the reader's own note. The book's words go as they were caught
 *  (rule 22): around a sentence that has « » of its own stand “ ”. */
export function tekstiPerDergim(i: IdeNeThesar): string {
  const burimi = [i.autoriLibrit, i.titulliLibrit].map((x) => x?.trim()).filter(Boolean).join(', ');
  const t = i.ide.teksti.trim();
  return `${/[«»]/.test(t) ? `“${t}”` : `«${t}»`}${burimi === '' ? '' : `\n${burimi}`}`;
}

export const LIBER_I_HEQUR = 'Libër i hequr nga rafti';
/** Said after the name of a book that is no longer on the shelf (rule 126). */
export const JO_NE_RAFT = 'jo më në raft';

/** What a book is called wherever a sentence or an action names it: its title, also when it was taken off the shelf; "Libër i hequr nga rafti"
 *  only when no name was kept (removed before 1.10.0). */
export function emriILibritTe(x: { titulliLibrit: string | null }): string {
  return x.titulliLibrit === null ? LIBER_I_HEQUR : (x.titulliLibrit.trim() || 'Pa titull');
}

/** "titulli · f. 42 · 5 dhj"; the page only for a PDF idea; "titulli · jo më në raft · 5 dhj" for a book that was removed (a page of a book that
 *  cannot be opened says nothing); the year when it is not this one. */
export function nentituIIdese(i: IdeNeThesar, tani?: Date): string {
  const pjeset: string[] = [emriILibritTe(i)];
  if (i.titulliLibrit !== null && !neRaft(i)) pjeset.push(JO_NE_RAFT);
  if (typeof i.ide.faqja === 'number' && Number.isFinite(i.ide.faqja) && (neRaft(i) || i.titulliLibrit === null)) pjeset.push(`f. ${i.ide.faqja}`);
  const d = dataMeVit(i.ide.kapur, tani);
  if (d) pjeset.push(d);
  return pjeset.join(' · ');
}

/** Where "Hap te libri" goes, or null when the book is gone or the idea has no place in it. */
export function vendiPerHapje(i: Pick<IdeNeThesar, 'ide' | 'titulliLibrit' | 'hequr'>): VendiNeLiber | null {
  if (!neRaft(i)) return null;
  if (typeof i.ide.faqja === 'number' && Number.isFinite(i.ide.faqja)) return { faqja: i.ide.faqja, ide: i.ide.id };
  if (typeof i.ide.cfi === 'string' && i.ide.cfi) return { cfi: i.ide.cfi };
  return null;
}

export function tekstiIThesaritBosh(f: FiltriThesarit, pyetja = ''): string {
  const kerkim = pyetja.trim();
  if (f === 'te-gjitha' && kerkim !== '') return `Asnjë fjali me «${kerkim}». Kërkimi shikon fjalinë, shënimin, titullin dhe autorin.`;
  if (f === 'te-gjitha') return 'Thesari është bosh. Kur lexon, mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh ku jeton.';
  const emri = f === 'koka' ? 'Koka' : f === 'zemra' ? 'Zemra' : f === 'barku' ? 'Barku' : 'Duart';
  return kerkim === '' ? `Ende asnjë fjali te ${emri}.` : `Asnjë fjali me «${kerkim}» te ${emri}.`;
}

/** The question before a sentence is removed: the reader's own note goes with it, and neither comes back. The actions made from it stay (rule 28),
 *  so it never says that everything goes. */
export function konfirmimiIIdes(kaShenim: boolean): string {
  return kaShenim ? 'Ta heq këtë fjali bashkë me shënimin tënd? Nuk kthehen më.' : 'Ta heq këtë fjali nga Thesari? Nuk kthehet më.';
}

export type FletaThesarit = { lloji: 'veprime' | 'shenim' | 'konfirmo'; ide: Ide };

/** What Android back does: with a sheet open it is always consumed (rule 15); the sheet closes unless a save or removal is running. */
export function mbrapaNeThesar(f: FletaThesarit | null, zene: boolean): { konsumo: boolean; mbyll: boolean } {
  if (f === null) return { konsumo: false, mbyll: false };
  return { konsumo: true, mbyll: !zene };
}

// ---- Sot (phase 3). Days are local days (rule 24); no guilt wording (rule 26).

import type { Seanca } from '../kontrata/modeli';
import type { IdePerRikujtim, RikujtimetESotme } from '../kontrata/depo';
import { ditaVendore } from '../kontrata/ndihmese';

/** How many days before the start of the week the session list reaches back where only the recent past is asked for (Plani). Sot counts the days in
 *  a row and Historia the months, so both read from the first session (NGA_FILLIMI). */
export const DITE_PARA_JAVES = 400;

/** Local calendar day `n` days before `d` (n may be negative), at noon so no DST edge moves it. */
function ditaPara(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12, 0, 0, 0);
}

/** Midnight of the Monday of the local week of `tani`. */
export function henaEJaves(tani: Date): Date {
  const pas = (tani.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
  return new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() - pas, 0, 0, 0, 0);
}

/** From where `listoSeancat` should read: the start of the week minus DITE_PARA_JAVES days (ISO text). */
export function ngaPerSeancat(tani: Date): string {
  const h = henaEJaves(tani);
  return new Date(h.getFullYear(), h.getMonth(), h.getDate() - DITE_PARA_JAVES, 0, 0, 0, 0).toISOString();
}

export { minutatESotme, minutatNgaSekondat, sekondatSipasDites };

/** Days in a row with any stored session, counting back from today; a today without reading does not break a streak that ended yesterday. */
export function diteRresht(seancat: readonly Seanca[], tani: Date): number {
  const ditet = sekondatSipasDites(seancat);
  const ka = (d: Date): boolean => ditet[ditaVendore(d)] !== undefined;
  let nga = ka(tani) ? 0 : 1;
  let n = 0;
  while (ka(ditaPara(tani, nga + n)) && n < 3660) n++;
  return n;
}

/** "3 ditë rresht" from 2 days on; nothing before. */
export function tekstiDiteveRresht(n: number): string | null {
  return n >= 2 ? `${n} ditë rresht` : null;
}

/** "12 nga 20 min"; from the goal on only the time, "35 min": thirty-five out of twenty is nobody's sentence. */
export function tekstiQellimit(minuta: number, qellimi: number): string {
  return minuta >= qellimi ? `${minuta} min` : `${minuta} nga ${qellimi} min`;
}

/** The same where there is room for it (Sot): a goal that was reached is also said in words. */
export function tekstiILeximit(minuta: number, qellimi: number): string {
  return minuta >= qellimi ? `${tekstiQellimit(minuta, qellimi)} · qëllimi u arrit` : tekstiQellimit(minuta, qellimi);
}

/** Under "Sot" in Rruga: how many ideas wait today, or null when none does. */
export function tekstiISotPret(n: number): string | null {
  return n > 0 ? (n === 1 ? '1 ide të pret' : `${n} ide të presin`) : null;
}

/** Filled part of the goal bar, 0..1. */
export function pjesaEQellimit(minuta: number, qellimi: number): number {
  if (!(qellimi > 0)) return 0;
  return kufizo01(minuta / qellimi);
}

export interface ShtyllaEJaves { dita: string; etiketa: string; sekonda: number; minuta: number; sot: boolean; }
const ETIKETAT_E_JAVES = ['H', 'M', 'M', 'E', 'P', 'S', 'D'] as const;
const EMRAT_E_DITEVE = ['e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë', 'e diel'] as const;

/** Seven bars, Monday to Sunday of the local week of `tani`. */
export function shtyllatEJaves(seancat: readonly Seanca[], tani: Date): ShtyllaEJaves[] {
  const ditet = sekondatSipasDites(seancat);
  const h = henaEJaves(tani);
  const sot = ditaVendore(tani);
  return ETIKETAT_E_JAVES.map((etiketa, i) => {
    const dita = ditaVendore(new Date(h.getFullYear(), h.getMonth(), h.getDate() + i, 12, 0, 0, 0));
    const sekonda = ditet[dita] ?? 0;
    return { dita, etiketa, sekonda, minuta: minutatNgaSekondat(sekonda), sot: dita === sot };
  });
}

/** Minutes of the whole week, cut once from its seconds: the same number as "Këtë javë" in Historia, never the sum of seven cut days. */
export function minutatEJaves(sh: readonly ShtyllaEJaves[]): number {
  return minutatNgaSekondat(sh.reduce((a, x) => a + x.sekonda, 0));
}

/** Screen-reader text of one bar: "e hënë, 12 min", "sot" added for today. */
export function etiketaEShtylles(sh: ShtyllaEJaves, indeksi: number): string {
  return `${EMRAT_E_DITEVE[indeksi] ?? ''}, ${sh.minuta} min${sh.sot ? ', sot' : ''}`;
}

/** Tallest bar in minutes, at least 1 so a division is safe. */
export function maksimumiIJaves(sh: readonly ShtyllaEJaves[]): number {
  return Math.max(1, ...sh.map((x) => x.minuta));
}

/** Height 0..1 of a bar; any reading shows at least a sliver. */
export function lartesiaEShtylles(minuta: number, maks: number): number {
  if (!(minuta > 0)) return 0;
  return Math.max(0.06, kufizo01(minuta / Math.max(1, maks)));
}

export const GABIM_LEXIMI = 'Leximi i sotëm nuk u hap. Provo përsëri.';
/** Both parts of Sot failed: said once. */
export const GABIM_SOT = 'Dita e sotme nuk u hap. Provo përsëri.';
export const GABIM_IDEJE = 'Idetë nuk u hapën. Provo përsëri.';
export const GABIM_RIKUJTIMI = 'Nuk u ruajt. Provo përsëri.';
export const GABIM_QELLIMI = 'Qëllimi nuk u ruajt. Provo përsëri.';
export const BOSH_PA_IDE = 'Kap fjalinë e parë gjatë leximit dhe ajo do të të presë këtu.';

export const BOSH_TE_MESUARA = 'Të gjitha idetë e tua janë mësuar. Kap të reja gjatë leximit.';
/** Text when nothing is due: the next date, the invitation when there are no ideas at all, or "all learnt". */
export function tekstiBoshIIdeve(r: RikujtimetESotme): string {
  if (r.tjetra === null) return r.kaIde ? BOSH_TE_MESUARA : BOSH_PA_IDE;
  const d = dataShkurter(r.tjetra);
  return d ? `Asnjë ide për sot. E radhës vjen më ${d}.` : 'Asnjë ide për sot.';
}

/** After one review is saved: the list without that idea. `radha`: the day it was given, which may now be the next one of all. */
export function pasRikujtimitLista(r: RikujtimetESotme, ideId: string, radha: string | null = null): RikujtimetESotme {
  const tjetra = radha !== null && (r.tjetra === null || radha < r.tjetra) ? radha : r.tjetra;
  return { sot: r.sot.filter((x) => x.ide.id !== ideId), tjetra, kaIde: r.kaIde };
}

/** Where "Hap te libri" goes for a due idea (same rule as the Thesari). */
export function vendiPerRikujtim(i: IdePerRikujtim): VendiNeLiber | null {
  return vendiPerHapje(i);
}

/** Android back with the goal sheet: consumed while it is open (rule 15), closed unless a save is running. */
export function mbrapaNeQellim(hapur: boolean, zene: boolean): { konsumo: boolean; mbyll: boolean } {
  return hapur ? { konsumo: true, mbyll: !zene } : { konsumo: false, mbyll: false };
}

// ---- Rruga (phase 4). Deadlines are the end of a local day (rule 29): a past one is told calmly, never as "late".

import type { Kur, Plan } from '../kontrata/modeli';
import type { PlanNeRruge } from '../kontrata/depo';
import { afatiNga, ditaEAfatit, type ZgjedhjaEAfatit } from '../kontrata/ndihmese';

export const PA_LIBER = 'Pa libër';
export const FJALIA_U_HOQ = 'Fjalia u hoq nga Thesari';
export const KONFIRMIMI_I_VEPRIMIT = 'Ta heq këtë veprim?';
export const U_SHTUA_TE_RRUGA = 'U shtua te Rruga';
export const GABIM_VEPRIMI = 'Veprimi nuk u ruajt. Provo përsëri.';
export const GABIM_RRUGA = 'Rruga nuk u hap. Provo përsëri.';

/** The deadline chips in the order they are shown. */
export const AFATET: readonly { z: ZgjedhjaEAfatit; emri: string }[] = [
  { z: 'sot', emri: 'Sot' }, { z: 'neser', emri: 'Nesër' }, { z: 'javen', emri: 'Këtë javë' }, { z: 'pa', emri: 'Pa afat' },
];

const DITET_E_JAVES = ['të dielën', 'të hënën', 'të martën', 'të mërkurën', 'të enjten', 'të premten', 'të shtunën'] as const;
const DITET_E_ETIKETES = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'] as const;
export function emriIDites(d: Date): string { return DITET_E_ETIKETES[d.getDay()] ?? ''; }
/** "deri të premten" for the weekday of `d`. */
export function deriNeDite(d: Date): string { return `deri ${DITET_E_JAVES[d.getDay()]}`; }

/** Whole local days from the day of `a` to the day of `b` (DST-safe: both taken at noon). */
function dikaDite(a: Date, b: Date): number {
  const x = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const y = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((y - x) / 86400000);
}

/** The day of a stored deadline (rule 203: never the stored moment), or null for none and for an unreadable one. */
function ditaValide(k: Kur | null): Date | null {
  if (typeof k !== 'string') return null;
  const d = ditaEAfatit(k);
  return Number.isFinite(d.getTime()) ? d : null;
}

/** A deadline as a date: "12 dhj", with the year when it is another one ("20 dhj 2025"). A day that is close ahead needs none: "3 jan". */
export function dataEAfatit(afati: Kur, tani: Date): string {
  const d = ditaValide(afati);
  if (d === null) return '';
  const dite = dikaDite(tani, d);
  return dite > 0 && dite < 180 ? dataShkurter(d.getTime()) : dataMeVit(d.getTime(), tani);
}

/** "deri sot" / "deri nesër" / "deri të premten" (rest of this week, up to Sunday) / "deri më 12 dhj";
 *  a past deadline that is not done: "afati ishte më 3 dhj", with the year when it was another one. Nothing (empty) for no deadline, an unreadable one, or a past one already done. */
export function tekstiIAfatit(afati: Kur | null, kryer: boolean, tani: Date): string {
  const d = ditaValide(afati);
  if (afati === null || d === null || kryer) return ''; // a done action needs no deadline any more
  const dite = dikaDite(tani, d);
  if (dite < 0) return `afati ishte më ${dataEAfatit(afati, tani)}`;
  if (dite === 0) return 'deri sot';
  if (dite === 1) return 'deri nesër';
  const deriNeDiel = (7 - tani.getDay()) % 7;
  if (dite <= deriNeDiel) return deriNeDite(d);
  return `deri më ${dataEAfatit(afati, tani)}`;
}

/** Which chip an existing deadline matches (same local day), 'pa' for none, or 'mbaj' when it matches no chip (keep it as it is). */
export function zgjedhjaFillestare(afati: Kur | null, tani: Date): ZgjedhjaEAfatit | 'mbaj' {
  if (afati === null) return 'pa';
  const d = ditaValide(afati);
  if (d === null) return 'pa';
  for (const z of ['sot', 'neser', 'javen'] as const) {
    const a = ditaValide(afatiNga(z, tani));
    if (a !== null && dikaDite(a, d) === 0) return z;
  }
  return 'mbaj';
}

/** The deadline to store for a chip; 'mbaj' keeps `aktual`. */
export function afatiPerZgjedhjen(z: ZgjedhjaEAfatit | 'mbaj', aktual: Kur | null, tani: Date): Kur | null {
  return z === 'mbaj' ? aktual : afatiNga(z, tani);
}

/** The deadline to save from the edit sheet: untouched chips keep the stored deadline exactly; otherwise the chosen chip, from `tani`. */
export function afatiPerRuajtje(z: ZgjedhjaEAfatit | 'mbaj', prekur: boolean, aktual: Kur | null, tani: Date): Kur | null {
  return prekur ? afatiPerZgjedhjen(z, aktual, tani) : aktual;
}

/** One stone: a book's actions. `veprimet` has the open ones first (the store's order is kept inside each group). */
export interface Guri { celesi: string; liberId: string | null; titulli: string; veprimet: PlanNeRruge[]; kryera: number; gjithsej: number; pjesa: number; }
const CELESI_PA_LIBER = '__pa-liber__';

/** One stone per book that has actions, the book with the newest action first (the store lists newest first).
 *  Actions are grouped by the book stored with them (`liberId`); only those with no book go under one stone "Pa libër"; a removed book keeps its stone and its name (rule 126). */
export function guraEVeprimeve(lista: readonly PlanNeRruge[]): Guri[] {
  const rendi: string[] = [];
  const grupet = new Map<string, Guri>();
  for (const p of lista) {
    // The book is stored with the action, so it survives the removal of the idea; only actions with no book go under "Pa libër".
    let celesi = CELESI_PA_LIBER, liberId: string | null = null, titulli = PA_LIBER;
    const lid = p.liberId ?? p.ide?.liberId ?? null;
    if (lid !== null) {
      liberId = lid;
      celesi = lid;
      titulli = emriILibritTe(p);
    }
    let g = grupet.get(celesi);
    if (!g) { g = { celesi, liberId, titulli, veprimet: [], kryera: 0, gjithsej: 0, pjesa: 0 }; grupet.set(celesi, g); rendi.push(celesi); }
    g.veprimet.push(p);
  }
  return rendi.map((c) => {
    const g = grupet.get(c) as Guri;
    const hapura = g.veprimet.filter((v) => v.plan.kryer === null);
    const kryera = g.veprimet.filter((v) => v.plan.kryer !== null);
    return { ...g, veprimet: [...hapura, ...kryera], kryera: kryera.length, gjithsej: g.veprimet.length, pjesa: g.veprimet.length === 0 ? 0 : kryera.length / g.veprimet.length };
  });
}

/** "2 nga 3". */
export function tekstiIGurit(g: Pick<Guri, 'kryera' | 'gjithsej'>): string { return `${g.kryera} nga ${g.gjithsej}`; }

/** "3 veprime të hapura · 5 të bëra"; one reads "1 veprim i hapur" and "1 i bërë". */
export function permbledhjaERruges(lista: readonly Pick<PlanNeRruge, 'plan'>[]): string {
  const kryera = lista.filter((p) => p.plan.kryer !== null).length;
  const hapura = lista.length - kryera;
  const a = hapura === 1 ? '1 veprim i hapur' : `${hapura} veprime të hapura`;
  const b = kryera === 1 ? '1 i bërë' : `${kryera} të bëra`;
  return `${a} · ${b}`;
}

/** Height in px of the fill inside a stone of `lartesia` px; a stone with any done action shows at least 3 px. */
export function mbushjaEGurit(pjesa: number, lartesia: number): number {
  const h = Math.max(0, lartesia);
  const f = kufizo01(pjesa);
  if (f === 0 || h === 0) return 0;
  return Math.min(h, Math.max(3, Math.round(f * h)));
}

/** Sheets of the Rruga screen. */
export type FletaERruges =
  | { lloji: 'veprime'; p: PlanNeRruge } | { lloji: 'ndrysho'; p: PlanNeRruge }
  | { lloji: 'konfirmo'; p: PlanNeRruge } | { lloji: 'sishkoi'; plan: Plan };

/** Android back on the Rruga screen: with any sheet open it is consumed (rule 15); the sheet closes unless a save is running. */
export function mbrapaNeRruge(f: FletaERruges | null, zene: boolean): { konsumo: boolean; mbyll: boolean } {
  if (f === null) return { konsumo: false, mbyll: false };
  return { konsumo: true, mbyll: !zene };
}

/** Same for the action sheet itself (it owns its back handler). */
export function mbrapaNeFleteVeprimi(zene: boolean): { konsumo: boolean; mbyll: boolean } { return { konsumo: true, mbyll: !zene }; }

/** Where "Hap te libri" goes for an action: needs the idea and its book, and a page or position in the idea. */
export function vendiPerVeprim(p: PlanNeRruge): VendiNeLiber | null {
  if (p.ide === null || !neRaft(p)) return null;
  return vendiPerHapje({ ide: p.ide, titulliLibrit: p.titulliLibrit, ...(p.hequr ? { hequr: p.hequr } : {}) });
}
