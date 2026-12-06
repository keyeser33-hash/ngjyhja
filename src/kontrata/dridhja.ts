// Contract: phase 8, the light vibration. Owner: orchestrator. One helper for every folder, so the module is loaded the same careful way
// everywhere: lazily and inside a try, with its first call (lessons 17 and 57). A build without the native module, or a phone that
// refuses, simply does not vibrate. The caller checks `Preferencat.dridhjet` first.
import type * as Haptics from 'expo-haptics';

/** `kapje`: a sentence was caught (a light tap). `kremtim`: the figure celebrates a finished book (the "success" pattern). */
export type LlojiIDridhjes = 'kapje' | 'kremtim';

let moduli: typeof Haptics | null | undefined;

/** Never throws, never waits for the phone: the returned promise always resolves. */
export async function dridh(lloji: LlojiIDridhjes): Promise<void> {
  try {
    if (moduli === undefined) {
      try { moduli = require('expo-haptics') as typeof Haptics; } catch (e) { console.warn('expo-haptics mungon në këtë ndërtim', e); moduli = null; }
    }
    if (!moduli) return;
    if (lloji === 'kapje') await moduli.impactAsync(moduli.ImpactFeedbackStyle.Light);
    else await moduli.notificationAsync(moduli.NotificationFeedbackType.Success);
  } catch (e) {
    console.warn('Dridhja nuk u bë', e);
  }
}
