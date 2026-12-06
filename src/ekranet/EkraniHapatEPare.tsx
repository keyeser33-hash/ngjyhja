import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { KujtesaDitore } from '../kontrata/aplikacioni';
import type { Depo } from '../kontrata/depo';
import { useHyrja, useLevizjaEReduktuar } from '../kontrata/levizja';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { ChipetEQellimit } from './ChipetEQellimit';
import { RreshtiIKujteses } from './RreshtiIKujteses';
import {
  NUMRI_I_HAPAVE, PIKAT_E_BOJES, TEKSTET_E_HAPAVE, TITUJT_E_HAPAVE, VENDET_RRETH_FIGURES,
  etiketaEPikave, hapiMbrapa, hapiTjeter, mbrapaNeHapa, njoftimIHapit, type Hapi,
} from './logjikaEHapave';
import { shfaqjaEKujteses } from './logjikaECilesimeve';
import { perdorCilesimet } from './perdorCilesimet';

type Mbarimi = 'mbaro' | 'libraFalas' | 'biblioteka';

/** The first steps: an overlay drawn over the figure. The top stays clear so the figure shows; the panel below holds the steps. */
export function EkraniHapatEPare(p: { depo: Depo; kujtesa: KujtesaDitore; onLibraFalas: () => void; onBiblioteka: () => void; onMbaro: () => void; onKujtesa: () => void }): JSX.Element {
  const { depo, kujtesa, onLibraFalas, onBiblioteka, onMbaro, onKujtesa } = p;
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
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(njoftimIHapit(hapi));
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
          <View style={s.pikat} accessible accessibilityLabel={etiketaEPikave(hapi)}>
            {Array.from({ length: NUMRI_I_HAPAVE }, (_, i) => (
              <View key={i} style={[s.pika, i + 1 === hapi && s.pikaAktive]} />
            ))}
          </View>
          <Pressable onPress={() => void mbaro('mbaro')} disabled={duke} accessibilityRole="button" accessibilityLabel="Kapërce hapat e parë" style={({ pressed }) => [s.kapercen, pressed && SHTYPUR]}>
            <Text style={s.kapercenTekst}>Kapërce</Text>
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" style={s.permbajtja} contentContainerStyle={s.permbajtjaBrenda}>
          <Animated.View style={{ opacity: fade, gap: HAPESIRA.m }}>
            <Text style={s.titulli} accessibilityRole="header">{TITUJT_E_HAPAVE[hapi]}</Text>
            {hapi === 1 && <Hapi1 />}
            {hapi === 2 && <Hapi2 />}
            {hapi === 3 && <Hapi3 c={c} />}
            {hapi === 4 && <Text style={s.teksti}>Zgjidh nga ku fillon. Mund ta ndryshosh kurdo.</Text>}
          </Animated.View>
        </ScrollView>
        {hapi < 4 ? (
          <Pressable onPress={() => setHapi(hapiTjeter(hapi))} accessibilityRole="button" accessibilityLabel="Vazhdo" style={({ pressed }) => [s.buton, s.butonKryesor, pressed && SHTYPUR]}>
            <Text style={s.butonKryesorTekst}>Vazhdo</Text>
          </Pressable>
        ) : (
          <View style={s.tri}>
            <Pressable onPress={() => void mbaro('libraFalas')} disabled={duke} accessibilityRole="button" accessibilityLabel="Libra falas" accessibilityState={{ busy: duke }} style={({ pressed }) => [s.buton, s.butonKryesor, pressed && SHTYPUR]}>
              <Text style={s.butonKryesorTekst}>Libra falas</Text>
            </Pressable>
            <Pressable onPress={() => void mbaro('biblioteka')} disabled={duke} accessibilityRole="button" accessibilityLabel="Shto librin tim" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Shto librin tim</Text>
            </Pressable>
            <Pressable onPress={() => void mbaro('mbaro')} disabled={duke} accessibilityRole="button" accessibilityLabel="Më vonë" style={({ pressed }) => [s.buton, s.butonPaKufi, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Më vonë</Text>
            </Pressable>
          </View>
        )}
        {hapi > 1 && (
          <Pressable onPress={() => setHapi(hapiMbrapa(hapi))} accessibilityRole="button" accessibilityLabel="Kthehu një hap" style={({ pressed }) => [s.mbrapa, pressed && SHTYPUR]}>
            <Text style={s.mbrapaTekst}>‹ Mbrapa</Text>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}

function Hapi1(): JSX.Element {
  return (
    <>
      <Text style={s.teksti}>{TEKSTET_E_HAPAVE[1]}</Text>
      <View style={s.vendet}>
        {PIKAT_E_BOJES.map((b) => (
          <View key={b.emri} style={s.vendi} accessible accessibilityLabel={`${b.emri}, ${b.kuptimi}`}>
            <View style={[s.boja, { backgroundColor: b.ngjyra }]} />
            <Text style={s.vendiEmri}>{b.emri}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

function Hapi2(): JSX.Element {
  return (
    <>
      <View style={s.kryqi}>
        {VENDET_RRETH_FIGURES.map((v) => (
          <View key={v.emri} style={s.kryqRresht} accessible accessibilityLabel={`${v.ana_tekst}: ${v.emri}, ${v.pershkrimi}`}>
            <Text style={s.kryqAna}>{v.ana_tekst}</Text>
            <View style={s.kryqTekst}>
              <Text style={s.vendiEmri}>{v.emri}</Text>
              <Text style={s.teksti}>{v.pershkrimi}</Text>
            </View>
          </View>
        ))}
      </View>
      <Text style={s.teksti}>{TEKSTET_E_HAPAVE[2]}</Text>
    </>
  );
}

function Hapi3({ c }: { c: ReturnType<typeof perdorCilesimet> }): JSX.Element {
  const g = c.gjendja;
  if (g.lloji === 'ngarkim') {
    return (
      <View style={s.rreshtiNgarkimit} accessibilityLiveRegion="polite">
        <ActivityIndicator color={NGJYRA.vije} />
        <Text style={s.teksti}>Po hapen cilësimet…</Text>
      </View>
    );
  }
  if (g.lloji === 'gabim') {
    return (
      <View style={{ gap: HAPESIRA.m }}>
        <Text style={s.gabimi} accessibilityRole="alert">Cilësimet nuk u hapën. Mund t'i ndryshosh më vonë te Cilësimet.</Text>
        <Pressable onPress={c.riprovo} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
          <Text style={s.butonTekst}>Provo përsëri</Text>
        </Pressable>
      </View>
    );
  }
  // On the web build there are no local notifications: the reminder row is not shown at all.
  const shfaqja = shfaqjaEKujteses(c.leja);
  return (
    <View style={{ gap: HAPESIRA.l }}>
      <Text style={s.teksti}>Sa minuta lexim në ditë të ndihmojnë? Zgjidh një qëllim të vogël.</Text>
      <ChipetEQellimit qellimi={g.qellimi} zene={c.zene} onZgjidh={c.zgjidhQellimin} />
      {shfaqja.rreshti && <RreshtiIKujteses ndezur={c.ndezur} ora={g.prefs.kujtesa.ora} zene={c.zene} onNdez={c.ndezKujtesen} onOra={c.levizOra} />}
      {shfaqja.mesazhi !== null && <Text style={s.mesazhi} accessibilityLiveRegion="polite">{shfaqja.mesazhi}</Text>}
      {c.mesazhi !== null && c.mesazhi !== shfaqja.mesazhi && <Text style={s.mesazhi} accessibilityRole="alert" accessibilityLiveRegion="polite">{c.mesazhi}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  siper: { flex: 1 },
  paneli: { maxHeight: '72%', backgroundColor: NGJYRA.paneliMbiFigure, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, borderTopWidth: 1, borderColor: NGJYRA.vijeHolle, paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.s, gap: HAPESIRA.m },
  kreu: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: PREKJA_MIN },
  pikat: { flexDirection: 'row', gap: HAPESIRA.s, alignItems: 'center' },
  pika: { width: 8, height: 8, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vijeHolle },
  pikaAktive: { width: 22, backgroundColor: NGJYRA.vije },
  kapercen: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, alignItems: 'center', justifyContent: 'center', paddingHorizontal: HAPESIRA.m },
  kapercenTekst: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  permbajtja: { flexGrow: 0 },
  permbajtjaBrenda: { paddingBottom: HAPESIRA.s },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  vendet: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: HAPESIRA.s },
  vendi: { flex: 1, minWidth: 72, alignItems: 'center', gap: HAPESIRA.xs },
  boja: { width: 22, height: 22, borderRadius: RREZE.rreth },
  vendiEmri: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  kryqi: { gap: HAPESIRA.s },
  kryqRresht: { flexDirection: 'row', gap: HAPESIRA.m, alignItems: 'flex-start' },
  kryqAna: { ...SHKRONJA.etikete, color: NGJYRA.horizont, width: 88, paddingTop: 3 },
  kryqTekst: { flex: 1 },
  rreshtiNgarkimit: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m },
  gabimi: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  mesazhi: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  tri: { gap: HAPESIRA.s },
  buton: { minHeight: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, alignItems: 'center', justifyContent: 'center', backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonKryesor: { backgroundColor: NGJYRA.vije, borderColor: NGJYRA.vije },
  butonKryesorTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  butonPaKufi: { backgroundColor: 'transparent', borderColor: 'transparent' },
  mbrapa: { minHeight: PREKJA_MIN, alignItems: 'center', justifyContent: 'center' },
  mbrapaTekst: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
});
