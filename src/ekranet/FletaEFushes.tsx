import { useEffect, type JSX } from 'react';
import { BackHandler, Platform, StyleSheet, Text, View } from 'react-native';
import { FUSHAT, type KodiFushes } from '../kontrata/plani';
import { Butoni, Cipa, Fleta, Njoftimi, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';

/** A sheet to pick a field and one of its three subdivisions. Used by "Zhvendose" (EkraniFusha) and "Vendose në një fushë" (Biblioteka).
 *  The caller does the saving: `onZgjidh` fires on a tap on a subdivision; `zene` stops the choices while that runs and `gabimi` shows a
 *  failure; both stay below the choices, always in sight, because the choices are longer than a phone. `aktuale` is the place the book has now (marked selected). It draws its own backdrop and handles Android back. */
export function FletaEFushes(p: {
  titulli: string;
  aktuale?: { fusha: KodiFushes; nendarja: string } | null;
  zene?: boolean;
  gabimi?: string | null;
  onZgjidh: (fusha: KodiFushes, nendarja: string) => void;
  onMbyll: () => void;
}): JSX.Element {
  const { zene = false, onMbyll } = p;
  const mbyll = (): void => { if (!zene) onMbyll(); };

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { if (!zene) onMbyll(); return true; });
    return () => ab.remove();
  }, [zene, onMbyll]);

  return (
    <Fleta
      onMbyll={mbyll}
      titulli={p.titulli}
      rreshtaMaks={5}
      fundi={(
        <>
          {zene && <Njoftimi tekst="Po ruhet…" lloji="qete" />}
          {p.gabimi ? <Njoftimi tekst={p.gabimi} /> : null}
          <Butoni tekst="Anulo" onPress={mbyll} caktivizuar={zene} />
        </>
      )}
    >
      <Shpjegim>Zgjidh fushën dhe nënndarjen.</Shpjegim>
      <View style={s.fushat}>
        {FUSHAT.map((f) => (
          <View key={f.kodi} style={s.fusha}>
            <Text style={s.fushaEmri} accessibilityRole="header">{f.emri}</Text>
            <View style={faqja.cipat} accessibilityRole="radiogroup">
              {f.nendarjet.map((n) => (
                <Cipa key={n.kodi} tekst={n.emri} etiketa={`${f.emri}, ${n.emri}`} zgjedhur={p.aktuale?.fusha === f.kodi && p.aktuale.nendarja === n.kodi} caktivizuar={zene} onPress={() => p.onZgjidh(f.kodi, n.kodi)} />
              ))}
            </View>
          </View>
        ))}
      </View>
    </Fleta>
  );
}

const s = StyleSheet.create({
  fushat: { gap: HAPESIRA.l + 2, paddingBottom: HAPESIRA.xs },
  fusha: { gap: HAPESIRA.s },
  fushaEmri: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.m, lineHeight: 23 },
});
