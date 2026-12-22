import type { JSX, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ButonIkone, useFletaEVendit } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, SHKRONJA } from '../kontrata/tema';

/** Header shared by every place: the place's name, at most one thing to do, and the way back to the figure, always at the same corner. A
 *  place inside another (`mbrapaTe`) also has the arrow, one step back. */
export function Koka(p: { titulli: string; onMbrapa: () => void; /** The place this one was opened from; the figure unless said otherwise. */ mbrapaTe?: string; djathtas?: ReactNode; /** Work that must not be left halfway: the ways out wait. */ zene?: boolean }): JSX.Element {
  const fleta = useFletaEVendit();
  return (
    <View style={s.rresht}>
      {p.mbrapaTe !== undefined && <ButonIkone ikona="mbrapa" etiketa={`Kthehu te ${p.mbrapaTe}`} onPress={p.onMbrapa} caktivizuar={p.zene} />}
      <Text accessibilityRole="header" style={s.titulli}>{p.titulli}</Text>
      {p.djathtas}
      <ButonIkone ikona="mbyll" etiketa="Kthehu te figura" onPress={fleta?.mbyll ?? p.onMbrapa} caktivizuar={p.zene} />
    </View>
  );
}

const s = StyleSheet.create({
  rresht: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.s },
  titulli: { flex: 1, color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32 },
});
