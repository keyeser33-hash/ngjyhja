// Contract: the parts every place is built from (the polish pass, docs/DIZAJNI-lustrimi.md). Owner: orchestrator. One button, one chip,
// one sheet, one group of rows, one way to say "loading" and "it did not open": screens compose these and keep only their own layout.
// Every text here wraps or scales; every control is at least PREKJA_MIN tall; every press answers with SHTYPUR.
import { Children, cloneElement, isValidElement, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ComponentProps, ReactElement, ReactNode, Ref } from 'react';
import { Animated, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import type { HostInstance, StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHyrja, useLevizjaEReduktuar } from '../levizja';
import { SHKALLA_E_RRESHTIT_TE_THYER, paProvoPerseri } from '../ndihmese';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../tema';
import { useTheksi, useThene } from '../zeri';
import { PRITJA_E_PREKJES_MS, SkajiPoshte, useFletaEVendit } from './fletaEVendit';
import { Ikona, PikaEBojes } from './ikonat';
import type { EmriIIkones } from './ikonat';

// ---- Buttons

export type LlojiIButonit = 'kryesor' | 'dytesor' | 'qete' | 'rrezik';

/** One button. `kryesor` (cream) is the one thing to do here, at most one per view; `dytesor` stands beside it; `qete` is a plain line of
 *  text; `rrezik` removes something: for the first moment it answers no touch, since it often appears right under the finger that asked for it, and
 *  the second touch of a double one must not confirm (rule 209). `zene` says the work is running (the text should say it too). */
export function Butoni(p: {
  tekst: string; onPress: () => void; lloji?: LlojiIButonit; ikona?: EmriIIkones; zene?: boolean; caktivizuar?: boolean;
  /** For the screen reader, when it needs more than the text. */ etiketa?: string; ndihme?: string; testID?: string; stili?: StyleProp<ViewStyle>;
  /** Only where the button's room is fixed (a header): the largest the text may grow there. */ shkallaMaks?: number;
}): ReactElement {
  const lloji = p.lloji ?? 'dytesor';
  const ndalur = p.caktivizuar === true || p.zene === true;
  const ngjyra = lloji === 'kryesor' ? NGJYRA.nate : lloji === 'rrezik' ? NGJYRA.gabim : NGJYRA.vije;
  const rrezik = lloji === 'rrezik';
  const degjon = useRef(!rrezik);
  useEffect(() => { // by a timer, not by the clock, which the phone may change; again when a button that stood here becomes this one
    degjon.current = !rrezik;
    if (!rrezik) return undefined;
    const t = setTimeout(() => { degjon.current = true; }, PRITJA_E_PREKJES_MS);
    return () => clearTimeout(t);
  }, [rrezik]);
  return (
    <Pressable
      onPress={() => { if (degjon.current) p.onPress(); }}
      disabled={ndalur}
      testID={p.testID}
      accessibilityRole="button"
      accessibilityLabel={p.etiketa ?? p.tekst}
      accessibilityHint={p.ndihme}
      accessibilityState={{ disabled: ndalur, busy: p.zene === true }}
      style={({ pressed }) => [s.buton, STILI_I_BUTONIT[lloji], p.caktivizuar === true && s.zbehur, p.stili, pressed && SHTYPUR]}
    >
      {p.ikona && <Ikona emri={p.ikona} madhesia={18} ngjyra={ngjyra} />}
      <Text style={[s.butonTekst, { color: ngjyra }, lloji === 'kryesor' && s.theks]} maxFontSizeMultiplier={p.shkallaMaks}>{p.tekst}</Text>
    </Pressable>
  );
}

/** A round button that holds only an icon. The label says what it does. */
export function ButonIkone(p: { ikona: EmriIIkones; etiketa: string; onPress: () => void; ndihme?: string; /** On a raised disc (headers) or bare (inside a row). */ pafund?: boolean; ngjyra?: string; caktivizuar?: boolean; testID?: string; stili?: StyleProp<ViewStyle> }): ReactElement {
  return (
    <Pressable
      onPress={p.onPress}
      disabled={p.caktivizuar}
      testID={p.testID}
      accessibilityRole="button"
      accessibilityLabel={p.etiketa}
      accessibilityHint={p.ndihme}
      accessibilityState={{ disabled: p.caktivizuar === true }}
      style={({ pressed }) => [s.butonIkone, !p.pafund && s.disk, p.caktivizuar === true && s.zbehur, p.stili, pressed && SHTYPUR]}
    >
      <Ikona emri={p.ikona} madhesia={20} ngjyra={p.ngjyra} />
    </Pressable>
  );
}

/** One choice among a few. The chosen one is tinted and outlined, never cream: cream is the one button of a view. `roli` "tab" filters a list, "radio" sets a value. */
export function Cipa(p: { tekst: string; zgjedhur: boolean; onPress: () => void; roli?: 'radio' | 'tab'; /** The ink drop of a place. */ boja?: string; etiketa?: string; caktivizuar?: boolean; zene?: boolean }): ReactElement {
  return (
    <Pressable
      onPress={p.onPress}
      disabled={p.caktivizuar === true || p.zene === true}
      accessibilityRole={p.roli ?? 'radio'}
      accessibilityLabel={p.etiketa ?? p.tekst}
      // on iPhone `checked` adds an English word after "selected"; Android and the web need it on a radio
      accessibilityState={{ selected: p.zgjedhur, checked: p.roli === 'tab' || Platform.OS === 'ios' ? undefined : p.zgjedhur, disabled: p.caktivizuar === true, busy: p.zene === true }}
      style={({ pressed }) => [s.cipa, p.zgjedhur && s.cipaZgjedhur, p.caktivizuar === true && s.zbehur, pressed && SHTYPUR]}
    >
      {p.boja !== undefined && <PikaEBojes ngjyra={p.boja} />}
      <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={[s.cipaTekst, p.zgjedhur && s.cipaTekstZgjedhur]}>{p.tekst}</Text>
    </Pressable>
  );
}

/** An on/off switch in the app's colours (the web build has its own thumb colour when it is on). */
export function Celesi(p: { ndezur: boolean; onNdrysho: (v: boolean) => void; etiketa: string; caktivizuar?: boolean; zene?: boolean }): ReactElement {
  const ueb = Platform.OS === 'web' ? ({ activeThumbColor: NGJYRA.vije } as object) : null;
  return (
    <Switch
      value={p.ndezur}
      onValueChange={p.onNdrysho}
      disabled={p.caktivizuar === true || p.zene === true}
      accessibilityLabel={p.etiketa}
      accessibilityState={{ checked: p.ndezur, disabled: p.caktivizuar === true, busy: p.zene === true }}
      trackColor={{ false: NGJYRA.vijeHolle, true: NGJYRA.koka }}
      thumbColor={NGJYRA.vije}
      ios_backgroundColor={NGJYRA.vijeHolle}
      {...ueb}
    />
  );
}

// ---- Parts of a page

/** A part of a place: a serif title, something small on its right, then the content. */
export function Seksion(p: { titulli: string; djathtas?: ReactNode; children?: ReactNode; stili?: StyleProp<ViewStyle> }): ReactElement {
  return (
    <View style={[s.seksion, p.stili]}>
      <View style={s.seksionKreu}>
        <Text style={s.seksionTitulli} accessibilityRole="header">{p.titulli}</Text>
        {typeof p.djathtas === 'string' ? <Text style={s.vogel}>{p.djathtas}</Text> : p.djathtas}
      </View>
      {p.children}
    </View>
  );
}

/** Rows that belong together, on one surface with a hairline between them. Never put a card inside it. */
export function Grupi(p: { children: ReactNode; stili?: StyleProp<ViewStyle> }): ReactElement {
  const rreshtat = Children.toArray(p.children);
  return (
    <View style={[s.grupi, p.stili]}>
      {rreshtat.map((r, j) => (
        <View key={j} style={j > 0 && s.meVije}>{r}</View>
      ))}
    </View>
  );
}

/** Under this width at the normal text size a row has no room for its value beside its title: a small phone with text a little larger. */
const GJERESIA_PER_VLEREN = 270;

/** One row: an icon or anything small before it, a title with a line under it, a value (under the title when the text is large or the phone is
 *  narrow, so neither is crushed) or a control after it. With `onPress` the whole row
 *  is the button and shows where it goes; `rrezik` for removing. The screen reader hears everything the row shows, unless `etiketa` says it
 *  better; with `emriTeKontrolli` the control after it carries the title, so the title is not read twice. */
export function Rresht(p: {
  titulli: string; nentitulli?: string | null; vlera?: string | null; ikona?: EmriIIkones; para?: ReactNode; pas?: ReactNode;
  /** A book's name reads in the serif. */ serif?: boolean; onPress?: () => void; /** The arrow is for rows that open a place, not for doing something. */ shigjete?: boolean;
  rrezik?: boolean; qete?: boolean; etiketa?: string; ndihme?: string; caktivizuar?: boolean; zene?: boolean; testID?: string; emriTeKontrolli?: boolean;
  /** The button itself, for putting the screen reader back on it. */ ref?: Ref<HostInstance>;
}): ReactElement {
  const ngjyra = p.rrezik ? NGJYRA.gabim : p.qete ? NGJYRA.vijeZbehte : NGJYRA.vije;
  const { fontScale, width } = useWindowDimensions();
  const thyer = fontScale >= SHKALLA_E_RRESHTIT_TE_THYER || width / fontScale < GJERESIA_PER_VLEREN;
  const brenda = (
    <>
      {p.ikona && <Ikona emri={p.ikona} madhesia={20} ngjyra={ngjyra} />}
      {p.para}
      <View style={s.rreshtTekst}>
        {/* not read by itself when the control carries it: `accessible` says so on iPhone, `importantForAccessibility` on Android */}
        <Text accessible={p.emriTeKontrolli ? false : undefined} importantForAccessibility={p.emriTeKontrolli ? 'no' : undefined} style={[p.serif ? s.rreshtSerif : s.rreshtTitulli, { color: ngjyra }]}>{p.titulli}</Text>
        {!!p.nentitulli && <Text style={s.vogel}>{p.nentitulli}</Text>}
        {thyer && !!p.vlera && <Text style={s.vogel}>{p.vlera}</Text>}
      </View>
      {!thyer && !!p.vlera && <Text style={s.vlera}>{p.vlera}</Text>}
      {p.pas}
      {p.shigjete && <Ikona emri="para" madhesia={16} ngjyra={NGJYRA.vijeZbehte} />}
    </>
  );
  if (!p.onPress) {
    return p.etiketa === undefined
      ? <View style={s.rresht}>{brenda}</View>
      : <View style={s.rresht} accessible accessibilityLabel={p.etiketa}>{brenda}</View>;
  }
  const ndalur = p.caktivizuar === true || p.zene === true;
  return (
    <Pressable
      ref={p.ref}
      onPress={p.onPress}
      disabled={ndalur}
      testID={p.testID}
      accessibilityRole="button"
      accessibilityLabel={p.etiketa ?? [p.titulli, p.nentitulli, p.vlera].filter(Boolean).join('. ')}
      accessibilityHint={p.ndihme}
      accessibilityState={{ disabled: ndalur, busy: p.zene === true }}
      style={({ pressed }) => [s.rresht, p.caktivizuar === true && s.zbehur, pressed && SHTYPUR]}
    >
      {brenda}
    </Pressable>
  );
}

/** How far along something is, 0 to 1. Only a picture: say the number in words beside it. */
export function VijaEEcurise(p: { pjesa: number; ngjyra?: string; trashesia?: number }): ReactElement {
  const v = Number.isFinite(p.pjesa) ? Math.min(1, Math.max(0, p.pjesa)) : 0;
  const h = p.trashesia ?? 4;
  return (
    <View style={[s.shteg, { height: h }]} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[s.shteguPlot, { height: h, width: `${Math.round(v * 100)}%`, backgroundColor: p.ngjyra ?? NGJYRA.vije }]} />
    </View>
  );
}

// ---- Sheets

/** A sheet from below over the place, with a dimmed backdrop that closes it. The screen keeps its own Android back (rule 15) and hides the
 *  page behind it from the screen reader. `tastiera`: it holds a text field, so it stays above the keyboard (lesson 48). It scrolls when
 *  the text is large, so nothing is ever cut; inside a place's sheet it says that it is open, so a touch on the figure closes it first; `fundi` stays below what scrolls (what a long list of choices is doing, and the way out).
 *  What does not fit in a half-open place opens it fully, once, so no choice stays out of sight without a sign (rule 209). The sheet reaches the
 *  edge of the screen and its content stands above the phone's own bar.
 *  The screen reader lands on its title, or on what it asks (`Pyetja`), and VoiceOver's own way back (two fingers, a quick Z) closes it. */
export function Fleta(p: { onMbyll: () => void; titulli?: string; /** The sheet's own subject reads in the serif (a sentence, a book). */ children?: ReactNode; fundi?: ReactNode; tastiera?: boolean; rreshtaMaks?: number;
  /** The step of a sheet that asks one thing after another: a new one starts at the top of what scrolls (rule 209). */ hapi?: string | number }): ReactElement {
  const hyrja = useHyrja('poshte');
  const { top, bottom } = useSafeAreaInsets();
  const fletaEVendit = useFletaEVendit();
  const mbyllRef = useRef(p.onMbyll);
  mbyllRef.current = p.onMbyll;
  const regjistro = fletaEVendit?.regjistro;
  useEffect(() => regjistro?.(() => mbyllRef.current()), [regjistro, p.hapi]); // a new step too: its choices are not what the finger touched
  const skaji = useContext(SkajiPoshte);
  const siperTastieres = useTastieraLart(p.tastiera === true);
  const nenShirit = siperTastieres ? 0 : bottom; // above the keyboard there is no bar to keep clear of

  // Measured, not guessed: the content against the room it got. Once for each opening, so a place the reader makes small again stays so.
  const zgjero = fletaEVendit?.zgjero;
  const masa = useRef({ permbajtja: 0, vendi: 0, uZgjerua: false });
  const kuadri = useRef<number | null>(null);
  const mat = useCallback((m: { permbajtja?: number; vendi?: number }) => {
    Object.assign(masa.current, m);
    // The two numbers come one after the other. They are compared in the next frame, when both are of the same drawing: a new content against the room
    // of the old one would seem too tall.
    kuadri.current ??= requestAnimationFrame(() => {
      kuadri.current = null;
      const { permbajtja, vendi, uZgjerua } = masa.current;
      if (uZgjerua || vendi <= 0 || permbajtja <= vendi + 1) return;
      masa.current.uZgjerua = true;
      zgjero?.();
    });
  }, [zgjero]);
  useEffect(() => () => { if (kuadri.current !== null) cancelAnimationFrame(kuadri.current); }, []);
  // Another step is measured by itself: the numbers of the one before it say nothing about it.
  const hapiIMatur = useRef(p.hapi);
  if (hapiIMatur.current !== p.hapi) { hapiIMatur.current = p.hapi; Object.assign(masa.current, { permbajtja: 0, vendi: 0 }); }

  const meFund = p.fundi !== undefined;
  const brenda = (
    <>
      <Pressable style={({ pressed }) => [s.perdja, pressed && SHTYPUR]} onPress={p.onMbyll} accessibilityRole="button" accessibilityLabel="Mbyll" />
      <Animated.View style={[s.fleta, fletaEVendit ? s.fletaNeVend : s.fletaVetem, hyrja]} accessibilityViewIsModal onAccessibilityEscape={p.onMbyll}>
        <ScrollView
          key={p.hapi} style={s.fletaRrjedha} contentContainerStyle={[s.fletaPermbajtja, !meFund && { paddingBottom: HAPESIRA.l + nenShirit }]} keyboardShouldPersistTaps="handled" bounces={false}
          onLayout={(e) => mat({ vendi: e.nativeEvent.layout.height })} onContentSizeChange={(_g, lartesia) => mat({ permbajtja: lartesia })}
        >
          {p.titulli !== undefined && <TitulliIFletes tekst={p.titulli} rreshtaMaks={p.rreshtaMaks ?? 3} />}
          {p.children}
        </ScrollView>
        {meFund && <View style={[s.fletaFundi, { paddingBottom: HAPESIRA.l + nenShirit }]}>{p.fundi}</View>}
      </Animated.View>
    </>
  );
  const mbulesa = [s.mbulesa, { bottom: -skaji }];
  return p.tastiera
    ? <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={fletaEVendit?.kreu ?? top} style={mbulesa}>{brenda}</KeyboardAvoidingView>
    : <View style={mbulesa}>{brenda}</View>;
}

/** The title of a sheet's step. Mounted again with each step, so the screen reader is brought to it, and to a question under it after that. */
function TitulliIFletes(p: { tekst: string; rreshtaMaks: number }): ReactElement {
  const ref = useTheksi();
  return <Text ref={ref} style={s.fletaTitulli} accessibilityRole="header" numberOfLines={p.rreshtaMaks}>{p.tekst}</Text>;
}

/** Is the phone's keyboard up? Asked only by a sheet that holds a text field. */
function useTastieraLart(duhet: boolean): boolean {
  const [lart, setLart] = useState(() => duhet && Platform.OS !== 'web' && Keyboard.isVisible());
  useEffect(() => {
    if (!duhet || Platform.OS === 'web') return undefined;
    const ios = Platform.OS === 'ios';
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setLart(true));
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setLart(false));
    return () => { a.remove(); b.remove(); };
  }, [duhet]);
  return lart;
}

/** What a sheet asks before something is removed or replaced. The screen reader goes to it, also when the sheet was already open. */
export function Pyetja(p: { tekst: string }): ReactElement {
  const ref = useTheksi();
  return <Text ref={ref} style={faqja.teksti}>{p.tekst}</Text>;
}

/** A calm sentence inside a sheet or under a group. */
export function Shpjegim(p: { children: ReactNode; stili?: StyleProp<ViewStyle> }): ReactElement {
  return <View style={p.stili}><Text style={s.shpjegim}>{p.children}</Text></View>;
}

/** Half of a pair at the normal text size: two of them and the gap fit in a sheet on a 320 px phone. */
const GJYSMA = 120;

/** Two buttons side by side, of one height; they stack when the text is too large for one line. */
export function Cifti(p: { children: ReactNode }): ReactElement {
  const { fontScale } = useWindowDimensions();
  const gjysma = { flexGrow: 1, flexBasis: Math.round(GJYSMA * Math.max(1, fontScale)) };
  const neCift = (f: ReactNode) => (isValidElement<ComponentProps<typeof Butoni>>(f) && f.type === Butoni ? cloneElement(f, { stili: [s.neCift, f.props.stili] }) : f);
  return <View style={s.cifti}>{Children.toArray(p.children).map((f, j) => <View key={j} style={gjysma}>{neCift(f)}</View>)}</View>;
}

// ---- Loading, and what did not open

/** The shape of a page while it is being read: still blocks where the content will be, never a spinner. Reading is local and quick, so the
 *  blocks wait a moment before they show. `etiketa` says it to the screen reader. */
export function Pritja(p: { etiketa: string; forma?: 'rreshta' | 'karta' | 'rafti'; sa?: number }): ReactElement {
  const [duket, setDuket] = useState(false);
  const reduktuar = useLevizjaEReduktuar();
  const frymo = useRef(new Animated.Value(1)).current;
  useEffect(() => { const t = setTimeout(() => setDuket(true), 160); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!duket || reduktuar) { frymo.setValue(1); return; }
    const drejt = (toValue: number) => Animated.timing(frymo, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' });
    const a = Animated.loop(Animated.sequence([drejt(0.55), drejt(1)]));
    a.start();
    return () => a.stop();
  }, [duket, reduktuar, frymo]);
  const forma = p.forma ?? 'rreshta';
  const sa = p.sa ?? (forma === 'karta' ? 1 : 4);
  return (
    <View accessible accessibilityLabel={p.etiketa} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
      {duket && (
        <Animated.View style={[forma === 'rafti' ? s.pritjaRafti : s.pritja, { opacity: frymo }]}>
          {Array.from({ length: sa }, (_, j) => (
            forma === 'karta' ? <View key={j} style={s.bllokKarta} />
              : forma === 'rafti' ? <View key={j} style={s.bllokShishe} />
                : <View key={j} style={s.bllokRresht}><View style={[s.bllokVije, { width: j % 2 ? '58%' : '74%' }]} /><View style={[s.bllokVije, s.bllokVogel]} /></View>
          ))}
        </Animated.View>
      )}
    </View>
  );
}

/** Something did not open: one plain sentence, said aloud too, and the way to try again. `neQender` fills the page, otherwise it sits in its part. */
export function Gabimi(p: { tekst: string; onProvo: () => void; neQender?: boolean }): ReactElement {
  useThene(p.tekst);
  return (
    <View style={p.neQender ? s.gabimQender : s.gabimPjese}>
      <Text style={[s.shpjegim, p.neQender && s.neMes]} accessibilityRole="alert">{paProvoPerseri(p.tekst)}</Text>
      <Butoni tekst="Provo përsëri" onPress={p.onProvo} />
    </View>
  );
}

/** A short message about something just tried. A failure ("gabim", the usual one) says itself aloud; a quiet one may also stand there from the
 *  start, so what makes it appear says it (`thuaj`). `paZe`: the same for a failure that stands in a row of a list. */
export function Njoftimi(p: { tekst: string; lloji?: 'gabim' | 'qete'; paZe?: boolean }): ReactElement {
  useThene(p.lloji === 'qete' || p.paZe === true ? null : p.tekst);
  return <Text style={[s.njoftimi, p.lloji !== 'qete' && s.njoftimiGabim]} accessibilityRole="alert">{p.tekst}</Text>;
}

/** Shared page styles: the background, the scrolling content with its measure, the small and the plain text. */
export const faqja = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  pjesaKryesore: { flex: 1 },
  permbajtja: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.xxl * 2, gap: HAPESIRA.xxl - 4 },
  /** What just happened, between the header and what scrolls: in sight wherever the page stands. */
  nenKoke: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.m },
  teksti: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  vogel: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  /** A sentence from a book. */
  fjalia: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, lineHeight: 28 },
  cipat: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  fusheTeksti: { minHeight: PREKJA_MIN, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, backgroundColor: NGJYRA.nate, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeFushe, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.m },
});

const s = StyleSheet.create({
  /** Never wider than what holds it: with large text the words wrap inside the button instead of running off the screen. */
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.xl - 4, paddingVertical: HAPESIRA.s, borderRadius: RREZE.rreth },
  butonTekst: { fontSize: SHKRONJA.madhesi.m, textAlign: 'center', flexShrink: 1 },
  theks: { fontWeight: '600' },
  zbehur: { opacity: 0.45 },
  butonIkone: { width: PREKJA_MIN, height: PREKJA_MIN, alignItems: 'center', justifyContent: 'center', borderRadius: RREZE.rreth },
  disk: { backgroundColor: NGJYRA.nateLart },
  cipa: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.s - 2, paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  cipaZgjedhur: { backgroundColor: NGJYRA.shteg, borderColor: NGJYRA.vije },
  cipaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  cipaTekstZgjedhur: { fontWeight: '600' },
  seksion: { gap: HAPESIRA.m },
  seksionKreu: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: HAPESIRA.s },
  seksionTitulli: { flexShrink: 1, color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p },
  vogel: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  grupi: { backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, paddingHorizontal: HAPESIRA.l },
  meVije: { borderTopWidth: 1, borderTopColor: NGJYRA.ndarese },
  rresht: { minHeight: PREKJA_MIN + 6, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, paddingVertical: HAPESIRA.s + 2 },
  rreshtTekst: { flex: 1, minWidth: 0, gap: 2 },
  rreshtTitulli: { fontSize: SHKRONJA.madhesi.m, lineHeight: 22 },
  rreshtSerif: { fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.m, lineHeight: 23 },
  vlera: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, fontVariant: ['tabular-nums'], flexShrink: 0, maxWidth: '50%', textAlign: 'right' },
  shteg: { width: '100%', borderRadius: RREZE.rreth, backgroundColor: NGJYRA.shteg, overflow: 'hidden' },
  shteguPlot: { borderRadius: RREZE.rreth },
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdja: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  fleta: { flexGrow: 0, width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l },
  /** Inside a place's sheet: all of its room but a strip on top, which still closes it. */
  fletaNeVend: { flexShrink: 1, minHeight: 0, marginTop: HAPESIRA.xl },
  fletaVetem: { maxHeight: '88%' },
  fletaRrjedha: { flexGrow: 0, flexShrink: 1 },
  fletaFundi: { gap: HAPESIRA.m, paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.m, paddingBottom: HAPESIRA.l, borderTopWidth: 1, borderTopColor: NGJYRA.ndarese },
  fletaPermbajtja: { paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.xl, paddingBottom: HAPESIRA.l, gap: HAPESIRA.m },
  fletaTitulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 25 },
  shpjegim: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, lineHeight: 21 },
  cifti: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s + 2 },
  neCift: { flexGrow: 1, paddingHorizontal: HAPESIRA.m },
  pritja: { gap: HAPESIRA.xl },
  pritjaRafti: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.xl, justifyContent: 'space-around' },
  bllokKarta: { height: 148, borderRadius: RREZE.l, backgroundColor: NGJYRA.nateLart },
  bllokShishe: { width: 74, height: 107, borderRadius: RREZE.l, backgroundColor: NGJYRA.nateLart },
  bllokRresht: { gap: HAPESIRA.s + 2 },
  bllokVije: { height: 16, borderRadius: RREZE.s, backgroundColor: NGJYRA.nateLart },
  bllokVogel: { width: '34%', height: 12 },
  gabimQender: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  gabimPjese: { alignItems: 'flex-start', gap: HAPESIRA.m },
  neMes: { textAlign: 'center', fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  njoftimi: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, lineHeight: 21, backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.m, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.m, overflow: 'hidden' },
  njoftimiGabim: { color: NGJYRA.gabim },
});

const STILI_I_BUTONIT: Record<LlojiIButonit, ViewStyle> = {
  kryesor: { backgroundColor: NGJYRA.krem },
  dytesor: { borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  qete: { paddingHorizontal: HAPESIRA.m },
  rrezik: { borderWidth: 1, borderColor: NGJYRA.gabim },
};
