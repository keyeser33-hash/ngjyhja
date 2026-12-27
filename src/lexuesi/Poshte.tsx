// What stands under the open page: the way back after a jump (rule 117), how a sentence is caught, until the first one is caught (rule 119),
// and the line at either end of the book. The last two have night colours on every reading theme, like the capture pill (Kapja.tsx).
import type { JSX } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { VENDET } from '../kontrata/ndihmese';
import { useHyrja } from '../kontrata/levizja';
import { ButonIkone, Ikona, PikaEBojes } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { useThene } from '../kontrata/zeri';
import { BUTONI_I_MBARIMIT, ngjyraEVendit } from './logjika';
import { LIBER_I_SKANUAR } from './pdf';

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

/** One line over the foot of the page, for what would otherwise have no sign: a page button that found no page. `onMbarova`: at the end of a
 *  book that is not marked read. The screen says the line aloud, so it is no live region; without a button no finger is stopped by it. */
export function NjoftimiIVogel(p: { tekst: string; gabimi: string | null; erret: boolean; onMbarova?: () => void }): JSX.Element {
  const hyrja = useHyrja('poshte');
  useThene(p.gabimi);
  return (
    <Animated.View style={[st.vogel, p.erret && st.sfondiErret, hyrja]} testID="njoftimi-vogel" pointerEvents={p.onMbarova ? 'box-none' : 'none'}>
      <View style={st.vogelRreshti} pointerEvents="box-none">
        <Text style={st.vogelTekst} testID="njoftimi-vogel-teksti">{p.tekst}</Text>
        {p.onMbarova && (
          <Pressable accessibilityRole="button" accessibilityLabel={BUTONI_I_MBARIMIT} testID="btn-e-mbarova" onPress={p.onMbarova} style={({ pressed }) => [st.vogelButon, pressed && SHTYPUR]}>
            <Ikona emri="po" madhesia={18} />
            <Text style={st.vogelButonTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>{BUTONI_I_MBARIMIT}</Text>
          </Pressable>
        )}
      </View>
      {p.gabimi !== null && <Text style={st.vogelGabim} testID="gabim-mbarimit">{p.gabimi}</Text>}
    </Animated.View>
  );
}

/** `fjalia`: in a strip under a book in which nothing is selected; `skanuar`: there too, in a book of pictures, where that gesture finds nothing. `vendi`: a word is selected and the
 *  four places stand by it; what each one keeps. It takes no touch: the selection's handles may lie close to it. `shkurter`: the pill offers
 *  "Gjithë fjalinë", so that is the next step; without it the sentence may still be half chosen (the page could not find it). */
export function KeshillaEKapjes(p: { hapi: 'fjalia' | 'skanuar'; erret: boolean; onMbyll: () => void } | { hapi: 'vendi'; shkurter: boolean; erret: boolean; top: number; onLartesia: (h: number) => void }): JSX.Element {
  const hyrja = useHyrja('poshte');
  return (
    <Animated.View style={[st.keshilla, p.hapi === 'vendi' ? [st.mbiFaqe, { top: p.top }] : st.neRrip, p.erret && st.sfondiErret, hyrja]} testID={`keshilla-${p.hapi}`}
      pointerEvents={p.hapi === 'vendi' ? 'none' : 'auto'} onLayout={(e: LayoutChangeEvent) => { if (p.hapi === 'vendi') p.onLartesia(e.nativeEvent.layout.height); }}>
      {p.hapi !== 'vendi' ? (
        <View style={st.rreshti}>
          <View style={st.tekstet}>
            <Text style={st.titulli} maxFontSizeMultiplier={SHKALLA_MAKS}>{p.hapi === 'skanuar' ? LIBER_I_SKANUAR.titulli : 'Të preku një fjali?'}</Text>
            <Text style={st.teksti} maxFontSizeMultiplier={SHKALLA_MAKS}>{p.hapi === 'skanuar' ? LIBER_I_SKANUAR.teksti : 'Mbaj shtypur një fjalë derisa të shënohet.'}</Text>
          </View>
          <ButonIkone ikona="mbyll" etiketa="Mbylle këshillën" testID="btn-mbyll-keshillen" onPress={p.onMbyll} pafund />
        </View>
      ) : (
        <View style={st.tekstetEVendit}>
          <Text style={st.titulli} maxFontSizeMultiplier={SHKALLA_MAKS}>{p.shkurter ? 'Prek «Gjithë fjalinë», pastaj zgjidh ku jeton.' : 'Kur fjalia është e zgjedhur e gjitha, prek ku jeton.'}</Text>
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
  vogel: {
    position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.s, maxWidth: PERMBAJTJA_MAKS, backgroundColor: NGJYRA.nate, borderRadius: RREZE.l,
    borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingVertical: HAPESIRA.s, paddingLeft: HAPESIRA.l, paddingRight: HAPESIRA.s, gap: HAPESIRA.xs,
  },
  vogelRreshti: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', columnGap: HAPESIRA.m, rowGap: HAPESIRA.xs, minHeight: PREKJA_MIN },
  vogelTekst: { flexGrow: 1, flexShrink: 1, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  vogelButon: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  vogelButonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '500' },
  vogelGabim: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s, fontWeight: '600', paddingBottom: HAPESIRA.xs },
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
