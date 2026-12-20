import { memo, useCallback, useEffect, useRef, useState } from 'react';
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
import { HAPESIRA, KALIMI, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { SkenaBota } from './SkenaBota';
import type { SkenaRef } from './llojet';
import { emriVariantit } from './ura';
import { ETIKETAT_E_ANEVE, KOHA_E_DAMARIT_MS, TEKSTI_I_DAMARIT, celesiIBojes, celesiIFigures, etiketaESotme, etiketaEButonitSot, kartaEFigures, mesazhiIBojes, mesazhiIFigures, perNgjarjen, tekstiIPerqindjes } from './logjika';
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
  const hyrjaEKartes = useRef(new Animated.Value(1)).current;
  const kartaPare = useRef<string | null>(null);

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
  const meLexim = kk.veprimi.lloji === 'liber' && !p.pasKremtimit && vazhdo?.pozicioni ? vazhdo.pozicioni : null;
  const perqind = meLexim ? kufizo01(meLexim.perqind) : null;
  const tekstiPerqindjes = meLexim ? tekstiIPerqindjes(meLexim) : null;

  // When what the card says changes while it is on screen (a finished book, a new book to continue), the new card rises in softly,
  // like the mini player of a music app. Not on the first show (the whole layer fades in then), not while hidden, not with reduced motion.
  const celesiIKartes = `${kk.para ?? ''}|${kk.titulli}|${kk.butoni}`;
  useEffect(() => {
    const ishte = kartaPare.current;
    kartaPare.current = celesiIKartes;
    if (ishte === null || ishte === celesiIKartes || reduktuar || !aktivRef.current) return;
    hyrjaEKartes.setValue(0);
    const an = Animated.timing(hyrjaEKartes, { toValue: 1, duration: KALIMI.ms, useNativeDriver: Platform.OS !== 'web' });
    an.start();
    return () => { an.stop(); hyrjaEKartes.setValue(1); }; // never left half-faded
  }, [celesiIKartes, reduktuar, hyrjaEKartes]);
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
                  style={({ pressed }) => [s.kreuRreth, pressed && SHTYPUR]}
                  onPress={onCilesimet}
                  accessibilityRole="button"
                  accessibilityLabel="Cilësimet"
                  accessibilityHint="Hap cilësimet, kopjen rezervë dhe hapat e parë"
                >
                  <Ingranazhi />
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

            <Animated.View
              style={[s.kartaVendi, { opacity: hyrjaEKartes, transform: [{ translateY: hyrjaEKartes.interpolate({ inputRange: [0, 1], outputRange: [HAPESIRA.s, 0] }) }] }]}
              onLayout={(e) => { const h = e.nativeEvent.layout.height; setKartaH((v) => (v === h ? v : h)); }}
              pointerEvents="box-none"
            >
              <Pressable
                style={({ pressed }) => [s.karta, pressed && SHTYPUR]}
                onPress={() => (kk.veprimi.lloji === 'liber' ? onVazhdo(kk.veprimi.liberId) : onShko('biblioteka'))}
                accessibilityRole="button"
                accessibilityLabel={kk.etiketa}
                accessibilityHint={kk.butoni === 'Lexo' ? 'Hap librin' : 'Hap Bibliotekën'}
              >
                <View style={s.kartaTeksti}>
                  {kk.para !== null && <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kartaPara} numberOfLines={1}>{kk.para.toLocaleUpperCase('sq')}</Text>}
                  <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kartaTitull} numberOfLines={1}>{kk.titulli}</Text>
                  {perqind !== null && (
                    <View style={s.rreshtiILeximit}>
                      <View style={s.shiritiILeximit}><View style={[s.shiritiIMbushur, { width: `${Math.round(perqind * 100)}%` }]} /></View>
                      {tekstiPerqindjes !== null && <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.perqindja} numberOfLines={1}>{tekstiPerqindjes}</Text>}
                    </View>
                  )}
                </View>
                <View style={s.kartaButon}>
                  <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={s.kartaButonTekst}>{kk.butoni}</Text>
                </View>
              </Pressable>
            </Animated.View>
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

// ---- Icons. The app has no icon package (a new native package means a new phone build, lesson 17), so the line icons of sketch A are
// drawn with small views: every stroke is a thin rounded bar turned to its angle. Coordinates are on the sketch's 24-unit grid.
type Pika = readonly [number, number];
const VIJA = 1.6;
const MADHESIA_E_IKONES = 22;

/** One straight stroke from `a` to `b` (grid units), `w` thick (pixels), drawn at scale `k`. Round ends reach half a stroke past each
 *  point; a square stroke (`katror`, the gear's teeth) ends at the points. */
function Vije({ a, b, k, w = VIJA, katror = false }: { a: Pika; b: Pika; k: number; w?: number; katror?: boolean }): ReactElement {
  const dx = (b[0] - a[0]) * k;
  const dy = (b[1] - a[1]) * k;
  const gjatesia = Math.hypot(dx, dy) + (katror ? 0 : w);
  const cx = ((a[0] + b[0]) / 2) * k;
  const cy = ((a[1] + b[1]) / 2) * k;
  const kendi = `${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(2)}deg`;
  return <View style={[i.vije, { left: cx - gjatesia / 2, top: cy - w / 2, width: gjatesia, height: w, borderRadius: katror ? 0.5 : w / 2, transform: [{ rotate: kendi }] }]} />;
}

/** A closed or open line through the points. */
function Linja({ pikat, k, mbyllur = false }: { pikat: readonly Pika[]; k: number; mbyllur?: boolean }): ReactElement {
  const n = mbyllur ? pikat.length : pikat.length - 1;
  return <>{Array.from({ length: n }, (_, j) => <Vije key={j} a={pikat[j]} b={pikat[(j + 1) % pikat.length]} k={k} />)}</>;
}

/** A ring of radius `r` around `c` (grid units). */
function Rreth({ c, r, k }: { c: Pika; r: number; k: number }): ReactElement {
  const d = 2 * r * k + VIJA;
  return <View style={[i.rreth, { left: c[0] * k - d / 2, top: c[1] * k - d / 2, width: d, height: d }]} />;
}

/** A rectangle outline (grid units). */
function Drejtkendesh({ x, y, w, h, k }: { x: number; y: number; w: number; h: number; k: number }): ReactElement {
  return <View style={[i.drejtkendesh, { left: x * k - VIJA / 2, top: y * k - VIJA / 2, width: w * k + VIJA, height: h * k + VIJA }]} />;
}

/** Eight short strokes around a centre, from radius `r1` to `r2`. */
const rrezet = (r1: number, r2: number): Array<[Pika, Pika]> =>
  Array.from({ length: 8 }, (_, j) => {
    const t = (j * Math.PI) / 4;
    return [[12 + r1 * Math.cos(t), 12 + r1 * Math.sin(t)], [12 + r2 * Math.cos(t), 12 + r2 * Math.sin(t)]];
  });
const RREZET_E_DIELLIT = rrezet(8, 9.2);
const DHEMBET = rrezet(6.4, 9.4);

// The path of "Rruga": from the lower circle right, a bend up on the right, back left, a bend up on the left, out to the upper circle,
// dashed like the sketch (2 on, 3 off). Each dash is a short chord of the path.
const RRUGA_GJATESIA = 6 + 3 * Math.PI + 4 + 3 * Math.PI + 6;
function pikaERruges(d: number): Pika {
  const hark = 3 * Math.PI;
  if (d <= 6) return [8 + d, 19];
  d -= 6;
  if (d <= hark) { const t = Math.PI / 2 - d / 3; return [14 + 3 * Math.cos(t), 16 + 3 * Math.sin(t)]; }
  d -= hark;
  if (d <= 4) return [14 - d, 13];
  d -= 4;
  if (d <= hark) { const t = Math.PI / 2 + d / 3; return [10 + 3 * Math.cos(t), 10 + 3 * Math.sin(t)]; }
  d -= hark;
  return [10 + Math.min(d, 6), 7];
}
const VIZAT_E_RRUGES: Array<[Pika, Pika]> = [];
for (let d = 0; d + 2 <= RRUGA_GJATESIA; d += 5) VIZAT_E_RRUGES.push([pikaERruges(d), pikaERruges(d + 2)]);

/** The four places' line icons, as in sketch A: sun, gem, path, books. Memoized: the bar re-renders with the screen (the diagnostics
 *  line updates every second), the icons never change. */
const Ikona = memo(function Ikona({ ana }: { ana: Ana }): ReactElement {
  const k = MADHESIA_E_IKONES / 24;
  let pjeset: ReactElement;
  if (ana === 'sot') {
    pjeset = <><Rreth c={[12, 12]} r={4} k={k} />{RREZET_E_DIELLIT.map(([a, b], j) => <Vije key={j} a={a} b={b} k={k} />)}</>;
  } else if (ana === 'thesari') {
    pjeset = (
      <>
        <Linja pikat={[[6, 4], [18, 4], [21, 9], [12, 20], [3, 9]]} k={k} mbyllur />
        <Vije a={[3, 9]} b={[21, 9]} k={k} />
        <Linja pikat={[[9, 4], [12, 20], [15, 4]]} k={k} />
      </>
    );
  } else if (ana === 'rruga') {
    pjeset = <><Rreth c={[6, 19]} r={2} k={k} /><Rreth c={[18, 5]} r={2} k={k} />{VIZAT_E_RRUGES.map(([a, b], j) => <Vije key={j} a={a} b={b} k={k} />)}</>;
  } else {
    pjeset = (
      <>
        <Drejtkendesh x={4} y={4} w={4} h={16} k={k} />
        <Drejtkendesh x={10} y={4} w={4} h={16} k={k} />
        <Linja pikat={[[16, 5], [19.5, 4], [22, 19.5], [18.5, 20.5]]} k={k} mbyllur />
      </>
    );
  }
  return <View style={i.kuti} pointerEvents="none">{pjeset}</View>;
});

/** The settings gear: a ring with eight teeth (not the rays of "Sot", so the two never look alike on one screen). */
const Ingranazhi = memo(function Ingranazhi(): ReactElement {
  const k = 20 / 24;
  return (
    <View style={i.kutiEVogel} pointerEvents="none">
      <Rreth c={[12, 12]} r={6} k={k} />
      <Rreth c={[12, 12]} r={2.4} k={k} />
      {DHEMBET.map(([a, b], j) => <Vije key={j} a={a} b={b} k={k} w={2.8} katror />)}
    </View>
  );
});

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
  kreuRreth: { width: PREKJA_MIN, height: PREKJA_MIN, alignItems: 'center', justifyContent: 'center', borderRadius: RREZE.rreth, backgroundColor: NGJYRA.xham },
  diagRresht: { marginTop: HAPESIRA.s, marginHorizontal: HAPESIRA.l, alignItems: 'center' },
  diag: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xs, backgroundColor: NGJYRA.xham, paddingHorizontal: HAPESIRA.s, paddingVertical: HAPESIRA.xs, borderRadius: RREZE.s, overflow: 'hidden' },
  shenim: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.xs, marginTop: HAPESIRA.xs, backgroundColor: NGJYRA.xham, paddingHorizontal: HAPESIRA.s, paddingVertical: HAPESIRA.xs, borderRadius: RREZE.s, overflow: 'hidden' },
  kartaVendi: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.m },
  karta: {
    minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m,
    paddingLeft: HAPESIRA.l, paddingRight: HAPESIRA.s + 2, paddingVertical: HAPESIRA.s, borderRadius: RREZE.l,
    backgroundColor: NGJYRA.paneliMbiFigure, borderWidth: 1, borderColor: NGJYRA.vijeHolle,
  },
  kartaTeksti: { flex: 1, minWidth: 0, gap: 3 },
  kartaPara: { color: NGJYRA.horizont, fontSize: 11, letterSpacing: 1.6, fontWeight: '600' },
  kartaTitull: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.m + 1 },
  rreshtiILeximit: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, marginTop: HAPESIRA.xs },
  shiritiILeximit: { flex: 1, height: 4, borderRadius: 2, backgroundColor: NGJYRA.vijeHolle, overflow: 'hidden' },
  perqindja: { color: NGJYRA.vijeZbehte, fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  shiritiIMbushur: { height: 4, borderRadius: 2, backgroundColor: NGJYRA.vije },
  kartaButon: { minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.xl - 2, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.krem },
  kartaButonTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m - 1, fontWeight: '600' },
  damar: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, ...xham, borderRadius: RREZE.m, minHeight: DAMARI_LARTESIA, justifyContent: 'center', paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.xs },
  damarTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, textAlign: 'center' },
  shiriti: { flexDirection: 'row', backgroundColor: NGJYRA.nate, borderTopWidth: 1, borderTopColor: NGJYRA.vijeHolle, paddingHorizontal: HAPESIRA.s, paddingTop: HAPESIRA.xs, paddingBottom: HAPESIRA.s },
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

const i = StyleSheet.create({
  kuti: { width: MADHESIA_E_IKONES, height: MADHESIA_E_IKONES },
  kutiEVogel: { width: 20, height: 20 },
  vije: { position: 'absolute', backgroundColor: NGJYRA.vije },
  rreth: { position: 'absolute', borderWidth: VIJA, borderColor: NGJYRA.vije, borderRadius: RREZE.rreth },
  drejtkendesh: { position: 'absolute', borderWidth: VIJA, borderColor: NGJYRA.vije, borderRadius: 1 },
});
