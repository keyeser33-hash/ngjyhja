import { useRef, type JSX } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { GJATESIA_MAKS_AUTORIT, GJATESIA_MAKS_TITULLIT } from '../kontrata/depo';
import { faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA } from '../kontrata/tema';

/** The name of a book that is not on the shelf, in the reader's own words: its title and, if known, its author. `emrat` puts the name above each
 *  field, for a sheet that opens with both filled in. What an empty field may be is told below it, never cut inside it. */
export function FushatEEmrit(p: {
  titulli: string; autori: string; onTitulli: (t: string) => void; onAutori: (a: string) => void;
  /** "Done" on the keyboard: the same save as the button. */ onRuaj: () => void; zene: boolean; emrat?: boolean;
}): JSX.Element {
  const autoriRef = useRef<TextInputInstance>(null);
  return (
    <>
      <View style={s.fusha}>
        {p.emrat && <Text style={faqja.vogel}>Titulli</Text>}
        <TextInput
          value={p.titulli}
          onChangeText={p.onTitulli}
          maxLength={GJATESIA_MAKS_TITULLIT}
          placeholder={p.emrat ? undefined : 'Titulli'}
          placeholderTextColor={NGJYRA.vijeZbehte}
          accessibilityLabel="Titulli i librit"
          editable={!p.zene}
          autoFocus
          autoCorrect={false}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => autoriRef.current?.focus()}
          style={faqja.fusheTeksti}
        />
      </View>
      <View style={s.fusha}>
        {p.emrat && <Text style={faqja.vogel}>Autori</Text>}
        <TextInput
          ref={autoriRef}
          value={p.autori}
          onChangeText={p.onAutori}
          maxLength={GJATESIA_MAKS_AUTORIT}
          placeholder={p.emrat ? undefined : 'Autori'}
          placeholderTextColor={NGJYRA.vijeZbehte}
          accessibilityLabel="Autori, nuk është i detyrueshëm"
          editable={!p.zene}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="done"
          onSubmitEditing={p.onRuaj}
          style={faqja.fusheTeksti}
        />
        {/* The field's own label says it to the screen reader. */}
        <Text style={faqja.vogel} accessibilityElementsHidden importantForAccessibility="no">Autori mund të mbetet bosh.</Text>
      </View>
    </>
  );
}

const s = StyleSheet.create({ fusha: { gap: HAPESIRA.xs + 2 } });
