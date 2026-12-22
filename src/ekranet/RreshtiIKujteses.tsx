import type { JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { oraSiTekst, type OraEKujteses } from '../kontrata/aplikacioni';
import { ButonIkone, Celesi, Rresht } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';

/** The reminder switch and its time, shared by the first steps and the settings. The parent owns the state and the saving. */
export function RreshtiIKujteses(p: { ndezur: boolean; ora: OraEKujteses; zene: boolean; onNdez: (v: boolean) => void; onOra: (hapa: number) => void }): JSX.Element {
  const ora = oraSiTekst(p.ora);
  const etiketa = `Më kujto çdo ditë në ${ora}`;
  return (
    <View>
      <Rresht emriTeKontrolli titulli={etiketa} pas={<Celesi etiketa={etiketa} ndezur={p.ndezur} zene={p.zene} onNdrysho={p.onNdez} />} />
      {p.ndezur && (
        <View style={s.ora}>
          <ButonIkone ikona="minus" etiketa="Ora më herët, 15 minuta" onPress={() => p.onOra(-1)} caktivizuar={p.zene} stili={s.hap} />
          <Text style={s.oraTekst} accessibilityLiveRegion="polite" accessibilityLabel={`Ora e kujtesës ${ora}`}>{ora}</Text>
          <ButonIkone ikona="plus" etiketa="Ora më vonë, 15 minuta" onPress={() => p.onOra(1)} caktivizuar={p.zene} stili={s.hap} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  ora: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.xl, paddingBottom: HAPESIRA.m },
  hap: { backgroundColor: NGJYRA.nate },
  oraTekst: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xxl, lineHeight: 42, minWidth: 96, textAlign: 'center' },
});
