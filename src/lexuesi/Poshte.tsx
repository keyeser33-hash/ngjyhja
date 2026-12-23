// What stands under the open page: the way back after a jump (rule 117), and how a sentence is caught, until the first one is caught
// (rule 119). The advice has night colours on every reading theme, like the capture pill (Kapja.tsx).
import type { JSX } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { VENDET } from '../kontrata/ndihmese';
import { useHyrja } from '../kontrata/levizja';
import { ButonIkone, PikaEBojes } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { ngjyraEVendit } from './logjika';

/** Everything of the pill that is not its words: ✕ and the room around them. */
const GJERESIA_PA_TEKST_E_KTHIMIT = PREKJA_MIN + HAPESIRA.m + HAPESIRA.xs + 1;

/** Room one letter takes in the button, as a part of its size: a little over the widest of its words ("Kthehu", 0,58). */
const GJERESIA_E_SHKRONJES = 0.6;
/** Whether the words stand in two lines in a button this wide, at this text size: three would make the row taller. */
export function hynNeDyRreshta(tekst: string, gjeresia: number, shkalla: number): boolean {
  const f = tekst.split(' ');
  const shkronja = Math.min(tekst.length, ...f.slice(1).map((_, i) => Math.max(f.slice(0, i + 1).join(' ').length, f.slice(i + 1).join(' ').length)));
  return shkronja * SHKRONJA.madhesi.s * GJERESIA_E_SHKRONJES * shkalla <= gjeresia - GJERESIA_PA_TEKST_E_KTHIMIT;
}

/** "Kthehu te 7%", and a way to stay. It stands in the row under the page, so it covers no line of the book: ink on the paper themes, paper on
 *  the dark one, the one filled thing of that row. */
export function ButoniIKthimit(p: { tekst: string; fonu: string; ngjyra: string; onKthehu: () => void; onQendro: () => void }): JSX.Element {
  const hyrja = useHyrja('poshte');
  return (
    <Animated.View style={[st.kthimi, { backgroundColor: p.fonu }, hyrja]} testID="kthimi">
      <Pressable accessibilityRole="button" accessibilityLabel={p.tekst} testID="btn-kthimi" onPress={p.onKthehu} style={({ pressed }) => [st.kthimiButon, pressed && SHTYPUR]}>
        <Text style={[st.kthimiTekst, { color: p.ngjyra }]} numberOfLines={2} maxFontSizeMultiplier={SHKALLA_MAKS}>{p.tekst}</Text>
      </Pressable>
      <View style={[st.ndarese, { backgroundColor: p.ngjyra }]} />
      <ButonIkone ikona="mbyll" etiketa="Qëndro këtu" testID="btn-qendro" onPress={p.onQendro} ngjyra={p.ngjyra} pafund />
    </Animated.View>
  );
}

/** `fjalia`: in a strip under a book in which nothing is selected. `vendi`: a word is selected and the
 *  four places stand by it; what each one keeps. It takes no touch: the selection's handles may lie close to it. */
export function KeshillaEKapjes(p: { hapi: 'fjalia'; erret: boolean; onMbyll: () => void } | { hapi: 'vendi'; erret: boolean; top: number; onLartesia: (h: number) => void }): JSX.Element {
  const hyrja = useHyrja('poshte');
  return (
    <Animated.View style={[st.keshilla, p.hapi === 'vendi' ? [st.mbiFaqe, { top: p.top }] : st.neRrip, p.erret && st.sfondiErret, hyrja]} testID={`keshilla-${p.hapi}`}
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
          <Text style={st.titulli} maxFontSizeMultiplier={SHKALLA_MAKS}>Zgjate zgjedhjen deri në fund të fjalisë, pastaj prek ku jeton.</Text>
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
  kthimi: { flex: 1, minWidth: 0, minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', borderRadius: RREZE.l },
  sfondiErret: { backgroundColor: NGJYRA.nateLart },
  kthimiButon: { flex: 1, minWidth: 0, minHeight: PREKJA_MIN, alignItems: 'center', justifyContent: 'center', paddingLeft: HAPESIRA.m, paddingRight: HAPESIRA.xs },
  // Two lines at the largest letters stay under PREKJA_MIN: the row must not grow when the button comes, or the book is laid out again.
  kthimiTekst: { fontSize: SHKRONJA.madhesi.s, lineHeight: 17, fontWeight: '600', textAlign: 'center' },
  ndarese: { width: 1, alignSelf: 'stretch', marginVertical: HAPESIRA.m, opacity: 0.35 },
  keshilla: {
    backgroundColor: NGJYRA.nate, borderRadius: RREZE.l,
    borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingVertical: HAPESIRA.s, paddingLeft: HAPESIRA.l, paddingRight: HAPESIRA.xs,
  },
  neRrip: { marginHorizontal: HAPESIRA.l, marginBottom: HAPESIRA.s, maxWidth: PERMBAJTJA_MAKS },
  mbiFaqe: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, maxWidth: PERMBAJTJA_MAKS },
  rreshti: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  tekstet: { flex: 1, minWidth: 0, gap: 2 },
  tekstetEVendit: { gap: HAPESIRA.s, paddingVertical: HAPESIRA.xs, paddingRight: HAPESIRA.m },
  titulli: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  vendet: { flexDirection: 'row', flexWrap: 'wrap', columnGap: HAPESIRA.l, rowGap: HAPESIRA.xs },
  vendi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.xs, minWidth: '42%' },
});
