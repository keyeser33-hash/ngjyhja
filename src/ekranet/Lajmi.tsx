import type { JSX } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Id } from '../kontrata/modeli';
import { Butoni, Njoftimi, faqja } from '../kontrata/pamja';
import { HAPESIRA } from '../kontrata/tema';
import type { LajmiNeEkran } from './logjikaEPlanit';

/** The least room for the sentence beside the button, at the normal text size; with less, the button goes below. */
const TEKSTI_MIN = 160;

/** What just happened and would not be seen otherwise, under the place's header (rules 84 and 90). A new book can be opened from here (rule 141).
 *  A failure says itself aloud; what went well is said by the screen that shows it. */
export function Lajmi(p: { lajmi: LajmiNeEkran | null; onLexo: (id: Id) => void }): JSX.Element | null {
  const { lajmi } = p;
  const { fontScale } = useWindowDimensions();
  if (lajmi === null) return null;
  const { liber } = lajmi;
  return (
    <View style={[faqja.nenKoke, s.lajmi]}>
      <View style={[s.teksti, { flexBasis: Math.round(TEKSTI_MIN * Math.max(1, fontScale)) }]}><Njoftimi tekst={lajmi.teksti} lloji={lajmi.gabim ? 'gabim' : 'qete'} /></View>
      {liber !== undefined && <Butoni tekst="Lexo" etiketa={`Lexo «${liber.titulli}»`} onPress={() => p.onLexo(liber.id)} />}
    </View>
  );
}

const s = StyleSheet.create({
  lajmi: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.m },
  teksti: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
});
