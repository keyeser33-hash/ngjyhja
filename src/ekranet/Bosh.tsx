// Phase 9 (rule 55): the one empty place. The figure of the logo, a warm serif title, a soft line and at most one way forward. Never blame.
import type { JSX } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';

export type VeprimiIBoshit = { etiketa: string; onPress: () => void };

/** Scrolls when the text is large, so nothing is cut at any font scale. */
export function Bosh(p: { titulli: string; teksti: string; veprimi?: VeprimiIBoshit }): JSX.Element {
  return (
    <ScrollView style={s.rrjedha} contentContainerStyle={s.permbajtja}>
      <Image
        source={require('../../assets/bosh/figura.png')}
        style={s.figura}
        resizeMode="contain"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      <Text style={s.titulli} accessibilityRole="header">{p.titulli}</Text>
      <Text style={s.teksti}>{p.teksti}</Text>
      {p.veprimi && (
        <Pressable
          onPress={p.veprimi.onPress}
          accessibilityRole="button"
          accessibilityLabel={p.veprimi.etiketa}
          style={({ pressed }) => [s.buton, pressed && SHTYPUR]}
        >
          <Text style={s.butonTekst}>{p.veprimi.etiketa}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  rrjedha: { flex: 1 },
  permbajtja: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: HAPESIRA.xl, gap: HAPESIRA.m },
  figura: { width: 120, height: 120 },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, textAlign: 'center' },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, textAlign: 'center', maxWidth: 420 },
  buton: { minHeight: PREKJA_MIN, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s, alignItems: 'center', justifyContent: 'center', marginTop: HAPESIRA.s },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, textAlign: 'center' },
});
