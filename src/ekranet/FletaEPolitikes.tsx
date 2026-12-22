// The privacy policy inside the app (both stores ask for it here too). The text is the contract's (src/kontrata/privatesia.ts).
import type { JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Butoni, Fleta, Shpjegim, faqja } from '../kontrata/pamja';
import { BOTUESI, POLITIKA, pjesaEKontaktit } from '../kontrata/privatesia';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';

export function FletaEPolitikes(p: { onMbyll: () => void }): JSX.Element {
  const kontakti = pjesaEKontaktit(BOTUESI);
  const pjeset = kontakti ? [...POLITIKA.pjeset, kontakti] : POLITIKA.pjeset;
  return (
    <Fleta onMbyll={p.onMbyll} titulli={POLITIKA.titulli} fundi={<Butoni tekst="Mbyll" onPress={p.onMbyll} />}>
      <Shpjegim>{POLITIKA.dataELexueshme}</Shpjegim>
      <Text style={faqja.teksti}>{POLITIKA.hyrja}</Text>
      {pjeset.map((x) => (
        <View key={x.titulli} style={s.pjesa}>
          <Text style={s.titulli} accessibilityRole="header">{x.titulli}</Text>
          {x.tekstet.map((t) => <Text key={t} style={faqja.teksti}>{t}</Text>)}
          {x.pikat?.map((t) => (
            <View key={t} style={s.pika}>
              <View style={s.shenja} />
              <Text style={[faqja.teksti, s.pikaTekst]}>{t}</Text>
            </View>
          ))}
          {x.pas !== undefined && <Text style={faqja.teksti}>{x.pas}</Text>}
        </View>
      ))}
    </Fleta>
  );
}

const s = StyleSheet.create({
  pjesa: { gap: HAPESIRA.s, paddingTop: HAPESIRA.m },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  pika: { flexDirection: 'row', gap: HAPESIRA.m },
  shenja: { width: 5, height: 5, borderRadius: 3, marginTop: 10, backgroundColor: NGJYRA.vijeZbehte },
  pikaTekst: { flex: 1 },
});
