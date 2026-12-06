// Pure layout of the home screen: where the four side buttons and the bottom card go, so they never cover the figure.
// The scene (never edited) draws its figure by its own rule (`homeSlot` in the page): scale k = min(w/320, 0.66*h/400),
// frame 320x400 units, centred at x = w/2 and y = max(250k+12, h/2). The shares below were measured on screenshots of the
// scene at 360x690 and 412x860 (head top about 0.34 of the frame height above the centre, torso half-width about 0.235 of
// the frame width, legs half-width about 0.36, stone bottom about 0.57 below the centre) [S]; check them on a phone.
// The scene also draws four labels of its own (placement rule in `placeTags`: the label of each region sits at the height of its
// anchor on the figure, at most one label per 48 frame units on a side). Measured on the real scene at 360x740, 390x844 and
// 412x915 [V]: KOKA's top edge is 0.309..0.314 of the frame height above the centre and the labels are about 0.115 tall, so
// KOKA (right) and BARKU (left) start at 0.06 below the centre. The side buttons sit above those two labels, not beside them.
import { HAPESIRA, PREKJA_MIN } from '../kontrata/tema';

export interface Drejtkendesh { x: number; y: number; w: number; h: number }
export type Drejtimi = 'perpara' | 'majtas' | 'pas' | 'djathtas';

export const GJERESIA_ANES = 84;
export const KARTA_LARTESIA = 64;
/** The top row: the day label and the Diagnostika control share it. */
export const KREU_LARTESIA = PREKJA_MIN;
/** Room under the top row for the diagnostics line when it is shown. */
export const DIAG_LARTESIA = 32;

/** Top edge of the scene's KOKA label above the figure centre, as a share of the frame height (largest measured 0.314, plus a little). */
export const KOKA_SIPER = 0.32;

export interface Gjeometria {
  butonat: Record<Drejtimi, Drejtkendesh>;
  karta: Drejtkendesh;
  /** Estimated figure, as boxes (head and torso, then legs), for checks. */
  figura: Drejtkendesh[];
}

/**
 * `diagHapur`: the diagnostics line (under the top row) is shown, so the buttons keep clear of it where there is room.
 * Where the screen is too low for everything, the order of what yields is: first the room under the diagnostics line,
 * then the figure's stone (legs box); the head and torso are never covered.
 */
export function gjeometria(w: number, h: number, diagHapur = false): Gjeometria {
  const k = Math.min(w / 320, (h * 0.66) / 400);
  const hf = 400 * k;
  const wf = 320 * k;
  const cx = w / 2;
  const cy = Math.max(250 * k + 12, h / 2);
  const b = PREKJA_MIN;
  const kartaY = h - HAPESIRA.m - KARTA_LARTESIA;
  const karta: Drejtkendesh = { x: HAPESIRA.l, y: kartaY, w: Math.max(0, w - 2 * HAPESIRA.l), h: KARTA_LARTESIA };

  const kokaPoshte = cy - 0.34 * hf;
  const minY = KREU_LARTESIA + (diagHapur ? DIAG_LARTESIA : 0) + HAPESIRA.s;
  // Sot sits just above the head; it may never go lower than that (the head and torso are never covered).
  const sotY = Math.min(Math.max(kokaPoshte - HAPESIRA.m - b, minY), kokaPoshte - b);
  // The sides sit above the scene's own head label (KOKA, right) and, level with it, above BARKU (left): clear of all four labels.
  // Never higher than the room under the top row (and the diagnostics line while it is open).
  let anaY = Math.max(cy - KOKA_SIPER * hf - HAPESIRA.s - b, minY);
  // On a narrow screen the torso box reaches under the side buttons: then they must also end above the head's top.
  const torsoX = cx - 0.235 * wf;
  if (HAPESIRA.s + GJERESIA_ANES > torsoX) anaY = Math.min(anaY, kokaPoshte - b);
  // The back sits just under the legs, on the stone; it is pushed up only when the card would otherwise touch it.
  const rrugaY = Math.min(cy + 0.4 * hf + HAPESIRA.s, kartaY - HAPESIRA.s - b);

  const butonat: Record<Drejtimi, Drejtkendesh> = {
    perpara: { x: cx - GJERESIA_ANES / 2, y: sotY, w: GJERESIA_ANES, h: b },
    majtas: { x: HAPESIRA.s, y: anaY, w: GJERESIA_ANES, h: b },
    djathtas: { x: w - HAPESIRA.s - GJERESIA_ANES, y: anaY, w: GJERESIA_ANES, h: b },
    pas: { x: cx - GJERESIA_ANES / 2, y: rrugaY, w: GJERESIA_ANES, h: b },
  };
  const figura: Drejtkendesh[] = [
    { x: cx - 0.235 * wf, y: kokaPoshte, w: 0.47 * wf, h: 0.54 * hf },
    { x: cx - 0.36 * wf, y: cy + 0.2 * hf, w: 0.72 * wf, h: 0.19 * hf },
  ];
  return { butonat, karta, figura };
}

export function priten(a: Drejtkendesh, b: Drejtkendesh): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
