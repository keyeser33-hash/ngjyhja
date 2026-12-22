import type { JSX, ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Butoni, Njoftimi, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PREKJA_MIN, SHKRONJA } from '../kontrata/tema';

/** The least room for a book's name at the normal text size; with less, what is beside it goes below. */
const EMRI_MIN = 110;

export type VeprimiIRreshtit = { tekst: string; etiketa: string; onPress: () => void; caktivizuar?: boolean };

/** A book in a list (free books, a field of the plan): its name, what is known about it, and the one thing to do with it on the right
 *  (below it when the two do not fit side by side, so the name is never crushed).
 *  `poShkarkohet` puts a still-running mark in the button's place and says so under the name; a failure is told under the row, with its
 *  own ways forward (`poshte`). */
export function RreshtiILibrit(p: {
  titulli: string; /** Lines under the name; empty ones are left out. */ rreshta: readonly (string | null | undefined)[];
  veprimi?: VeprimiIRreshtit | null; poShkarkohet?: { tekst: string; etiketa: string } | null; gabimi?: string | null; pas?: ReactNode; poshte?: ReactNode;
}): JSX.Element {
  const { fontScale } = useWindowDimensions();
  return (
    <View style={s.rreshti}>
      <View style={s.kreu}>
        <View style={[s.teksti, { flexBasis: Math.round(EMRI_MIN * Math.max(1, fontScale)) }]}>
          <Text style={s.titulli}>{p.titulli}</Text>
          {p.rreshta.map((r, j) => (r ? <Text key={j} style={faqja.vogel}>{r}</Text> : null))}
          {p.poShkarkohet && <Text style={faqja.vogel} accessibilityLiveRegion="polite">{p.poShkarkohet.tekst}</Text>}
        </View>
        <View style={s.ana}>
          {p.poShkarkohet
            ? <View style={s.pune} accessible accessibilityLabel={p.poShkarkohet.etiketa} accessibilityState={{ busy: true }}><ActivityIndicator color={NGJYRA.vije} /></View>
            : p.veprimi && <Butoni tekst={p.veprimi.tekst} etiketa={p.veprimi.etiketa} onPress={p.veprimi.onPress} caktivizuar={p.veprimi.caktivizuar} />}
          {p.pas}
        </View>
      </View>
      {/* Said when the download fails, by the page; not again each time the row comes back into sight. */}
      {!!p.gabimi && <Njoftimi tekst={p.gabimi} paZe />}
      {p.poshte}
    </View>
  );
}

const s = StyleSheet.create({
  rreshti: { gap: HAPESIRA.s, paddingVertical: HAPESIRA.m + 2 },
  kreu: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.m },
  teksti: { flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 2 },
  ana: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.xs },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.m, lineHeight: 23 },
  pune: { minWidth: PREKJA_MIN, minHeight: PREKJA_MIN, alignItems: 'center', justifyContent: 'center' },
});
