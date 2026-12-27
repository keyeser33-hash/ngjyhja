// Pure logic for the development plan screens (phase 6): counts, the field open rule, "Për ty" recommendations, free-book offers,
// labels and dates. No React, no native modules: tested on its own (__tests__/ekranet-plani.test.ts).
import { GabimDepoje, type IdeNeThesar, type LiberNeRaft } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { Id, Seanca } from '../kontrata/modeli';
import { nePerqind } from '../kontrata/ndihmese';
import type { LiberFalas, SeksionIRaftit } from '../kontrata/rafti';
import {
  DITE_PA_LEXUAR_PER_FTESE, FUSHAT, PRAGU_I_MBARIMIT, fushaMeKod, gjendjaELibrit,
  type GjendjaELibrit, type KodiFushes, type VazoNeFushe,
} from '../kontrata/plani';
import type { FundiIShkarkimit } from '../kontrata/shkarkimet';
import { dataMeVit } from './logjika';
import { burimiNgaCelesi } from './logjikaERaftit';

export { ngaPerSeancat } from './logjika';

export const MESAZHET_E_PLANIT = {
  ngarkim: 'Po hapet plani…',
  gabimNgarkimi: 'Plani nuk u hap. Provo përsëri.',
  gabimFushes: 'Fusha nuk u hap. Provo përsëri.',
  gabimRuajtjes: 'Nuk u ruajt. Provo përsëri.',
  gabimShkarkimi: 'Shkarkimi nuk u krye. Provo përsëri.',
  boshNendarja: 'Ende pa libra.',
  mjegull: 'Në mjegull · kthjellohet me librin e parë',
  perTy: 'Për ty',
  fushat: 'Fushat',
  poShkarkohet: 'Po shkarkohet…',
  poRuhet: 'Po ruhet…',
  mbarove: 'E mbarova',
  paMbaruar: 'Nuk e kam mbaruar',
  boshRafti: 'Të gjithë librat e raftit kanë tashmë një vend në plan.',
  raftiPaLibra: 'Rafti është ende bosh.',
  ngaTelefoni: 'Shto nga telefoni',
  poShtohet: 'Po shtohet…',
  gabimShtimi: 'Libri nuk u shtua. Provo përsëri.',
  zgjidhLibrin: 'Zgjidh librin nga rafti',
  boshFalas: 'Nuk ka libra falas të tjerë për këtë fushë.',
  boshFalasKurre: 'Nuk ka libra falas për këtë fushë.',
} as const;

const LLOJI = (n: number, njesi: string, shumes: string): string => `${n} ${n === 1 ? njesi : shumes}`;

// ---- Maps

/** liberId -> book on the shelf. */
export function hartaELibrave(libra: readonly LiberNeRaft[]): Map<Id, LiberNeRaft> {
  return new Map(libra.map((l) => [l.liber.id, l]));
}

/** celesi -> id of the book on the shelf that came from it (`Liber.burimi`) and can be opened. A restored book without its file is
 *  left out: its card says "Shkarko" (the download attaches the file to that same book). */
export function hartaEBurimeve(libra: readonly LiberNeRaft[]): Map<string, Id> {
  const h = new Map<string, Id>();
  for (const l of libra) {
    if (eshtePaSkedar(l.liber)) continue;
    const b = l.liber.burimi;
    if (typeof b === 'string' && b !== '') h.set(b, l.liber.id);
  }
  return h;
}

/** The curated free book with this key, or undefined (a pot made from a search result is not found here). */
export function kuruarMeCelesi(seksionet: readonly SeksionIRaftit[], celesi: string | null): LiberFalas | undefined {
  if (celesi === null) return undefined;
  for (const x of seksionet) for (const l of x.librat) if (l.celesi === celesi) return l;
  return undefined;
}

// ---- Pots

/** The pot's state: from its book on the shelf and the position; a pot with no book on the shelf is "Në radhë". */
export function gjendjaEVazos(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>): GjendjaELibrit {
  const l = vf.liberId !== null ? harta.get(vf.liberId) : undefined;
  // The pot's own copy of "read" counts only when the book is off the shelf (contract: gjendjaELibrit).
  return gjendjaELibrit(l?.liber ?? null, l?.pozicioni ?? null, vf.vazo.mbaruar);
}

/** true when the pot's book is on the shelf now. */
export function kaLiberNeRaft(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>): boolean {
  return vf.liberId !== null && harta.has(vf.liberId);
}

/** The remove confirmation: "Libri mbetet në raft" is said only when there is a book on the shelf. */
export function konfirmimiIHeqjesSeVazos(titulli: string, kaLiber: boolean): string {
  return kaLiber ? `Ta heq «${titulli}» nga fusha? Libri mbetet në raft.` : `Ta heq «${titulli}» nga fusha?`;
}

/** Curated free books that belong to this field, whether or not they are in the plan already. */
export function kaKuruarPerFushe(seksionet: readonly SeksionIRaftit[], fusha: KodiFushes): boolean {
  return seksionet.some((x) => x.librat.some((l) => l.vendi?.fusha === fusha));
}
/** "të tjerë" only when there were curated books and all of them are taken. */
export function tekstiBoshFalas(kaKuruar: boolean): string {
  return kaKuruar ? MESAZHET_E_PLANIT.boshFalas : MESAZHET_E_PLANIT.boshFalasKurre;
}

/** "Në radhë", "Në lexim · 38%", "I lexuar · 4 dhj"; the year when it is not this one. */
export function tekstiIGjendjes(g: GjendjaELibrit, tani?: Date): string {
  switch (g.lloji) {
    case 'lexim': return `Në lexim · ${nePerqind(g.perqind)}%`; // cut down, as everywhere (rule 200)
    case 'lexuar': { const d = dataMeVit(g.kur, tani); return d === '' ? 'I lexuar' : `I lexuar · ${d}`; }
    default: return 'Në radhë';
  }
}

/** "E mbarova" shows for a book in reading from PRAGU_I_MBARIMIT, not yet marked read. */
export function sugjeroMbarimin(g: GjendjaELibrit): boolean {
  return g.lloji === 'lexim' && g.perqind >= PRAGU_I_MBARIMIT;
}

/** Shown on a book that is on the shelf but has no file to open. */
export const PA_SKEDAR_TEKST = 'Pa skedar · zgjidhe te Biblioteka';

/** true when the pot's book is on the shelf and can be opened now. */
export function eLexueshme(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>): boolean {
  const l = vf.liberId !== null ? harta.get(vf.liberId) : undefined;
  return l !== undefined && !eshtePaSkedar(l.liber);
}

export type VeprimiIVazos =
  | { lloji: 'lexo'; liberId: Id }
  | { lloji: 'shkarko'; liber: LiberFalas }
  | null;

/** The one tap of a pot: Lexo (its book is on the shelf and has its file), Shkarko (a free book not on the shelf, or on it without its file: the
 *  download attaches the file; one found by a search is known only by its key, and that is enough), or nothing (a title for later; a picked book without a file, to be chosen in Biblioteka). */
export function veprimiIVazos(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>, kuruar: readonly SeksionIRaftit[]): VeprimiIVazos {
  if (eLexueshme(vf, harta)) return { lloji: 'lexo', liberId: vf.liberId as Id };
  const l = vf.liberId !== null ? harta.get(vf.liberId) : undefined;
  const celesi = vf.vazo.celesiFalas ?? l?.liber.burimi ?? null;
  const falas = kuruarMeCelesi(kuruar, celesi);
  if (falas) return { lloji: 'shkarko', liber: falas };
  const burimi = celesi === null ? null : burimiNgaCelesi(celesi);
  return celesi === null || burimi === null ? null
    : { lloji: 'shkarko', liber: { celesi, burimi, titulli: titulliIVazos(vf, harta), autori: autoriIVazos(vf, harta), gjuha: null, faqja: '' } };
}
/** A title for later: no book on the shelf and no free one that it stands for. Its name is the reader's own words. */
export function ePerMeVone(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>): boolean {
  return !kaLiberNeRaft(vf, harta) && vf.vazo.celesiFalas === null;
}

/** The short status of a pot whose book is on the shelf without its file; null otherwise. */
export function gjendjaPaSkedar(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>): string | null {
  const l = vf.liberId !== null ? harta.get(vf.liberId) : undefined;
  return l !== undefined && eshtePaSkedar(l.liber) ? PA_SKEDAR_TEKST : null;
}

/** The title to show: the book's own when on the shelf, else the copy stored in the pot. */
export function titulliIVazos(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>): string {
  const l = vf.liberId !== null ? harta.get(vf.liberId) : undefined;
  return l?.liber.titulli ?? vf.vazo.titulli;
}
export function autoriIVazos(vf: VazoNeFushe, harta: ReadonlyMap<Id, LiberNeRaft>): string | null {
  const l = vf.liberId !== null ? harta.get(vf.liberId) : undefined;
  return (l ? l.liber.autori : vf.vazo.autori) ?? null;
}

export function vazotENendarjes(vazot: readonly VazoNeFushe[], fusha: KodiFushes, nendarja: string): VazoNeFushe[] {
  return vazot.filter((v) => v.vazo.fusha === fusha && v.vazo.nendarja === nendarja);
}

/** Books on the shelf that stand in no pot (the "Nga rafti" way). `vazot` is every pot, not one field's. */
export function libraPaVend(libra: readonly LiberNeRaft[], vazot: readonly VazoNeFushe[]): LiberNeRaft[] {
  const me = new Set<Id>();
  for (const v of vazot) if (v.liberId !== null) me.add(v.liberId);
  return libra.filter((l) => !me.has(l.liber.id));
}

/** The pot of this book, if any. */
export function vazoELibrit(vazot: readonly VazoNeFushe[], liberId: Id): VazoNeFushe | undefined {
  return vazot.find((v) => v.liberId === liberId);
}

/** "Fusha: Mendja · Qetësia" for a book that has a pot; null otherwise. */
export function etiketaEVendit(fusha: KodiFushes, nendarja: string): string {
  const f = fushaMeKod(fusha);
  const n = f?.nendarjet.find((x) => x.kodi === nendarja);
  return n ? `${f?.emri} · ${n.emri}` : (f?.emri ?? '');
}
/** The visible text keeps "·"; `perLexues` is the screen-reader label, where a middle dot is read out as a word or skipped. */
export function etiketaEVeprimitTeFusha(vazo: VazoNeFushe | undefined, perLexues = false): string {
  if (!vazo) return 'Vendose në një fushë';
  const v = etiketaEVendit(vazo.vazo.fusha, vazo.vazo.nendarja);
  return `Fusha: ${perLexues ? v.replace(' · ', ', ') : v}`;
}

// ---- Counts and the open rule

export interface NumratEFushes { gjithsej: number; neLexim: number; teLexuara: number; }

export function numratPerFushe(vazot: readonly VazoNeFushe[], harta: ReadonlyMap<Id, LiberNeRaft>): Record<KodiFushes, NumratEFushes> {
  const r = Object.fromEntries(FUSHAT.map((f) => [f.kodi, { gjithsej: 0, neLexim: 0, teLexuara: 0 }])) as Record<KodiFushes, NumratEFushes>;
  for (const v of vazot) {
    const n = r[v.vazo.fusha];
    if (!n) continue;
    n.gjithsej += 1;
    const g = gjendjaEVazos(v, harta);
    if (g.lloji === 'lexim') n.neLexim += 1;
    else if (g.lloji === 'lexuar') n.teLexuara += 1;
  }
  return r;
}

/** "3 libra · 1 në lexim · 2 të lexuar"; zero parts are left out; "Ende pa libra" for an empty field. */
export function tekstiINumrave(n: NumratEFushes): string {
  if (n.gjithsej === 0) return 'Ende pa libra';
  const pjeset = [LLOJI(n.gjithsej, 'libër', 'libra')];
  if (n.neLexim > 0) pjeset.push(`${n.neLexim} në lexim`);
  if (n.teLexuara > 0) pjeset.push(n.teLexuara === 1 ? '1 i lexuar' : `${n.teLexuara} të lexuar`);
  return pjeset.join(' · ');
}

/** Share of the field's books marked read, 0..1 (the thin bar). 0 for an empty field. */
export function pjesaELexuarEFushes(n: NumratEFushes): number {
  return n.gjithsej === 0 ? 0 : Math.min(1, n.teLexuara / n.gjithsej);
}

/** Four fields are clear from the start; the other three while they have a book. Nothing is remembered: a field in mist opens and works the
 *  same, only its line in the plan is grey, so the last book taken out brings the mist back. */
export function fushaEHapur(kodi: KodiFushes, numrat: Readonly<Record<KodiFushes, NumratEFushes>>): boolean {
  const f = fushaMeKod(kodi);
  return !!f && (f.hapurQeNeFillim || (numrat[kodi]?.gjithsej ?? 0) > 0);
}

/** Screen-reader label for a field row. */
export function etiketaEFushes(kodi: KodiFushes, numrat: Readonly<Record<KodiFushes, NumratEFushes>>): string {
  const f = fushaMeKod(kodi);
  const t = tekstiINumrave(numrat[kodi] ?? { gjithsej: 0, neLexim: 0, teLexuara: 0 });
  // Commas, not "·": a screen reader says or skips the dot.
  return `${f?.emri ?? ''}. ${(fushaEHapur(kodi, numrat) ? t : MESAZHET_E_PLANIT.mjegull).split(' · ').join(', ')}.`;
}

// ---- Free books for a field

/** The celesi values already in the plan: a pot's `celesiFalas`, and the `burimi` of a book that stands in a pot. */
export function celesiNePlan(vazot: readonly VazoNeFushe[], harta: ReadonlyMap<Id, LiberNeRaft>): Set<string> {
  const r = new Set<string>();
  for (const v of vazot) {
    if (v.vazo.celesiFalas) r.add(v.vazo.celesiFalas);
    const b = v.liberId !== null ? harta.get(v.liberId)?.liber.burimi : null;
    if (typeof b === 'string' && b !== '') r.add(b);
  }
  return r;
}

/** Curated books whose `vendi.fusha` is this field and that are not in the plan yet, in the field's subdivision order (shelf order within one); ones from `nendarja` come first. */
export function falasPerFushe(
  seksionet: readonly SeksionIRaftit[], fusha: KodiFushes, vazot: readonly VazoNeFushe[], harta: ReadonlyMap<Id, LiberNeRaft>, nendarja?: string,
): LiberFalas[] {
  const ne = celesiNePlan(vazot, harta);
  const r: LiberFalas[] = [];
  for (const x of seksionet) for (const l of x.librat) if (l.vendi?.fusha === fusha && !ne.has(l.celesi) && !r.some((y) => y.celesi === l.celesi)) r.push(l);
  // Subdivision order of the field (so the first suggestion for Mendja is the first of "Qetësia"); the asked subdivision goes first.
  const radha = fushaMeKod(fusha)?.nendarjet.map((x) => x.kodi) ?? [];
  const vendi = (l: LiberFalas): number => (l.vendi?.nendarja === nendarja ? -1 : radha.indexOf(l.vendi?.nendarja ?? ''));
  return r.map((l, i) => ({ l, i })).sort((x, y) => vendi(x.l) - vendi(y.l) || x.i - y.i).map((x) => x.l);
}

// ---- "Për ty"

/** The field's name in the accusative, for "Një libër falas për Mendjen". */
const EMRI_NE_KUNDERSHTORE: Record<KodiFushes, string> = {
  mendja: 'Mendjen', produktiviteti: 'Produktivitetin', trupi: 'Trupin', biznesi: 'Biznesin', njerezit: 'Njerëzit', paraja: 'Paranë', bota: 'Botën',
};
export const emriIFushesPer = (k: KodiFushes): string => EMRI_NE_KUNDERSHTORE[k];
export const emriIFushes = (k: KodiFushes): string => fushaMeKod(k)?.emri ?? '';

export type VeprimiIKartes =
  | { lloji: 'lexo'; liberId: Id; titulli: string; etiketa: string }
  /** The book in hand is at its end: only the reader says that it is read (rule 38). */
  | { lloji: 'mbaro'; liberId: Id; titulli: string; etiketa: string }
  /** A book on the shelf that stands in no pot: put it in its place (shtoVazo), then open it. */
  | { lloji: 'vendos'; liberId: Id; titulli: string; shtoNe: { fusha: KodiFushes; nendarja: string }; etiketa: string }
  | { lloji: 'shkarko'; liber: LiberFalas; /** put the book in this place after the download */ shtoNe: { fusha: KodiFushes; nendarja: string } | null; etiketa: string };

export interface Rekomandim {
  /** Stable key for lists. */
  celesi: 'ide' | 'mbarim' | 'ftese' | 'fillim';
  fusha: KodiFushes;
  tekst: string;
  /** Second line: the book to go on with; null when there is none. */
  rreshti2: string | null;
  veprimi: VeprimiIKartes | null;
}

/** Days between two local calendar days (whole days, by the phone's local dates, rule 24). */
export function diteMidis(nga: Date, deri: Date): number {
  const a = Date.UTC(nga.getFullYear(), nga.getMonth(), nga.getDate());
  const b = Date.UTC(deri.getFullYear(), deri.getMonth(), deri.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** Ideas per field through idea -> book -> pot. Ideas of a book with no pot, or with no book, count nowhere. */
export function idetePerFushe(idete: readonly IdeNeThesar[], vazot: readonly VazoNeFushe[]): Record<KodiFushes, number> {
  const r = Object.fromEntries(FUSHAT.map((f) => [f.kodi, 0])) as Record<KodiFushes, number>;
  const fushaELibrit = new Map<Id, KodiFushes>();
  for (const v of vazot) if (v.liberId !== null) fushaELibrit.set(v.liberId, v.vazo.fusha);
  for (const i of idete) {
    const f = fushaELibrit.get(i.ide.liberId);
    if (f !== undefined) r[f] += 1;
  }
  return r;
}

/** The latest end of a session in each field (through the pot's book); fields never read from are absent. */
export function leximiIFundPerFushe(seancat: readonly Seanca[], vazot: readonly VazoNeFushe[]): Partial<Record<KodiFushes, Date>> {
  const fushaELibrit = new Map<Id, KodiFushes>();
  for (const v of vazot) if (v.liberId !== null) fushaELibrit.set(v.liberId, v.vazo.fusha);
  const r: Partial<Record<KodiFushes, Date>> = {};
  for (const s of seancat) {
    const f = fushaELibrit.get(s.liberId);
    const d = new Date(s.mbaroi);
    if (f === undefined || !Number.isFinite(d.getTime())) continue;
    const e = r[f];
    if (!e || d.getTime() > e.getTime()) r[f] = d;
  }
  return r;
}

export interface HyrjaERekomandimeve {
  vazot: readonly VazoNeFushe[]; libra: readonly LiberNeRaft[]; idete: readonly IdeNeThesar[]; seancat: readonly Seanca[];
  kuruar: readonly SeksionIRaftit[]; tani: Date;
}

/** Up to three cards, each with its reason: the field with most ideas (D6 card 1), the book in hand that has reached its end, the invitation to
 *  a field left alone for DITE_PA_LEXUAR_PER_FTESE days (card 2), and a start when the plan is empty (card 3). No fault in any wording. */
export function rekomandimet(h: HyrjaERekomandimeve): Rekomandim[] {
  const harta = hartaELibrave(h.libra);
  const burimet = hartaEBurimeve(h.libra);
  const r: Rekomandim[] = [];

  // 1. Most ideas.
  const ide = idetePerFushe(h.idete, h.vazot);
  let fushaMeIde: KodiFushes | null = null;
  for (const f of FUSHAT) if (ide[f.kodi] > 0 && (fushaMeIde === null || ide[f.kodi] > ide[fushaMeIde])) fushaMeIde = f.kodi;
  if (fushaMeIde !== null) r.push(kartaEIdeve(fushaMeIde, ide[fushaMeIde], h, harta, burimet));

  // A book read to its end and not marked: "E mbarova" where the plan is, not only inside its field. The one read last.
  let fundi: { vf: VazoNeFushe; titulli: string; kur: string } | null = null;
  for (const vf of h.vazot) {
    if (vf.liberId === null || !sugjeroMbarimin(gjendjaEVazos(vf, harta))) continue;
    const kur = harta.get(vf.liberId)?.pozicioni?.ndryshuar ?? '';
    if (fundi === null || kur > fundi.kur) fundi = { vf, titulli: titulliIVazos(vf, harta), kur };
  }
  if (fundi !== null && fundi.vf.liberId !== null) {
    r.push({
      celesi: 'mbarim', fusha: fundi.vf.vazo.fusha, tekst: `Je te fundi i «${fundi.titulli}».`, rreshti2: null,
      veprimi: { lloji: 'mbaro', liberId: fundi.vf.liberId, titulli: fundi.titulli, etiketa: MESAZHET_E_PLANIT.mbarove },
    });
  }

  // 2. The deer's invitation: the field read from longest ago, at least 21 local days.
  const fundit = leximiIFundPerFushe(h.seancat, h.vazot);
  const numrat = numratPerFushe(h.vazot, harta);
  let ftesa: { fusha: KodiFushes; dite: number; kur: Date } | null = null;
  for (const f of FUSHAT) {
    const kur = fundit[f.kodi];
    if (!kur || numrat[f.kodi].gjithsej === 0) continue;
    const dite = diteMidis(kur, h.tani);
    if (dite >= DITE_PA_LEXUAR_PER_FTESE && (ftesa === null || dite > ftesa.dite)) ftesa = { fusha: f.kodi, dite, kur };
  }
  if (ftesa !== null) {
    r.push({
      celesi: 'ftese', fusha: ftesa.fusha,
      tekst: `Fusha ${emriIFushes(ftesa.fusha)} të pret. Ke lexuar aty për herë të fundit më ${dataMeVit(ftesa.kur.toISOString(), h.tani)}.`,
      rreshti2: null, veprimi: null,
    });
  }

  // 3. An empty plan: a way in.
  if (h.vazot.length === 0) {
    const libri = falasPerFushe(h.kuruar, 'mendja', h.vazot, harta)[0];
    r.push({
      celesi: 'fillim', fusha: 'mendja', tekst: 'Fillo me një fushë.',
      rreshti2: libri ? `Një libër falas për ${emriIFushesPer('mendja')}: «${libri.titulli}»` : null,
      veprimi: libri ? veprimiPerFalas(libri, burimet, libri.vendi ?? { fusha: 'mendja', nendarja: 'qetesia' }) : null,
    });
  }
  return r.slice(0, 3);
}

function veprimiPerFalas(libri: LiberFalas, burimet: ReadonlyMap<string, Id>, shtoNe: { fusha: KodiFushes; nendarja: string }): VeprimiIKartes {
  const id = burimet.get(libri.celesi);
  // A book already on the shelf but in no pot (a pot would have hidden the offer): reading alone would leave it out of the plan.
  return id !== undefined ? { lloji: 'vendos', liberId: id, titulli: libri.titulli, shtoNe, etiketa: 'Lexo' } : { lloji: 'shkarko', liber: libri, shtoNe, etiketa: 'Shkarko' };
}

function kartaEIdeve(
  fusha: KodiFushes, numri: number, h: HyrjaERekomandimeve, harta: ReadonlyMap<Id, LiberNeRaft>, burimet: ReadonlyMap<string, Id>,
): Rekomandim {
  const tekst = `Te ${emriIFushes(fusha)} ke ${numri} ide nga librat e tu.`;
  const vazot = h.vazot.filter((v) => v.vazo.fusha === fusha);
  // The book in reading (the one read last), else the next one in line, else a free book of the field.
  let lexim: { vf: VazoNeFushe; ndryshuar: number } | null = null;
  for (const v of vazot) {
    const gv = gjendjaEVazos(v, harta);
    // From PRAGU_I_MBARIMIT the field suggests marking the book read (its row), not reading on.
    if (gv.lloji !== 'lexim' || v.liberId === null || sugjeroMbarimin(gv) || !eLexueshme(v, harta)) continue;
    const t = Date.parse(harta.get(v.liberId)?.pozicioni?.ndryshuar ?? '');
    const ndryshuar = Number.isFinite(t) ? t : 0;
    if (lexim === null || ndryshuar > lexim.ndryshuar) lexim = { vf: v, ndryshuar };
  }
  if (lexim !== null && lexim.vf.liberId !== null) {
    return { celesi: 'ide', fusha, tekst, rreshti2: `Vazhdo «${titulliIVazos(lexim.vf, harta)}»`, veprimi: { lloji: 'lexo', liberId: lexim.vf.liberId, titulli: titulliIVazos(lexim.vf, harta), etiketa: 'Vazhdo' } };
  }
  // Next in line: a book that can be opened now first, then a free book that can be downloaded, then a plain title.
  const radhet = vazot.filter((v) => gjendjaEVazos(v, harta).lloji === 'radhe');
  const radha = radhet.find((v) => eLexueshme(v, harta)) ?? radhet.find((v) => veprimiIVazos(v, harta, h.kuruar) !== null) ?? radhet[0];
  if (radha) {
    const v = veprimiIVazos(radha, harta, h.kuruar);
    const veprimi: VeprimiIKartes | null = v === null ? null
      : v.lloji === 'lexo' ? { lloji: 'lexo', liberId: v.liberId, titulli: titulliIVazos(radha, harta), etiketa: 'Lexo' }
      : { lloji: 'shkarko', liber: v.liber, shtoNe: null, etiketa: 'Shkarko' };
    return { celesi: 'ide', fusha, tekst, rreshti2: `Libri i radhës: «${titulliIVazos(radha, harta)}»`, veprimi };
  }
  const falas = falasPerFushe(h.kuruar, fusha, h.vazot, harta)[0];
  if (falas) {
    return {
      celesi: 'ide', fusha, tekst, rreshti2: `Një libër falas për ${emriIFushesPer(fusha)}: «${falas.titulli}»`,
      veprimi: veprimiPerFalas(falas, burimet, falas.vendi ?? { fusha, nendarja: fushaMeKod(fusha)?.nendarjet[0]?.kodi ?? '' }),
    };
  }
  return { celesi: 'ide', fusha, tekst, rreshti2: null, veprimi: null };
}

// ---- Announcements and messages

export function mesazhiIGabimit(e: unknown, rezerva: string): string {
  return e instanceof GabimDepoje && e.mesazhi.trim() !== '' ? e.mesazhi : rezerva;
}
export function njoftimIShkarkimit(titulli: string, gabimi: string | null, fusha?: KodiFushes | null): string {
  if (gabimi !== null) return gabimi;
  return fusha ? `«${titulli}» u shtua në raft dhe te ${emriIFushes(fusha)}.` : `«${titulli}» u shtua në raft.`;
}
/** What a place says under its header for something that just happened; `liber`: it can be opened from there. */
export interface LajmiNeEkran { teksti: string; gabim?: true; liber?: { id: Id; titulli: string } }
/** The end of a download, for a page where its own row does not show it; null when the reader stopped it. `ketu`: the page is the field the book
 *  belongs to, where it was seen coming; asked for without a place (from Libra falas) it stays on the shelf, and the page says how it gets here. */
export function lajmiIFundit(f: FundiIShkarkimit, ketu = false): LajmiNeEkran | null {
  if (f.lloji === 'ndalur') return null;
  if (f.lloji === 'gabim') return { teksti: `«${f.titulli}» nuk u shkarkua. ${f.mesazhi}`, gabim: true };
  const { id, titulli } = f.liber;
  if (f.vendi && !f.vendosur) return { teksti: `«${titulli}» u shtua në raft, por nuk u vendos te ${emriIFushes(f.vendi.fusha)}. Vendose nga «Shto», «Nga rafti».`, gabim: true };
  return { teksti: `${njoftimIShkarkimit(titulli, null, f.vendi?.fusha ?? null)}${ketu && !f.vendi ? ' Vendose këtu nga «Shto», «Nga rafti».' : ''}`, liber: { id, titulli } };
}
/** After "Shto nga telefoni": where the book is now, and where it was when it already had a place (one place per book, rule 36). */
export function njoftimINgaTelefoni(titulli: string, vendi: { fusha: KodiFushes; nendarja: string }, para: { fusha: KodiFushes; nendarja: string } | null): string {
  const ku = etiketaEVendit(vendi.fusha, vendi.nendarja);
  if (para === null) return njoftimIShtimit(titulli, vendi.nendarja, vendi.fusha);
  const ishte = etiketaEVendit(para.fusha, para.nendarja);
  return ishte === ku ? `«${titulli}» është tashmë te ${ku}.` : `«${titulli}» kaloi nga ${ishte} te ${ku}.`;
}
/** The file chosen for a title that waits is a book that has its own place already: it stays there, and the title goes on waiting. */
export function njoftimIVenditTeZene(titulli: string, vendi: { fusha: KodiFushes; nendarja: string }): string {
  return `«${titulli}» ka tashmë një vend te ${etiketaEVendit(vendi.fusha, vendi.nendarja)}.`;
}
/** A title that waited has its book now; the pot carries the book's own name from here on. */
export function njoftimILidhjes(titulli: string, libri: string): string { return titulli === libri ? `«${titulli}» u lidh me librin në raft.` : `«${titulli}» u lidh me «${libri}».`; }
export function njoftimITitullit(titulli: string): string { return `Titulli u ruajt: «${titulli}».`; }
export function njoftimIVendosjes(titulli: string, fusha: KodiFushes, nendarja: string): string {
  return `«${titulli}» u vendos te ${etiketaEVendit(fusha, nendarja)}.`;
}
export function njoftimIShenimit(titulli: string, lexuar: boolean): string {
  return lexuar ? `«${titulli}» u shënua si i lexuar.` : `«${titulli}» u shënua si i palexuar.`;
}
export function njoftimIHeqjes(titulli: string, kaLiber = false): string {
  return kaLiber ? `«${titulli}» u hoq nga fusha. Libri mbetet në raft.` : `«${titulli}» u hoq nga fusha.`;
}
export function njoftimIShtimit(titulli: string, nendarja: string, fusha: KodiFushes): string {
  return `«${titulli}» u shtua te ${etiketaEVendit(fusha, nendarja)}.`;
}

/** Whether a title typed for later can be saved: trimmed, not empty. */
export function titulliIPastruar(t: string): string { return t.trim(); }
