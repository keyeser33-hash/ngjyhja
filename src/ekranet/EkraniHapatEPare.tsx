import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { Animated, BackHandler, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { KujtesaDitore } from '../kontrata/aplikacioni';
import type { Depo } from '../kontrata/depo';
import { useHyrja, useLevizjaEReduktuar, useLexuesiIEkranit } from '../kontrata/levizja';
import { ButonIkone, Butoni, Gabimi, Ikona, Njoftimi, PikaEBojes, Pritja, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA } from '../kontrata/tema';
import { useThene } from '../kontrata/zeri';
import { ChipetEQellimit } from './ChipetEQellimit';
import { RreshtiIKujteses } from './RreshtiIKujteses';
import {
  NUMRI_I_HAPAVE, PIKAT_E_BOJES, TEKSTET_E_HAPAVE, VENDET_ME_ZE, VENDET_NGA_KOKA,
  etiketaEPikave, hapiMbrapa, hapiTjeter, mbrapaNeHapa, njoftimIHapit, titulliIHapit, type Hapi,
} from './logjikaEHapave';
import { KUJTESA_GABIM, shfaqjaEKujteses } from './logjikaECilesimeve';
import { perdorCilesimet, type PlanifikimiIKujteses } from './perdorCilesimet';

type Mbarimi = 'mbaro' | 'libraFalas' | 'biblioteka';

/** The first steps: an overlay drawn over the figure. The top stays clear so the figure shows; the panel below holds the steps. */
export function EkraniHapatEPare(p: { depo: Depo; kujtesa: KujtesaDitore; onLibraFalas: () => void; onBiblioteka: () => void; onMbaro: () => void; onKujtesa: PlanifikimiIKujteses;
  /** The figure cannot be shown here: the home is the plain list. */ paFigure: boolean;
  /** Opened again from Cilësimet: the steps end with "Mbyll", without the question about the first book (rule 211). */ perseri?: boolean;
  /** "Kam një kopje": to the copy in Cilësimet (rule 211). */ onKopja?: () => void }): JSX.Element {
  const { depo, kujtesa, onLibraFalas, onBiblioteka, onMbaro, onKujtesa } = p;
  const neListe = useLexuesiIEkranit() || p.paFigure;
  const siper = useSafeAreaInsets();
  const reduktuar = useLevizjaEReduktuar();
  const [hapi, setHapi] = useState<Hapi>(1);
  const [duke, setDuke] = useState(false);
  const gjalle = useRef(true);
  const mbyllurRef = useRef(false);
  const c = perdorCilesimet(depo, kujtesa, onKujtesa, 'hapat');
  const fade = useRef(new Animated.Value(1)).current;
  const hyrja = useHyrja('poshte');

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  // Every step is said aloud, and its content fades in unless the phone asks for less motion.
  useThene(njoftimIHapit(hapi, neListe));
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
    else onMbaro();
  }, [depo, onLibraFalas, onBiblioteka, onMbaro]);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const m = mbrapaNeHapa(hapi);
      if (m.lloji === 'kthe') setHapi(m.hapi); else void mbaro('mbaro');
      return true;
    });
    return () => ab.remove();
  }, [hapi, mbaro]);

  return (
    <View style={s.ekrani} pointerEvents="box-none">
      {/* Clear at the top: the figure shows through. It swallows touches so the figure behind is not tapped by accident. */}
      <View style={s.siper} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
      <Animated.View style={[s.paneli, { paddingBottom: HAPESIRA.l + siper.bottom }, hyrja]} accessibilityViewIsModal accessibilityLabel="Hapat e parë">
        <View style={s.kreu}>
          <View style={s.ana}>
            {hapi > 1 && <ButonIkone ikona="mbrapa" etiketa="Kthehu një hap" onPress={() => setHapi(hapiMbrapa(hapi))} pafund stili={s.mbrapa} />}
          </View>
          <View style={s.pikat} accessible accessibilityLabel={etiketaEPikave(hapi)}>
            {Array.from({ length: NUMRI_I_HAPAVE }, (_, i) => (
              <View key={i} style={[s.pika, i + 1 === hapi && s.pikaAktive]} />
            ))}
          </View>
          <View style={[s.ana, s.anaDjathtas]}>
            {/* The last step has its own "Më vonë". */}
            {hapi < NUMRI_I_HAPAVE && <Butoni lloji="qete" tekst="Kapërce" shkallaMaks={SHKALLA_MAKS} etiketa="Kapërce hapat e parë" onPress={() => void mbaro('mbaro')} caktivizuar={duke} />}
          </View>
        </View>
        {/* A new step starts at its top, also when the one before was scrolled to its end (a small phone, large text). */}
        <ScrollView key={hapi} keyboardShouldPersistTaps="handled" style={s.permbajtja} contentContainerStyle={s.permbajtjaBrenda}>
          <Animated.View style={{ opacity: fade, gap: HAPESIRA.m }}>
            <Text style={s.titulli} accessibilityRole="header">{titulliIHapit(hapi, neListe)}</Text>
            {hapi === 1 && <Hapi1 />}
            {hapi === 2 && <Hapi2 neListe={neListe} />}
            {hapi === 3 && <Hapi3 c={c} />}
            {hapi === 4 && <Text style={s.teksti}>Zgjidh nga ku fillon. Mund ta ndryshosh kurdo.</Text>}
          </Animated.View>
        </ScrollView>
        {hapi < 4 ? (
          <Butoni lloji="kryesor" tekst="Vazhdo" onPress={() => setHapi(hapiTjeter(hapi))} />
        ) : (
          <View style={s.tri}>
            <Butoni lloji="kryesor" tekst="Libra falas" onPress={() => void mbaro('libraFalas')} zene={duke} />
            <Butoni tekst="Shto librin tim" onPress={() => void mbaro('biblioteka')} caktivizuar={duke} />
            <Butoni lloji="qete" tekst="Më vonë" onPress={() => void mbaro('mbaro')} caktivizuar={duke} />
          </View>
        )}
      </Animated.View>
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

function Hapi3({ c }: { c: ReturnType<typeof perdorCilesimet> }): JSX.Element {
  const g = c.gjendja;
  if (g.lloji === 'ngarkim') return <Pritja etiketa="Po hapen cilësimet…" sa={2} />;
  if (g.lloji === 'gabim') return <Gabimi tekst="Cilësimet nuk u hapën. Mund t'i ndryshosh më vonë te Cilësimet." onProvo={c.riprovo} />;
  // On the web build there are no local notifications: the reminder row is not shown at all.
  const shfaqja = shfaqjaEKujteses(c.leja);
  return (
    <View style={s.zakoni}>
      <Text style={s.teksti}>Sa minuta lexim në ditë të ndihmojnë? Zgjidh një qëllim të vogël.</Text>
      <ChipetEQellimit qellimi={g.qellimi} zene={c.zene} onZgjidh={c.zgjidhQellimin} />
      {shfaqja.rreshti && <RreshtiIKujteses ndezur={c.ndezur} ora={g.prefs.kujtesa.ora} zene={c.zene} onNdez={c.ndezKujtesen} onOra={c.levizOra} />}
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
  paneli: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', maxHeight: '76%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.s, gap: HAPESIRA.l },
  kreu: { flexDirection: 'row', alignItems: 'center', minHeight: PREKJA_MIN },
  ana: { flex: 1, alignItems: 'flex-start' },
  anaDjathtas: { alignItems: 'flex-end', marginRight: -HAPESIRA.m },
  mbrapa: { marginLeft: -HAPESIRA.m },
  pikat: { flexDirection: 'row', gap: HAPESIRA.s, alignItems: 'center' },
  pika: { width: 8, height: 8, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vijeHolle },
  pikaAktive: { width: 22, backgroundColor: NGJYRA.vije },
  permbajtja: { flexGrow: 0 },
  permbajtjaBrenda: { paddingBottom: HAPESIRA.xs },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32 },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  bojat: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: HAPESIRA.s, paddingTop: HAPESIRA.xs },
  boja: { flex: 1, minWidth: 56, alignItems: 'center', gap: HAPESIRA.s },
  bojaGjysme: { minWidth: '40%' },
  emri: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  vendet: { gap: HAPESIRA.xs },
  vendi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.l, minHeight: PREKJA_MIN - 4 },
  vendiTekst: { flex: 1, minWidth: 0 },
  zakoni: { gap: HAPESIRA.l },
  tri: { gap: HAPESIRA.s },
});
