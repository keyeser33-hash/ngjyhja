// Pure logic for the reading-history screen (phase 6). No React, no native modules.
// Time comes from stored sessions, given to the local days they touched: reading over midnight belongs to both (rules 24, 40, 202).
// Minutes are always whole and rounded down; nothing is rounded up.
import type { GjurmetELeximit } from '../kontrata/figura';
import type { Id, Ide, Liber, Seanca } from '../kontrata/modeli';
import { JAVE_NE_HISTORI, type VazoNeFushe } from '../kontrata/plani';
import { ditaVendore, ndajSeancen, sekondatSipasDites } from '../kontrata/ndihmese';
import { LIBER_I_HEQUR, MUAJT_E_SHKURTER, dataShkurter, henaEJaves, minutatNgaSekondat } from './logjika';

export const TITULLI_I_HISTORISE = 'Historia e leximit';
export const GABIM_HISTORIA = 'Historia nuk u hap. Provo përsëri.';
export const PO_HAPET_HISTORIA = 'Po hapet historia…';
export const HISTORIA_U_HAP = 'Historia u hap.';

/** From where the sessions are read here and on Sot: from the first one. A cut month would show a smaller time and a long streak would stop
 *  growing (rule 40). */
export const NGA_FILLIMI = '1970-01-01T00:00:00.000Z';

const MUAJT = ['Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor', 'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor'] as const;
const MUAJT_NE_GJINORE = ['janarit', 'shkurtit', 'marsit', 'prillit', 'majit', 'qershorit', 'korrikut', 'gushtit', 'shtatorit', 'tetorit', 'nëntorit', 'dhjetorit'] as const;

/** "2 orë 10 min", "3 orë", "45 min", "0 min". */
export function tekstiKohes(minuta: number): string {
  const m = typeof minuta === 'number' && Number.isFinite(minuta) && minuta > 0 ? Math.floor(minuta) : 0;
  const o = Math.floor(m / 60);
  const r = m % 60;
  if (o === 0) return `${m} min`;
  return r === 0 ? `${o} orë` : `${o} orë ${r} min`;
}

/** Time from seconds: whole minutes down; a little reading under a minute says "nën 1 min", never "1 min". */
export function tekstiKohesNgaSekondat(sek: number): string {
  const ka = typeof sek === 'number' && Number.isFinite(sek) && sek > 0;
  const m = minutatNgaSekondat(sek);
  return ka && m === 0 ? 'nën 1 min' : tekstiKohes(m);
}

/** Under the bars: the short month name below the first bar of each month, empty below the others.
 *  A month that shows only its last week at the very start is left out: its name would run into the next one. */
export function etiketatEMuajve(javet: readonly Pick<JavaNeHistori, 'nga'>[]): string[] {
  const muaji = javet.map((x) => x.nga.getMonth());
  return muaji.map((m, k) => ((k > 0 ? muaji[k - 1] === m : muaji.length > 1 && muaji[1] !== m) ? '' : MUAJT_E_SHKURTER[m]));
}

function ditaMesditeJave(d: Date, n: number): Date { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0); }

/** The Monday of the week of a day "YYYY-MM-DD", as a day again. */
function henaEDites(dita: string): string {
  const [v, m, d] = dita.split('-').map(Number);
  return ditaVendore(henaEJaves(new Date(v, m - 1, d, 12)));
}

/** "YYYY-MM" of a local date. */
export function celesiIMuajit(d: Date): string {
  const m = d.getMonth() + 1;
  return `${d.getFullYear()}-${m < 10 ? '0' : ''}${m}`;
}

/** "Dhjetor 2026". */
export function emriIMuajit(celesi: string): string {
  const [v, m] = celesi.split('-');
  return `${MUAJT[Number(m) - 1] ?? ''} ${v}`;
}

/** "25 nëntorit" for the screen reader. */
export function dataNeGjinore(d: Date): string {
  return `${d.getDate()} ${MUAJT_NE_GJINORE[d.getMonth()]}`;
}

export interface JavaNeHistori { nga: Date; dita: string; minuta: number; eKetije: boolean; }

function dataE(kur: unknown): Date | null {
  if (typeof kur !== 'string' && typeof kur !== 'number') return null;
  const d = new Date(kur);
  return Number.isFinite(d.getTime()) ? d : null;
}

/** The last JAVE_NE_HISTORI local weeks (Monday start), oldest first, the last one is the current week. */
export function javetEHistorise(seancat: readonly Seanca[], tani: Date): JavaNeHistori[] {
  const hena = henaEJaves(tani);
  const sek: Record<string, number> = {};
  for (const [dita, s] of Object.entries(sekondatSipasDites(seancat))) {
    const k = henaEDites(dita);
    sek[k] = (sek[k] ?? 0) + s;
  }
  const r: JavaNeHistori[] = [];
  for (let i = JAVE_NE_HISTORI - 1; i >= 0; i--) {
    const nga = ditaMesditeJave(hena, -7 * i);
    const dita = ditaVendore(nga);
    r.push({ nga, dita, minuta: minutatNgaSekondat(sek[dita] ?? 0), eKetije: i === 0 });
  }
  return r;
}

/** Tallest week in minutes, at least 1. */
export function maksimumiIJaveve(j: readonly JavaNeHistori[]): number {
  return Math.max(1, ...j.map((x) => x.minuta));
}

/** "Më shumë: java e 25 nëntorit, 3 orë"; the latest week wins a tie; null when no week has time. */
export function permbledhjaEGrafikut(j: readonly JavaNeHistori[]): string | null {
  let m: JavaNeHistori | null = null;
  for (const x of j) if (x.minuta > 0 && (m === null || x.minuta >= m.minuta)) m = x;
  return m === null ? null : `Më shumë: java e ${dataNeGjinore(m.nga)}, ${tekstiKohes(m.minuta)}`;
}

/** Screen-reader text of one bar. */
export function etiketaEJaves(x: JavaNeHistori): string {
  const k = x.minuta > 0 ? tekstiKohes(x.minuta) : 'pa lexim';
  return `Java e ${dataNeGjinore(x.nga)}, ${k}${x.eKetije ? ', kjo javë' : ''}`;
}

/** Pots that carry a read mark (`Vazo.mbaruar`) which no book on the shelf says for itself: the book was taken off, or was added again and not
 *  read again yet (its ring stays, rule 127). They count as finished books, once. */
export function vazotETeLexuaraPaLiber(vazot: readonly VazoNeFushe[], libra: readonly Liber[]): VazoNeFushe[] {
  const neRaft = new Set(libra.filter((l) => dataE(l.mbaruar) !== null).map((l) => l.id));
  return vazot.filter((v) => dataE(v.vazo.mbaruar) !== null && !(v.liberId !== null && neRaft.has(v.liberId)));
}

export interface LiberNeMuaj { liberId: string; titulli: string; eHequr: boolean; sekonda: number; ide: number; }
export interface MbaruarNeMuaj { liberId: string; titulli: string; data: string; }
export interface MuajNeHistori { celesi: string; emri: string; sekonda: number; libra: LiberNeMuaj[]; mbaruar: MbaruarNeMuaj[]; }

/** The names of books taken off the shelf, as their sentences and actions still keep them (rule 126). `null`: no name was kept. */
export function emratEHequr(rreshtat: readonly { liberId: Id | null; titulliLibrit: string | null }[]): Map<Id, string> {
  const m = new Map<Id, string>();
  for (const x of rreshtat) if (x.liberId !== null && x.titulliLibrit !== null) m.set(x.liberId, x.titulliLibrit);
  return m;
}

/** Months newest first. A month shows when it has a session or a finished book. Ideas count by the month they were caught, per book. */
export function muajtEHistorise(seancat: readonly Seanca[], libra: readonly Liber[], idete: readonly Ide[], vazot: readonly VazoNeFushe[] = [], emrat: ReadonlyMap<Id, string> = new Map(), teHequr: NonNullable<GjurmetELeximit['mbaruarTeHequr']> = []): MuajNeHistori[] {
  const titujt = new Map(libra.map((l) => [l.id, l.titulli]));
  // A free book removed and downloaded again by an older version stands here under another id.
  const njejti = new Map(teHequr.flatMap((h) => { const l = h.burimi && !titujt.has(h.id) ? libra.find((x) => x.burimi === h.burimi) : undefined; return l ? [[h.id, l.id] as const] : []; }));
  const idja = (id: Id): Id => njejti.get(id) ?? id;
  // A removed book's sessions take the title of the pot that still holds it (the pot keeps its own copy of the title).
  const titujtEVazove = new Map<string, string>();
  for (const v of vazot) for (const id of [v.vazo.liberId, v.liberId]) if (id !== null && !titujtEVazove.has(id)) titujtEVazove.set(id, v.vazo.titulli);
  const muaj = new Map<string, { sek: Map<string, number>; mbaruar: MbaruarNeMuaj[] }>();
  const merr = (k: string) => { let m = muaj.get(k); if (!m) { m = { sek: new Map(), mbaruar: [] }; muaj.set(k, m); } return m; };
  for (const s of seancat) for (const p of ndajSeancen(s)) {
    const sek = merr(p.dita.slice(0, 7)).sek;
    sek.set(idja(s.liberId), (sek.get(idja(s.liberId)) ?? 0) + p.sekonda);
  }
  for (const l of libra) {
    const d = dataE(l.mbaruar);
    if (d === null) continue;
    merr(celesiIMuajit(d)).mbaruar.push({ liberId: l.id, titulli: l.titulli.trim() || 'Pa titull', data: dataShkurter(l.mbaruar) });
  }
  for (const v of vazotETeLexuaraPaLiber(vazot, libra)) {
    const kur = v.vazo.mbaruar as string;
    merr(celesiIMuajit(dataE(kur) as Date)).mbaruar.push({ liberId: `vazo:${v.vazo.id}`, titulli: v.vazo.titulli.trim() || 'Pa titull', data: dataShkurter(kur) });
  }
  // Finished and then taken off the shelf (it may be there again): its ring stays on the figure, so it stays here too, by its kept name.
  for (const { id, kur } of teHequr) {
    const d = dataE(kur);
    if (d === null) continue;
    merr(celesiIMuajit(d)).mbaruar.push({ liberId: id, titulli: (titujt.get(idja(id)) ?? emrat.get(id) ?? titujtEVazove.get(id))?.trim() || LIBER_I_HEQUR, data: dataShkurter(kur) });
  }
  const ide = new Map<string, number>(); // "month|book" -> ideas caught
  for (const i of idete) {
    const d = dataE(i.kapur);
    if (d === null) continue;
    const k = `${celesiIMuajit(d)}|${idja(i.liberId)}`;
    ide.set(k, (ide.get(k) ?? 0) + 1);
  }
  return [...muaj.keys()].sort().reverse().map((celesi) => {
    const m = muaj.get(celesi)!;
    const lista: LiberNeMuaj[] = [...m.sek.entries()].map(([liberId, sekonda]) => {
      const t = titujt.get(liberId) ?? emrat.get(liberId) ?? titujtEVazove.get(liberId);
      return { liberId, titulli: t === undefined ? LIBER_I_HEQUR : (t.trim() || 'Pa titull'), eHequr: !titujt.has(liberId), sekonda, ide: ide.get(`${celesi}|${liberId}`) ?? 0 };
    }).sort((a, b) => b.sekonda - a.sekonda || a.titulli.localeCompare(b.titulli));
    const mbaruar = [...m.mbaruar].sort((a, b) => a.titulli.localeCompare(b.titulli));
    return { celesi, emri: emriIMuajit(celesi), sekonda: lista.reduce((n, x) => n + x.sekonda, 0), libra: lista, mbaruar };
  });
}

/** "Meditations · 2 orë 10 min · 5 ide" ("1 ide", no ideas: omitted). */
export function rreshtiILibrit(x: LiberNeMuaj): string {
  return `${x.titulli} · ${vleraELibrit(x)}`;
}

/** What stands on the right of a book's row: "2 orë 10 min · 5 ide". */
export function vleraELibrit(x: LiberNeMuaj): string {
  const koha = tekstiKohesNgaSekondat(x.sekonda);
  return x.ide > 0 ? `${koha} · ${x.ide} ide` : koha;
}

/** "E mbarove më 4 dhj". */
export function rreshtiIMbaruar(x: MbaruarNeMuaj): string {
  return `${x.titulli} · E mbarove më ${x.data}`;
}

export interface NumratEHistorise { keteJave: number; keteMuaj: number; libraTeLexuar: number; ide: number; veprimeTeBera: number; }

/** The four top numbers and the actions done. Minutes are whole, rounded down. `mbaruar`: how many finished books the figure's rings stand for, so
 *  that both say one number; `null` when that could not be read. */
export function numratEHistorise(seancat: readonly Seanca[], libra: readonly Liber[], numriIdeve: number, veprimeTeBera: number, tani: Date, vazot: readonly VazoNeFushe[] = [], mbaruar: number | null = null): NumratEHistorise {
  const hena = ditaVendore(henaEJaves(tani));
  const muaji = celesiIMuajit(tani);
  let javaSek = 0, muajSek = 0;
  for (const [dita, s] of Object.entries(sekondatSipasDites(seancat))) {
    if (henaEDites(dita) === hena) javaSek += s;
    if (dita.slice(0, 7) === muaji) muajSek += s;
  }
  return {
    keteJave: minutatNgaSekondat(javaSek),
    keteMuaj: minutatNgaSekondat(muajSek),
    libraTeLexuar: mbaruar ?? libra.filter((l) => dataE(l.mbaruar) !== null).length + vazotETeLexuaraPaLiber(vazot, libra).length,
    ide: Math.max(0, Math.floor(numriIdeve)),
    veprimeTeBera: Math.max(0, Math.floor(veprimeTeBera)),
  };
}

/** The months that are drawn at once; the older ones follow by themselves right after, so that years of reading do not hold up the page. */
export const MUAJT_SE_PARI = 12;
export function muajtSePari<T>(muajt: readonly T[]): readonly T[] {
  return muajt.length > MUAJT_SE_PARI ? muajt.slice(0, MUAJT_SE_PARI) : muajt;
}

/** True when there is nothing to tell: no session in the window and no finished book. */
export function historiaEshteBosh(seancat: readonly Seanca[], muaj: readonly MuajNeHistori[]): boolean {
  return seancat.length === 0 && muaj.length === 0;
}
