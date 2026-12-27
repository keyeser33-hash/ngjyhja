import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, BackHandler, Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dridh } from '../kontrata/dridhja';
import type { NgjarjaEFigures, PamjaEFigures } from '../kontrata/figura';
import { MENDIMET } from '../kontrata/mesazhet';
import type { EmriIMendimit, HapjaNgaFigura, Mendimi, Varianti } from '../kontrata/mesazhet';
import { EMRAT_E_ANEVE } from '../kontrata/navigimi';
import type { GjendjaEZgjedhur, PamjaEZgjedhur } from '../kontrata/pamjaEZgjedhur';
import { ditaVendore } from '../kontrata/ndihmese';
import { Mburoja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, RREZE, SHKALLA_MAKS, SHKRONJA } from '../kontrata/tema';
import { thuaj, useThene } from '../kontrata/zeri';
import { SkenaBota } from './SkenaBota';
import type { SkenaRef } from './llojet';
import { emriVariantit } from './ura';
import type { MesazhNgaBota, MesazhPerBoten } from './ura';
import { PRITJA_E_NGJARJES_MS, celesiIBojes, celesiIFigures, mesazhiIBojes, mesazhiIFigures, mesazhiINgjarjes } from './logjika';
import type { FiguraESkenes } from './logjika';
import { KOHA_E_RRESHTIT_MS, MESIMI, RAFTI_NUK_U_HAP, ariIFigures, dritaEDites, emratEMendimeve, hapjaNgaFigura, libriIMendimit, qielliIFigures, rreshtiILajmeve, rreshtiMeZe, vendiIArit } from './logjikaEMendimeve';
import type { LajmiIFigures, RreshtiICastit, TeDhenatEFigures, TrupiIFigures, VeprimiIFigures } from './logjikaEMendimeve';
import { VendetNeListe, harroRreshtin } from './VendetNeListe';
import { useLevizjaEReduktuar, useLexuesiIEkranit } from '../kontrata/levizja';
import { nderpritSkenen, shenoSkenen, shenoVendet } from '../kontrata/matjet';

const KOHA_MAKS_MS = 30000;
/** A figure still loading after this gives the plain list of places meanwhile, so nobody waits for the scene to read. */
const PRITJA_E_LISTES_MS = 700;

type Faza = 'ngarkim' | 'gati' | 'gabim';

/** How much of today's goal was read when the plain list last stood here: there is no light to show that the goal is reached, so it is said. */
let dritaEFundit: { dita: string; pjesa: number } | null = null;

/** Something new, as the shell gives it: `pas` is the figure afterwards, `rreshti` what the sky says meanwhile. */
export interface NgjarjaPerSkenen { id: number; cfare: NgjarjaEFigures; pas: PamjaEFigures; rreshti: RreshtiICastit | null; }

export interface PropsEkraniBota {
  /** What the figure says: the thoughts, the sky (logjikaEMendimeve.ts). */
  teDhenat: TeDhenatEFigures;
  /** The reader's own sentences for the four places, and how many ideas there are; null until the store answers. */
  trupi: TrupiIFigures | null; ideteGjithsej: number | null;
  /** The figure stands in front, with nothing over it: it can be touched. */
  aktiv: boolean;
  /** No place stands over it, though the first steps may: it loads, and takes its ink, in sight. */
  neSkene: boolean;
  /** A place covers the whole screen: the scene is taken out of sight, so it stops drawing (its page stays loaded). */
  mbuluar: boolean;
  /** How far the figure is lifted while a sheet stands over its lower half. */
  ngritja: Animated.Value | Animated.AnimatedInterpolation<number>;
  /** The figure as the reader has seen it, until `ngjarja` has been shown; null until the store answers (nothing is sent meanwhile, lesson 37). */
  figura: FiguraESkenes | null;
  /** Something new: shown once, when the figure stands in front and has come to rest. */
  ngjarja: NgjarjaPerSkenen | null;
  /** The event is being shown now. `gjithcka`: all of it; false while its Kremtim has not begun yet (it is told again when it does). */
  onNgjarja: (n: NgjarjaPerSkenen, gjithcka: boolean) => void;
  /** What ended after its place was closed (rule 204), oldest first: said in the sky one after another, and given back once said. */
  lajmet?: readonly LajmiIFigures[]; onLajmet?: (thene: readonly LajmiIFigures[]) => void;
  dridhjet: boolean;
  /** The material and the light chosen by hand; null until the store answers (nothing is sent meanwhile). */
  pamja: PamjaEZgjedhur | null;
  /** The state chosen by hand, or null: the reading decides. */
  gjendja: GjendjaEZgjedhur | null;
  /** The frame line for a phone test: switched on in the settings, off in every start (the polish pass took its button off the figure). */
  diag: boolean;
  onHap: (v: VeprimiIFigures) => void;
  /** The sky behind the phone's clock is bright now. */
  onDrita: (ndritur: boolean) => void;
  /** There is no figure here now (no 3D, or it did not open): the home is the plain list, and the first steps speak of that. */
  onPaFigure: (pa: boolean) => void;
  /** Something went wrong in the figure, to be written down (rule 139). */
  onGabim: (vendi: string, e: unknown) => void;
}

/** The figure's screen under its own shield (rule 139): when drawing it fails, the home is the plain list and the rest of the app lives on. */
export function EkraniBota(p: PropsEkraniBota): ReactElement {
  return (
    <Mburoja vendi="figura" onGabim={p.onGabim} rezerva={(provo) => <ListaERezerves {...p} onProvo={provo} />}>
      <Figura {...p} />
    </Mburoja>
  );
}

/** The line in the sky for a few seconds, and the news that wait their turn for it: only where the sky can be seen (`shihet`), never over another
 *  line, an event that is about to be shown, or the sentence of a finished book (rule 109). */
function useCasti(p: PropsEkraniBota, shihet: boolean): [RreshtiICastit | null, (c: RreshtiICastit) => void] {
  const [casti, setCasti] = useState<RreshtiICastit | null>(null);
  useEffect(() => {
    if (!casti) return undefined;
    const t = setTimeout(() => setCasti(null), KOHA_E_RRESHTIT_MS);
    return () => clearTimeout(t);
  }, [casti]);
  const thuajRreshtin = useCallback((c: RreshtiICastit) => { setCasti(c); thuaj(rreshtiMeZe(c)); }, []);
  const { lajmet, onLajmet } = p;
  const lire = shihet && p.aktiv && casti === null && p.ngjarja === null && p.teDhenat.pasKremtimit === null;
  useEffect(() => {
    const l = lire && lajmet ? rreshtiILajmeve(lajmet) : null;
    if (l === null) return undefined;
    // After the same rest as an event: one may still be on its way from the store, and it goes first.
    const t = setTimeout(() => { thuajRreshtin(l.rreshti); onLajmet?.(l.marre); }, PRITJA_E_NGJARJES_MS);
    return () => clearTimeout(t);
  }, [lire, lajmet, onLajmet, thuajRreshtin]);
  // Not a line that passes: it stands until the store opens (qielliIFigures), and is said when it comes.
  useThene(p.teDhenat.raftiNukUHap ? RAFTI_NUK_U_HAP : null);
  return [casti, thuajRreshtin];
}

/** Its own work may be what failed, so each thing the list shows has a plain answer when it cannot be worked out. */
function ose<T>(f: () => T, perndryshe: T): T { try { return f(); } catch (e) { console.warn('lista e rezervës', e); return perndryshe; } }
const EMRAT_E_THJESHTE = Object.fromEntries(MENDIMET.map((m) => [m, { emri: m === 'cilesimet' ? 'Cilësimet' : m === 'libri' ? 'Hap një libër' : EMRAT_E_ANEVE[m], poshte: '' }])) as Record<Mendimi, EmriIMendimit>;

function ListaERezerves(p: PropsEkraniBota & { onProvo: () => void }): ReactElement {
  const siper = useSafeAreaInsets();
  const { teDhenat, trupi, ngjarja, aktiv, onNgjarja, onPaFigure, onDrita, onHap } = p;
  const [casti, thuajRreshtin] = useCasti(p, true);
  useEffect(() => { onPaFigure(true); onDrita(false); }, [onPaFigure, onDrita]);
  // As with any list for a home: what is new is said, and counts as seen.
  const eThene = useRef<NgjarjaPerSkenen | null>(null);
  useEffect(() => {
    if (!ngjarja || !aktiv || eThene.current === ngjarja) return;
    eThene.current = ngjarja;
    if (ngjarja.rreshti) thuajRreshtin(ngjarja.rreshti);
    onNgjarja(ngjarja, true);
  }, [ngjarja, aktiv, onNgjarja, thuajRreshtin]);
  return (
    <View style={[s.rrenja, p.mbuluar && s.fshehur]}>
      <VendetNeListe
        emrat={ose(() => emratEMendimeve(teDhenat, p.ideteGjithsej), EMRAT_E_THJESHTE)}
        qielli={ose(() => qielliIFigures(teDhenat, casti), null)}
        dita={ose(() => dritaEDites(teDhenat.sot)?.etiketa ?? null, null)}
        onHap={(cka) => {
          const v = ose(() => hapjaNgaFigura(cka, teDhenat, casti, trupi), { lloji: 'vend', vendi: { ku: 'biblioteka' } });
          if (v) onHap(v);
        }}
        ari={ose(() => ariIFigures(p.figura, teDhenat.pikat), null)} onAri={(ku) => onHap(vendiIArit(ku))}
        meFigure vetemFigura={!p.neSkene} onProvo={p.onProvo} siper={siper.top} poshte={siper.bottom}
      />
    </View>
  );
}

/** The figure, alone on the screen (the owner's choice, 22 Dec 2026). Everything the app offers comes out of it: five thoughts over the head,
 *  one sentence in the sky, the reader's own sentences around the body. The page draws all of them (uraMendimet.ts); this screen tells it
 *  what they say and opens what is touched. Only when the figure cannot do it does a plain list stand here instead. */
function Figura(p: PropsEkraniBota): ReactElement {
  const { teDhenat, trupi, ideteGjithsej, aktiv, neSkene, onHap, onDrita, onPaFigure } = p;
  const siper = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const figuraRef = useRef(p.figura);
  figuraRef.current = p.figura;
  const aktivRef = useRef(aktiv);
  aktivRef.current = aktiv;
  const neSkeneRef = useRef(neSkene);
  neSkeneRef.current = neSkene;
  const skena = useRef<SkenaRef>(null);
  // Keys of what the live page has; reset at every start of it.
  const bojaDerguar = useRef<string | null>(null);
  const figuraDerguar = useRef<string | null>(null);
  // The ink waits while a place stands over the figure: new ink may start the page again. The state and the gold go also then.
  const dergoFiguren = useCallback(() => {
    const f = figuraRef.current;
    if (!f || fazaRef.current !== 'gati') return;
    const kf = celesiIFigures(f), kb = celesiIBojes(f);
    if (kf !== figuraDerguar.current) { figuraDerguar.current = kf; skena.current?.dergo(mesazhiIFigures(f)); }
    if (neSkeneRef.current && kb !== bojaDerguar.current) { bojaDerguar.current = kb; skena.current?.dergo(mesazhiIBojes(f)); }
  }, []);
  const [ky, setKy] = useState(0);
  const [faza, setFazaState] = useState<Faza>('ngarkim');
  const fazaRef = useRef<Faza>('ngarkim');
  const setFaza = useCallback((f: Faza) => { fazaRef.current = f; setFazaState(f); if (f === 'gabim') nderpritSkenen(); }, []);
  useEffect(() => () => { if (fazaRef.current !== 'gati') nderpritSkenen(); }, []); // phase 10: left before it was ready, so its time is not a start
  const [varianti, setVarianti] = useState<Varianti | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  /** Counts the scene's starts: a new page knows nothing, so it is told everything again. */
  const [nisja, setNisja] = useState(0);
  const [dalja, setDalja] = useState(false);
  const [ndritur, setNdritur] = useState(false);
  const diag = p.diag;
  const diagRef = useRef(diag);
  diagRef.current = diag;
  const reduktuar = useLevizjaEReduktuar();
  const meLexues = useLexuesiIEkranit();

  // Without the figure (no 3D, not opened) and with a screen reader the plain list has the places; the scene behind it rests.
  const gati = faza === 'gati';
  const paFigure = faza === 'gabim' || (gati && varianti === 'pa3d');
  const neListe = paFigure || meLexues;
  // The cover: night while the scene opens, with the plain list when that takes a moment, and the list alone when there is no figure.
  const [ngadale, setNgadale] = useState(false);
  const mbuluar = faza === 'ngarkim' || neListe;
  // Under the first steps, and in the strip above a place while the scene opens, there is nothing to choose: a still figure stands there while
  // the living one is not here, never a list of buttons. (With the list as home, a place leaves only the list's own figure in sight: the list
  // stays, so it still knows its row and what it has said.)
  const eQete = neSkene ? !aktiv : !neListe;
  const meListe = mbuluar && neSkene && !eQete && (neListe || ngadale);
  const [casti, thuajRreshtin] = useCasti(p, meListe || (gati && !neListe && !dalja));

  // A new event is shown once, when the figure stands in front, ready and at rest, with nothing out of it; until then it waits. The page answers when
  // the drops begin to fall and again when the Kremtim begins, and only then each counts as seen. What the sky says about it stays a few seconds and
  // is announced. With the list as home there is nothing to watch: the words are said, and all of it counts as seen.
  const { ngjarja, dridhjet, onNgjarja } = p;
  const pret = !!ngjarja && aktiv && (paFigure || (gati && (neListe || !dalja)));
  const eDhene = useRef<NgjarjaPerSkenen | null>(null);
  const luan = (n: NgjarjaPerSkenen, cka: 'ngjarja' | 'kremtim' | 'gjithcka') => {
    const kremtim = n.cfare.castja === 'kremtim';
    if (cka !== 'kremtim' && n.rreshti) thuajRreshtin(n.rreshti);
    if (cka !== 'ngjarja' && kremtim && dridhjet) void dridh('kremtim');
    onNgjarja(n, cka !== 'ngjarja' || !kremtim);
  };
  const luanRef = useRef(luan);
  luanRef.current = luan;
  useEffect(() => {
    if (!ngjarja || !pret) return undefined;
    const t = setTimeout(() => {
      eDhene.current = neListe ? null : ngjarja;
      if (!paFigure) skena.current?.dergo(mesazhiINgjarjes(ngjarja.cfare, ngjarja.pas));
      if (neListe) luanRef.current(ngjarja, 'gjithcka');
    }, PRITJA_E_NGJARJES_MS);
    return () => clearTimeout(t);
  }, [ngjarja, pret, neListe, paFigure]);

  // While hidden the scene is asked for no diagnostics; shown again, it gets back what the settings say. Nothing reloads.
  useEffect(() => {
    if (!diag) setMs(null);
    if (fazaRef.current !== 'gati') return;
    skena.current?.dergo({ t: 'diag', aktiv: aktiv && diag });
  }, [aktiv, diag]);

  // The figure goes to the scene when it changes, and again after every start of the page (below, in `gati`).
  useEffect(() => { dergoFiguren(); }, [p.figura, neSkene, dergoFiguren]);

  // ---- What the figure says. Each message goes when its words change, and all of them after every start of the page.
  const emrat = useMemo(() => emratEMendimeve(teDhenat, ideteGjithsej), [teDhenat, ideteGjithsej]);
  const qielli = useMemo(() => qielliIFigures(teDhenat, casti), [teDhenat, casti]);
  useEffect(() => { onPaFigure(paFigure); }, [paFigure, onPaFigure]);
  const derguar = useRef<{ nisja: number; te: Partial<Record<MesazhPerBoten['t'], string>> }>({ nisja: -1, te: {} });
  // The gold as the figure stands on the screen: the line a touch on the stone or the water gives.
  const ari = useMemo(() => ariIFigures(p.figura, teDhenat.pikat), [p.figura, teDhenat.pikat]);
  const mesazhet = useMemo<MesazhPerBoten[]>(() => [
    ...(p.pamja ? [{ t: 'lenda', lenda: p.pamja.lenda } as const, { t: 'ora', ore: p.pamja.ora } as const] : []),
    { t: 'gjendja', gjendja: p.gjendja },
    { t: 'mendimet', emrat, lesho: libriIMendimit(teDhenat).lesho, mesimi: MESIMI },
    { t: 'qielli', fjalia: qielli?.fjalia ?? null },
    ...(ari ? [{
      t: 'ari', guri: { teksti: ari.guri.rreshti, veprimi: 'Hape te Sot' }, unaza: { teksti: ari.unaza.rreshti, veprimi: 'Hape te Historia' },
      damari: ari.damari ? { teksti: ari.damari.rreshti, veprimi: 'Hape te Historia' } : null,
    } as const] : []),
    ...(trupi ? [{ t: 'trupi', vendet: trupi.vendet } as const] : []),
    { t: 'perpara', aktiv: aktiv && !neListe, siper: siper.top, poshte: siper.bottom, shkalla: fontScale },
  ], [p.pamja, p.gjendja, emrat, teDhenat, qielli, ari, trupi, aktiv, neListe, siper.top, siper.bottom, fontScale]);
  useEffect(() => {
    if (!gati) return;
    if (derguar.current.nisja !== nisja) derguar.current = { nisja, te: {} };
    for (const m of mesazhet) {
      const k = JSON.stringify(m);
      if (derguar.current.te[m.t] === k) continue;
      derguar.current.te[m.t] = k;
      skena.current?.dergo(m);
    }
  }, [mesazhet, gati, nisja]);

  // The light over the head fills with today's minutes, and only while it is looked at. The list has no light: it says when the goal is reached.
  const dita = useMemo(() => dritaEDites(teDhenat.sot), [teDhenat.sot]);
  useEffect(() => {
    if (!aktiv || !dita) return;
    const sot = ditaVendore(new Date()), para = dritaEFundit;
    if (gati) skena.current?.dergo({ t: 'dita', ...dita, sot });
    if (neListe && dita.pjesa >= 1 && para?.dita === sot && para.pjesa < 1) thuaj(dita.etiketa);
    dritaEFundit = { dita: sot, pjesa: dita.pjesa };
  }, [dita, gati, aktiv, nisja, neListe]);

  const hap = (cka: HapjaNgaFigura) => { const v = hapjaNgaFigura(cka, teDhenat, casti, trupi); if (v) onHap(v); };
  const hapRef = useRef(hap);
  hapRef.current = hap;

  // Android back: what stands out of the figure goes in first; only an empty figure closes the app.
  useEffect(() => {
    if (!dalja || !aktiv || neListe || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { skena.current?.dergo({ t: 'pusho' }); return true; });
    return () => ab.remove();
  }, [dalja, aktiv, neListe]);

  // A scene that never reports ready is an error, not an endless spinner.
  useEffect(() => {
    // Hidden: no timer. A scene that was ready is never turned into an error by this timer; one still loading gets its time when shown.
    if (faza !== 'ngarkim' || !neSkene) return undefined;
    const t = setTimeout(() => {
      if (fazaRef.current !== 'ngarkim' || !neSkeneRef.current) return;
      setFaza('gabim');
    }, KOHA_MAKS_MS);
    return () => clearTimeout(t);
  }, [faza, ky, neSkene, setFaza]);

  const onHapRef = useRef(onHap);
  onHapRef.current = onHap;
  const onGabimRef = useRef(p.onGabim);
  onGabimRef.current = p.onGabim;
  const gabimiUShenua = useRef(false);
  const kurMesazh = useCallback((m: MesazhNgaBota) => {
    if (m.t === 'gati') {
      shenoSkenen(); // phase 10: start to the whole figure (only the first ready of this run counts)
      setVarianti(m.varianti);
      setFaza('gati');
      setNisja((n) => n + 1);
      // The page is new after every start: tell it again whether the line is wanted.
      skena.current?.dergo({ t: 'diag', aktiv: aktivRef.current && diagRef.current });
      bojaDerguar.current = null;
      figuraDerguar.current = null;
      dergoFiguren();
    } else if (m.t === 'hap') {
      if (aktivRef.current) hapRef.current(m.cka); // a touch that arrives while a place is opening does not open a second one
    } else if (m.t === 'hapAri') {
      if (aktivRef.current) onHapRef.current(vendiIArit(m.ku));
    } else if (m.t === 'dalja') {
      setDalja(m.cka !== 'asgje');
    } else if (m.t === 'luan') {
      if (eDhene.current) luanRef.current(eDhene.current, m.cka);
    } else if (m.t === 'drita') {
      setNdritur(m.ndritur);
    } else if (m.t === 'diag') {
      setMs(m.msKuader);
      setVarianti(m.varianti);
    } else if (m.t === 'gabim') {
      console.warn('Gabim nga skena:', m.mesazhi);
      if (!gabimiUShenua.current) { gabimiUShenua.current = true; onGabimRef.current('figura', m.mesazhi); }
      if (fazaRef.current === 'ngarkim') setFaza('gabim');
    }
  }, [setFaza, dergoFiguren]);

  // What a page of the scene starts from: the last the shelf has said, also when it starts under a place.
  const fillimi = useCallback(() => figuraRef.current, []);

  // The page is about to start again (new ink, a new seam): the cover comes back at once, before the old figure is seen for a blink.
  const kurRinis = useCallback(() => { setFaza('ngarkim'); setMs(null); setDalja(false); }, [setFaza]);
  const kurGabim = useCallback(() => { setFaza('gabim'); setDalja(false); }, [setFaza]);

  const riprovo = () => {
    setMs(null);
    setVarianti(null);
    setFaza('ngarkim');
    setKy((k) => k + 1);
  };

  // ---- The cover comes and goes
  useEffect(() => {
    if (faza !== 'ngarkim') return undefined;
    const t = setTimeout(() => setNgadale(true), PRITJA_E_LISTES_MS);
    return () => clearTimeout(t);
  }, [faza, ky]);
  useEffect(() => { if (!mbuluar) harroRreshtin(); }, [mbuluar]);
  useEffect(() => { if (meListe || gati) shenoVendet(); }, [meListe, gati]); // phase 10: from here on a place can be touched
  const [mbulesa, setMbulesa] = useState(true);
  const dukja = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (mbuluar) { dukja.setValue(1); setMbulesa(true); return undefined; }
    const hiqe = () => { setMbulesa(false); setNgadale(false); };
    if (reduktuar) { hiqe(); return undefined; }
    const an = Animated.timing(dukja, { toValue: 0, duration: 350, useNativeDriver: Platform.OS !== 'web' });
    an.start(({ finished }) => { if (finished) hiqe(); });
    return () => an.stop();
  }, [mbuluar, reduktuar, dukja]);

  const eNdritshme = gati && !mbuluar && ndritur;
  useEffect(() => { onDrita(eNdritshme); }, [eNdritshme, onDrita]);

  /** The line under the list leaves with the cover, not before it: without it the rows would jump while they fade. */
  const poHapet = (faza === 'ngarkim' || (mbulesa && !mbuluar)) && !neListe && neSkene;
  const vijaDiag = faza === 'gati'
    ? `${ms === null ? 'Kuadri: po matet…' : `Kuadri: ${ms.toFixed(1)} ms`} · skena: ${varianti ? emriVariantit(varianti) : '?'}`
    : 'Kuadri: skena nuk është gati';

  return (
    <View style={s.rrenja}>
      <Animated.View
        style={[s.zona, { transform: [{ translateY: p.ngritja }] }, p.mbuluar && s.fshehur]}
        importantForAccessibility={mbuluar ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={mbuluar}
      >
        <SkenaBota key={ky} ref={skena} fillimi={fillimi} onMesazh={kurMesazh} onRinis={kurRinis} onRinisPret={kurRinis} onGabim={kurGabim} />
      </Animated.View>

      {(mbulesa || mbuluar) && (
        // While its rows can be seen, a touch on one opens that place, also in the moment they fade.
        <Animated.View style={[s.mbulese, { opacity: dukja }]}>
          <View style={s.qender}>
            {eQete ? (
              <Image source={require('../../assets/bosh/figura.png')} style={[s.figuraEQete, { marginTop: siper.top + HAPESIRA.xl }]} resizeMode="contain" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
            ) : neListe || ngadale ? (
              <VendetNeListe
                emrat={emrat} qielli={qielli} dita={dita?.etiketa ?? null} onHap={hap} meFigure={neListe && (faza !== 'gabim' || !neSkene)} vetemFigura={!neSkene}
                onProvo={faza === 'gabim' ? riprovo : null}
                siper={siper.top} poshte={poHapet ? 0 : siper.bottom}
                ari={neListe ? ari : null} onAri={(ku) => { if (aktivRef.current) onHap(vendiIArit(ku)); }}
              />
            ) : null}
          </View>
          {poHapet && (
            <Text style={[s.poHapet, { paddingBottom: siper.bottom + HAPESIRA.xl }]} accessibilityLiveRegion="polite">Po hapet bota…</Text>
          )}
        </Animated.View>
      )}

      {diag && (
        <View style={[s.diagRresht, { top: siper.top + HAPESIRA.s }]} pointerEvents="none">
          <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.diag}>{vijaDiag}</Text>
          {faza === 'gati' && varianti === 'pa3d' && (
            <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.shenim}>Kjo pajisje nuk e hap 3D-në. Bota shfaqet pa 3D.</Text>
          )}
        </View>
      )}
    </View>
  );
}

const shiriti = { fontSize: SHKRONJA.madhesi.xs, backgroundColor: NGJYRA.xham, paddingHorizontal: HAPESIRA.s, paddingVertical: HAPESIRA.xs, borderRadius: RREZE.s, overflow: 'hidden' } as const;

const s = StyleSheet.create({
  rrenja: { flex: 1, backgroundColor: NGJYRA.nateThelle },
  zona: { flex: 1, overflow: 'hidden' },
  fshehur: { display: 'none' },
  mbulese: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.nateThelle },
  qender: { flex: 1 },
  figuraEQete: { width: 200, height: 200, alignSelf: 'center' },
  /** Under the list, never over it: at a large text size the rows reach the bottom of the screen. */
  poHapet: { paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.s, color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, textAlign: 'center' },
  diagRresht: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, alignItems: 'center' },
  diag: { ...shiriti, color: NGJYRA.vije },
  shenim: { ...shiriti, color: NGJYRA.horizont, marginTop: HAPESIRA.xs },
});
