// The goal and the reminder, as one hook for the first steps and the settings: reading, the permission question, saving, and telling the shell.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import { levizOren, type GjendjaEKujteses, type KujtesaDitore, type Preferencat } from '../kontrata/aplikacioni';
import { GabimDepoje, type Depo } from '../kontrata/depo';
import { ndezurNeFakt, ndryshimiIFigures, pasKerkeses, type FushaEFigures, type VendiIKerkeses } from './logjikaECilesimeve';

export const GABIMI_I_RUAJTJES = 'Nuk u ruajt. Provo përsëri.';

export type GjendjaECilesimeve =
  | { lloji: 'ngarkim' }
  | { lloji: 'gabim' }
  | { lloji: 'gati'; prefs: Preferencat; qellimi: number };

export interface Cilesimet {
  gjendja: GjendjaECilesimeve;
  /** What the phone says about notifications; null until it answered. */
  leja: GjendjaEKujteses | null;
  /** The switch as shown: stored on and still allowed. */
  ndezur: boolean;
  zene: boolean;
  mesazhi: string | null;
  riprovo(): void;
  zgjidhQellimin(minuta: number): void;
  ndezKujtesen(v: boolean): void;
  levizOra(hapa: number): void;
  /** Phase 8: the figure's sound and vibrations. */
  ndryshoFiguren(fusha: FushaEFigures, v: boolean): void;
}

function njofto(m: string): void { AccessibilityInfo.announceForAccessibility(m); }

export function perdorCilesimet(depo: Depo, kujtesa: KujtesaDitore, onKujtesa: () => void, ku: VendiIKerkeses = 'cilesimet'): Cilesimet {
  const [gjendja, setGjendja] = useState<GjendjaECilesimeve>({ lloji: 'ngarkim' });
  const [leja, setLeja] = useState<GjendjaEKujteses | null>(null);
  const [zene, setZene] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const gjalle = useRef(true);
  const zeneRef = useRef(false);
  const ngarkimi = useRef(0);
  const onKujtesaRef = useRef(onKujtesa);
  onKujtesaRef.current = onKujtesa;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarko = useCallback(async () => {
    const nr = ++ngarkimi.current;
    setGjendja({ lloji: 'ngarkim' });
    const lejaPromise = kujtesa.gjendja().catch((e: unknown) => { console.warn('kujtesa.gjendja dështoi', e); return null; });
    try {
      const [prefs, qellimi] = await Promise.all([depo.merrPreferencat(), depo.merrQellimin()]);
      const l = await lejaPromise;
      if (!gjalle.current || nr !== ngarkimi.current) return;
      setLeja(l);
      setGjendja({ lloji: 'gati', prefs, qellimi });
    } catch (e) {
      console.warn('cilësimet nuk u lexuan', e);
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gabim' });
    }
  }, [depo, kujtesa]);

  useEffect(() => { void ngarko(); }, [ngarko]);

  // Coming back from the phone's settings: the permission may have changed there. Read it again, without asking.
  useEffect(() => {
    const ab = AppState.addEventListener('change', (g) => {
      if (g !== 'active') return;
      void kujtesa.gjendja().then(
        (l) => { if (gjalle.current && !zeneRef.current) setLeja(l); },
        (e: unknown) => console.warn('kujtesa.gjendja dështoi', e),
      );
    });
    return () => ab.remove();
  }, [kujtesa]);

  /** Runs one change at a time; a second tap before the first ends does nothing. */
  const punoj = useCallback(async (pune: () => Promise<void>) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setMesazhi(null);
    try {
      await pune();
    } catch (e) {
      console.warn('ruajtja dështoi', e);
      if (gjalle.current) {
        const m = e instanceof GabimDepoje ? e.mesazhi : GABIMI_I_RUAJTJES;
        setMesazhi(m);
        njofto(m);
      }
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, []);

  const zgjidhQellimin = useCallback((minuta: number) => {
    if (gjendja.lloji !== 'gati' || gjendja.qellimi === minuta) return;
    const g = gjendja;
    void punoj(async () => {
      await depo.ruajQellimin(minuta);
      if (!gjalle.current) return;
      setGjendja({ ...g, qellimi: minuta });
      onKujtesaRef.current();
    });
  }, [depo, gjendja, punoj]);

  const ndezKujtesen = useCallback((v: boolean) => {
    if (gjendja.lloji !== 'gati') return;
    const g = gjendja;
    void punoj(async () => {
      let ndezur = v;
      if (v) {
        // The phone is asked only now, because the person switched the reminder on (rule 41).
        const pergjigjja = await kujtesa.kerkoLeje();
        if (!gjalle.current) return;
        setLeja(pergjigjja);
        const r = pasKerkeses(pergjigjja, ku);
        ndezur = r.ndezur;
        if (r.mesazhi !== null) { setMesazhi(r.mesazhi); njofto(r.mesazhi); }
      }
      if (v && !ndezur) return;
      const prefs = await depo.ndryshoPreferencat({ kujtesa: { ...g.prefs.kujtesa, ndezur } });
      if (!gjalle.current) return;
      setGjendja({ lloji: 'gati', prefs, qellimi: g.qellimi });
      onKujtesaRef.current();
    });
  }, [depo, kujtesa, gjendja, punoj, ku]);

  const levizOra = useCallback((hapa: number) => {
    if (gjendja.lloji !== 'gati') return;
    const g = gjendja;
    void punoj(async () => {
      const ora = levizOren(g.prefs.kujtesa.ora, hapa);
      const prefs = await depo.ndryshoPreferencat({ kujtesa: { ...g.prefs.kujtesa, ora } });
      if (!gjalle.current) return;
      setGjendja({ lloji: 'gati', prefs, qellimi: g.qellimi });
      onKujtesaRef.current();
    });
  }, [depo, gjendja, punoj]);

  const ndryshoFiguren = useCallback((fusha: FushaEFigures, v: boolean) => {
    if (gjendja.lloji !== 'gati') return;
    const g = gjendja;
    void punoj(async () => {
      const prefs = await depo.ndryshoPreferencat(ndryshimiIFigures(fusha, v));
      if (!gjalle.current) return;
      setGjendja({ lloji: 'gati', prefs, qellimi: g.qellimi });
    });
  }, [depo, gjendja, punoj]);

  return {
    gjendja, leja, zene, mesazhi,
    ndezur: gjendja.lloji === 'gati' && ndezurNeFakt(gjendja.prefs.kujtesa.ndezur, leja),
    riprovo: () => { void ngarko(); },
    zgjidhQellimin, ndezKujtesen, levizOra, ndryshoFiguren,
  };
}
