import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** true when the phone asks for less motion. Until the answer arrives it is true, so nothing animates by mistake. */
export function useLevizjaEReduktuar(): boolean {
  const [r, setR] = useState(true);
  useEffect(() => {
    let gjalle = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (gjalle) setR(v); }).catch(() => { if (gjalle) setR(false); });
    const ab = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setR(v));
    return () => { gjalle = false; ab.remove(); };
  }, []);
  return r;
}
