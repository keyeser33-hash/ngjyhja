import type { JSX } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { LiberNeRaft } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import { EMRAT_E_ANEVE } from '../kontrata/navigimi';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';
import { Koka } from './Koka';
import { TEKSTET_E_VENDEVE, VJEN_ME_VONE, perqindjaPerKarten } from './logjika';

type AnaEVendit = 'sot' | 'thesari' | 'rruga';
const NGJYRA_E_VENDIT: Record<AnaEVendit, string> = { sot: NGJYRA.horizont, thesari: NGJYRA.barku, rruga: NGJYRA.duart };

export function EkraniVendi(p: { ana: AnaEVendit; vazhdo: LiberNeRaft | null; onVazhdo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element {
  const emri = EMRAT_E_ANEVE[p.ana];
  return (
    <View style={s.ekrani}>
      <Koka titulli={emri} onMbrapa={p.onMbrapa} />
      <ScrollView contentContainerStyle={s.permbajtja}>
        {p.ana === 'sot' && p.vazhdo !== null && (
          <Pressable
            onPress={() => p.onVazhdo(p.vazhdo!.liber.id)}
            accessibilityRole="button"
            accessibilityLabel={`Vazhdo leximin e «${p.vazhdo.liber.titulli}», ${perqindjaPerKarten(p.vazhdo.pozicioni)}`}
            style={({ pressed }) => [s.karta, pressed && s.shtypur]}
          >
            <Text style={s.etikete}>Vazhdo</Text>
            <Text style={s.kartaTitulli} numberOfLines={2}>{p.vazhdo.liber.titulli}</Text>
            <Text style={s.kartaPerqindja}>{perqindjaPerKarten(p.vazhdo.pozicioni)}</Text>
          </Pressable>
        )}
        <View style={s.bosh}>
          <View style={[s.pika, { backgroundColor: NGJYRA_E_VENDIT[p.ana] }]} />
          <Text style={s.fjalia}>{TEKSTET_E_VENDEVE[p.ana]}</Text>
          <Text style={s.vogel}>{VJEN_ME_VONE}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  permbajtja: { padding: HAPESIRA.l, gap: HAPESIRA.xl, flexGrow: 1 },
  shtypur: { opacity: 0.7 },
  karta: { minHeight: PREKJA_MIN, backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, borderWidth: 1, borderColor: NGJYRA.vijeHolle, padding: HAPESIRA.l, gap: HAPESIRA.xs },
  etikete: { ...SHKRONJA.etikete, color: NGJYRA.horizont },
  kartaTitulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  kartaPerqindja: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  bosh: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: HAPESIRA.l, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.xxl },
  pika: { width: 12, height: 12, borderRadius: RREZE.rreth },
  fjalia: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, lineHeight: 28, textAlign: 'center' },
  vogel: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs, textAlign: 'center' },
});
