import type { JSX } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { oraSiTekst, type OraEKujteses } from '../kontrata/aplikacioni';
import { ButonIkone, Celesi, Rresht } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';

/** The reminder switch and its time, shared by the first steps and the settings. The parent owns the state and the saving. The time moves by a
 *  quarter of an hour with − and +; touched itself, it opens the list of hours (`FletaEOres`), which the screen draws above everything. */
export function RreshtiIKujteses(p: { ndezur: boolean; ora: OraEKujteses; zene: boolean; onNdez: (v: boolean) => void; onOra: (hapa: number) => void; onZgjidhOren: () => void }): JSX.Element {
  const ora = oraSiTekst(p.ora);
  const etiketa = `Më kujto çdo ditë në ${ora}`;
  return (
    <View>
      <Rresht emriTeKontrolli titulli={etiketa} pas={<Celesi etiketa={etiketa} ndezur={p.ndezur} zene={p.zene} onNdrysho={p.onNdez} />} />
      {p.ndezur && (
        <View style={s.ora}>
          <ButonIkone ikona="minus" etiketa="Ora më herët, 15 minuta" onPress={() => p.onOra(-1)} caktivizuar={p.zene} stili={s.hap} />
          <Pressable
            onPress={p.onZgjidhOren} disabled={p.zene} accessibilityRole="button" accessibilityLabel={`Ora e kujtesës ${ora}`} accessibilityHint="Hap listën e orëve"
            accessibilityState={{ disabled: p.zene }} style={({ pressed }) => [s.hap, s.oraButon, pressed && SHTYPUR]}
          >
            <Text style={s.oraTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>{ora}</Text>
          </Pressable>
          <ButonIkone ikona="plus" etiketa="Ora më vonë, 15 minuta" onPress={() => p.onOra(1)} caktivizuar={p.zene} stili={s.hap} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  ora: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.m, paddingBottom: HAPESIRA.m },
  hap: { backgroundColor: NGJYRA.nate },
  /** On the same disc as − and +, so it is seen that it can be touched too. */
  oraButon: { minHeight: PREKJA_MIN, minWidth: 112, flexShrink: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: HAPESIRA.m, borderRadius: RREZE.rreth },
  oraTekst: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xxl, lineHeight: 42, textAlign: 'center' },
});
