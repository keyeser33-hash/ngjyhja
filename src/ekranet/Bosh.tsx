// Phase 9 (rule 55): the one empty place. The figure of the logo (or the place's own picture), a warm serif title, a soft line and the way forward. Never blame.
import type { JSX, ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Butoni } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, SHKRONJA } from '../kontrata/tema';

export type VeprimiIBoshit = { etiketa: string; onPress: () => void };

/** A place opens in half the screen: on a phone lower than this, a full picture would push the way forward out of sight. Most phones are 800 to
 *  860 high. */
const LARTESIA_E_PLOTE = 900;
/** From this text size, or on a phone lower than this, the words and the button need the room of the small picture too. */
const SHKALLA_PA_PAMJE = 1.15, LARTESIA_PA_PAMJE = 600;

/** Scrolls when the text is large, so nothing is cut at any font scale. `veprimi` is the one way forward; `tjetri` a quieter second one;
 *  `pamja` is the place's own picture instead of the figure (smaller when `ngushte`, and none on a very low phone or with larger text), and `pas` what
 *  stands under it all, still in the scroll: outside it, it would cover the buttons on a small phone. */
export function Bosh(p: { titulli: string; teksti: string; veprimi?: VeprimiIBoshit; tjetri?: VeprimiIBoshit; pamja?: (ngushte: boolean) => ReactNode; pas?: ReactNode }): JSX.Element {
  const { height, fontScale } = useWindowDimensions();
  const ngushte = height < LARTESIA_E_PLOTE * Math.max(1, fontScale);
  return (
    <ScrollView style={s.rrjedha} contentContainerStyle={[s.permbajtja, ngushte && s.permbajtjaNgushte]}>
      {height >= LARTESIA_PA_PAMJE && !(ngushte && fontScale >= SHKALLA_PA_PAMJE) && (p.pamja?.(ngushte) ?? (
        <Image
          source={require('../../assets/bosh/figura.png')}
          style={ngushte ? s.figuraNgushte : s.figura}
          resizeMode="contain"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      ))}
      <Text style={s.titulli} accessibilityRole="header">{p.titulli}</Text>
      <Text style={s.teksti}>{p.teksti}</Text>
      {p.veprimi && (
        <View style={s.butonat}>
          <Butoni tekst={p.veprimi.etiketa} lloji="kryesor" onPress={p.veprimi.onPress} />
          {p.tjetri && <Butoni tekst={p.tjetri.etiketa} onPress={p.tjetri.onPress} />}
        </View>
      )}
      {p.pas !== undefined && <View style={s.pas}><View style={s.pasKolona}>{p.pas}</View></View>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  rrjedha: { flex: 1 },
  permbajtja: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: HAPESIRA.xl, paddingBottom: HAPESIRA.xxl * 2, gap: HAPESIRA.m },
  permbajtjaNgushte: { paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.xl, gap: HAPESIRA.s },
  figura: { width: 128, height: 128 },
  figuraNgushte: { width: 72, height: 72 },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32, textAlign: 'center' },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, textAlign: 'center', maxWidth: 420 },
  pas: { alignSelf: 'stretch', marginTop: HAPESIRA.xl, marginHorizontal: HAPESIRA.l - HAPESIRA.xl },
  /** As wide as the pages with books on them, also on a tablet. */
  pasKolona: { width: '100%', maxWidth: PERMBAJTJA_MAKS - 2 * HAPESIRA.l, alignSelf: 'center' },
  butonat: { marginTop: HAPESIRA.m, gap: HAPESIRA.s + 2, alignSelf: 'center', minWidth: 220 },
});
