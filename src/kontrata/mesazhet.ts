// Contract: messages between the app and the 3D scene (one self-contained HTML page shown in a WebView on phones, an iframe on web).
// Owner: orchestrator. Change it only by agreement; both sides are typed from this file.
import type { Castja, GjendjaBaze, PamjaEFigures, PikaQeBie } from './figura';

export type Vendi = 'koka' | 'zemra' | 'barku' | 'duart';

export type Varianti = 'plote' | 'lehte' | 'pa3d';

// ---- The app without a menu (the owner's choice, 22 Dec 2026): the places come out of the figure's head as five thoughts.

/** The five thoughts, in the order the scene keeps them (its places 0 to 4 on the arc over the head). */
export const MENDIMET = ['rruga', 'biblioteka', 'libri', 'thesari', 'cilesimet'] as const;
export type Mendimi = (typeof MENDIMET)[number];
/** What stands under a thought: its name, and a small line ('' when there is nothing to say). */
export interface EmriIMendimit { emri: string; poshte: string; }
/** The one sentence in the sky. `vendi`: the drop of ink before the small line. `hapet`: a touch on it asks the app to act. */
export interface FjaliaNeQiell { teksti: string; poshte: string; vendi: Vendi | null; hapet: boolean; /** For the screen reader. */ etiketa: string; }
/** One place of the body: the last sentences that live there, newest first (at most FJALI_NE_TRUP), how many there are in all, and what
 *  stands under the feet while they circle: a line, and the words that lead on ('' when there is nowhere to go). */
export interface VendiITrupit { fjalite: string[]; numri: number; poshte: string; veprimi: string; }
/** The scene lets four sentences circle at once, each cut to about 92 characters. */
export const FJALI_NE_TRUP = 4;
/** Longest text the bridge takes for one sentence in the sky. Longer is cut at a word by the app, never by the page. */
export const GJATESIA_MAKS_NE_QIELL = 120;

/** What a touch on the figure asks the app to open. */
export type HapjaNgaFigura = Mendimi | Vendi | 'qielli';

/** App -> scene. */
export type MesazhPerSkenen =
  /** The figure's ink: its drops, oldest first (`pikatESkenes` in boja.ts). Another list than the page has asks for a restart. */
  | { t: 'boja'; pikat: Vendi[] }
  | { t: 'ora'; ore: number | null } // 0-24, null = follow the real clock
  | { t: 'lenda'; lenda: string | null } // scene's own material key, null = automatic
  | { t: 'cilesia'; varianti: Exclude<Varianti, 'pa3d'> }
  | { t: 'diag'; aktiv: boolean }
  /** Phase 8: the figure's lasting state, its gold seams (0..4), its rings of gold on the water (one for every finished book) and the scene's
   *  sound (off unless the user turns it on). Sent whenever one changes and again after every scene start. All but the sound survive a restart. */
  | { t: 'figura'; baza: GjendjaBaze; damare: number; unaza: number; tingulli: boolean }
  /** What is new, shown once before the reader's eyes (rule 105): the drops of `bien` fall one by one, in steam when ideas were caught
   *  (`avull`). The first one melts the ice, the first one that stays lays the new gold (`ari`); then a Kremtim, when a book was finished, which lays its ring on the water. `pas` is
   *  the figure afterwards: the page keeps it for its next start, and starts again after the moment only when the drops that stayed do not already
   *  bring it there. Without drops only the moment plays. The page answers `luan`. */
  | { t: 'ngjarja'; bien: PikaQeBie[]; avull: boolean; ari: boolean; castja: Castja | null; pas: PamjaEFigures }
  /** The light over the head holds the day: how much of today's goal is read, 0 to 1. It grows there from what it last showed on the same day
   *  (`sot`, the phone's own day), which the page itself remembers. `etiketa`: the same for the screen reader. */
  | { t: 'dita'; pjesa: number; sot: string; etiketa: string }
  /** The names under the five thoughts; `lesho`: what stands under the book when a long stroke upward will open it; `mesimi`: the line under
   *  the feet the first time the thoughts come out by themselves. The page keeps none of this: it is told again after every start. */
  | { t: 'mendimet'; emrat: Record<Mendimi, EmriIMendimit>; lesho: string; mesimi: string }
  /** The sentence in the sky; null = an empty sky. */
  | { t: 'qielli'; fjalia: FjaliaNeQiell | null }
  /** The reader's own sentences for the four places. They live only in the page's memory, never in its storage (rule 77). */
  | { t: 'trupi'; vendet: Record<Vendi, VendiITrupit> }
  /** `aktiv`: the figure stands in front and may be touched; false while a sheet or the first steps stand over it (its words and lights rest).
   *  `siper`, `poshte`: the phone's safe areas in points, for what stands at the edges. `shkalla`: the phone's text size (1 = usual). */
  | { t: 'perpara'; aktiv: boolean; siper: number; poshte: number; shkalla: number }
  /** Let the thoughts and the sentences sink back (Android's back button). */
  | { t: 'pusho' };

/** Scene -> app. */
export type MesazhNgaSkena =
  | { t: 'gati'; varianti: Varianti }
  | { t: 'diag'; msKuader: number; varianti: Varianti }
  | { t: 'prekje'; vendi: Vendi | null }
  | { t: 'gabim'; mesazhi: string }
  /** A touch on a thought, on a place of the body or on the sky, or the long stroke to the book. */
  | { t: 'hap'; cka: HapjaNgaFigura }
  /** What stands out of the figure now, so the back button can put it away first. */
  | { t: 'dalja'; cka: 'asgje' | 'mendimet' | 'fjalite' }
  /** An `ngjarja` begins now, or its Kremtim: only what is really shown counts as seen. */
  | { t: 'luan'; cka: 'ngjarja' | 'kremtim' }
  /** The sky is bright (day): the phone's clock and battery need dark signs over it. */
  | { t: 'drita'; ndritur: boolean };

const eshteHapje = (v: unknown): v is HapjaNgaFigura =>
  v === 'qielli' || v === 'koka' || v === 'zemra' || v === 'barku' || v === 'duart' || (MENDIMET as readonly unknown[]).includes(v);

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
    case 'hap': return eshteHapje(o.cka) ? { t: 'hap', cka: o.cka } : null;
    case 'dalja': return o.cka === 'asgje' || o.cka === 'mendimet' || o.cka === 'fjalite' ? { t: 'dalja', cka: o.cka } : null;
    case 'luan': return o.cka === 'ngjarja' || o.cka === 'kremtim' ? { t: 'luan', cka: o.cka } : null;
    case 'drita': return typeof o.ndritur === 'boolean' ? { t: 'drita', ndritur: o.ndritur } : null;
    default: return null;
  }
}
