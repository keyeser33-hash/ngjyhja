// A locked PDF: its password is asked while the book is opening, in the reading area. It goes to the page and nowhere else: it is not stored and
// not written in any log, so it is asked at every opening.
import { useEffect, useRef, useState, type JSX } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { HAPESIRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { useThene } from '../kontrata/zeri';
import type { NgjyratTemes } from './logjika';
import { FJALEKALIMI } from './pdf';

/** `zene`: the last answer is being tried. The field stands at the top of the area, where the keyboard does not reach it. */
export function PyetjaEFjalekalimit(p: { gabuar: boolean; zene: boolean; ngjyrat: NgjyratTemes; onHap: (v: string) => void; onKthehu: () => void }): JSX.Element {
  const [vlera, setVlera] = useState('');
  const fusha = useRef<TextInputInstance>(null);
  const n = p.ngjyrat, gabuar = p.gabuar && !p.zene, gati = vlera !== '' && !p.zene;
  useThene(gabuar ? FJALEKALIMI.gabuar : FJALEKALIMI.titulli);
  useEffect(() => { if (gabuar) { setVlera(''); fusha.current?.focus(); } }, [gabuar]);
  const hap = () => { if (gati) p.onHap(vlera); };
  return (
    <ScrollView style={[StyleSheet.absoluteFill, { backgroundColor: n.fonu }]} contentContainerStyle={s.brenda} bounces={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets testID="gjendje-fjalekalim">
      <View style={s.kutia}>
        <Text style={[s.titulli, { color: n.teksti }]} accessibilityRole="header">{FJALEKALIMI.titulli}</Text>
        <TextInput ref={fusha} value={vlera} onChangeText={setVlera} onSubmitEditing={hap} secureTextEntry autoFocus autoCapitalize="none" autoCorrect={false} autoComplete="off" textContentType="none" importantForAutofill="no"
          returnKeyType="go" submitBehavior="submit" maxLength={200} accessibilityLabel="Fjalëkalimi i këtij PDF" placeholder="Fjalëkalimi" placeholderTextColor={n.zbehte}
          style={[s.fusha, { color: n.teksti, borderColor: gabuar ? n.teksti : n.vija }]} testID="fusha-fjalekalimit" />
        {gabuar && <Text style={[s.gabimi, { color: n.teksti }]} testID="gabim-fjalekalimi">{FJALEKALIMI.gabuar}</Text>}
        <View style={s.butonat}>
          <Pressable accessibilityRole="button" accessibilityLabel="Hape" accessibilityState={{ disabled: !gati, busy: p.zene }} disabled={!gati} testID="btn-hape" onPress={hap}
            style={({ pressed }) => [s.butoni, { backgroundColor: n.teksti, borderColor: n.teksti }, !gati && s.joAktiv, pressed && SHTYPUR]}>
            <Text style={[s.tekstiButonit, { color: n.fonu }]} maxFontSizeMultiplier={SHKALLA_MAKS}>{p.zene ? 'Po hapet…' : 'Hape'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Kthehu" testID="btn-kthehu" onPress={p.onKthehu} style={({ pressed }) => [s.butoni, { borderColor: n.vija }, pressed && SHTYPUR]}>
            <Text style={[s.tekstiButonit, { color: n.teksti }]} maxFontSizeMultiplier={SHKALLA_MAKS}>Kthehu</Text>
          </Pressable>
        </View>
        {/* last: with large letters and the keyboard open, the field and its answer come first */}
        <Text style={[s.teksti, { color: n.zbehte }]}>{FJALEKALIMI.teksti}</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  brenda: { padding: HAPESIRA.xl, alignItems: 'center' },
  kutia: { width: '100%', maxWidth: PERMBAJTJA_MAKS, gap: HAPESIRA.m },
  titulli: { fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 25 },
  teksti: { fontSize: SHKRONJA.madhesi.m, lineHeight: 23 },
  fusha: { minHeight: PREKJA_MIN + 4, borderWidth: 1, borderRadius: RREZE.m, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s, fontSize: SHKRONJA.madhesi.m },
  gabimi: { fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  butonat: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  butoni: { minHeight: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tekstiButonit: { fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  joAktiv: { opacity: 0.45 },
});
