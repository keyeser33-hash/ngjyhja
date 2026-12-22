// Contract: what the screen reader is told, and where it stands (docs/KONTRATA.md 84–86). Owner: orchestrator. One way for both phones: a live
// region speaks on Android only, and the role "alert" on neither, so what changes without a touch on it is said here, in words.
import { useEffect, useRef, type RefObject } from 'react';
import { AccessibilityInfo, Platform, TextInput, type HostInstance } from 'react-native';
import { paProvoPerseri } from './ndihmese';
import { KALIMI } from './tema';

/** The same words again this soon are a screen and one of its parts saying the same thing: heard once. */
const SE_NJEJTA_MS = 1200;
/** What arrives has settled after this long: only then is there something to stand on. */
export const KOHA_E_MBERRITJES_MS = KALIMI.ms + 200;
let eFundit = { teksti: '', kur: 0 };

/** Says it aloud when a screen reader is on; nothing otherwise. A failure is said without "Provo përsëri", which the button beside it says. */
export function thuaj(teksti: string | null | undefined): void {
  const t = paProvoPerseri((teksti ?? '').trim());
  if (t === '') return;
  const tani = Date.now();
  if (t === eFundit.teksti && tani - eFundit.kur >= 0 && tani - eFundit.kur < SE_NJEJTA_MS) return;
  eFundit = { teksti: t, kur: tani };
  // On iPhone an announcement cuts the one before it, and is itself cut by a move of the focus: it waits its turn instead.
  if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibilityWithOptions(t, { queue: true });
  else AccessibilityInfo.announceForAccessibility(t);
}

/** Says `teksti` when it appears and whenever it changes. */
export function useThene(teksti: string | null | undefined): void {
  useEffect(() => { thuaj(teksti); }, [teksti]);
}

/** Moves the screen reader onto `pjesa`. Never while someone writes: the field keeps it. The web page has its own order. */
export function perqendro(pjesa: HostInstance | null): void {
  if (Platform.OS === 'web' || pjesa === null || TextInput.State.currentlyFocusedInput() !== null) return;
  AccessibilityInfo.sendAccessibilityEvent(pjesa, 'focus');
}

/** A place, a sheet or a question that has just arrived: the screen reader goes to the text that says what it is, once it has settled.
 *  Without it the reader stays on the button that was pressed, now covered. `duhet` false: not (yet). */
export function useTheksi(duhet = true): RefObject<HostInstance | null> {
  const ref = useRef<HostInstance | null>(null);
  useEffect(() => {
    if (!duhet || Platform.OS === 'web') return undefined;
    const t = setTimeout(() => perqendro(ref.current), KOHA_E_MBERRITJES_MS);
    return () => clearTimeout(t);
  }, [duhet]);
  return ref;
}
