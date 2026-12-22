import type { JSX, ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { shkallaPerFjalen } from '../kontrata/ndihmese';
import { ButonIkone, useFletaEVendit } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, SHKRONJA } from '../kontrata/tema';
import { useTheksi } from '../kontrata/zeri';

/** Header shared by every place: the place's name, at most one thing to do, and the way back to the figure, always at the same corner. A
 *  place inside another (`mbrapaTe`) also has the arrow, one step back. When a place opens, the screen reader lands on its name. */
export function Koka(p: { titulli: string; onMbrapa: () => void; /** The place this one was opened from; the figure unless said otherwise. */ mbrapaTe?: string; djathtas?: ReactNode; /** Work that must not be left halfway: the ways out wait. */ zene?: boolean }): JSX.Element {
  const fleta = useFletaEVendit();
  const titulliRef = useTheksi(p.titulli !== '');
  const { width } = useWindowDimensions();
  // The buttons keep their place at any text size; the title takes what is left, and grows only as far as its longest word fits there.
  const butonat = 1 + (p.mbrapaTe !== undefined ? 1 : 0) + (p.djathtas ? 1 : 0);
  const vendi = Math.min(width, PERMBAJTJA_MAKS) - 2 * HAPESIRA.l - butonat * (PREKJA_MIN + HAPESIRA.s);
  return (
    <View style={s.rresht}>
      {p.mbrapaTe !== undefined && <ButonIkone ikona="mbrapa" etiketa={`Kthehu te ${p.mbrapaTe}`} onPress={p.onMbrapa} caktivizuar={p.zene} />}
      <Text ref={titulliRef} accessibilityRole="header" style={s.titulli} maxFontSizeMultiplier={shkallaPerFjalen(p.titulli, SHKRONJA.madhesi.xl, vendi)}>{p.titulli}</Text>
      {p.djathtas}
      <ButonIkone ikona="mbyll" etiketa="Kthehu te figura" onPress={fleta?.mbyll ?? p.onMbrapa} caktivizuar={p.zene} />
    </View>
  );
}

const s = StyleSheet.create({
  rresht: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.s },
  titulli: { flex: 1, minWidth: 0, color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32 },
});
