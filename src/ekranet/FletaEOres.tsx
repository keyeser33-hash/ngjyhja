import type { JSX } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { oraSiTekst, type OraEKujteses } from '../kontrata/aplikacioni';
import { Butoni, Cipa, Fleta, Shpjegim } from '../kontrata/pamja';
import { HAPESIRA, PERMBAJTJA_MAKS, SHKALLA_MAKS } from '../kontrata/tema';
import { oretPerZgjedhje } from './logjikaECilesimeve';

/** Room one chip of an hour takes: the text "20:00", which grows with the phone's text, and the chip's sides, which do not. */
const GJERESIA_E_TEKSTIT = 38;
const ANET_E_CIPES = 34;

/** The 24 hours of the reminder: a morning hour is two touches away, not forty. A touch stores the time it shows and closes. */
export function FletaEOres(p: { ora: OraEKujteses; onZgjidh: (ora: OraEKujteses) => void; onMbyll: () => void }): JSX.Element {
  const { width, fontScale } = useWindowDimensions();
  const gjeresia = Math.min(width, PERMBAJTJA_MAKS) - 2 * HAPESIRA.xl;
  const nevojitet = GJERESIA_E_TEKSTIT * Math.min(Math.max(1, fontScale), SHKALLA_MAKS) + ANET_E_CIPES;
  // Numbers that divide 24, so every row is whole and the hours stand under each other.
  const kolona = [6, 4, 3].find((k) => (gjeresia - (k - 1) * HAPESIRA.s) / k >= nevojitet) ?? 2;
  const tani = oraSiTekst(p.ora);
  const oret = oretPerZgjedhje(p.ora);
  return (
    <Fleta onMbyll={p.onMbyll} titulli="Në ç’orë të të kujtoj?" fundi={<Butoni tekst="Anulo" onPress={p.onMbyll} />}>
      {/* On a small phone the row of the chosen hour starts out of sight. */}
      <Shpjegim>{`Ora e zgjedhur: ${tani}`}</Shpjegim>
      <View accessibilityRole="radiogroup" accessibilityLabel="Ora e kujtesës" style={s.oret}>
        {Array.from({ length: 24 / kolona }, (_, i) => (
          <View key={i} style={s.rreshti}>
            {oret.slice(i * kolona, (i + 1) * kolona).map((o) => {
              const t = oraSiTekst(o);
              return <View key={t} style={s.ora}><Cipa tekst={t} zgjedhur={t === tani} onPress={() => p.onZgjidh(o)} /></View>;
            })}
          </View>
        ))}
      </View>
    </Fleta>
  );
}

const s = StyleSheet.create({
  oret: { gap: HAPESIRA.s },
  rreshti: { flexDirection: 'row', gap: HAPESIRA.s },
  ora: { flex: 1 },
});
