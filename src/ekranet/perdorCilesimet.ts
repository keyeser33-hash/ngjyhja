// The goal and the reminder, as one hook for the first steps and the settings: reading, the permission question, saving, and telling the shell.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { levizOren, oraSiTekst, type GjendjaEKujteses, type KujtesaDitore, type OraEKujteses, type Preferencat } from '../kontrata/aplikacioni';
import { GabimDepoje, type Depo } from '../kontrata/depo';
import { thuaj } from '../kontrata/zeri';
import { KUJTESA_GABIM, fjaliaEKujteses, ndezurNeFakt, ndryshimiIFigures, pasKerkeses, type FushaEFigures, type VendiIKerkeses } from './logjikaECilesimeve';

export const GABIMI_I_RUAJTJES = 'Nuk u ruajt. Provo përsëri.';

export type GjendjaECilesimeve =
  | { lloji: 'ngarkim' }
  | { lloji: 'gabim' }
  | { lloji: 'gati'; prefs: Preferencat; qellimi: number };

/** Plans the reminders again (the shell's own); answers how that went. */
export type PlanifikimiIKujteses = () => Promise<GjendjaEKujteses>;

export interface Cilesimet {
  gjendja: GjendjaECilesimeve;
  /** What the phone says about notifications; null until it answered. */
  leja: GjendjaEKujteses | null;
  /** The switch as shown: stored on and still allowed. */
  ndezur: boolean;
  zene: boolean;
  /** About the reminder: what the phone answered when it was asked. */
  mesazhi: string | null;
  /** The last try to set the reminder failed: it stands until one works, or the reminder is off. */
  paKujtese: boolean;
  /** A change that was not stored. */
  gabimi: string | null;
  /** Something else on the page is being done: a save that failed before it is no longer the news. */
  hiqGabimin(): void;
  /** What the reminder is planned from has changed (a restored copy): plan it again. The shell does it even when this page is gone. */
  riplanifiko(): void;
  riprovo(): void;
  zgjidhQellimin(minuta: number): void;
  ndezKujtesen(v: boolean): void;
  levizOra(hapa: number): void;
  /** A time chosen from the list of hours: one change, however far it is. */
  zgjidhOren(ora: OraEKujteses): void;
  /** Phase 8: the figure's sound and vibrations. */
  ndryshoFiguren(fusha: FushaEFigures, v: boolean): void;
}

export function perdorCilesimet(depo: Depo, kujtesa: KujtesaDitore, onKujtesa: PlanifikimiIKujteses, ku: VendiIKerkeses = 'cilesimet'): Cilesimet {
  const [gjendja, setGjendja] = useState<GjendjaECilesimeve>({ lloji: 'ngarkim' });
  const [leja, setLeja] = useState<GjendjaEKujteses | null>(null);
  const [zene, setZene] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const [paKujtese, setPaKujtese] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const gjalle = useRef(true);
  const zeneRef = useRef(false);
  const ngarkimi = useRef(0);
  const planifikimi = useRef(0);
  /** The last thing done here was to turn the reminder on, and the phone refused: once it is allowed there, that wish is carried out. */
  const deshiNdezjen = useRef(false);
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

  // Coming back from the phone's settings: the permission may have changed there. Read it again, without asking. Allowed now, the refusal is no
  // longer true, and the reminder that was asked for turns on.
  const ruajNdezjenRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    const ab = AppState.addEventListener('change', (g) => {
      if (g !== 'active') return;
      void kujtesa.gjendja().then(
        (l) => {
          if (!gjalle.current || zeneRef.current) return;
          setLeja(l);
          if (l !== 'ok') return; // after a first refusal Android may ask once more ('pa-pyetur'): the line still helps
          setMesazhi(null);
          if (deshiNdezjen.current) ruajNdezjenRef.current();
        },
        (e: unknown) => console.warn('kujtesa.gjendja dështoi', e),
      );
    });
    return () => ab.remove();
  }, [kujtesa]);

  /** After a change that moves the reminder. Planning is slow on some phones (up to 14 notices), so nothing waits for it and the switch and
   *  the hour stay free; if it fails, the row must not go on promising a reminder that will not come. */
  const planifiko = useCallback((ndezur: boolean) => {
    const nr = ++planifikimi.current;
    onKujtesaRef.current().then((l) => {
      if (!gjalle.current || nr !== planifikimi.current) return;
      const deshtoi = ndezur && l === 'gabim';
      setPaKujtese(deshtoi);
      if (deshtoi) thuaj(KUJTESA_GABIM);
    }, (e: unknown) => console.warn('kujtesa nuk u planifikua', e));
  }, []);

  /** Runs one change at a time; a second tap before the first ends does nothing. */
  const punoj = useCallback(async (pune: () => Promise<void>) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    deshiNdezjen.current = false;
    setZene(true);
    setMesazhi(null);
    setGabimi(null);
    try {
      await pune();
    } catch (e) {
      console.warn('ruajtja dështoi', e);
      if (gjalle.current) setGabimi(e instanceof GabimDepoje ? e.mesazhi : GABIMI_I_RUAJTJES);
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
      planifiko(g.prefs.kujtesa.ndezur);
    });
  }, [depo, gjendja, punoj, planifiko]);

  /** Stores a change of the reminder and has it planned; the caller runs it inside `punoj`. False when this page is gone. */
  const ruajKujtesen = useCallback(async (g: GjendjaECilesimeve & { lloji: 'gati' }, ndryshimi: Partial<Preferencat['kujtesa']>) => {
    const prefs = await depo.ndryshoPreferencat({ kujtesa: { ...g.prefs.kujtesa, ...ndryshimi } });
    if (!gjalle.current) return false;
    setGjendja({ lloji: 'gati', prefs, qellimi: g.qellimi });
    planifiko(prefs.kujtesa.ndezur);
    return true;
  }, [depo, planifiko]);

  const ndezKujtesen = useCallback((v: boolean) => {
    if (gjendja.lloji !== 'gati') return;
    const g = gjendja;
    void punoj(async () => {
      if (v) {
        // The phone is asked only now, because the person switched the reminder on (rule 41).
        const pergjigjja = await kujtesa.kerkoLeje();
        if (!gjalle.current) return;
        setLeja(pergjigjja);
        const r = pasKerkeses(pergjigjja, ku);
        if (r.mesazhi !== null) { setMesazhi(r.mesazhi); thuaj(r.mesazhi); }
        if (!r.ndezur) { deshiNdezjen.current = true; return; }
      }
      await ruajKujtesen(g, { ndezur: v });
    });
  }, [kujtesa, gjendja, punoj, ruajKujtesen, ku]);

  ruajNdezjenRef.current = () => {
    if (gjendja.lloji !== 'gati') return;
    const g = gjendja;
    void punoj(async () => { if (await ruajKujtesen(g, { ndezur: true })) thuaj(`Kujtesa u ndez. ${fjaliaEKujteses(g.prefs.kujtesa.ora)}`); });
  };

  const zgjidhOren = useCallback((ora: OraEKujteses) => {
    if (gjendja.lloji !== 'gati') return;
    const g = gjendja;
    if (oraSiTekst(ora) === oraSiTekst(g.prefs.kujtesa.ora)) return;
    void punoj(async () => { if (await ruajKujtesen(g, { ora })) thuaj(`Ora e kujtesës ${oraSiTekst(ora)}`); });
  }, [gjendja, punoj, ruajKujtesen]);
  const levizOra = useCallback((hapa: number) => {
    if (gjendja.lloji === 'gati') zgjidhOren(levizOren(gjendja.prefs.kujtesa.ora, hapa));
  }, [gjendja, zgjidhOren]);

  const ndryshoFiguren = useCallback((fusha: FushaEFigures, v: boolean) => {
    if (gjendja.lloji !== 'gati') return;
    const g = gjendja;
    void punoj(async () => {
      const prefs = await depo.ndryshoPreferencat(ndryshimiIFigures(fusha, v));
      if (!gjalle.current) return;
      setGjendja({ lloji: 'gati', prefs, qellimi: g.qellimi });
    });
  }, [depo, gjendja, punoj]);

  const hiqGabimin = useCallback(() => setGabimi(null), []);
  const ndezurRef = useRef(false);
  ndezurRef.current = gjendja.lloji === 'gati' && gjendja.prefs.kujtesa.ndezur;
  const riplanifiko = useCallback(() => planifiko(ndezurRef.current), [planifiko]);
  // The shell plans again when the app comes back: a failure shown here is tried with it, so the message does not outlive its cause.
  useEffect(() => {
    if (!paKujtese) return undefined;
    const ab = AppState.addEventListener('change', (g) => { if (g === 'active') riplanifiko(); });
    return () => ab.remove();
  }, [paKujtese, riplanifiko]);

  return {
    gjendja, leja, zene, mesazhi, gabimi, paKujtese,
    ndezur: gjendja.lloji === 'gati' && ndezurNeFakt(gjendja.prefs.kujtesa.ndezur, leja),
    riprovo: () => { void ngarko(); },
    hiqGabimin, riplanifiko, zgjidhQellimin, ndezKujtesen, levizOra, zgjidhOren, ndryshoFiguren,
  };
}
