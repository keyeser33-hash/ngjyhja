import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Animated, BackHandler, Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dridh } from '../kontrata/dridhja';
import type { Castja, GjendjaBaze } from '../kontrata/figura';
import type { Boja, HapjaNgaFigura, MesazhNgaSkena, MesazhPerSkenen, Varianti } from '../kontrata/mesazhet';
import { HAPESIRA, NGJYRA, RREZE, SHKALLA_MAKS, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { SkenaBota } from './SkenaBota';
import type { SkenaRef } from './llojet';
import { emriVariantit } from './ura';
import { celesiIBojes, celesiIFigures, mesazhiIBojes, mesazhiIFigures, perNgjarjen } from './logjika';
import type { NgjarjaEFigures } from './logjika';
import { KOHA_E_DAMARIT_MS, MESIMI, TEKSTI_I_DAMARIT, emratEMendimeve, hapjaNgaFigura, libriIMendimit, qielliIFigures } from './logjikaEMendimeve';
import type { TeDhenatEFigures, TrupiIFigures, VeprimiIFigures } from './logjikaEMendimeve';
import { VendetNeListe, harroRreshtin } from './VendetNeListe';
import { useLevizjaEReduktuar, useLexuesiIEkranit } from '../kontrata/levizja';
import { nderpritSkenen, shenoSkenen, shenoVendet } from '../kontrata/matjet';

const KOHA_MAKS_MS = 30000;
/** A figure still loading after this gives the plain list of places meanwhile, so nobody waits for the scene to read. */
const PRITJA_E_LISTES_MS = 700;

type Faza = 'ngarkim' | 'gati' | 'gabim';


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
  boja: Boja | null;
  /** Phase 8: the figure's lasting state, seams and sound; null until the store answers (nothing is sent meanwhile, lesson 37). */
  figura: { baza: GjendjaBaze; damare: number; tingulli: boolean } | null;
  /** A new event (by `id`) is handled once, when the figure is shown and ready; `onNgjarja(id)` then tells the shell it was played. */
  ngjarja: { id: number; castja: Castja | null; damarIRi: boolean } | null;
  onNgjarja: (id: number) => void;
  dridhjet: boolean;
  /** The frame line for a phone test: switched on in the settings, off in every start (the polish pass took its button off the figure). */
  diag: boolean;
  onGuri: (g: { emri: string; pershkrimi: string }) => void;
  onHap: (v: VeprimiIFigures) => void;
  /** The sky behind the phone's clock is bright now. */
  onDrita: (ndritur: boolean) => void;
  /** There is no figure here now (no 3D, or it did not open): the home is the plain list, and the first steps speak of that. */
  onPaFigure: (pa: boolean) => void;
}

/** The figure, alone on the screen (the owner's choice, 22 Dec 2026). Everything the app offers comes out of it: five thoughts over the head,
 *  one sentence in the sky, the reader's own sentences around the body. The page draws all of them (uraMendimet.ts); this screen tells it
 *  what they say and opens what is touched. Only when the figure cannot do it does a plain list stand here instead. */
export function EkraniBota(p: PropsEkraniBota): ReactElement {
  const { teDhenat, trupi, ideteGjithsej, aktiv, neSkene, onHap, onDrita, onPaFigure } = p;
  const siper = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const figuraRef = useRef(p.figura);
  figuraRef.current = p.figura;
  const onGuriRef = useRef(p.onGuri);
  onGuriRef.current = p.onGuri;
  const figuraDerguar = useRef<string | null>(null); // key of the figure state the live scene has; reset on every scene start
  const onNgjarjaRef = useRef(p.onNgjarja);
  onNgjarjaRef.current = p.onNgjarja;
  const dergoFiguren = useCallback(() => {
    const f = figuraRef.current;
    if (!f) return;
    const m = mesazhiIFigures(fazaRef.current === 'gati', f);
    if (!m) return;
    const k = celesiIFigures(f);
    if (k === figuraDerguar.current) return;
    figuraDerguar.current = k;
    skena.current?.dergo(m);
  }, []);
  const [damar, setDamarState] = useState(false);
  const damarRef = useRef(false);
  const setDamar = useCallback((v: boolean) => { damarRef.current = v; setDamarState(v); }, []);
  // A new seam needs a scene restart: the line waits for the new page, so it shows together with the gold, not over "Po hapet bota…".
  const damarPasRinisjes = useRef(false);
  const ngjarjaPare = useRef<number | null>(null);
  const bojaPara = p.boja;
  const bojaPareRef = useRef(bojaPara);
  bojaPareRef.current = bojaPara;
  const aktivRef = useRef(aktiv);
  aktivRef.current = aktiv;
  const neSkeneRef = useRef(neSkene);
  neSkeneRef.current = neSkene;
  const skena = useRef<SkenaRef>(null);
  const bojaDerguar = useRef<string | null>(null); // key of the ink the live scene has; reset on every scene start
  const dergoBojen = useCallback(() => {
    const m = mesazhiIBojes(fazaRef.current === 'gati', neSkeneRef.current, bojaPareRef.current);
    if (!m || m.t !== 'boja') return;
    const k = celesiIBojes(m.boja);
    if (k === bojaDerguar.current) return;
    bojaDerguar.current = k;
    skena.current?.dergo(m);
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

  // A new event is handled once (by its id), when the figure is shown and ready; until then it waits. A Kremtim wins over a Frymëzim
  // (the contract carries one `castja`). The seam line stays about 5 s in the sky and is announced.
  const ngjarja = p.ngjarja;
  const dridhjet = p.dridhjet;
  const gati = faza === 'gati';
  useEffect(() => {
    if (!ngjarja || !aktiv || !gati || ngjarjaPare.current === ngjarja.id) return;
    ngjarjaPare.current = ngjarja.id;
    const v = perNgjarjen(ngjarja as NgjarjaEFigures, dridhjet);
    // The figure state that came with the event goes first: when it needs a restart (a new seam), the bridge keeps the moment for the
    // new page instead of playing it on the old one and again after the restart.
    dergoFiguren();
    if (v.castja) skena.current?.dergo({ t: 'castja', lloji: v.castja });
    if (v.dridh) void dridh('kremtim');
    if (v.damar) {
      setDamar(true);
      thuaj(TEKSTI_I_DAMARIT);
    }
    onNgjarjaRef.current(ngjarja.id);
  }, [ngjarja, aktiv, gati, dridhjet, dergoFiguren, setDamar]);

  useEffect(() => {
    if (!damar) return undefined;
    const t = setTimeout(() => setDamar(false), KOHA_E_DAMARIT_MS);
    return () => clearTimeout(t);
  }, [damar, setDamar]);

  // While hidden the scene is asked for no diagnostics; shown again, it gets back what the settings say. Nothing reloads.
  useEffect(() => {
    if (!diag) setMs(null);
    if (fazaRef.current !== 'gati') return;
    skena.current?.dergo({ t: 'diag', aktiv: aktiv && diag });
  }, [aktiv, diag]);

  // The ink follows the prop while the scene is ready and shown; hidden, it waits and is sent when the figure is shown again.
  const celesi = bojaPara ? celesiIBojes(bojaPara) : null;
  useEffect(() => { dergoBojen(); }, [celesi, neSkene, dergoBojen]);

  // The figure's state goes when it changes, and again after every scene start (below, in `gati`), shown or not.
  const celesiFigures = p.figura ? celesiIFigures(p.figura) : null;
  useEffect(() => { dergoFiguren(); }, [celesiFigures, faza, dergoFiguren]);

  // ---- What the figure says. Each message goes when its words change, and all of them after every start of the page.
  const emrat = useMemo(() => emratEMendimeve(teDhenat, ideteGjithsej), [teDhenat, ideteGjithsej]);
  const qielli = useMemo(() => qielliIFigures(teDhenat, damar), [teDhenat, damar]);
  // Without the figure (no 3D, not opened) and with a screen reader the plain list has the places; the scene behind it rests.
  const paFigure = faza === 'gabim' || (faza === 'gati' && varianti === 'pa3d');
  const neListe = paFigure || meLexues;
  useEffect(() => { onPaFigure(paFigure); }, [paFigure, onPaFigure]);
  const derguar = useRef<{ nisja: number; te: Partial<Record<MesazhPerSkenen['t'], string>> }>({ nisja: -1, te: {} });
  const mesazhet = useMemo<MesazhPerSkenen[]>(() => [
    { t: 'mendimet', emrat, lesho: libriIMendimit(teDhenat).lesho, mesimi: MESIMI },
    { t: 'qielli', fjalia: qielli?.fjalia ?? null },
    ...(trupi ? [{ t: 'trupi', vendet: trupi.vendet } as const] : []),
    { t: 'perpara', aktiv: aktiv && !neListe, siper: siper.top, poshte: siper.bottom, shkalla: fontScale },
  ], [emrat, teDhenat, qielli, trupi, aktiv, neListe, siper.top, siper.bottom, fontScale]);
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

  const hap = (cka: HapjaNgaFigura) => { const v = hapjaNgaFigura(cka, teDhenat, damar, trupi); if (v) onHap(v); };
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

  const kurMesazh = useCallback((m: MesazhNgaSkena) => {
    if (m.t === 'gati') {
      shenoSkenen(); // phase 10: start to the whole figure (only the first ready of this run counts)
      setVarianti(m.varianti);
      setFaza('gati');
      setNisja((n) => n + 1);
      // The page is new after every start: tell it again whether the line is wanted.
      skena.current?.dergo({ t: 'diag', aktiv: aktivRef.current && diagRef.current });
      // Same for the ink: the page forgot nothing in its storage, but the live state is new, so tell it all four places.
      bojaDerguar.current = null;
      dergoBojen();
      figuraDerguar.current = null;
      dergoFiguren();
      if (damarPasRinisjes.current) { damarPasRinisjes.current = false; setDamar(true); }
    } else if (m.t === 'hap') {
      if (aktivRef.current) hapRef.current(m.cka); // a touch that arrives while a place is opening does not open a second one
    } else if (m.t === 'dalja') {
      setDalja(m.cka !== 'asgje');
    } else if (m.t === 'drita') {
      setNdritur(m.ndritur);
    } else if (m.t === 'guri') {
      onGuriRef.current({ emri: m.emri, pershkrimi: m.pershkrimi });
    } else if (m.t === 'diag') {
      setMs(m.msKuader);
      setVarianti(m.varianti);
    } else if (m.t === 'gabim') {
      console.warn('Gabim nga skena:', m.mesazhi);
      if (fazaRef.current === 'ngarkim') setFaza('gabim');
    }
  }, [setFaza, dergoBojen, dergoFiguren, setDamar]);

  // The truth from the scene's storage (the bridge's own ideas) is not needed here: the ink always comes from the store.
  const kurBoja = useCallback(() => undefined, []);

  // What a page of the scene starts from: the last the shelf has said, also when it starts under a place.
  const fillimi = useCallback(() => ({ boja: bojaPareRef.current, figura: figuraRef.current }), []);

  // The page is about to start again (new ink, a new seam): the cover comes back at once, before the old figure is seen for a blink.
  const kurRinis = useCallback(() => {
    if (damarRef.current) { damarPasRinisjes.current = true; setDamar(false); }
    setFaza('ngarkim'); setMs(null); setDalja(false);
  }, [setFaza, setDamar]);
  const kurGabim = useCallback(() => { setFaza('gabim'); setDalja(false); }, [setFaza]);

  const riprovo = () => {
    setMs(null);
    setVarianti(null);
    setFaza('ngarkim');
    setKy((k) => k + 1);
  };

  // ---- The cover: night while the scene opens, with the plain list when that takes a moment, and the list alone when there is no figure.
  const [ngadale, setNgadale] = useState(false);
  useEffect(() => {
    if (faza !== 'ngarkim') return undefined;
    const t = setTimeout(() => setNgadale(true), PRITJA_E_LISTES_MS);
    return () => clearTimeout(t);
  }, [faza, ky]);
  const mbuluar = faza === 'ngarkim' || neListe;
  useEffect(() => { if (!mbuluar) harroRreshtin(); }, [mbuluar]);
  // Under the first steps, and in the strip above a place while the scene opens, there is nothing to choose: a still figure stands there while
  // the living one is not here, never a list of buttons. (With the list as home, a place leaves only the list's own figure in sight: the list
  // stays, so it still knows its row and what it has said.)
  const eQete = neSkene ? !aktiv : !neListe;
  const meListe = mbuluar && neSkene && !eQete && (neListe || ngadale);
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

  const vijaDiag = faza === 'gati'
    ? `${ms === null ? 'Kuadri: po matet…' : `Kuadri: ${ms.toFixed(1)} ms`} · skena: ${varianti ? emriVariantit(varianti) : '?'}`
    : 'Kuadri: skena nuk është gati';

  return (
    <View style={s.rrenja}>
      <Animated.View
        style={[s.zona, { transform: [{ translateY: p.ngritja }] }, p.mbuluar && s.fshehur]}
        importantForAccessibility={mbuluar ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={mbuluar}
      >
        <SkenaBota key={ky} ref={skena} fillimi={fillimi} onMesazh={kurMesazh} onBoja={kurBoja} onRinis={kurRinis} onRinisPret={kurRinis} onGabim={kurGabim} />
      </Animated.View>

      {(mbulesa || mbuluar) && (
        <Animated.View style={[s.mbulese, { opacity: dukja }]} pointerEvents={mbuluar ? 'auto' : 'none'}>
          <View style={s.qender}>
            {eQete ? (
              <Image source={require('../../assets/bosh/figura.png')} style={[s.figuraEQete, { marginTop: siper.top + HAPESIRA.xl }]} resizeMode="contain" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
            ) : neListe || ngadale ? (
              <VendetNeListe
                emrat={emrat} qielli={qielli} onHap={hap} meFigure={neListe && (faza !== 'gabim' || !neSkene)} vetemFigura={!neSkene}
                onProvo={faza === 'gabim' ? riprovo : null}
                siper={siper.top} poshte={faza === 'ngarkim' && !neListe ? 0 : siper.bottom}
              />
            ) : null}
          </View>
          {faza === 'ngarkim' && !neListe && neSkene && (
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
