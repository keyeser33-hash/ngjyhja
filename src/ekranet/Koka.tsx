import type { JSX } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';

/** Header shared by every screen here: a visible back button and the place name. */
export function Koka(p: { titulli: string; onMbrapa: () => void; /** Where back goes; the figure unless said otherwise. */ mbrapaTe?: string }): JSX.Element {
  const ku = p.mbrapaTe ?? 'Figura';
  return (
    <View style={s.rresht}>
      <Pressable
        onPress={p.onMbrapa}
        accessibilityRole="button"
        accessibilityLabel={`Kthehu te ${p.mbrapaTe ?? 'figura'}`}
        hitSlop={4}
        style={({ pressed }) => [s.mbrapa, pressed && s.shtypur]}
      >
        <Text style={s.shigjeta}>‹</Text>
        <Text style={s.mbrapaTekst}>{ku}</Text>
      </Pressable>
      <Text accessibilityRole="header" style={s.titulli} numberOfLines={1}>{p.titulli}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  rresht: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: HAPESIRA.m, paddingVertical: HAPESIRA.s, gap: HAPESIRA.m },
  mbrapa: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.xs, paddingHorizontal: HAPESIRA.m, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart },
  shtypur: { opacity: 0.7 },
  shigjeta: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xl, lineHeight: SHKRONJA.madhesi.xl + 4 },
  mbrapaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  titulli: { flex: 1, color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.xl },
});
