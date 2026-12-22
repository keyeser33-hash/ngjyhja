import type { JSX } from 'react';
import { View } from 'react-native';
import { QELLIMET_DITORE } from '../kontrata/depo';
import { Cipa, faqja } from '../kontrata/pamja';

/** The daily goal chips (QELLIMET_DITORE). `qellimi` null while it is still being read: nothing is selected and nothing can be tapped. */
export function ChipetEQellimit(p: { qellimi: number | null; zene: boolean; onZgjidh: (minuta: number) => void }): JSX.Element {
  return (
    <View style={faqja.cipat} accessibilityRole="radiogroup" accessibilityLabel="Qëllimi ditor">
      {QELLIMET_DITORE.map((m) => (
        <Cipa key={m} tekst={`${m} min`} etiketa={`${m} minuta në ditë`} zgjedhur={p.qellimi === m} onPress={() => p.onZgjidh(m)} caktivizuar={p.qellimi === null} zene={p.zene} />
      ))}
    </View>
  );
}
