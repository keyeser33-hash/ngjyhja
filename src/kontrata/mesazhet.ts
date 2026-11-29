// Contract: messages between the app and the 3D scene (one self-contained HTML page shown in a WebView on phones, an iframe on web).
// Owner: orchestrator. Change it only by agreement; both sides are typed from this file.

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
  | { t: 'diag'; aktiv: boolean };

/** Scene -> app. */
export type MesazhNgaSkena =
  | { t: 'gati'; varianti: Varianti }
  | { t: 'diag'; msKuader: number; varianti: Varianti }
  | { t: 'prekje'; vendi: Vendi | null }
  | { t: 'gabim'; mesazhi: string };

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
    default: return null;
  }
}
