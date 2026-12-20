import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { AccessibilityInfo, Animated, AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { dridh } from '../kontrata/dridhja';
import type { Castja, GjendjaBaze } from '../kontrata/figura';
import { BOJA_BOSH } from '../kontrata/mesazhet';
import type { Boja, MesazhNgaSkena, Varianti } from '../kontrata/mesazhet';
import type { Id } from '../kontrata/modeli';
import type { LiberNeRaft } from '../kontrata/depo';
import { EMRAT_E_ANEVE } from '../kontrata/navigimi';
import type { Ana } from '../kontrata/navigimi';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { SkenaBota } from './SkenaBota';
import type { SkenaRef } from './llojet';
import { emriVariantit } from './ura';
import { ETIKETAT_E_ANEVE, KOHA_E_DAMARIT_MS, TEKSTI_I_DAMARIT, celesiIBojes, celesiIFigures, etiketaESotme, etiketaEButonitSot, kartaEFigures, mesazhiIBojes, mesazhiIFigures, perNgjarjen } from './logjika';
import type { NgjarjaEFigures, PasKremtimit } from './logjika';
import { useLevizjaEReduktuar } from '../kontrata/levizja';
import { nderpritSkenen, shenoSkenen } from '../kontrata/matjet';

const KOHA_MAKS_MS = 30000;
const ANET: Ana[] = ['sot', 'thesari', 'rruga', 'biblioteka'];

type Faza = 'ngarkim' | 'gati' | 'gabim';

const GABIMI = 'Skena nuk u hap. Provo përsëri.';
const DAMARI_LARTESIA = 40;

export interface PropsEkraniBota {
  vazhdo: LiberNeRaft | null; kaLibra: boolean; aktiv: boolean; boja: Boja | null; sotPret: number;
  /** Phase 8: the figure's lasting state, seams and sound; null until the store answers (nothing is sent meanwhile, lesson 37). */
  figura: { baza: GjendjaBaze; damare: number; tingulli: boolean } | null;
  /** A new event (by `id`) is handled once, when the figure is shown and ready; `onNgjarja(id)` then tells the shell it was played. */
  ngjarja: { id: number; castja: Castja | null; damarIRi: boolean } | null;
  onNgjarja: (id: number) => void;
  pasKremtimit: { titulli: string; iRadhes: { liberId: Id; titulli: string } | null } | null;
  dridhjet: boolean;
  onGuri: (g: { emri: string; pershkrimi: string }) => void;
  onShko: (a: Ana) => void; onVazhdo: (liberId: Id) => void; onCilesimet: () => void;
}

export function EkraniBota(p: PropsEkraniBota): ReactElement {
  const { vazhdo, kaLibra, aktiv, onShko, onVazhdo, onCilesimet } = p;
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
  const skena = useRef<SkenaRef>(null);
  const boja = useRef<Boja>({ ...BOJA_BOSH });
  const bojaDerguar = useRef<string | null>(null); // key of the ink the live scene has; reset on every scene start
  const dergoBojen = useCallback(() => {
    const m = mesazhiIBojes(fazaRef.current === 'gati', aktivRef.current, bojaPareRef.current);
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
  const [gabimi, setGabimi] = useState('');
  const [varianti, setVarianti] = useState<Varianti | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  const [diag, setDiag] = useState(false);
  const diagRef = useRef(false);
  const [madhesia, setMadhesia] = useState<{ w: number; h: number } | null>(null);
  const [kartaH, setKartaH] = useState(64);
  const [sot, setSot] = useState(() => new Date());
  const reduktuar = useLevizjaEReduktuar();
  const hapja = useRef(new Animated.Value(0)).current;
  const hapjaDamarit = useRef(new Animated.Value(0)).current;

  // A new event is handled once (by its id), when the figure is shown and ready; until then it waits. A Kremtim wins over a Frymëzim
  // (the contract carries one `castja`). The seam line stays about 5 s and is announced; with reduced motion it simply appears.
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
      AccessibilityInfo.announceForAccessibility(TEKSTI_I_DAMARIT);
    }
    onNgjarjaRef.current(ngjarja.id);
  }, [ngjarja, aktiv, gati, dridhjet, dergoFiguren]);

  useEffect(() => {
    if (!damar) return;
    if (reduktuar) hapjaDamarit.setValue(1);
    else Animated.timing(hapjaDamarit, { toValue: 1, duration: 300, useNativeDriver: Platform.OS !== 'web' }).start();
    const t = setTimeout(() => { setDamar(false); hapjaDamarit.setValue(0); }, KOHA_E_DAMARIT_MS);
    return () => clearTimeout(t);
  }, [damar, reduktuar, hapjaDamarit]);

  // The day label follows the real date, also when the app comes back after midnight, and when this place is shown again.
  useEffect(() => {
    const a = AppState.addEventListener('change', (s) => { if (s === 'active' && aktivRef.current) setSot(new Date()); });
    return () => a.remove();
  }, []);
  useEffect(() => { if (aktiv) setSot(new Date()); }, [aktiv]);

  // While hidden the scene is asked for no diagnostics; shown again, it gets back what the user chose. Nothing reloads.
  useEffect(() => {
    if (fazaRef.current !== 'gati') return;
    skena.current?.dergo({ t: 'diag', aktiv: aktiv && diagRef.current });
  }, [aktiv]);

  // The ink follows the prop while the scene is ready and shown; hidden, it waits and is sent when the figure is shown again.
  const celesi = bojaPara ? celesiIBojes(bojaPara) : null;
  useEffect(() => { dergoBojen(); }, [celesi, aktiv, dergoBojen]);

  // The figure's state goes when it changes, and again after every scene start (below, in `gati`), shown or not.
  const celesiFigures = p.figura ? celesiIFigures(p.figura) : null;
  useEffect(() => { dergoFiguren(); }, [celesiFigures, faza, dergoFiguren]);

  // The glass layer fades in softly; with reduced motion it is simply there.
  useEffect(() => {
    if (!madhesia) return;
    if (reduktuar || !aktiv) { hapja.setValue(1); return; }
    const an = Animated.timing(hapja, { toValue: 1, duration: 350, useNativeDriver: Platform.OS !== 'web' });
    an.start();
    return () => an.stop();
  }, [madhesia !== null, reduktuar, aktiv, hapja]); // eslint-disable-line react-hooks/exhaustive-deps

  // A scene that never reports ready is an error, not an endless spinner.
  useEffect(() => {
    // Hidden: no timer. A scene that was ready is never turned into an error by this timer; one still loading gets its time when shown.
    if (faza !== 'ngarkim' || !aktiv) return;
    const t = setTimeout(() => {
      if (fazaRef.current !== 'ngarkim' || !aktivRef.current) return;
      setGabimi(GABIMI);
      setFaza('gabim');
    }, KOHA_MAKS_MS);
    return () => clearTimeout(t);
  }, [faza, ky, aktiv, setFaza]);

  const kurMesazh = useCallback((m: MesazhNgaSkena) => {
    if (m.t === 'gati') {
      shenoSkenen(); // phase 10: start to the whole figure (only the first ready of this run counts)
      setVarianti(m.varianti);
      setFaza('gati');
      // The page is new after every start: tell it again whether the line is wanted.
      skena.current?.dergo({ t: 'diag', aktiv: aktivRef.current && diagRef.current });
      // Same for the ink: the page forgot nothing in its storage, but the live state is new, so tell it all four places.
      bojaDerguar.current = null;
      dergoBojen();
      figuraDerguar.current = null;
      dergoFiguren();
      if (damarPasRinisjes.current) { damarPasRinisjes.current = false; setDamar(true); }
    } else if (m.t === 'guri') {
      onGuriRef.current({ emri: m.emri, pershkrimi: m.pershkrimi });
    } else if (m.t === 'diag') {
      setMs(m.msKuader);
      setVarianti(m.varianti);
    } else if (m.t === 'gabim') {
      console.warn('Gabim nga skena:', m.mesazhi);
      if (fazaRef.current === 'ngarkim') { setGabimi(GABIMI); setFaza('gabim'); }
    }
  }, [setFaza, dergoBojen, dergoFiguren, setDamar]);

  // The truth from the scene's storage (the bridge's own ideas); kept so the bridge's ink logic stays unchanged.
  const kurBoja = useCallback((b: Boja) => { boja.current = { ...b }; }, []);

  const kurRinis = useCallback(() => {
    if (damarRef.current) { damarPasRinisjes.current = true; setDamar(false); hapjaDamarit.setValue(0); }
    setFaza('ngarkim'); setMs(null);
  }, [setFaza, setDamar, hapjaDamarit]);
  const kurGabim = useCallback((t: string) => { setGabimi(t); setFaza('gabim'); }, [setFaza]);

  const riprovo = () => {
    setGabimi('');
    setMs(null);
    setVarianti(null);
    setFaza('ngarkim');
    setKy((k) => k + 1);
  };

  const ndrysho = () => {
    const re = !diagRef.current;
    diagRef.current = re;
    setDiag(re);
    if (!re) setMs(null);
    if (fazaRef.current === 'gati') skena.current?.dergo({ t: 'diag', aktiv: aktivRef.current && re });
  };

  const kurMatet = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setMadhesia((v) => (v && v.w === width && v.h === height ? v : { w: width, h: height }));
  };

  const kk = kartaEFigures(vazhdo, kaLibra, p.figura?.baza ?? 'qetesi', p.pasKremtimit);
  // Version A (owner's choice, 20 Dec 2026): the four places live in a bar under the scene, the card sits above the bar.
  const perqind = kk.veprimi.lloji === 'liber' && !p.pasKremtimit && vazhdo?.pozicioni ? kufizo01(vazhdo.pozicioni.perqind) : null;
  const vijaDiag = faza === 'gati'
    ? `${ms === null ? 'Kuadri: po matet…' : `Kuadri: ${ms.toFixed(1)} ms`} · skena: ${varianti ? emriVariantit(varianti) : '?'}`
    : 'Kuadri: skena nuk është gati';

  return (
    <View style={s.rrenja}>
      <View style={s.zona} onLayout={kurMatet}>
        <SkenaBota key={ky} ref={skena} onMesazh={kurMesazh} onBoja={kurBoja} onRinis={kurRinis} onGabim={kurGabim} />

        {faza === 'ngarkim' && (
          <View style={s.mbulese} pointerEvents="none">
            <Text style={s.titull} accessibilityLiveRegion="polite">Po hapet bota…</Text>
          </View>
        )}

        {faza === 'gabim' && (
          <View style={s.mbulese} pointerEvents="box-none">
            <Text style={s.titull}>Bota nuk u hap</Text>
            {!!gabimi && <Text style={s.detaj}>{gabimi}</Text>}
            <Pressable style={({ pressed }) => [s.butonRiprovo, pressed && SHTYPUR]} onPress={riprovo} accessibilityRole="button" accessibilityLabel="Provo përsëri">
              <Text style={s.butonRiprovoTekst}>Provo përsëri</Text>
            </Pressable>
          </View>
        )}

        {madhesia && (
          <Animated.View style={[s.shtresa, { opacity: hapja }]} pointerEvents="box-none">
            <View style={s.kreu} pointerEvents="box-none">
              <View style={s.dita}>
                <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.etikete} accessibilityRole="header" numberOfLines={1}>{etiketaESotme(sot)}</Text>
              </View>
              <View style={s.kreuDjathtas}>
                <Pressable
                  style={({ pressed }) => [s.kreuButon, pressed && SHTYPUR]}
                  onPress={ndrysho}
                  accessibilityRole="button"
                  accessibilityLabel="Diagnostika"
                  accessibilityState={{ expanded: diag }}
                >
                  <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kreuButonTekst}>Diagn.</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [s.kreuButon, pressed && SHTYPUR]}
                  onPress={onCilesimet}
                  accessibilityRole="button"
                  accessibilityLabel="Cilësimet"
                  accessibilityHint="Hap cilësimet, kopjen rezervë dhe hapat e parë"
                >
                  <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kreuButonTekst}>Cilësimet</Text>
                </Pressable>
              </View>
            </View>

            {diag && (
              <View style={s.diagRresht} pointerEvents="none">
                <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.diag}>{vijaDiag}</Text>
                {faza === 'gati' && varianti === 'pa3d' && (
                  <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.shenim}>Kjo pajisje nuk e hap 3D-në. Bota shfaqet pa 3D.</Text>
                )}
              </View>
            )}

            {damar && (
              <Animated.View style={[s.damar, { bottom: HAPESIRA.m + kartaH + HAPESIRA.s }, { opacity: hapjaDamarit }]} pointerEvents="none">
                <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.damarTekst}>{TEKSTI_I_DAMARIT}</Text>
              </Animated.View>
            )}

            <Pressable
              style={({ pressed }) => [s.karta, pressed && SHTYPUR]}
              onLayout={(e) => { const h = e.nativeEvent.layout.height; setKartaH((v) => (v === h ? v : h)); }}
              onPress={() => (kk.veprimi.lloji === 'liber' ? onVazhdo(kk.veprimi.liberId) : onShko('biblioteka'))}
              accessibilityRole="button"
              accessibilityLabel={perqind === null ? kk.etiketa : `${kk.etiketa}. ${Math.round(perqind * 100)}% e lexuar`}
            >
              <View style={s.kartaTeksti}>
                {kk.para !== null && <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kartaPara} numberOfLines={1}>{kk.para.toLocaleUpperCase('sq')}</Text>}
                <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kartaTitull} numberOfLines={1}>{kk.titulli}</Text>
                {perqind !== null && (
                  <View style={s.shiritiILeximit}><View style={[s.shiritiIMbushur, { width: `${Math.round(perqind * 100)}%` }]} /></View>
                )}
              </View>
              <View style={s.kartaButon}>
                <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kartaButonTekst}>{kk.veprimi.lloji === 'liber' ? 'Lexo' : 'Hap'}</Text>
              </View>
            </Pressable>
          </Animated.View>
        )}
      </View>

      {/* The navigation stays on in every state, also when the scene fell back to no 3D or failed: it is how the app moves. */}
      <View style={s.shiriti} accessibilityRole="tablist" accessibilityLabel="Vendet">
        {ANET.map((a) => (
          <Pressable
            key={a}
            style={({ pressed }) => [s.ana, pressed && SHTYPUR]}
            onPress={() => onShko(a)}
            accessibilityRole="button"
            accessibilityLabel={a === 'sot' ? etiketaEButonitSot(p.sotPret) : ETIKETAT_E_ANEVE[a]}
          >
            <View style={s.ikona}>
              <Ikona ana={a} />
              {a === 'sot' && p.sotPret > 0 && <View style={s.pika} pointerEvents="none" />}
            </View>
            <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.anaTekst} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{EMRAT_E_ANEVE[a]}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const kufizo01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/** Small line icons drawn with views (no icon package in the app): sun, gem, path, books. */
function Ikona({ ana }: { ana: Ana }): ReactElement {
  if (ana === 'sot') return <View style={i.dielli} />;
  if (ana === 'thesari') return <View style={i.guri} />;
  if (ana === 'rruga') {
    return (
      <View style={i.kuti}>
        <View style={[i.pikeRruge, { left: 1, bottom: 1 }]} />
        <View style={i.vijaRruges} />
        <View style={[i.pikeRruge, { right: 1, top: 1 }]} />
      </View>
    );
  }
  return (
    <View style={[i.kuti, i.librat]}>
      <View style={[i.liber, { height: 18 }]} />
      <View style={[i.liber, { height: 18 }]} />
      <View style={[i.liber, { height: 16, transform: [{ rotate: '-12deg' }] }]} />
    </View>
  );
}

const xham = { backgroundColor: NGJYRA.xham, borderWidth: 1, borderColor: NGJYRA.vijeHolle } as const;

const s = StyleSheet.create({
  rrenja: { flex: 1, backgroundColor: NGJYRA.nateThelle },
  zona: { flex: 1, overflow: 'hidden' },
  shtresa: { ...StyleSheet.absoluteFill },
  kreu: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.s, gap: HAPESIRA.s },
  dita: { flexShrink: 1, minHeight: 32, justifyContent: 'center', paddingHorizontal: HAPESIRA.m + 2, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.xham },
  etikete: { ...SHKRONJA.etikete, color: NGJYRA.vije },
  kreuDjathtas: { flexDirection: 'row', gap: HAPESIRA.s },
  kreuButon: { minWidth: PREKJA_MIN, minHeight: PREKJA_MIN, alignItems: 'center', justifyContent: 'center', paddingHorizontal: HAPESIRA.m, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.xham },
  kreuButonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xs, fontWeight: '600' },
  diagRresht: { marginTop: HAPESIRA.s, marginHorizontal: HAPESIRA.l, alignItems: 'center' },
  diag: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xs, backgroundColor: NGJYRA.xham, paddingHorizontal: HAPESIRA.s, paddingVertical: HAPESIRA.xs, borderRadius: RREZE.s, overflow: 'hidden' },
  shenim: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.xs, marginTop: HAPESIRA.xs, backgroundColor: NGJYRA.xham, paddingHorizontal: HAPESIRA.s, paddingVertical: HAPESIRA.xs, borderRadius: RREZE.s, overflow: 'hidden' },
  karta: {
    position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.m, minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m,
    paddingLeft: HAPESIRA.l, paddingRight: HAPESIRA.s + 2, paddingVertical: HAPESIRA.s, borderRadius: RREZE.l,
    backgroundColor: NGJYRA.paneliMbiFigure, borderWidth: 1, borderColor: NGJYRA.vijeHolle,
  },
  kartaTeksti: { flex: 1, minWidth: 0, gap: 3 },
  kartaPara: { color: NGJYRA.horizont, fontSize: 11, letterSpacing: 1.6, fontWeight: '600' },
  kartaTitull: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.m + 1 },
  shiritiILeximit: { height: 4, borderRadius: 2, backgroundColor: NGJYRA.vijeHolle, marginTop: HAPESIRA.xs, overflow: 'hidden' },
  shiritiIMbushur: { height: 4, borderRadius: 2, backgroundColor: NGJYRA.vije },
  kartaButon: { minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.xl - 2, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.krem },
  kartaButonTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m - 1, fontWeight: '600' },
  damar: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, ...xham, borderRadius: RREZE.m, minHeight: DAMARI_LARTESIA, justifyContent: 'center', paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.xs },
  damarTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, textAlign: 'center' },
  shiriti: { flexDirection: 'row', backgroundColor: NGJYRA.nateThelle, borderTopWidth: 1, borderTopColor: NGJYRA.vijeHolle, paddingHorizontal: HAPESIRA.s, paddingTop: HAPESIRA.xs, paddingBottom: HAPESIRA.s },
  ana: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.xs, paddingHorizontal: 2 },
  ikona: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  pika: { position: 'absolute', top: -1, right: -3, width: 9, height: 9, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.horizont, borderWidth: 2, borderColor: NGJYRA.nateThelle },
  anaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xs, fontWeight: '500' },
  mbulese: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.nateThelle, alignItems: 'center', justifyContent: 'center', padding: HAPESIRA.xl },
  titull: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.l },
  detaj: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, marginTop: HAPESIRA.m, textAlign: 'center' },
  butonRiprovo: { marginTop: HAPESIRA.xl, minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vije },
  butonRiprovoTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
});

const VIJA = 1.6;
const i = StyleSheet.create({
  kuti: { width: 22, height: 22 },
  dielli: { width: 12, height: 12, borderRadius: RREZE.rreth, borderWidth: VIJA, borderColor: NGJYRA.vije, shadowColor: NGJYRA.horizont, shadowOpacity: 0.6, shadowRadius: 4 },
  guri: { width: 14, height: 14, borderWidth: VIJA, borderColor: NGJYRA.vije, borderRadius: 3, transform: [{ rotate: '45deg' }] },
  pikeRruge: { position: 'absolute', width: 6, height: 6, borderRadius: RREZE.rreth, borderWidth: VIJA, borderColor: NGJYRA.vije },
  vijaRruges: { position: 'absolute', left: 4, top: 10, width: 14, height: VIJA, backgroundColor: NGJYRA.vije, transform: [{ rotate: '-45deg' }] },
  librat: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  liber: { width: 5, borderWidth: VIJA, borderColor: NGJYRA.vije, borderRadius: 1 },
});
