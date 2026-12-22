// Phase 9 (rule 55): the one empty place. The figure of the logo (or the place's own picture), a warm serif title, a soft line and the way forward. Never blame.
import type { JSX, ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Butoni } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';

export type VeprimiIBoshit = { etiketa: string; onPress: () => void };

/** Scrolls when the text is large, so nothing is cut at any font scale. `veprimi` is the one way forward; `tjetri` a quieter second one;
 *  `pamja` is the place's own picture instead of the figure. */
export function Bosh(p: { titulli: string; teksti: string; veprimi?: VeprimiIBoshit; tjetri?: VeprimiIBoshit; pamja?: ReactNode }): JSX.Element {
  return (
    <ScrollView style={s.rrjedha} contentContainerStyle={s.permbajtja}>
      {p.pamja ?? (
        <Image
          source={require('../../assets/bosh/figura.png')}
          style={s.figura}
          resizeMode="contain"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
      <Text style={s.titulli} accessibilityRole="header">{p.titulli}</Text>
      <Text style={s.teksti}>{p.teksti}</Text>
      {p.veprimi && (
        <View style={s.butonat}>
          <Butoni tekst={p.veprimi.etiketa} lloji="kryesor" onPress={p.veprimi.onPress} />
          {p.tjetri && <Butoni tekst={p.tjetri.etiketa} onPress={p.tjetri.onPress} />}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  rrjedha: { flex: 1 },
  permbajtja: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: HAPESIRA.xl, paddingBottom: HAPESIRA.xxl * 2, gap: HAPESIRA.m },
  figura: { width: 128, height: 128 },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32, textAlign: 'center' },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, textAlign: 'center', maxWidth: 420 },
  butonat: { marginTop: HAPESIRA.m, gap: HAPESIRA.s + 2, alignSelf: 'center', minWidth: 220 },
});
