// What may stand at the bottom of the open page, one at a time: the way back after a jump (rule 117), and how a sentence is caught, until
// the first one is caught (rule 119). Night colours on every reading theme, like the capture pill (Kapja.tsx).
import type { JSX } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { VENDET } from '../kontrata/ndihmese';
import { useHyrja } from '../kontrata/levizja';
import { ButonIkone, Ikona, PikaEBojes } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { ngjyraEVendit } from './logjika';

/** "Kthehu te 7%", and a way to stay. */
export function ButoniIKthimit(p: { tekst: string; erret: boolean; onKthehu: () => void; onQendro: () => void }): JSX.Element {
  const hyrja = useHyrja('poshte');
  return (
    <Animated.View style={[st.qender, hyrja]} pointerEvents="box-none">
      <View style={[st.kthimi, p.erret && st.sfondiErret]} testID="kthimi">
        <Pressable accessibilityRole="button" accessibilityLabel={p.tekst} testID="btn-kthimi" onPress={p.onKthehu} style={({ pressed }) => [st.kthimiButon, pressed && SHTYPUR]}>
          <Ikona emri="mbrapa" madhesia={16} />
          <Text style={st.kthimiTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>{p.tekst}</Text>
        </Pressable>
        <View style={st.ndarese} />
        <ButonIkone ikona="mbyll" etiketa="Qëndro këtu" testID="btn-qendro" onPress={p.onQendro} pafund />
      </View>
    </Animated.View>
  );
}

/** `fjalia`: over a book in which nothing is selected. `vendi`: a word is selected and the
 *  four places stand by it; what each one keeps. It takes no touch: the selection's handles may lie close to it. */
export function KeshillaEKapjes(p: { hapi: 'fjalia'; erret: boolean; onMbyll: () => void } | { hapi: 'vendi'; erret: boolean; top: number; onLartesia: (h: number) => void }): JSX.Element {
  const hyrja = useHyrja('poshte');
  return (
    <Animated.View style={[st.keshilla, p.hapi === 'vendi' ? { top: p.top } : st.nePoshte, p.erret && st.sfondiErret, hyrja]} testID={`keshilla-${p.hapi}`}
      pointerEvents={p.hapi === 'vendi' ? 'none' : 'auto'} onLayout={(e: LayoutChangeEvent) => { if (p.hapi === 'vendi') p.onLartesia(e.nativeEvent.layout.height); }}>
      {p.hapi === 'fjalia' ? (
        <View style={st.rreshti}>
          <View style={st.tekstet}>
            <Text style={st.titulli} maxFontSizeMultiplier={SHKALLA_MAKS}>Të preku një fjali?</Text>
            <Text style={st.teksti} maxFontSizeMultiplier={SHKALLA_MAKS}>Mbaj shtypur një fjalë derisa të shënohet.</Text>
          </View>
          <ButonIkone ikona="mbyll" etiketa="Mbylle këshillën" testID="btn-mbyll-keshillen" onPress={p.onMbyll} pafund />
        </View>
      ) : (
        <View style={st.tekstetEVendit}>
          <Text style={st.titulli} maxFontSizeMultiplier={SHKALLA_MAKS}>Zgjate te gjithë fjalia, pastaj prek ku jeton.</Text>
          <View style={st.vendet}>
            {VENDET.map((v) => (
              <View key={v.vendi} style={st.vendi}>
                <PikaEBojes ngjyra={ngjyraEVendit(v.vendi)} />
                <Text style={st.teksti} maxFontSizeMultiplier={SHKALLA_MAKS}>{`${v.emri}: ${v.cilesia}`}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const st = StyleSheet.create({
  qender: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.s, alignItems: 'center' },
  kthimi: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', backgroundColor: NGJYRA.nate, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  sfondiErret: { backgroundColor: NGJYRA.nateLart },
  kthimiButon: { flexShrink: 1, minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingLeft: HAPESIRA.l, paddingRight: HAPESIRA.m, paddingVertical: HAPESIRA.xs },
  kthimiTekst: { flexShrink: 1, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  ndarese: { width: 1, alignSelf: 'stretch', marginVertical: HAPESIRA.m, backgroundColor: NGJYRA.vijeHolle },
  keshilla: {
    position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, maxWidth: PERMBAJTJA_MAKS, backgroundColor: NGJYRA.nate, borderRadius: RREZE.l,
    borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingVertical: HAPESIRA.s, paddingLeft: HAPESIRA.l, paddingRight: HAPESIRA.xs,
  },
  nePoshte: { bottom: HAPESIRA.s },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  tekstet: { flex: 1, minWidth: 0, gap: 2 },
  tekstetEVendit: { gap: HAPESIRA.s, paddingVertical: HAPESIRA.xs, paddingRight: HAPESIRA.m },
  titulli: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  vendet: { flexDirection: 'row', flexWrap: 'wrap', columnGap: HAPESIRA.l, rowGap: HAPESIRA.xs },
  vendi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.xs, minWidth: '42%' },
});
