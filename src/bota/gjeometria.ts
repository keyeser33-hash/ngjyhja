// Pure layout: where the scene draws its figure, so the shell can lift it while a sheet stands over the lower half of the screen.
// The scene (never edited) draws the figure by its own rule (`homeSlot` in the page): scale k = min(w/320, 0.66*h/400), frame 320x400 units,
// centred at x = w/2 and y = max(250k+12, h/2). The head's share was measured on pictures of the scene at 360x690 and 412x860: its top is
// about 0.34 of the frame height above the centre [S]; check it on a phone.
import { HAPESIRA } from '../kontrata/tema';

const PJESA_E_KOKES = 0.34;

/** How far up (0 or negative) the figure moves so that its head stands just under the phone's clock (`siper`), with the chest below it. */
export function ngritjaEFigures(gjeresia: number, lartesia: number, siper: number): number {
  if (!(gjeresia > 0) || !(lartesia > 0)) return 0;
  const k = Math.min(gjeresia / 320, (lartesia * 0.66) / 400);
  const qendra = Math.max(250 * k + 12, lartesia / 2);
  const koka = qendra - PJESA_E_KOKES * 400 * k;
  return Math.min(0, Math.round((siper > 0 ? siper : 0) + HAPESIRA.m - koka));
}
