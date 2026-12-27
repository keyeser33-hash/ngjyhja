import { useEffect, useState, type JSX } from 'react';
import { StyleSheet, View } from 'react-native';
import { PRITJA_E_PREKJES_MS } from '../kontrata/pamja';

/** For a moment after a sheet opens or closes, nothing on the screen takes a touch: the second of two quick touches belongs to what stood there
 *  before, not to the hour, the goal or the copy that came up under the finger (rule 99 says the same for a place). Drawn last, over everything.
 *  `perpara`: the sheet in front, '' for the page itself. */
export function RojaEPrekjes(p: { perpara: string }): JSX.Element | null {
  const [iPrekshem, setIPrekshem] = useState(p.perpara);
  useEffect(() => {
    if (iPrekshem === p.perpara) return undefined;
    const t = setTimeout(() => setIPrekshem(p.perpara), PRITJA_E_PREKJES_MS);
    return () => clearTimeout(t);
  }, [p.perpara, iPrekshem]);
  if (iPrekshem === p.perpara) return null;
  return <View testID="roja-e-prekjes" style={StyleSheet.absoluteFill} onStartShouldSetResponder={() => true} accessible={false} importantForAccessibility="no" />;
}
