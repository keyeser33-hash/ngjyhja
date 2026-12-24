// Contract: phase 8, the living figure. Owner: orchestrator. The scene already holds these states (its own `MOODS`, the water's ice and
// steam, the gold seams, the stone that grows, the rings of gold on the water); the app only decides WHEN, from the reading, and drives the
// scene's own controls from outside.
import { bojaESkenes, pikatESkenes, type Pike } from './boja';
import type { Vendi } from './mesazhet';
import type { Id, Kur, Liber, Pozicioni } from './modeli';
import { VENDET, ditaVendore } from './ndihmese';
import { eshtePaSkedar } from './kopja';
import { gjendjaELibrit } from './plani';
import type { VazoNeFushe } from './plani';

/** The figure's lasting state. `qetesi` is the scene's "today" (Qetësi); `perqendrim` its "reading" (Përqendrim: the head slightly bowed, for a
 *  while after a reading); `pritje` its "away" (Pritje: ice over the body and the sea, the body gathered). */
export type GjendjaBaze = 'qetesi' | 'perqendrim' | 'pritje';
/** A moment that passes by itself. `frymezim` = the scene's "idea" (steam, the figure rises); `kremtim` = "done" (three rings of
 *  light climb the body, the four places sound, and a ring of gold for the book stays on the water). */
export type Castja = 'frymezim' | 'kremtim';

/** Three local days with no reading activity turn the figure to ice (the scene's own option: "Tri ditë pa lexuar"). */
export const DITE_PER_PRITJE = 3;
/** How long after a reading the figure stays gathered in it. */
export const PERQENDRIM_MS = 20 * 60_000;
/** The scene draws at most four gold seams. */
export const DAMARET_MAKS = 4;
/** The scene has room on the water for this many rings of gold, one for every finished book. */
export const UNAZAT_MAKS = 40;
/** How long the moments last before the figure goes back to its lasting state. */
export const SEKONDA_FRYMEZIMI = 10;
export const SEKONDA_KREMTIMI = 9;

/** What the figure is made of, without any text, oldest first: the end of every stored session, every idea with its place, when each action was
 *  done, and when each book was marked read (also one that has since been taken off the shelf: its ring stays). `ngaPlani`: those of them that only
 *  the plan remembers, taken off the shelf before 1.7.0; there only when there are any. `mbaruarTeHequr`: those of them that no book
 *  on the shelf says for itself (it was taken off, and may be there again, not yet read again) and that the plan does not list as read, so that the
 *  history can say them too; an id and a time, no title (rule 114); only when any. */
export interface GjurmetELeximit { seancat: Kur[]; idete: { kur: Kur; vendi: Vendi }[]; veprimet: Kur[]; mbaruar: Kur[]; ngaPlani?: Kur[]; mbaruarTeHequr?: { id: Id; kur: Kur; burimi?: string }[]; }

export interface FiguraNgaLeximi {
  baza: GjendjaBaze;
  /** Returns after a pause of DITE_PER_PRITJE days or more on which an idea was caught, at most DAMARET_MAKS. */
  damare: number;
  /** Whole local days since the last reading activity; null when there was none at all. */
  ditePaLexuar: number | null;
  /** How long the figure still stays gathered in the last reading; 0 when it does not. */
  perqendrimMs: number;
}

/** Days from local day `a` to local day `b` ("YYYY-MM-DD"), counted on the calendar (clock changes do not matter). */
export function diteNdermjet(a: string, b: string): number {
  const ms = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
  return Math.round((ms(b) - ms(a)) / 864e5);
}

/**
 * The figure from the reading. Activity days are the phone's local days with a stored session or a caught idea (rule 24).
 * - `baza` is `pritje` when there is activity and today is DITE_PER_PRITJE or more days after the last activity day; `perqendrim` for
 *   PERQENDRIM_MS after a reading ended; otherwise `qetesi` (someone who never read is greeted calm, never with ice).
 * - A return is an activity day that comes DITE_PER_PRITJE or more days after the previous one. Each return on which an idea was caught
 *   leaves a gold seam ("Kap një ide dhe pauza mbetet te ti si damar ari"); a return with reading only melts the ice without gold.
 * Unreadable times are ignored. Activity dated after today counts as today.
 */
export function figuraNgaLeximi(g: Pick<GjurmetELeximit, 'seancat' | 'idete'>, tani: Date): FiguraNgaLeximi {
  const sot = ditaVendore(tani);
  const dita = (k: Kur): string | null => {
    const d = new Date(k);
    if (!Number.isFinite(d.getTime())) return null;
    const v = ditaVendore(d);
    return v > sot ? sot : v;
  };
  const meIde = new Set<string>();
  const ditet = new Set<string>();
  for (const k of g.seancat) { const d = dita(k); if (d) ditet.add(d); }
  for (const i of g.idete) { const d = dita(i.kur); if (d) { ditet.add(d); meIde.add(d); } }
  const rendi = [...ditet].sort();
  if (rendi.length === 0) return { baza: 'qetesi', damare: 0, ditePaLexuar: null, perqendrimMs: 0 };
  let damare = 0;
  for (let i = 1; i < rendi.length; i++) {
    if (diteNdermjet(rendi[i - 1], rendi[i]) >= DITE_PER_PRITJE && meIde.has(rendi[i])) damare++;
  }
  const ditePaLexuar = diteNdermjet(rendi[rendi.length - 1], sot);
  const perqendrimMs = g.seancat.reduce((m, k) => { const kaluar = tani.getTime() - Date.parse(k); return kaluar >= 0 && kaluar < PERQENDRIM_MS ? Math.max(m, PERQENDRIM_MS - kaluar) : m; }, 0);
  return { baza: ditePaLexuar >= DITE_PER_PRITJE ? 'pritje' : perqendrimMs > 0 ? 'perqendrim' : 'qetesi', damare: Math.min(DAMARET_MAKS, damare), ditePaLexuar, perqendrimMs };
}

/** What the figure last showed, kept in the preferences (`Preferencat.figura`) so a moment plays once, also across app restarts.
 *  `veprime`, `kur` and `baza` came with 1.6.0. `kur`: when the figure was last in sight, never set back when the phone's clock is; `baza`: how it
 *  stood then. Missing (an older version wrote it), the counts say what is new, and the actions done so far count as seen.
 *  `parakohe`: read marks dated later than the phone's clock (it was ahead, or is behind now) whose rings are on the water already: when their time comes
 *  they are nothing new. Missing before 1.7.0: then a book that only the plan remembers
 *  (`ngaPlani`) is nothing new either. */
export interface FiguraEPare { ide: number; mbaruar: Kur | null; damare: number; veprime?: number; kur?: Kur; baza?: GjendjaBaze; parakohe?: Kur[]; }

/** What is true now, to compare with FiguraEPare: all ideas caught, the latest "read" mark on the shelf, the seams, all actions done. */
export type FiguraTani = Required<FiguraEPare>;

/** Everything about the figure that lasts: its drops (as the scene draws them, `bojaESkenes`), its state, its gold, and its rings on the water:
 *  one for every book read to the end (at most UNAZAT_MAKS). */
export interface PamjaEFigures { pikat: Vendi[]; baza: GjendjaBaze; damare: number; unaza: number; }

/** A drop that falls now. `mbetet`: it stays in the body as ink of its own. A full body takes some drops in without room for them
 *  (`bojaESkenes`): these fall as light and leave nothing that would be gone at the next opening. */
export interface PikaQeBie { vendi: Vendi; mbetet: boolean; }

/** Something new since the figure was last in sight. It is shown once, before the reader's eyes, and brings the figure from `para` to `pas`. */
export interface NgjarjaEFigures {
  /** A book was marked read: Kremtim, which wins over Frymëzim (ideas were caught). */
  castja: Castja | null;
  /** The drops that fall now, oldest first: the newest ideas and done actions, at most PIKA_QE_BIEN. */
  bien: PikaQeBie[];
  /** Ideas were caught: the figure rises in steam. Done actions alone fall without it. */
  frymezim: boolean;
  /** The drop of a done action is among those that fall. */
  veprim: boolean;
  /** A new gold seam: the figure says "U ktheve. Pauza mbeti te ti si damar ari." */
  damarIRi: boolean;
}
/** More drops at once are a shower nobody can follow: the older ones are already in the body when the last ones fall. */
export const PIKA_QE_BIEN = 4;

export interface KrahasimiIFigures {
  /** What counts as seen once the event was shown (or at once, when there is none). */
  tani: FiguraTani;
  /** All the reader's drops, oldest first: what the stone's words count. */
  pikat: Vendi[];
  /** The figure as it is now, and as it was before the event: the same when there is none. */
  pas: PamjaEFigures;
  para: PamjaEFigures;
  ngjarja: NgjarjaEFigures | null;
  /** How many actions were done since the figure was last in sight (also those whose drop does not fall now). */
  veprimeTeReja: number;
  /** After this long the figure is no longer gathered in the last reading and is compared again; 0: nothing to wait for. */
  perqendrimMs: number;
}

const saPerVend = (p: readonly Vendi[]) => VENDET.map(({ vendi }) => p.filter((v) => v === vendi).length).join('|');

/**
 * The figure now, the figure the reader last saw, and what happened in between (rules 48 and 104 to 107).
 * With nothing seen before (first run, or after an update) nothing plays: the present is simply taken as seen. Ideas or actions removed since are
 * no event either. What is new came after the figure was last in sight. The counts say how many are new when the time cannot: the phone's clock is
 * behind that moment, an older version wrote what was seen, or there are more now than the times account for (the clock was some hours ahead).
 * Something dated in the future is in the body at once and never falls again and again.
 * Of the books marked read, the latest one that is not in the future is what a Kremtim compares. A ring that is on the
 * water stays there whatever the clock does: a mark dated in the future has its ring at once and is kept as seen (`parakohe`), so it is not laid twice.
 */
export function krahasoFiguren(pare: FiguraEPare | null, g: GjurmetELeximit, koha: Date): KrahasimiIFigures {
  const f = figuraNgaLeximi(g, koha), kur = koha.toISOString();
  const libri = g.mbaruar.reduce<Kur | null>((m, k) => (k <= kur && (!m || k > m) ? k : m), null);
  // Never before what is already in the body: a first look while the phone's clock is behind must not make everything new once it is right again.
  const iFundit = pare?.kur ?? [...g.idete.map((i) => i.kur), ...g.veprimet].reduce((a, b) => (Number.isFinite(Date.parse(b)) && b > a ? b : a), kur);
  const parakohe = g.mbaruar.filter((k) => k > kur && Number.isFinite(Date.parse(k)));
  const tani: FiguraTani = { ide: g.idete.length, mbaruar: libri, damare: f.damare, veprime: g.veprimet.length, kur: iFundit > kur ? iFundit : kur, baza: f.baza, parakohe };
  const teReja = (kohet: readonly Kur[], sa: number | undefined): Set<number> => {
    if (!pare || sa === undefined) return new Set();
    const deriTani = kohet.map((k, i) => ({ k, i })).filter((x) => x.k <= kur); // oldest first
    const nga = pare.kur, sipasOres = nga !== undefined && nga <= kur ? deriTani.filter((x) => x.k > nga) : null;
    const shtuar = (sipasOres ? deriTani.length : kohet.length) - sa; // by the clock, one dated in the future is not known to be new
    if (sipasOres && sipasOres.length >= shtuar) return new Set(sipasOres.map((x) => x.i));
    return new Set(shtuar > 0 ? deriTani.slice(-shtuar).map((x) => x.i) : []);
  };
  const ideReja = teReja(g.idete.map((i) => i.kur), pare?.ide), veprimeReja = teReja(g.veprimet, pare?.veprime);
  const te: (Pike & { eRe: boolean })[] = [
    ...g.idete.map((i, k) => ({ kur: i.kur, vendi: i.vendi, lloji: 'ide' as const, eRe: ideReja.has(k) })),
    ...g.veprimet.map((k, i) => ({ kur: k, vendi: 'duart' as const, lloji: 'veprim' as const, eRe: veprimeReja.has(i) })),
  ].sort((a, b) => (a.kur < b.kur ? -1 : a.kur > b.kur ? 1 : 0));
  const pikat = te.map((p) => p.vendi), boja = bojaESkenes(pikat);
  const njihen = pare?.parakohe ?? g.ngaPlani ?? [];
  const libratERinj = pare ? g.mbaruar.filter((k) => k <= kur && (!pare.mbaruar || k > pare.mbaruar) && !njihen.includes(k)).length : 0;
  const kremtim = libratERinj > 0, frymezim = ideReja.size > 0;
  const unaza = (sa: number) => Math.min(UNAZAT_MAKS, sa);
  const pas: PamjaEFigures = { pikat: boja.pikat, baza: f.baza, damare: f.damare, unaza: unaza(g.mbaruar.length) };
  const damarIRi = !!pare && f.damare > pare.damare;
  if (!pare || (!kremtim && !frymezim && veprimeReja.size === 0 && !damarIRi)) return { tani, pikat, pas, para: pas, ngjarja: null, veprimeTeReja: 0, perqendrimMs: f.perqendrimMs };
  const teRejat = te.filter((p) => p.eRe).slice(-PIKA_QE_BIEN);
  const pikatPara = pikatESkenes(te.filter((p) => !teRejat.includes(p)).map((p) => p.vendi));
  const mbeten = teRejat.filter((p) => boja.mbetet[te.indexOf(p)]);
  // What falls must be what stays: the drops that enter the body bring it from the one list to the other, or none of them does.
  const sakte = saPerVend([...pikatPara, ...mbeten.map((p) => p.vendi)]) === saPerVend(pas.pikat);
  const bien = teRejat.map((p) => ({ vendi: p.vendi, mbetet: sakte && mbeten.includes(p) }));
  // Only a drop that stays can lay the gold in sight: without one the figure has it from the start, as before 1.6.0.
  const ariRritet = damarIRi && bien.some((p) => p.mbetet);
  // Ice before the drop only for someone who last saw ice, or who has been away long enough to have it: a figure seen melted never freezes again.
  const larg = !pare.kur || !pare.baza || diteNdermjet(ditaVendore(new Date(pare.kur)), ditaVendore(koha)) >= DITE_PER_PRITJE;
  const neAkull = f.baza === 'pritje' || (frymezim && bien.length > 0 && (pare.baza === 'pritje' || (ariRritet && larg)));
  return {
    tani, pikat, pas,
    para: {
      pikat: pikatPara, baza: neAkull ? 'pritje' : f.baza, damare: ariRritet ? f.damare - 1 : f.damare,
      unaza: unaza(g.mbaruar.length - libratERinj), // the Kremtim lays the rest in sight
    },
    ngjarja: { castja: kremtim ? 'kremtim' : frymezim ? 'frymezim' : null, bien, frymezim, veprim: teRejat.some((p) => p.lloji === 'veprim'), damarIRi },
    veprimeTeReja: veprimeReja.size, perqendrimMs: f.perqendrimMs,
  };
}

/** What to keep as seen when there is nothing to show, or null when what is kept already says it. `nePamje`: the figure stands in front; behind a
 *  place it is not looked at, so when and how it was last in sight stay as they were. */
export function shenimiIPare(pare: FiguraEPare | null, tani: FiguraTani, nePamje: boolean): FiguraEPare | null {
  if (!pare) return tani;
  const dita = (k: Kur | undefined) => (k ? ditaVendore(new Date(k)) : '');
  const njesoj = pare.ide === tani.ide && pare.mbaruar === tani.mbaruar && pare.damare === tani.damare && pare.veprime === tani.veprime && String(pare.parakohe) === String(tani.parakohe);
  if (njesoj && (!nePamje || (pare.baza === tani.baza && dita(pare.kur) === dita(tani.kur)))) return null;
  if (nePamje) return tani;
  const { ide, mbaruar, damare, veprime, parakohe } = tani;
  return { ide, mbaruar, damare, veprime, parakohe, ...(pare.kur ? { kur: pare.kur } : {}), ...(pare.baza ? { baza: pare.baza } : {}) };
}

/**
 * After a book is finished, the one to offer next ("Libri i radhës"), always a book on the shelf that can be opened and is not read:
 * 1. when the finished book has a pot, the oldest other pot of the same field whose book qualifies;
 * 2. otherwise (or when that field has none), the book read most recently that qualifies (the shelf comes newest reading first).
 * null when there is none.
 */
export function libriIRadhes(
  mbaruarId: Id,
  raft: { liber: Liber; pozicioni: Pozicioni | null }[],
  vazot: VazoNeFushe[],
): { liberId: Id; titulli: string } | null {
  const vlen = (r: { liber: Liber; pozicioni: Pozicioni | null }) =>
    r.liber.id !== mbaruarId && !eshtePaSkedar(r.liber) && gjendjaELibrit(r.liber, r.pozicioni).lloji !== 'lexuar';
  const sipasId = new Map(raft.map((r) => [r.liber.id, r]));
  const imi = vazot.find((v) => v.liberId === mbaruarId);
  if (imi) {
    const tjerat = vazot.filter((v) => v.vazo.fusha === imi.vazo.fusha && v.vazo.id !== imi.vazo.id && v.liberId)
      .sort((a, b) => (a.vazo.shtuar < b.vazo.shtuar ? -1 : a.vazo.shtuar > b.vazo.shtuar ? 1 : 0));
    for (const v of tjerat) {
      const r = sipasId.get(v.liberId as Id);
      if (r && vlen(r)) return { liberId: r.liber.id, titulli: r.liber.titulli };
    }
  }
  const r = raft.find((x) => vlen(x) && x.pozicioni !== null) ?? null;
  return r ? { liberId: r.liber.id, titulli: r.liber.titulli } : null;
}
