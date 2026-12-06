import type { JSX } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QELLIMET_DITORE } from '../kontrata/depo';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';

/** The daily goal chips (QELLIMET_DITORE). `qellimi` null while it is still being read: nothing is selected and nothing can be tapped. */
export function ChipetEQellimit(p: { qellimi: number | null; zene: boolean; onZgjidh: (minuta: number) => void }): JSX.Element {
  return (
    <View style={s.rresht} accessibilityRole="radiogroup" accessibilityLabel="Qëllimi ditor">
      {QELLIMET_DITORE.map((m) => {
        const zgjedhur = p.qellimi === m;
        return (
          <Pressable
            key={m}
            onPress={() => p.onZgjidh(m)}
            disabled={p.zene || p.qellimi === null}
            accessibilityRole="radio"
            accessibilityLabel={`${m} minuta në ditë`}
            accessibilityState={{ selected: zgjedhur, disabled: p.zene || p.qellimi === null }}
            style={({ pressed }) => [s.chip, zgjedhur && s.chipZgjedhur, pressed && SHTYPUR]}
          >
            <Text maxFontSizeMultiplier={SHKALLA_MAKS} style={[s.tekst, zgjedhur && s.tekstZgjedhur]}>{m} min</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  rresht: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  chip: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN + 8, paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, alignItems: 'center', justifyContent: 'center', backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  chipZgjedhur: { backgroundColor: NGJYRA.vije, borderColor: NGJYRA.vije },
  tekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  tekstZgjedhur: { color: NGJYRA.nate, fontWeight: '600' },
});
