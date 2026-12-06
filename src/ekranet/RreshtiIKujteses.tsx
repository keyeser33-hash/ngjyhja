import type { JSX } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { oraSiTekst, type OraEKujteses } from '../kontrata/aplikacioni';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';

/** The reminder switch and its time with − / +, shared by the first steps and the settings. The parent owns the state and the saving. */
export function RreshtiIKujteses(p: { ndezur: boolean; ora: OraEKujteses; zene: boolean; onNdez: (v: boolean) => void; onOra: (hapa: number) => void }): JSX.Element {
  const ora = oraSiTekst(p.ora);
  return (
    <View>
      <View style={s.rresht}>
        <Text style={s.etiketa} accessible={false}>Më kujto çdo ditë në {ora}</Text>
        <Switch
          value={p.ndezur}
          disabled={p.zene}
          onValueChange={p.onNdez}
          accessibilityLabel={`Më kujto çdo ditë në ${ora}`}
          accessibilityState={{ checked: p.ndezur, disabled: p.zene, busy: p.zene }}
          trackColor={{ false: NGJYRA.vijeHolle, true: NGJYRA.koka }}
          thumbColor={NGJYRA.vije}
        />
      </View>
      {p.ndezur && (
        <View style={s.ora}>
          <Pressable onPress={() => p.onOra(-1)} disabled={p.zene} accessibilityRole="button" accessibilityLabel="Ora më herët, 15 minuta" style={({ pressed }) => [s.hap, pressed && s.shtypur]}>
            <Text style={s.hapTekst}>−</Text>
          </Pressable>
          <Text style={s.oraTekst} accessibilityLiveRegion="polite" accessibilityLabel={`Ora e kujtesës ${ora}`}>{ora}</Text>
          <Pressable onPress={() => p.onOra(1)} disabled={p.zene} accessibilityRole="button" accessibilityLabel="Ora më vonë, 15 minuta" style={({ pressed }) => [s.hap, pressed && s.shtypur]}>
            <Text style={s.hapTekst}>+</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  rresht: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: HAPESIRA.m },
  etiketa: { flex: 1, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  ora: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.xl, marginTop: HAPESIRA.s },
  hap: { width: PREKJA_MIN, height: PREKJA_MIN, borderRadius: RREZE.rreth, alignItems: 'center', justifyContent: 'center', backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  hapTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xl, lineHeight: SHKRONJA.madhesi.xl + 4 },
  oraTekst: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.xxl, minWidth: 96, textAlign: 'center' },
  shtypur: { opacity: 0.7 },
});
