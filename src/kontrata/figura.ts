// Contract: phase 8, the living figure. Owner: orchestrator. The scene already holds these states (its own `MOODS`, the water's ice and
// steam, the gold seams, the stone that grows); the app only decides WHEN, from the reading, and drives the scene's own controls from
// outside. The scene file is never edited.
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

/** When reading happened, without any text: the end of every stored session and the catch time of every idea. */
export interface GjurmetELeximit { seancat: Kur[]; idete: Kur[]; }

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
export function figuraNgaLeximi(g: GjurmetELeximit, tani: Date): FiguraNgaLeximi {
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
  for (const k of g.idete) { const d = dita(k); if (d) { ditet.add(d); meIde.add(d); } }
  const rendi = [...ditet].sort();
  if (rendi.length === 0) return { baza: 'qetesi', damare: 0, ditePaLexuar: null };
  let damare = 0;
  for (let i = 1; i < rendi.length; i++) {
    if (diteNdermjet(rendi[i - 1], rendi[i]) >= DITE_PER_PRITJE && meIde.has(rendi[i])) damare++;
  }
  const ditePaLexuar = diteNdermjet(rendi[rendi.length - 1], sot);
  return { baza: ditePaLexuar >= DITE_PER_PRITJE ? 'pritje' : 'qetesi', damare: Math.min(DAMARET_MAKS, damare), ditePaLexuar };
}

/** What the figure last showed, kept in the preferences (`Preferencat.figura`) so a moment plays once, also across app restarts. */
export interface FiguraEPare { ide: number; mbaruar: Kur | null; damare: number; }

/** What is true now, to compare with FiguraEPare: all ideas caught, the latest "read" mark on the shelf, the seams. */
export interface FiguraTani { ide: number; mbaruar: Kur | null; damare: number; }

export interface NgjarjetEFigures {
  /** A book was marked read since the figure was last seen: Kremtim (it wins over Frymëzim). */
  kremtim: boolean;
  /** Ideas were caught since: Frymëzim. */
  frymezim: boolean;
  /** A new gold seam: the figure says "U ktheve. Pauza mbeti te ti si damar ari." */
  damarIRi: boolean;
}

/** Compares what the figure last showed with now. With nothing seen before (first run, or after an update) nothing plays: the present
 *  is simply taken as seen. Fewer ideas (some removed) is not an event. */
export function ngjarjetEFigures(pare: FiguraEPare | null, tani: FiguraTani): NgjarjetEFigures {
  if (!pare) return { kremtim: false, frymezim: false, damarIRi: false };
  const kremtim = !!tani.mbaruar && (!pare.mbaruar || tani.mbaruar > pare.mbaruar);
  return { kremtim, frymezim: tani.ide > pare.ide, damarIRi: tani.damare > pare.damare };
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
