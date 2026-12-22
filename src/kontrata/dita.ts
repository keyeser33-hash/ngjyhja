// Contract: a page read on one day and looked at on another (docs/KONTRATA.md 89). Owner: orchestrator.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { ditaVendore } from './ndihmese';

/** Runs `rilexo` when the app comes back to the front on another day than the one the page was read on: a place left open overnight must
 *  not show yesterday as today. Coming back on the same day changes nothing. */
export function useDitaERe(rilexo: () => void): void {
  const ref = useRef(rilexo);
  ref.current = rilexo;
  useEffect(() => {
    let dita = ditaVendore(new Date());
    const a = AppState.addEventListener('change', (g) => {
      if (g !== 'active') return;
      const tani = ditaVendore(new Date());
      if (tani === dita) return;
      dita = tani;
      ref.current();
    });
    return () => a.remove();
  }, []);
}
