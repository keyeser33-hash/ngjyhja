// Contract: messages between the app and the 3D scene (one self-contained HTML page shown in a WebView on phones, an iframe on web).
// Owner: orchestrator. Change it only by agreement; both sides are typed from this file.
import type { Castja, GjendjaBaze } from './figura';

export type Vendi = 'koka' | 'zemra' | 'barku' | 'duart';

/** Ink per body place, each 0 (empty) to 1 (full). */
export type Boja = Record<Vendi, number>;

export type Varianti = 'plote' | 'lehte' | 'pa3d';

/** App -> scene. */
export type MesazhPerSkenen =
  | { t: 'boja'; boja: Boja }
  | { t: 'ora'; ore: number | null } // 0-24, null = follow the real clock
  | { t: 'lenda'; lenda: string | null } // scene's own material key, null = automatic
  | { t: 'cilesia'; varianti: Exclude<Varianti, 'pa3d'> }
  | { t: 'diag'; aktiv: boolean }
  /** Phase 8: the figure's lasting state, its gold seams (0..4) and the scene's sound (off unless the user turns it on). Sent whenever
   *  one changes and again after every scene start. Seams and a new lasting state survive a scene restart. */
  | { t: 'figura'; baza: GjendjaBaze; damare: number; tingulli: boolean }
  /** Phase 8: a passing moment (Frymëzim about 10 s, Kremtim about 9 s), then the lasting state returns. Plays once; if the scene is
   *  restarting it plays right after the new start. */
  | { t: 'castja'; lloji: Castja };

/** Scene -> app. */
export type MesazhNgaSkena =
  | { t: 'gati'; varianti: Varianti }
  | { t: 'diag'; msKuader: number; varianti: Varianti }
  | { t: 'prekje'; vendi: Vendi | null }
  | { t: 'gabim'; mesazhi: string }
  /** Phase 8: the stone the reading has earned, in the scene's own words (its "Guri yt" plaque): `emri` like "Ujë dhe safir.",
   *  `pershkrimi` why and what comes next. Sent after every start and whenever it changes. Each cut to GJATESIA_MAKS_E_GURIT. */
  | { t: 'guri'; emri: string; pershkrimi: string };

export const GJATESIA_MAKS_E_GURIT = 300;

export const BOJA_BOSH: Boja = { koka: 0, zemra: 0, barku: 0, duart: 0 };

/** Clamp every place to 0..1 so a bad value can never reach the scene. */
export function pastroBojen(b: Partial<Boja>): Boja {
  const k = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
  return { koka: k(b.koka), zemra: k(b.zemra), barku: k(b.barku), duart: k(b.duart) };
}

/** Parse a raw message from the scene; anything unexpected becomes null. */
export function lexoNgaSkena(raw: unknown): MesazhNgaSkena | null {
  let m: unknown = raw;
  if (typeof raw === 'string') {
    try { m = JSON.parse(raw); } catch { return null; }
  }
  if (!m || typeof m !== 'object') return null;
  const o = m as Record<string, unknown>;
  const v = (x: unknown): x is Varianti => x === 'plote' || x === 'lehte' || x === 'pa3d';
  switch (o.t) {
    case 'gati': return v(o.varianti) ? { t: 'gati', varianti: o.varianti } : null;
    case 'diag': return typeof o.msKuader === 'number' && v(o.varianti) ? { t: 'diag', msKuader: o.msKuader, varianti: o.varianti } : null;
    case 'prekje': return o.vendi === null || o.vendi === 'koka' || o.vendi === 'zemra' || o.vendi === 'barku' || o.vendi === 'duart' ? { t: 'prekje', vendi: o.vendi } : null;
    case 'gabim': return typeof o.mesazhi === 'string' ? { t: 'gabim', mesazhi: o.mesazhi } : null;
    case 'guri': {
      if (typeof o.emri !== 'string' || typeof o.pershkrimi !== 'string') return null;
      const pastro = (x: string) => x.replace(/\s+/g, ' ').trim().slice(0, GJATESIA_MAKS_E_GURIT);
      const emri = pastro(o.emri);
      return emri ? { t: 'guri', emri, pershkrimi: pastro(o.pershkrimi) } : null;
    }
    default: return null;
  }
}
