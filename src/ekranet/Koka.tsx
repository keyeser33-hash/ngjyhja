import type { JSX, ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ButonIkone } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, SHKRONJA } from '../kontrata/tema';

/** Header shared by every place: the way back, the place's name, and at most one thing to do on the right. */
export function Koka(p: { titulli: string; onMbrapa: () => void; /** Where back goes; the figure unless said otherwise. */ mbrapaTe?: string; djathtas?: ReactNode }): JSX.Element {
  return (
    <View style={s.rresht}>
      <ButonIkone ikona="mbrapa" etiketa={`Kthehu te ${p.mbrapaTe ?? 'figura'}`} onPress={p.onMbrapa} />
      <Text accessibilityRole="header" style={s.titulli}>{p.titulli}</Text>
      {p.djathtas}
    </View>
  );
}

const s = StyleSheet.create({
  rresht: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s },
  titulli: { flex: 1, color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32 },
});
