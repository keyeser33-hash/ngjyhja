import type { JSX, ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Butoni, Njoftimi, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';
import { useRojaENderrimit } from './rojaENderrimit';

/** The least room for a book's name at the normal text size; with less, what is beside it goes below. */
const EMRI_MIN = 110;

export type VeprimiIRreshtit = { tekst: string; etiketa: string; onPress: () => void; caktivizuar?: boolean };

/** A book in a list (free books, a field of the plan): its name, what is known about it, and the one thing to do with it on the right
 *  (below it when the two do not fit side by side, so the name is never crushed).
 *  `poShkarkohet` says under the name that it is coming, with a turning mark, and puts "Ndalo" in the button's place; a failure is told under
 *  the row, with its own ways forward (`poshte`). A double touch does not stop what it started: the new button waits a moment (rule 209). */
export function RreshtiILibrit(p: {
  titulli: string; /** Lines under the name; empty ones are left out. */ rreshta: readonly (string | null | undefined)[];
  veprimi?: VeprimiIRreshtit | null; poShkarkohet?: { tekst: string; etiketa: string; /** The word of the button that stops it. */ ndalo: string; onNdalo: () => void } | null; gabimi?: string | null; pas?: ReactNode; poshte?: ReactNode;
}): JSX.Element {
  const { fontScale } = useWindowDimensions();
  const meRoje = useRojaENderrimit(p.poShkarkohet ? p.poShkarkohet.ndalo : p.veprimi?.tekst ?? null);
  return (
    <View style={s.rreshti}>
      <View style={s.kreu}>
        <View style={[s.teksti, { flexBasis: Math.round(EMRI_MIN * Math.max(1, fontScale)) }]}>
          <Text style={s.titulli}>{p.titulli}</Text>
          {p.rreshta.map((r, j) => (r ? <Text key={j} style={faqja.vogel}>{r}</Text> : null))}
          {p.poShkarkohet && (
            <View style={s.duke} accessible accessibilityLabel={p.poShkarkohet.etiketa} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
              <ActivityIndicator size="small" color={NGJYRA.vije} />
              <Text style={[faqja.vogel, s.dukeTekst]}>{p.poShkarkohet.tekst}</Text>
            </View>
          )}
        </View>
        <View style={s.ana}>
          {p.poShkarkohet
            ? <Butoni tekst={p.poShkarkohet.ndalo} etiketa={`Ndalo shkarkimin e «${p.titulli}»`} onPress={meRoje(p.poShkarkohet.onNdalo)} />
            : p.veprimi && <Butoni tekst={p.veprimi.tekst} etiketa={p.veprimi.etiketa} onPress={meRoje(p.veprimi.onPress)} caktivizuar={p.veprimi.caktivizuar} />}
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
  duke: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingTop: 2 },
  dukeTekst: { flexShrink: 1 },
});
