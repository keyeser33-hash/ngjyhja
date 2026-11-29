// Contract: the phone's "reduce motion" setting. Owner: orchestrator. One hook for every screen.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True when the phone asks for less motion. Starts true (calm) until the phone has answered. */
export function useLevizjaEReduktuar(): boolean {
  const [e, vendos] = useState(true);
  useEffect(() => {
    let gjalle = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (gjalle) vendos(v); }, () => { if (gjalle) vendos(false); });
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', vendos);
    return () => { gjalle = false; s.remove(); };
  }, []);
  return e;
}
