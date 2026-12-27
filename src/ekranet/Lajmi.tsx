import { useEffect, useRef, type JSX } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Id } from '../kontrata/modeli';
import { Butoni, Njoftimi, faqja } from '../kontrata/pamja';
import { HAPESIRA } from '../kontrata/tema';
import type { LajmiNeEkran } from './logjikaEPlanit';

/** The least room for the sentence beside the button, at the normal text size; with less, the button goes below. */
const TEKSTI_MIN = 160;
/** A window lower than this, counted in lines of the reader's own text size, has no room for a notice that stands still over a list. */
const LARTESIA_MIN = 760;

/** Whether what a page says about itself goes with what scrolls, on top of it, instead of standing under the header: on a small phone or with
 *  large text it would take the list's whole room. There the page goes to its top when something new is said (`useNgaKreu`), so it is seen without
 *  scrolling all the same (rule 90). */
export function useLajmiRreshqet(): boolean {
  const { height, fontScale } = useWindowDimensions();
  return height / Math.max(1, fontScale) < LARTESIA_MIN;
}
/** `shko` when `eRe` is something new, not when it goes away and not for what stood there from the start. */
export function useNgaKreu(eRe: object | null, shko: () => void): void {
  const para = useRef(eRe);
  const shkoRef = useRef(shko);
  shkoRef.current = shko;
  useEffect(() => {
    if (eRe !== null && eRe !== para.current) shkoRef.current();
    para.current = eRe;
  }, [eRe]);
}

/** What just happened and would not be seen otherwise, under the place's header (rules 84 and 90), or first in what scrolls (`brenda`). A new book
 *  can be opened from here (rule 141). A failure says itself aloud; what went well is said by the screen that shows it. */
export function Lajmi(p: { lajmi: LajmiNeEkran | null; onLexo: (id: Id) => void; brenda?: boolean }): JSX.Element | null {
  const { lajmi } = p;
  const { fontScale } = useWindowDimensions();
  if (lajmi === null) return null;
  const { liber } = lajmi;
  return (
    <View style={[!p.brenda && faqja.nenKoke, s.lajmi]}>
      <View style={[s.teksti, { flexBasis: Math.round(TEKSTI_MIN * Math.max(1, fontScale)) }]}><Njoftimi tekst={lajmi.teksti} lloji={lajmi.gabim ? 'gabim' : 'qete'} /></View>
      {liber !== undefined && <Butoni tekst="Lexo" etiketa={`Lexo «${liber.titulli}»`} onPress={() => p.onLexo(liber.id)} />}
    </View>
  );
}

const s = StyleSheet.create({
  lajmi: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.m },
  teksti: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
});
