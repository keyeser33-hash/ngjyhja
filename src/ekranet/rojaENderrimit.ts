import { useCallback, useLayoutEffect, useRef } from 'react';
import { PRITJA_E_PREKJES_MS } from '../kontrata/pamja';

/** A button that has just taken another one's place ("Shkarko" becomes "Ndalo", and back) answers no touch for a moment: the second of two quick
 *  touches was meant for the one before it (rule 209). `celesi` names what stands there now; null: nothing does, so the next one hears at once.
 *  By a timer, not by the clock, which the phone may change. */
export function useRojaENderrimit(celesi: string | null): (veprimi: () => void) => () => void {
  const degjon = useRef(true);
  const tani = useRef(celesi);
  useLayoutEffect(() => {
    const para = tani.current;
    tani.current = celesi;
    if (para === celesi || para === null) return undefined;
    degjon.current = false;
    const t = setTimeout(() => { degjon.current = true; }, PRITJA_E_PREKJES_MS);
    return () => { clearTimeout(t); degjon.current = true; };
  }, [celesi]);
  return useCallback((veprimi) => () => { if (degjon.current) veprimi(); }, []);
}
