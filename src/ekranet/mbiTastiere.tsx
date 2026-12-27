// What the two sheets with a field of Rruga ("Ktheje në veprim", "Si shkoi?") need above the keyboard (rule 209): how much room there is, and
// their two buttons, which stand side by side also with large text when that room is short. What goes where: `renditjaMbiTastiere`.
import { Children, cloneElement, useEffect, useState, type JSX, type ReactElement } from 'react';
import { Keyboard, Platform, StyleSheet, View, useWindowDimensions, type KeyboardMetrics } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFletaEVendit, type Butoni } from '../kontrata/pamja';
import { HAPESIRA, PERMBAJTJA_MAKS } from '../kontrata/tema';
import { HAPI_I_BUTONAVE, gjysmaEButonit, type VendiMbiTastiere } from './logjikaERruges';

/** The room a sheet has in a place that is open fully, as it is while the keyboard is up. On the web the window itself gets lower. */
export function useVendiMbiTastiere(): VendiMbiTastiere {
  const { width, height, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const kreu = useFletaEVendit()?.kreu ?? top;
  const [tastiera, setTastiera] = useState<KeyboardMetrics | null>(() => (Platform.OS === 'web' ? null : Keyboard.metrics() ?? null));
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ios = Platform.OS === 'ios';
    const a = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setTastiera(e.endCoordinates));
    const b = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setTastiera(null));
    return () => { a.remove(); b.remove(); };
  }, []);
  const fundi = tastiera === null ? height - bottom : tastiera.screenY > 0 ? tastiera.screenY : height - tastiera.height; // iOS may say 0 with less motion
  return { lartesia: fundi - kreu - HAPESIRA.xl, gjeresia: Math.min(width, PERMBAJTJA_MAKS) - 2 * HAPESIRA.xl, shkalla: Math.max(1, fontScale) };
}

type NjeButon = ReactElement<Parameters<typeof Butoni>[0]>;
/** The two buttons, as `Cifti` draws them; with `krah` (the largest their text may be there) in one row at any text size. Always the same two
 *  parts, so nothing is lost under a finger, or for the screen reader, when the keyboard comes or goes. */
export function CiftiMbiTastiere(p: { krah: number | null; children: [NjeButon, NjeButon] }): JSX.Element {
  const { fontScale } = useWindowDimensions();
  const neRresht = p.krah !== null;
  const gjysma = { flexGrow: 1, flexShrink: neRresht ? 1 : 0, flexBasis: neRresht ? 0 : gjysmaEButonit(Math.max(1, fontScale)) };
  return (
    <View style={[s.cifti, neRresht && s.neRresht]}>
      {Children.map(p.children, (f) => <View style={gjysma}>{cloneElement(f, { stili: neRresht ? s.ngushte : s.buton, shkallaMaks: p.krah ?? undefined })}</View>)}
    </View>
  );
}

const s = StyleSheet.create({
  cifti: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPI_I_BUTONAVE },
  neRresht: { flexWrap: 'nowrap' },
  buton: { flexGrow: 1, paddingHorizontal: HAPESIRA.m },
  ngushte: { flexGrow: 1, paddingHorizontal: HAPESIRA.s },
});
