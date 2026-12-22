// Contract: phase 8, the living figure. Owner: orchestrator. The scene already holds these states (its own `MOODS`, the water's ice and
// steam, the gold seams, the stone that grows); the app only decides WHEN, from the reading, and drives the scene's own controls from
// outside. The scene file is never edited.
import { pikatESkenes, type Pike } from './boja';
import type { Vendi } from './mesazhet';
import type { Id, Kur, Liber, Pozicioni } from './modeli';
import { ditaVendore } from './ndihmese';
import { eshtePaSkedar } from './kopja';
import { gjendjaELibrit } from './plani';
import type { VazoNeFushe } from './plani';

/** The figure's lasting state. `qetesi` is the scene's "today" (Qetësi); `pritje` is its "away" (Pritje: ice and mist over the stone). */
export type GjendjaBaze = 'qetesi' | 'pritje';
/** A moment that passes by itself. `frymezim` = the scene's "idea" (steam, the figure rises); `kremtim` = "done" (a ring of light climbs
 *  the body and the four places sound). */
export type Castja = 'frymezim' | 'kremtim';

/** Three local days with no reading activity turn the figure to ice (the scene's own option: "Tri ditë pa lexuar"). */
export const DITE_PER_PRITJE = 3;
/** The scene draws at most four gold seams. */
export const DAMARET_MAKS = 4;
/** How long the moments last before the figure goes back to its lasting state. */
export const SEKONDA_FRYMEZIMI = 10;
export const SEKONDA_KREMTIMI = 9;

/** What the figure is made of, without any text, oldest first: the end of every stored session, every idea with its place, and when each action
 *  was done. */
export interface GjurmetELeximit { seancat: Kur[]; idete: { kur: Kur; vendi: Vendi }[]; veprimet: Kur[]; }

export interface FiguraNgaLeximi {
  baza: GjendjaBaze;
  /** Returns after a pause of DITE_PER_PRITJE days or more on which an idea was caught, at most DAMARET_MAKS. */
  damare: number;
  /** Whole local days since the last reading activity; null when there was none at all. */
  ditePaLexuar: number | null;
}

/** Days from local day `a` to local day `b` ("YYYY-MM-DD"), counted on the calendar (clock changes do not matter). */
export function diteNdermjet(a: string, b: string): number {
  const ms = (d: string) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
  return Math.round((ms(b) - ms(a)) / 864e5);
}

/**
 * The figure from the reading. Activity days are the phone's local days with a stored session or a caught idea (rule 24).
 * - `baza` is `pritje` when there is activity and today is DITE_PER_PRITJE or more days after the last activity day; otherwise `qetesi`
 *   (someone who never read is greeted calm, never with ice).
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
  if (rendi.length === 0) return { baza: 'qetesi', damare: 0, ditePaLexuar: null };
  let damare = 0;
  for (let i = 1; i < rendi.length; i++) {
    if (diteNdermjet(rendi[i - 1], rendi[i]) >= DITE_PER_PRITJE && meIde.has(rendi[i])) damare++;
  }
  const ditePaLexuar = diteNdermjet(rendi[rendi.length - 1], sot);
  return { baza: ditePaLexuar >= DITE_PER_PRITJE ? 'pritje' : 'qetesi', damare: Math.min(DAMARET_MAKS, damare), ditePaLexuar };
}

/** What the figure last showed, kept in the preferences (`Preferencat.figura`) so a moment plays once, also across app restarts.
 *  `veprime` came with 1.6.0: missing (an older version wrote it), the actions done so far count as seen. */
export interface FiguraEPare { ide: number; mbaruar: Kur | null; damare: number; veprime?: number; }

/** What is true now, to compare with FiguraEPare: all ideas caught, the latest "read" mark on the shelf, the seams, all actions done. */
export interface FiguraTani { ide: number; mbaruar: Kur | null; damare: number; veprime: number; }

export interface NgjarjetEFigures {
  /** A book was marked read since the figure was last seen: Kremtim (it wins over Frymëzim). */
  kremtim: boolean;
  /** Ideas were caught since: Frymëzim. */
  frymezim: boolean;
  /** Actions were done since: their drops fall to Duart. */
  veprim: boolean;
  /** A new gold seam: the figure says "U ktheve. Pauza mbeti te ti si damar ari." */
  damarIRi: boolean;
}

/** Compares what the figure last showed with now. With nothing seen before (first run, or after an update) nothing plays: the present
 *  is simply taken as seen. Fewer ideas or done actions (some removed) is not an event. */
export function ngjarjetEFigures(pare: FiguraEPare | null, tani: FiguraTani): NgjarjetEFigures {
  if (!pare) return { kremtim: false, frymezim: false, veprim: false, damarIRi: false };
  const kremtim = !!tani.mbaruar && (!pare.mbaruar || tani.mbaruar > pare.mbaruar);
  return { kremtim, frymezim: tani.ide > pare.ide, veprim: pare.veprime !== undefined && tani.veprime > pare.veprime, damarIRi: tani.damare > pare.damare };
}

/** Everything about the figure that lasts: its drops (as the scene draws them, `pikatESkenes`), its state and its gold. */
export interface PamjaEFigures { pikat: Vendi[]; baza: GjendjaBaze; damare: number; }

/** Something new since the figure was last in sight. It is shown once, before the reader's eyes, and brings the figure from `para` to `pas`. */
export interface NgjarjaEFigures {
  castja: Castja | null;
  /** The drops that fall now, oldest first, by the place they fall to: the newest ideas and done actions, at most PIKA_QE_BIEN. */
  bien: Vendi[];
  /** Ideas are among them: the figure rises in steam. Done actions alone fall without it. */
  frymezim: boolean;
  veprim: boolean;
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
}

/** The figure now, the figure the reader last saw, and what happened in between (rules 48 and 104 to 107). */
export function krahasoFiguren(pare: FiguraEPare | null, g: GjurmetELeximit, mbaruar: Kur | null, koha: Date): KrahasimiIFigures {
  const f = figuraNgaLeximi(g, koha);
  const tani: FiguraTani = { ide: g.idete.length, mbaruar, damare: f.damare, veprime: g.veprimet.length };
  // The newest ones are those beyond the number already seen: both lists come oldest first.
  const ideReja = pare ? pare.ide : tani.ide, veprimeReja = pare?.veprime ?? tani.veprime;
  const te: (Pike & { eRe: boolean })[] = [
    ...g.idete.map((i, k) => ({ kur: i.kur, vendi: i.vendi, lloji: 'ide' as const, eRe: k >= ideReja })),
    ...g.veprimet.map((kur, k) => ({ kur, vendi: 'duart' as const, lloji: 'veprim' as const, eRe: k >= veprimeReja })),
  ].sort((a, b) => (a.kur < b.kur ? -1 : a.kur > b.kur ? 1 : 0));
  const pikat = te.map((p) => p.vendi);
  const pas: PamjaEFigures = { pikat: pikatESkenes(pikat), baza: f.baza, damare: f.damare };
  const n = ngjarjetEFigures(pare, tani);
  if (!n.kremtim && !n.frymezim && !n.veprim && !n.damarIRi) return { tani, pikat, pas, para: pas, ngjarja: null };
  const teRejat = te.filter((p) => p.eRe).slice(-PIKA_QE_BIEN);
  const bien = teRejat.map((p) => p.vendi);
  // Without a drop that falls nothing can lay the gold in sight: the figure then has it from the start, as before 1.6.0.
  const ariRritet = n.damarIRi && bien.length > 0;
  return {
    tani, pikat, pas,
    para: { pikat: pikatESkenes(te.filter((p) => !teRejat.includes(p)).map((p) => p.vendi)), baza: ariRritet ? 'pritje' : f.baza, damare: ariRritet ? f.damare - 1 : f.damare },
    ngjarja: { castja: n.kremtim ? 'kremtim' : n.frymezim ? 'frymezim' : null, bien, frymezim: n.frymezim, veprim: n.veprim, damarIRi: n.damarIRi },
  };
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
