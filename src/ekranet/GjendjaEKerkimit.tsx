import type { JSX } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Butoni, Gabimi, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';
import { EMRAT_E_BURIMEVE, burimiTjeter, tekstiDukeKerkuar, tekstiISaUGjeten, tekstiPaRezultate, tekstiVetemTanet, type KerkimiIRaftit, type Kerkuar } from './logjikaERaftit';

/** The least room for the sentence beside the button, at the normal text size; with less, the button goes below. */
const TEKSTI_MIN = 190;

/** What the source is doing with the reader's search: it is asked (up to 15 s, so it says so, rule 63), it failed, it has nothing, or what it found
 *  stands below our own hits. It stands above them, in sight (rule 90); one line while there are some, the page's own message when there are none. */
export function GjendjaEKerkimit(p: {
  kerkuar: Kerkuar; kerkimi: KerkimiIRaftit; /** Books of our own shelf that stand in the list. */ tanet: number; /** What the source adds to them. */ teGjetur: number;
  /** First in what scrolls, instead of standing under the header (`useLajmiRreshqet`). */ brenda: boolean;
  onProvo: () => void; onTjetri: () => void;
}): JSX.Element | null {
  const { kerkuar, kerkimi, tanet, teGjetur } = p;
  const { fontScale } = useWindowDimensions();
  const vetem = tanet === 0;
  if (kerkimi.lloji === 'kuruar' || (kerkimi.lloji === 'rezultate' && teGjetur > 0 && vetem)) return null;
  const teksti = [vetem ? s.tekstVetem : faqja.vogel, s.teksti];
  const pjesa = [p.brenda ? s.brenda : faqja.nenKoke, vetem && s.lart];
  if (kerkimi.lloji === 'gabim') return <View style={pjesa}><Gabimi tekst={kerkimi.mesazhi} onProvo={p.onProvo} /></View>;
  if (kerkimi.lloji === 'ngarkim') {
    const po = tekstiDukeKerkuar(kerkuar);
    return (
      <View style={[pjesa, vetem ? s.vetem : s.rreshti]} accessible accessibilityLabel={po} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
        <ActivityIndicator size={vetem ? undefined : 'small'} color={NGJYRA.vije} />
        <Text style={teksti}>{po}</Text>
      </View>
    );
  }
  if (teGjetur > 0) return <View style={[pjesa, s.rreshti]}><Text style={teksti}>{tekstiISaUGjeten(teGjetur, kerkuar)}</Text></View>;
  return (
    <View style={[pjesa, vetem ? s.vetem : s.rreshti]}>
      <Text style={[teksti, !vetem && { flexGrow: 1, flexBasis: Math.round(TEKSTI_MIN * Math.max(1, fontScale)) }]}>{kerkimi.lloji === 'bosh' ? tekstiPaRezultate(kerkuar) : tekstiVetemTanet(kerkuar)}</Text>
      <Butoni tekst={`Kërko te ${EMRAT_E_BURIMEVE[burimiTjeter(kerkuar.burimi)]}`} onPress={p.onTjetri} />
    </View>
  );
}

const s = StyleSheet.create({
  brenda: { paddingTop: HAPESIRA.m },
  /** Asking and having found are one line each, of one height, so the hits below do not jump when the answer comes. */
  rreshti: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.m },
  vetem: { alignItems: 'center', gap: HAPESIRA.m },
  lart: { paddingTop: HAPESIRA.xl },
  teksti: { flexShrink: 1 },
  tekstVetem: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, textAlign: 'center' },
});
