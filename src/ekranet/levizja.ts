import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** True when the phone asks for reduced motion. Starts as true (calm) until the real answer arrives. */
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
