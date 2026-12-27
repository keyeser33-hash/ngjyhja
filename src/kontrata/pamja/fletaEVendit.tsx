// Contract: the sheet every place opens in, over the figure (the owner's choice, 22 Dec 2026, docs/DIZAJNI-mendimet.md). Owner: orchestrator.
// It rises from below and leaves the figure in sight above it; pulled up it fills the screen, pulled down (or a touch on the figure) it goes
// away. The place inside is an ordinary screen: only its header (Koka) and its own sheets (Fleta) know where they stand.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { Animated, Easing, Keyboard, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useLevizjaEReduktuar } from '../levizja';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHTYPUR } from '../tema';

/** Half open, the sheet takes this part of the screen; the figure stands in the rest. */
export const PJESA_E_GJYSMES = 0.62;
/** Never lower than this, so a small phone still shows a few rows. */
const GJYSMA_MIN = 440;
/** The handle over the place's header. */
export const LARTESIA_E_DOREZES = 26;
/** From here up (the handle and the header) a finger moves the sheet; below it, the place scrolls as always. */
const KREU_QE_TERHIQET = LARTESIA_E_DOREZES + PREKJA_MIN + HAPESIRA.l;
const TERHEQJA_PER_MBYLLJE = 90;
const NGRITJA_MS = 320;
const ULJA_MS = 240;
/** The handle is drawn low, so its touch goes on above the sheet's edge until it is as tall as any other control: a finger that lands a little high
 *  enlarges the place too, instead of closing it. */
const MBI_DOREZE = PREKJA_MIN - LARTESIA_E_DOREZES;
/** What has just come takes no touch for this long: a place, a sheet inside it, a step of that sheet, and what stands behind one that closes. The
 *  second of two quick touches belongs to what stood there before. */
export const PRITJA_E_PREKJES_MS = 350;

/** Where the sheet stands, from the top of the screen, for a screen of `lartesia`. */
export function vendetEFletes(lartesia: number, siper: number): { plote: number; gjysme: number } {
  const plote = (siper > 0 ? siper : 0) + HAPESIRA.xs;
  return { plote, gjysme: Math.max(plote, Math.min(Math.round(lartesia * (1 - PJESA_E_GJYSMES)), lartesia - GJYSMA_MIN)) };
}

export type GjendjaEFletes = 'mbyllur' | 'gjysme' | 'plote';
/** What letting go of the sheet does. `y` is where it stands, `vy` its speed downward in points per millisecond. A quick stroke wins over the place. */
export function pasTerheqjes(nga: 'gjysme' | 'plote', y: number, vy: number, v: { plote: number; gjysme: number }): GjendjaEFletes {
  if (vy < -0.5) return 'plote';
  if (vy > 0.9) return nga === 'plote' && y < v.gjysme - TERHEQJA_PER_MBYLLJE ? 'gjysme' : 'mbyllur';
  if (y > v.gjysme + TERHEQJA_PER_MBYLLJE) return 'mbyllur';
  return y < (v.plote + v.gjysme) / 2 ? 'plote' : 'gjysme';
}

interface NeFlete {
  /** Straight back to the figure, from any depth. */ mbyll: () => void;
  /** Distance from the top of the screen to the place, for what stands above the keyboard. */ kreu: number;
  /** A sheet of the place itself is open: a touch on the figure closes that one first, and this sheet stays still. Returns the way to undo it. Called
   *  again with each step of that sheet: every change here starts the wait of PRITJA_E_PREKJES_MS. */
  regjistro: (mbyll: () => void) => () => void;
  /** A sheet of the place does not fit in the half that shows: the place opens fully. */ zgjero: () => void;
}
const Konteksti = createContext<NeFlete | null>(null);
/** The sheet this screen stands in, or null when it fills the screen by itself (the first steps, reading). */
export function useFletaEVendit(): NeFlete | null { return useContext(Konteksti); }
/** How much of the phone's own bar the page around a sheet (`Fleta`) already keeps clear of: that sheet reaches down by it, to the edge of the
 *  screen, and only its content stands above the bar. The shell says it for the reader too; 0 where the page itself runs to the edge. */
export const SkajiPoshte = createContext(0);

export function FletaEVendit(p: {
  /** The place to show; null closes the sheet. The last place stays drawn until it is out of sight. */ children: ReactNode | null;
  /** Which place it is: a new one starts without touches (above). */ celesi: string;
  lartesia: number; siper: number; poshte: number;
  plote: boolean; onPlote: (v: boolean) => void;
  /** Where the top of the sheet is now; the shell lifts the figure with it. */ y: Animated.Value;
  onMbyll: () => void;
  /** The sheet covers the whole screen and has stopped: what is behind it may rest. */ onMbuluar: (v: boolean) => void;
  /** The sheet has gone out of sight: `y` is free for others from here on. */ onIku: () => void;
  /** A sheet of the place itself is open, so the figure's strip is dark. */ onErrur: (v: boolean) => void;
}): ReactElement | null {
  const { celesi, lartesia, siper, plote, onPlote, y, onMbyll, onMbuluar, onIku, onErrur } = p;
  const hapur = p.children !== null;
  const v = useMemo(() => vendetEFletes(lartesia, siper), [lartesia, siper]);
  const reduktuar = useLevizjaEReduktuar();
  const [shfaqur, setShfaqur] = useState(hapur);
  const eFundit = useRef<ReactNode>(p.children);
  if (hapur) eFundit.current = p.children;
  /** The place is as tall as what shows of the sheet, so its last row is always reachable; it grows before the sheet rises and shrinks after it sinks. */
  const [eGjate, setEGjate] = useState(plote);
  const brenda = useRef<(() => void)[]>([]);
  const [meFlete, setMeFlete] = useState(false);

  /** What stands in front ('' is the figure; `brendia` counts what changed under the finger inside the place: a sheet that opened, took another step
   *  or closed, a touch on the handle) and what already takes touches: while they differ, nothing does. */
  const [brendia, setBrendia] = useState(0);
  const perpara = hapur ? `${celesi}|${brendia}` : '';
  const [iPrekshem, setIPrekshem] = useState<string | null>(hapur ? null : '');
  /** The place rises for a sheet that does not fit: its rows still pass under the finger, so the wait begins when it has stopped. */
  const ngrihet = useRef(false);
  useEffect(() => {
    if (iPrekshem === perpara) return undefined;
    const t = setTimeout(() => { ngrihet.current = false; setIPrekshem(perpara); }, PRITJA_E_PREKJES_MS + (ngrihet.current ? NGRITJA_MS : 0));
    return () => clearTimeout(t);
  }, [perpara, iPrekshem]);

  useEffect(() => { onErrur(meFlete); return () => onErrur(false); }, [meFlete, onErrur]);

  const levizja = useRef<Animated.CompositeAnimation | null>(null);
  const ngaY = useRef(0);
  const shko = useCallback((te: number, ms: number, pas: () => void) => {
    levizja.current?.stop();
    if (ms === 0) { y.setValue(te); pas(); return; }
    const an = Animated.timing(y, { toValue: te, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    levizja.current = an;
    an.start(({ finished }) => { if (finished) pas(); });
  }, [y]);

  const nisur = useRef(false);
  const synimi = hapur ? (plote ? v.plote : v.gjysme) : lartesia;
  const vendose = useCallback((ms: number) => {
    if (hapur) {
      setShfaqur(true);
      if (plote) setEGjate(true); else onMbuluar(false);
      shko(synimi, ms, () => { if (plote) onMbuluar(true); else setEGjate(false); });
    } else {
      onMbuluar(false);
      shko(synimi, ms, () => { setShfaqur(false); setEGjate(false); eFundit.current = null; onIku(); });
    }
  }, [hapur, plote, synimi, shko, onMbuluar, onIku]);
  const vendoseRef = useRef(vendose);
  vendoseRef.current = vendose;
  const reduktuarRef = useRef(reduktuar);
  reduktuarRef.current = reduktuar;
  useEffect(() => {
    if (lartesia <= 0) return;
    if (!nisur.current) { nisur.current = true; y.setValue(lartesia); }
    vendoseRef.current(reduktuarRef.current ? 0 : hapur ? NGRITJA_MS : ULJA_MS);
  }, [hapur, plote, synimi, lartesia, y]);

  // A text field needs the room: the sheet fills the screen while the keyboard is up, and stays so.
  useEffect(() => {
    if (Platform.OS === 'web' || !hapur) return undefined;
    const a = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => onPlote(true));
    return () => a.remove();
  }, [hapur, onPlote]);

  const tani = useRef({ v, plote, onMbyll, onPlote, meFlete });
  tani.current = { v, plote, onMbyll, onPlote, meFlete };
  const terheqja = useMemo(() => PanResponder.create({
    // Taken over from the header's own buttons only once the finger clearly moves up or down, so a touch on them stays a touch.
    // Where the finger came down is `moveY - dy`: `y0` is only known once the sheet has the finger.
    onMoveShouldSetPanResponderCapture: (_e, g) => {
      const t = tani.current;
      const kreu = t.plote ? t.v.plote : t.v.gjysme;
      return !t.meFlete && g.moveY - g.dy - kreu < KREU_QE_TERHIQET && Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3;
    },
    onPanResponderGrant: () => {
      levizja.current?.stop();
      ngaY.current = tani.current.plote ? tani.current.v.plote : tani.current.v.gjysme;
      if (!tani.current.plote) setEGjate(true);
      onMbuluar(false);
    },
    onPanResponderMove: (_e, g) => { y.setValue(Math.max(tani.current.v.plote, ngaY.current + g.dy)); },
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (_e, g) => { lesho(ngaY.current + g.dy, g.vy); },
    onPanResponderTerminate: () => { lesho(ngaY.current, 0); },
  }), [y, onMbuluar]); // eslint-disable-line react-hooks/exhaustive-deps
  function lesho(ku: number, vy: number) {
    const t = tani.current;
    const s1 = pasTerheqjes(t.plote ? 'plote' : 'gjysme', ku, vy, t.v);
    if (s1 === 'mbyllur') { t.onMbyll(); return; }
    if ((s1 === 'plote') === t.plote) vendoseRef.current(reduktuarRef.current ? 0 : ULJA_MS); // back where it stood
    else t.onPlote(s1 === 'plote');
  }

  const regjistro = useCallback((mbyll: () => void) => {
    const uNdryshua = () => { setMeFlete(brenda.current.length > 0); setBrendia((n) => n + 1); };
    brenda.current.push(mbyll);
    uNdryshua();
    return () => { brenda.current = brenda.current.filter((x) => x !== mbyll); uNdryshua(); };
  }, []);
  const kreu = v.plote + LARTESIA_E_DOREZES;
  const zgjero = useCallback(() => {
    if (tani.current.plote) return;
    ngrihet.current = !reduktuarRef.current;
    setBrendia((n) => n + 1);
    onPlote(true);
  }, [onPlote]);
  /** A touch on the handle, not a pull: what the place brings under the finger waits too. */
  const prekDorezen = () => { setBrendia((n) => n + 1); onPlote(!plote); };
  const konteksti = useMemo(() => ({ mbyll: onMbyll, kreu, regjistro, zgjero }), [onMbyll, kreu, regjistro, zgjero]);

  const roja = iPrekshem === perpara ? null : <View testID="roja-e-prekjes" style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} accessible={false} importantForAccessibility="no" />;
  if (!shfaqur && !hapur) return roja; // with less motion the sheet is gone at once; the wait is the same
  const mbiFigure = () => { const f = brenda.current[brenda.current.length - 1]; if (f) f(); else onMbyll(); };
  return (
    <View style={s.shtresa} pointerEvents="box-none">
      {hapur && (
        <Pressable style={({ pressed }) => [s.siperFletes, { height: v.gjysme + RREZE.l }, meFlete && s.errur, pressed && meFlete && SHTYPUR]} onPress={mbiFigure} accessibilityRole="button" accessibilityLabel={meFlete ? 'Mbyll' : 'Kthehu te figura'} />
      )}
      {hapur && !plote && !meFlete && ( // the handle itself speaks to the screen reader
        <Pressable testID="mbi-doreze" style={[s.mbiDoreze, { top: v.gjysme - MBI_DOREZE }]} onPress={prekDorezen} focusable={false} accessible={false} aria-hidden importantForAccessibility="no" />
      )}
      <Animated.View style={[s.fleta, { height: lartesia, transform: [{ translateY: y }] }]} pointerEvents={hapur ? 'auto' : 'none'} accessibilityViewIsModal={hapur} onAccessibilityEscape={mbiFigure} {...terheqja.panHandlers}>
        <View style={{ height: lartesia - (eGjate ? v.plote : v.gjysme) }}>
          <Pressable
            style={({ pressed }) => [s.doreza, pressed && SHTYPUR]} onPress={prekDorezen}
            accessibilityRole="button" accessibilityLabel={plote ? 'Ngushto' : 'Zgjero'}
          >
            <View style={s.dorezaVija} />
          </Pressable>
          <View style={[s.vendi, { paddingBottom: p.poshte }]}>
            <Konteksti.Provider value={konteksti}><SkajiPoshte.Provider value={p.poshte}>{hapur ? p.children : eFundit.current}</SkajiPoshte.Provider></Konteksti.Provider>
          </View>
          {meFlete && <View style={s.dorezaErrur} pointerEvents="none" />}
        </View>
      </Animated.View>
      {roja}
    </View>
  );
}

const s = StyleSheet.create({
  shtresa: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  siperFletes: { position: 'absolute', left: 0, right: 0, top: 0 },
  mbiDoreze: { position: 'absolute', alignSelf: 'center', width: 120, height: MBI_DOREZE },
  errur: { backgroundColor: NGJYRA.xham },
  fleta: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: NGJYRA.nate, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, overflow: 'hidden' },
  doreza: { height: LARTESIA_E_DOREZES, alignItems: 'center', justifyContent: 'center' },
  dorezaVija: { width: 40, height: 5, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vijeZbehte },
  dorezaErrur: { position: 'absolute', left: 0, right: 0, top: 0, height: LARTESIA_E_DOREZES, backgroundColor: NGJYRA.xham },
  vendi: { flex: 1 },
});
