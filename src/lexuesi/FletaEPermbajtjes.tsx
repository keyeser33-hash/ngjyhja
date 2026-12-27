// "Përmbajtja": the chapters as the book lists them, the one on the screen marked, and a page or a percent to go to (rule 117). It opens at
// the chapter being read.
import { useRef, useState, type JSX } from 'react';
import { Animated, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useHyrja } from '../kontrata/levizja';
import { ButonIkone, Butoni, Pritja, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { useTheksi } from '../kontrata/zeri';
import type { LlojiSkedarit, MesazhPerFaqen } from './logjika';
import { kufijteEFaqeve, numriIFaqes, vetemShifra, type Etiketat } from './pdf';
import { PA_KAPITUJ, mesazhiPerNumrin, type RreshtiIPermbajtjes } from './permbajtja';

/** Below this width at the normal text size the field's long hint would be cut, and what is cut are the limits. */
const GJERESIA_PER_FJALET = 350;
/** The rows are measured before Android has put them on the screen, and a list that is still short cannot scroll. */
const VONESA_E_RRJEDHES_MS = 100;
type Shko = Extract<MesazhPerFaqen, { t: 'shko' }>;

export function FletaEPermbajtjes(p: {
  /** Null while the page gathers them. */ rreshtat: RreshtiIPermbajtjes[] | null; lloji: LlojiSkedarit; faqeGjithsej: number | null; vendi: string; /** The numbers printed in the book (PDF). */ etiketat?: Etiketat;
  /** The top safe area, for the keyboard (lesson 48). */ siper: number; onKapitulli: (nr: number) => void; onNumri: (m: Shko) => void; onMbyll: () => void;
}): JSX.Element {
  const hyrja = useHyrja('poshte');
  const titulliRef = useTheksi();
  const rrjedha = useRef<ScrollViewInstance>(null);
  const [numri, setNumri] = useState('');
  const m = mesazhiPerNumrin(numri, p.lloji, p.faqeGjithsej, p.etiketat);
  const shko = () => { if (m) p.onNumri(m); };
  const emriIFushes = p.lloji === 'epub' ? 'Përqindja, 0 deri 100' : p.faqeGjithsej !== null ? `Faqja, ${kufijteEFaqeve(p.etiketat ?? null, p.faqeGjithsej)}` : 'Faqja';
  const shifra = p.lloji === 'epub' || vetemShifra(p.etiketat ?? null); // a book that also counts with letters needs the whole keyboard
  const { fontScale, width } = useWindowDimensions();
  const madh = fontScale > SHKALLA_MAKS; // very large text: the field takes a row of its own
  const ngushte = width / Math.max(1, fontScale) < GJERESIA_PER_FJALET; // and there, as on a narrow phone, its hint is only the numbers
  const kufijte = p.lloji === 'epub' ? '0 deri 100%' : p.faqeGjithsej !== null ? kufijteEFaqeve(p.etiketat ?? null, p.faqeGjithsej) : emriIFushes;
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={p.siper} style={s.mbulesa} testID="fleta-permbajtjes" accessibilityViewIsModal onAccessibilityEscape={p.onMbyll}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mbyll përmbajtjen" accessible={false} importantForAccessibility="no" style={s.perde} onPress={p.onMbyll} />
      <Animated.View style={[s.fleta, hyrja]}>
        <View style={s.kreu}>
          <Text ref={titulliRef} style={s.titulli} accessibilityRole="header">Përmbajtja</Text>
          <ButonIkone ikona="mbyll" etiketa="Mbyll përmbajtjen" testID="btn-mbyll-permbajtjen" onPress={p.onMbyll} pafund />
        </View>
        <View style={s.numri}>
          <TextInput value={numri} onChangeText={setNumri} keyboardType={shifra ? 'number-pad' : 'default'} inputMode={shifra ? 'numeric' : 'text'} autoCapitalize="none" autoCorrect={false} returnKeyType="go" maxLength={shifra ? 7 : 12} onSubmitEditing={shko}
            accessibilityLabel={emriIFushes} placeholder={ngushte ? kufijte : emriIFushes} placeholderTextColor={NGJYRA.vijeZbehte} style={[faqja.fusheTeksti, s.fusha, madh && s.fushaEGjere]} testID="fusha-numri" />
          <Butoni tekst="Shko" etiketa={p.lloji === 'epub' ? 'Shko te kjo përqindje' : 'Shko te kjo faqe'} onPress={shko} caktivizuar={m === null} testID="btn-shko-numri" />
        </View>
        <ScrollView ref={rrjedha} style={s.lista} contentContainerStyle={s.listaPerbrenda} keyboardShouldPersistTaps="handled">
          {p.rreshtat === null && <Pritja etiketa="Po mblidhen kapitujt…" sa={5} />}
          {p.rreshtat !== null && p.rreshtat.length === 0 && <Shpjegim>{PA_KAPITUJ}</Shpjegim>}
          {p.rreshtat?.map((k, i) => (
            <Pressable key={k.nr} accessibilityRole="button" accessibilityLabel={[k.titulli, k.faqja !== null ? `faqja ${numriIFaqes(p.etiketat ?? null, k.faqja)}` : '', k.tani ? 'je këtu' : ''].filter(Boolean).join('. ')}
              accessibilityState={{ selected: k.tani }} testID={`kapitulli-${k.nr}`} onPress={() => p.onKapitulli(k.nr)}
              onLayout={k.tani && i > 2 ? (e) => { const y = Math.max(0, e.nativeEvent.layout.y - 2 * PREKJA_MIN); setTimeout(() => rrjedha.current?.scrollTo({ y, animated: false }), VONESA_E_RRJEDHES_MS); } : undefined}
              style={({ pressed }) => [s.kapitulli, i > 0 && s.meVije, { paddingLeft: k.niveli * HAPESIRA.l }, pressed && SHTYPUR]}>
              {k.tani && <View style={s.pika} />}
              <Text style={[s.emri, k.niveli > 0 && s.emriBrenda, k.tani && s.emriTani]}>{k.titulli}</Text>
              {k.faqja !== null && <Text style={s.faqja}>{numriIFaqes(p.etiketat ?? null, k.faqja)}</Text>}
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  mbulesa: { ...StyleSheet.absoluteFill as object, justifyContent: 'flex-end' },
  perde: { ...StyleSheet.absoluteFill as object, backgroundColor: NGJYRA.xham },
  fleta: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', maxHeight: '88%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, borderTopWidth: 1, borderColor: NGJYRA.vijeHolle },
  kreu: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingLeft: HAPESIRA.xl, paddingRight: HAPESIRA.m, paddingTop: HAPESIRA.m },
  titulli: { flexShrink: 1, flexGrow: 1, color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 25 },
  numri: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.m },
  fusha: { flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0 },
  fushaEGjere: { flexBasis: '100%' },
  lista: { flexGrow: 0, flexShrink: 1, borderTopWidth: 1, borderTopColor: NGJYRA.ndarese },
  listaPerbrenda: { paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.l },
  kapitulli: { minHeight: PREKJA_MIN + 4, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingVertical: HAPESIRA.s },
  meVije: { borderTopWidth: 1, borderTopColor: NGJYRA.ndarese },
  pika: { width: 8, height: 8, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vije },
  emri: { flex: 1, minWidth: 0, color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.m, lineHeight: 23 },
  emriBrenda: { color: NGJYRA.vijeZbehte },
  emriTani: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull },
  faqja: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, fontVariant: ['tabular-nums'] },
});
