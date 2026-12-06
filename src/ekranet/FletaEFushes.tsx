import { useEffect, type JSX } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FUSHAT, type KodiFushes } from '../kontrata/plani';
import { FletaView } from './FletaHyrese';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';

/** A sheet to pick a field and one of its three subdivisions. Used by "Zhvendose" (EkraniFusha) and "Vendose në një fushë" (Biblioteka).
 *  The caller does the saving: `onZgjidh` fires on a tap on a subdivision; `zene` greys the choices while that runs and `gabimi` shows a
 *  failure under them. `aktuale` is the place the book has now (marked selected). It draws its own backdrop and handles Android back. */
export function FletaEFushes(p: {
  titulli: string;
  aktuale?: { fusha: KodiFushes; nendarja: string } | null;
  zene?: boolean;
  gabimi?: string | null;
  onZgjidh: (fusha: KodiFushes, nendarja: string) => void;
  onMbyll: () => void;
}): JSX.Element {
  const { zene = false, onMbyll } = p;

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { if (!zene) onMbyll(); return true; });
    return () => ab.remove();
  }, [zene, onMbyll]);

  return (
    <View style={s.mbulesa}>
      <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={() => { if (!zene) onMbyll(); }} accessibilityRole="button" accessibilityLabel="Mbyll" />
      <FletaView style={s.flete} accessibilityViewIsModal>
        <Text style={s.titulli} numberOfLines={2}>{p.titulli}</Text>
        <Text style={s.udhezim} accessibilityRole="header">Zgjidh fushën dhe nënndarjen</Text>
        <ScrollView contentContainerStyle={s.permbajtja} keyboardShouldPersistTaps="handled">
          {FUSHAT.map((f) => (
            <View key={f.kodi} style={s.fusha}>
              <Text style={s.fushaEmri}>{f.emri}</Text>
              <View style={s.cipat}>
                {f.nendarjet.map((n) => {
                  const zgjedhur = p.aktuale?.fusha === f.kodi && p.aktuale.nendarja === n.kodi;
                  return (
                    <Pressable
                      key={n.kodi}
                      onPress={() => p.onZgjidh(f.kodi, n.kodi)}
                      disabled={zene}
                      accessibilityRole="button"
                      accessibilityLabel={`${f.emri}, ${n.emri}`}
                      accessibilityState={{ selected: zgjedhur, disabled: zene }}
                      style={({ pressed }) => [s.cipa, zgjedhur && s.cipaZgjedhur, zene && s.ceket, pressed && SHTYPUR]}
                    >
                      <Text style={[s.cipaTekst, zgjedhur && s.cipaTekstZgjedhur]}>{n.emri}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
        {zene && <Text style={s.udhezim} accessibilityLiveRegion="polite">Po ruhet…</Text>}
        {p.gabimi ? <Text style={s.gabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{p.gabimi}</Text> : null}
        <Pressable onPress={() => { if (!zene) onMbyll(); }} disabled={zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.anulo, pressed && SHTYPUR]}>
          <Text style={s.anuloTekst}>Anulo</Text>
        </Pressable>
      </FletaView>
    </View>
  );
}

const s = StyleSheet.create({
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { maxHeight: '88%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, paddingTop: HAPESIRA.xl, paddingHorizontal: HAPESIRA.xl, paddingBottom: HAPESIRA.m, gap: HAPESIRA.s },
  titulli: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.m },
  udhezim: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  permbajtja: { gap: HAPESIRA.l, paddingVertical: HAPESIRA.s },
  fusha: { gap: HAPESIRA.s },
  fushaEmri: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.l },
  cipat: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  cipa: { minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nate, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  cipaZgjedhur: { backgroundColor: NGJYRA.vije },
  cipaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  cipaTekstZgjedhur: { color: NGJYRA.nate, fontWeight: '600' },
  ceket: { opacity: 0.5 },
  gabim: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  anulo: { minHeight: PREKJA_MIN, alignItems: 'center', justifyContent: 'center' },
  anuloTekst: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m },
});
