// Contract: the phone's "reduce motion" setting. Owner: orchestrator. One hook for every screen.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';
import { KALIMI } from './tema';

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

/** Where something arrives from: a place from its side of the figure (Sot ahead = lart, Thesari majtas, Rruga behind = poshte,
 *  Biblioteka djathtas); a sheet from below. */
export type Drejtimi = 'lart' | 'poshte' | 'majtas' | 'djathtas';

/** Phase 9: an arrival, played once when the component mounts: a short slide from `nga` with a fade (KALIMI). With less motion
 *  it is simply there (it waits a moment for the phone's answer, unseen). Spread the result into an Animated.View's style. */
export function useHyrja(nga: Drejtimi): { opacity: Animated.Value; transform: ({ translateX: Animated.AnimatedInterpolation<number> } | { translateY: Animated.AnimatedInterpolation<number> })[] } {
  const v = useRef(new Animated.Value(0)).current;
  const nisur = useRef(false);
  useEffect(() => {
    if (nisur.current) return;
    nisur.current = true;
    // useLevizjaEReduktuar says "reduced" until the phone answers, which would skip every arrival: ask the phone directly here.
    let gjalle = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (r) => {
        if (!gjalle) return;
        if (r) { v.setValue(1); return; }
        Animated.timing(v, { toValue: 1, duration: KALIMI.ms, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
      },
      () => { if (gjalle) v.setValue(1); },
    );
    return () => { gjalle = false; v.setValue(1); };
  }, [v]);
  // the same style object on every render: a new interpolation each time would make React Native rebuild the animated props
  return useMemo(() => {
    const d = KALIMI.zhvendosja;
    const larg = nga === 'lart' || nga === 'majtas' ? -d : d;
    const zh = v.interpolate({ inputRange: [0, 1], outputRange: [larg, 0] });
    return { opacity: v, transform: [nga === 'lart' || nga === 'poshte' ? { translateY: zh } : { translateX: zh }] };
  }, [v, nga]);
}
