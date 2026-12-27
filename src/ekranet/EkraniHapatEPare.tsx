import { useCallback, useEffect, useLayoutEffect, useRef, useState, type JSX } from 'react';
import { Animated, BackHandler, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { KujtesaDitore } from '../kontrata/aplikacioni';
import type { Depo } from '../kontrata/depo';
import { useHyrja, useLevizjaEReduktuar, useLexuesiIEkranit } from '../kontrata/levizja';
import { ButonIkone, Butoni, Gabimi, Ikona, Njoftimi, PikaEBojes, Pritja, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA } from '../kontrata/tema';
import { useThene } from '../kontrata/zeri';
import { ChipetEQellimit } from './ChipetEQellimit';
import { FletaEOres } from './FletaEOres';
import { RojaEPrekjes } from './RojaEPrekjes';
import { RreshtiIKujteses } from './RreshtiIKujteses';
import {
  PIKAT_E_BOJES, TEKSTET_E_HAPAVE, VENDET_ME_ZE, VENDET_NGA_KOKA,
  etiketaEPikave, hapiMbrapa, hapiTjeter, mbrapaNeHapa, njoftimIHapit, saHapa, titulliIHapit, type Hapi,
} from './logjikaEHapave';
import { KUJTESA_GABIM, shfaqjaEKujteses } from './logjikaECilesimeve';
import { perdorCilesimet, type PlanifikimiIKujteses } from './perdorCilesimet';

type Mbarimi = 'mbaro' | 'libraFalas' | 'biblioteka' | 'kopja';

/** The first steps: an overlay drawn over the figure. The top stays clear so the figure shows; the panel below holds the steps. */
export function EkraniHapatEPare(p: { depo: Depo; kujtesa: KujtesaDitore; onLibraFalas: () => void; onBiblioteka: () => void; onMbaro: () => void; onKujtesa: PlanifikimiIKujteses;
  /** The figure cannot be shown here: the home is the plain list. */ paFigure: boolean;
  /** Opened again from Cilësimet: the steps end with "Mbyll", without the question about the first book (rule 211). */ perseri?: boolean;
  /** "Kam një kopje": to the copy in Cilësimet (rule 211). */ onKopja?: () => void }): JSX.Element {
  const { depo, kujtesa, onLibraFalas, onBiblioteka, onMbaro, onKopja, onKujtesa } = p;
  const sa = saHapa(p.perseri);
  const neListe = useLexuesiIEkranit() || p.paFigure;
  const siper = useSafeAreaInsets();
  const reduktuar = useLevizjaEReduktuar();
  const [hapi, setHapi] = useState<Hapi>(1);
  const [duke, setDuke] = useState(false);
  const [oret, setOret] = useState(false);
  const gjalle = useRef(true);
  const mbyllurRef = useRef(false);
  const c = perdorCilesimet(depo, kujtesa, onKujtesa, 'hapat');
  const fade = useRef(new Animated.Value(1)).current;
  const hyrja = useHyrja('poshte');
  // On a small phone, or with large text, a step goes on under the button. The cut can fall between two rows and look like the end: then a sign
  // says that more follows.
  const [meShume, setMeShume] = useState(false);
  const rrjedha = useRef({ hapi, y: 0, duket: 0, gjithe: 0 });
  const mat = (n: Partial<{ y: number; duket: number; gjithe: number }>) => {
    if (rrjedha.current.hapi !== hapi) return; // the end of a scroll is told a moment later, when its step may already be gone
    const r = Object.assign(rrjedha.current, n);
    setMeShume(r.duket > 0 && r.y + r.duket < r.gjithe - HAPESIRA.s);
  };
  useLayoutEffect(() => { Object.assign(rrjedha.current, { hapi, y: 0 }); }, [hapi]);

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  // Every step is said aloud, and its content fades in unless the phone asks for less motion.
  useThene(njoftimIHapit(hapi, neListe, sa));
  useEffect(() => {
    if (reduktuar) { fade.setValue(1); return undefined; }
    fade.setValue(0);
    const an = Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: Platform.OS !== 'web' });
    an.start();
    return () => an.stop();
  }, [hapi, reduktuar, fade]);

  /** Marks the steps as seen first, then leaves. A failed write is logged and never traps the person in the steps. */
  const mbaro = useCallback(async (si: Mbarimi) => {
    if (mbyllurRef.current) return;
    mbyllurRef.current = true;
    setDuke(true);
    try {
      await depo.ndryshoPreferencat({ hapatEPare: new Date().toISOString() });
    } catch (e) {
      console.warn('hapatEPare nuk u ruajt', e);
    }
    if (!gjalle.current) return;
    if (si === 'libraFalas') onLibraFalas();
    else if (si === 'biblioteka') onBiblioteka();
    else if (si === 'kopja' && onKopja) onKopja();
    else onMbaro();
  }, [depo, onLibraFalas, onBiblioteka, onMbaro, onKopja]);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      if (oret) { setOret(false); return true; }
      const m = mbrapaNeHapa(hapi);
      if (m.lloji === 'kthe') setHapi(m.hapi); else void mbaro('mbaro');
      return true;
    });
    return () => ab.remove();
  }, [hapi, oret, mbaro]);

  return (
    <View style={s.ekrani} pointerEvents="box-none">
      {/* Clear at the top: the figure shows through. It swallows touches so the figure behind is not tapped by accident. */}
      <View style={s.siper} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
      <Animated.View
        style={[s.paneli, { paddingBottom: HAPESIRA.l + siper.bottom }, hyrja]} accessibilityViewIsModal={!oret} accessibilityLabel="Hapat e parë"
        importantForAccessibility={oret ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={oret}
      >
        <View style={s.kreu}>
          <View style={s.ana}>
            {hapi > 1 && <ButonIkone ikona="mbrapa" etiketa="Kthehu një hap" onPress={() => setHapi(hapiMbrapa(hapi))} pafund stili={s.mbrapa} />}
          </View>
          <View style={s.pikat} accessible accessibilityLabel={etiketaEPikave(hapi, sa)}>
            {Array.from({ length: sa }, (_, i) => (
              <View key={i} style={[s.pika, i + 1 === hapi && s.pikaAktive]} />
            ))}
          </View>
          <View style={[s.ana, s.anaDjathtas]}>
            {/* The last step has its own way out: "Më vonë", or "Mbyll". */}
            {hapi < sa && <Butoni lloji="qete" tekst="Kapërce" shkallaMaks={SHKALLA_MAKS} etiketa="Kapërce hapat e parë" onPress={() => void mbaro('mbaro')} caktivizuar={duke} stili={s.kaperce} />}
          </View>
        </View>
        {/* A new step starts at its top, also when the one before was scrolled to its end (a small phone, large text). */}
        <View style={s.permbajtja}>
          <ScrollView
            key={hapi} keyboardShouldPersistTaps="handled" style={s.permbajtja} contentContainerStyle={s.permbajtjaBrenda} scrollEventThrottle={32}
            onLayout={(e) => mat({ duket: e.nativeEvent.layout.height })} onContentSizeChange={(_, gjithe) => mat({ gjithe })} onScroll={(e) => mat({ y: e.nativeEvent.contentOffset.y })}
          >
            <Animated.View style={{ opacity: fade, gap: HAPESIRA.m }}>
              <Text style={s.titulli} accessibilityRole="header">{titulliIHapit(hapi, neListe)}</Text>
              {hapi === 1 && <Hapi1 />}
              {hapi === 2 && <Hapi2 neListe={neListe} />}
              {hapi === 3 && <Hapi3 c={c} onZgjidhOren={() => setOret(true)} />}
              {hapi === 4 && <Text style={s.teksti}>Zgjidh nga ku fillon. Mund ta ndryshosh kurdo.</Text>}
              {/* For whoever comes from another phone. Among what scrolls: a fourth button under it would leave no room on a small phone. */}
              {hapi === 4 && onKopja && <Butoni lloji="qete" tekst="Kam një kopje" ndihme="Hap Cilësimet te kopja rezervë" onPress={() => void mbaro('kopja')} caktivizuar={duke} stili={s.kopja} />}
            </Animated.View>
          </ScrollView>
          {meShume && (
            <View style={s.meShume} pointerEvents="none" testID="ka-me-shume">
              {[0.4, 0.7, 0.92].map((o) => <View key={o} style={[s.hije, { opacity: o }]} />)}
              <View style={s.shigjeta}><Ikona emri="poshte" madhesia={16} /></View>
            </View>
          )}
        </View>
        {hapi < sa ? (
          <Butoni lloji="kryesor" tekst="Vazhdo" onPress={() => setHapi(hapiTjeter(hapi, sa))} />
        ) : p.perseri ? (
          <Butoni lloji="kryesor" tekst="Mbyll" onPress={() => void mbaro('mbaro')} caktivizuar={duke} />
        ) : (
          <View style={s.tri}>
            <Butoni lloji="kryesor" tekst="Libra falas" onPress={() => void mbaro('libraFalas')} zene={duke} />
            <Butoni tekst="Shto librin tim" onPress={() => void mbaro('biblioteka')} caktivizuar={duke} />
            <Butoni lloji="qete" tekst="Më vonë" onPress={() => void mbaro('mbaro')} caktivizuar={duke} />
          </View>
        )}
      </Animated.View>
      {oret && c.gjendja.lloji === 'gati' && <FletaEOres ora={c.gjendja.prefs.kujtesa.ora} onMbyll={() => setOret(false)} onZgjidh={(o) => { setOret(false); c.zgjidhOren(o); }} />}
      <RojaEPrekjes perpara={oret ? 'oret' : ''} />
    </View>
  );
}

function Hapi1(): JSX.Element {
  // Four in a row while the names are whole; with large text two and two.
  const { width, fontScale } = useWindowDimensions();
  const dyDheDy = 4 * 56 * fontScale + 3 * HAPESIRA.s > Math.min(width, PERMBAJTJA_MAKS) - 2 * HAPESIRA.xl;
  return (
    <>
      <Text style={s.teksti}>{TEKSTET_E_HAPAVE[1]}</Text>
      <View style={s.bojat}>
        {PIKAT_E_BOJES.map((b) => (
          <View key={b.emri} style={[s.boja, dyDheDy && s.bojaGjysme]} accessible accessibilityLabel={`${b.emri}, ${b.kuptimi}`}>
            <PikaEBojes ngjyra={b.ngjyra} madhesia={22} />
            <Text style={s.emri}>{b.emri}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

function Hapi2({ neListe }: { neListe: boolean }): JSX.Element {
  return (
    <>
      <Text style={s.teksti}>{neListe ? VENDET_ME_ZE : TEKSTET_E_HAPAVE[2]}</Text>
      <View style={s.vendet}>
        {VENDET_NGA_KOKA.map((v) => (
          <View key={v.ikona} style={s.vendi} accessible accessibilityLabel={`${v.emri}, ${v.pershkrimi}`}>
            <Ikona emri={v.ikona} />
            <Text style={[faqja.vogel, s.vendiTekst]}><Text style={s.emri}>{v.emri}</Text>{`  ${v.pershkrimi}`}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

function Hapi3({ c, onZgjidhOren }: { c: ReturnType<typeof perdorCilesimet>; onZgjidhOren: () => void }): JSX.Element {
  const g = c.gjendja;
  if (g.lloji === 'ngarkim') return <Pritja etiketa="Po hapen cilësimet…" sa={2} />;
  if (g.lloji === 'gabim') return <Gabimi tekst="Cilësimet nuk u hapën. Mund t’i ndryshosh më vonë te Cilësimet." onProvo={c.riprovo} />;
  // On the web build there are no local notifications: the reminder row is not shown at all.
  const shfaqja = shfaqjaEKujteses(c.leja);
  return (
    <View style={s.zakoni}>
      <Text style={s.teksti}>Sa minuta lexim në ditë të ndihmojnë? Zgjidh një qëllim të vogël.</Text>
      <ChipetEQellimit qellimi={g.qellimi} zene={c.zene} onZgjidh={c.zgjidhQellimin} />
      {shfaqja.rreshti && <RreshtiIKujteses ndezur={c.ndezur} ora={g.prefs.kujtesa.ora} zene={c.zene} onNdez={c.ndezKujtesen} onOra={c.levizOra} onZgjidhOren={onZgjidhOren} />}
      {shfaqja.mesazhi !== null && <Text style={faqja.vogel}>{shfaqja.mesazhi}</Text>}
      {c.mesazhi !== null && c.mesazhi !== shfaqja.mesazhi && <Njoftimi tekst={c.mesazhi} lloji="qete" />}
      {c.paKujtese && c.ndezur && shfaqja.mesazhi !== KUJTESA_GABIM && <Njoftimi tekst={KUJTESA_GABIM} lloji="qete" />}
      {c.gabimi !== null && <Njoftimi tekst={c.gabimi} />}
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  siper: { flex: 1 },
  paneli: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', maxHeight: '88%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.s, gap: HAPESIRA.l },
  kreu: { flexDirection: 'row', alignItems: 'center', minHeight: PREKJA_MIN },
  ana: { flex: 1, alignItems: 'flex-start' },
  anaDjathtas: { alignItems: 'flex-end' },
  /** Like `mbrapa` on the left: the word stands at the edge, and the dots between the two sides stay in the middle. */
  kaperce: { marginRight: -HAPESIRA.m },
  mbrapa: { marginLeft: -HAPESIRA.m },
  pikat: { flexDirection: 'row', gap: HAPESIRA.s, alignItems: 'center' },
  pika: { width: 8, height: 8, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vijeHolle },
  pikaAktive: { width: 22, backgroundColor: NGJYRA.vije },
  permbajtja: { flexGrow: 0, flexShrink: 1 },
  /** The text fades out towards the edge, in three steps, under a small arrow. */
  meShume: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  hije: { height: 9, backgroundColor: NGJYRA.nateLart },
  shigjeta: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'flex-end' },
  permbajtjaBrenda: { paddingBottom: HAPESIRA.xs },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32 },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  bojat: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: HAPESIRA.s, paddingTop: HAPESIRA.xs },
  boja: { flex: 1, minWidth: 56, alignItems: 'center', gap: HAPESIRA.s },
  bojaGjysme: { minWidth: '40%' },
  emri: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  vendet: { gap: HAPESIRA.xs },
  vendi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.l, minHeight: 36 }, // plain text, not something to touch
  vendiTekst: { flex: 1, minWidth: 0 },
  zakoni: { gap: HAPESIRA.l },
  tri: { gap: HAPESIRA.s },
  kopja: { alignSelf: 'flex-start', marginLeft: -HAPESIRA.m },
});
