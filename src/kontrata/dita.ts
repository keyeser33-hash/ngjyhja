// Contract: a page read on one day and looked at on another (docs/KONTRATA.md 89). Owner: orchestrator.
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { ditaVendore } from './ndihmese';

/** Runs `rilexo` when the page is looked at on another day than the one it was read on: when the app comes back to the front, and when midnight
 *  passes with the page open. A place left open overnight must not show yesterday as today. Coming back on the same day changes nothing.
 *  `zgjuar` false: nobody sees the page, so no clock runs for it (rule 14); the day is compared again when it turns true. */
export function useDitaERe(rilexo: () => void, zgjuar = true): void {
  const ref = useRef(rilexo);
  ref.current = rilexo;
  const dita = useRef(ditaVendore(new Date()));
  useEffect(() => {
    if (!zgjuar) return undefined;
    let ora: ReturnType<typeof setTimeout> | undefined;
    const shiko = () => {
      const tani = new Date();
      clearTimeout(ora);
      ora = setTimeout(shiko, new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() + 1).getTime() - tani.getTime() + 1000);
      if (ditaVendore(tani) === dita.current) return;
      dita.current = ditaVendore(tani);
      ref.current();
    };
    shiko();
    const a = AppState.addEventListener('change', (g) => { if (g === 'active') shiko(); });
    return () => { clearTimeout(ora); a.remove(); };
  }, [zgjuar]);
}
