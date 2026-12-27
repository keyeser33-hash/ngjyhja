// Concept 6 ("Ngjyhja jote, e përmirësuar", the owner's choice on 20 Dec 2026): a sentence is caught with one tap on the colour of its
// place, in a dark pill next to the sentence; the notice below shows the small figure taking a drop of paint where the idea lives.
// Night colours on every reading theme (as in the sketch); on the dark theme, whose page is already night, one step lighter (`erret`).
import type { JSX } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import type { Vendi } from '../kontrata/mesazhet';
import { VENDET, shkallaPerFjalen } from '../kontrata/ndihmese';
import { useHyrja } from '../kontrata/levizja';
import { ButonIkone, Ikona } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { useThene } from '../kontrata/zeri';
import { PILULA, ZGJEDHJA_U_PRE, etiketaEVendit, ngjyraEVendit, tekstetENjoftimit, tekstiIVazhdimit, tekstiNjoftimit, type Vazhdimi, type VendiIPilules } from './logjika';
import { SHKRONJA_TE_PALEXUESHME } from './pdf';

/** The pill. `kapurTe` null: the sentence is still to be caught (four places and "Mbyll"). Otherwise the idea was caught there: that
 *  place is marked, any other place moves the idea, and the fifth button adds a note. */
export function PilulaEKapjes(p: {
  vendi: VendiIPilules; kapurTe: Vendi | null; gabimi: string | null; erret: boolean;
  onVendi: (v: Vendi) => void; onMbyll: () => void; onShenim: () => void; onLartesia: (h: number) => void;
  /** Rule 132: the selection is shorter than its sentence. */
  onGjitheFjalia?: () => void; /** The sentence is partly on another PDF page. */ vazhdon?: Vazhdimi; /** Only its beginning is kept. */ prere?: true;
  /** The letters mean nothing: the pill says so, and has no place to catch them at. */ palexueshme?: true;
}): JSX.Element {
  const hyrja = useHyrja(p.vendi.ana === 'siper' ? 'poshte' : 'lart');
  useThene(p.gabimi);
  const vazhdimi = p.kapurTe === null && p.vazhdon ? tekstiIVazhdimit(p.vazhdon) : null;
  useThene(vazhdimi);
  const prerja = p.kapurTe === null && p.prere ? ZGJEDHJA_U_PRE : null;
  useThene(prerja);
  const keq = p.kapurTe === null && p.palexueshme === true;
  useThene(keq ? SHKRONJA_TE_PALEXUESHME : null);
  // Five equal columns: on a narrow phone the longest label sets how far all five may grow, or it would be cut to "Shën…".
  const kolona = (useWindowDimensions().width - 2 * (PILULA.anesia + HAPESIRA.s + 1)) / (VENDET.length + 1);
  const shkalla = Math.min(SHKALLA_MAKS, shkallaPerFjalen('Shënim', SHKRONJA.madhesi.xs, kolona));
  const sfondi = p.erret ? st.sfondiErret : null;
  const shigjeta = p.vendi.shigjetaX !== null && p.vendi.ana !== 'fund'
    ? <View pointerEvents="none" style={[st.shigjeta, sfondi, p.vendi.ana === 'poshte' ? st.shigjetaLart : st.shigjetaPoshte, { left: p.vendi.shigjetaX - PILULA.shigjeta }]} />
    : null;
  return (
    <Animated.View style={[st.pilula, sfondi, { top: p.vendi.top }, hyrja]} testID="shiriti-kapjes"
      onLayout={(e: LayoutChangeEvent) => p.onLartesia(e.nativeEvent.layout.height)}>
      {shigjeta}
      {keq ? (
        <View style={st.rreshtiPalexueshem}>
          <Text style={st.palexueshme} testID="fjalia-e-palexueshme">{SHKRONJA_TE_PALEXUESHME}</Text>
          <ButonIkone ikona="mbyll" etiketa="Mbyll zgjedhjen" testID="btn-hiq-zgjedhjen" onPress={p.onMbyll} pafund />
        </View>
      ) : <View style={st.rreshti} accessibilityRole="toolbar" accessibilityLabel={p.kapurTe === null ? 'Ku jeton kjo fjali?' : tekstiNjoftimit(p.kapurTe)}>
        {VENDET.map((v) => {
          const zgjedhur = p.kapurTe === v.vendi;
          return (
            <Pressable key={v.vendi} accessibilityRole="button" accessibilityLabel={etiketaEVendit(v.vendi, p.kapurTe)} accessibilityState={{ selected: zgjedhur }}
              testID={`kap-${v.vendi}`} onPress={() => p.onVendi(v.vendi)} style={({ pressed }) => [st.butoni, pressed && SHTYPUR]}>
              {zgjedhur && <View pointerEvents="none" style={[st.nenshtresa, { backgroundColor: ngjyraEVendit(v.vendi) }]} />}
              <View style={[st.unaza, zgjedhur && { borderColor: ngjyraEVendit(v.vendi) }]}>
                <View style={[st.pika, { backgroundColor: ngjyraEVendit(v.vendi) }]} />
              </View>
              <Text style={[st.emri, zgjedhur && st.emriZgjedhur]} maxFontSizeMultiplier={shkalla} numberOfLines={1}>{v.emri}</Text>
            </Pressable>
          );
        })}
        {p.kapurTe === null ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Mbyll zgjedhjen" testID="btn-hiq-zgjedhjen" onPress={p.onMbyll} style={({ pressed }) => [st.butoni, pressed && SHTYPUR]}>
            <View style={st.unaza}><Ikona emri="mbyll" madhesia={20} /></View>
            <Text style={st.emri} maxFontSizeMultiplier={shkalla} numberOfLines={1}>Mbyll</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel="Shto një shënim" testID="btn-shenim" onPress={p.onShenim} style={({ pressed }) => [st.butoni, pressed && SHTYPUR]}>
            <View style={st.unaza}><Ikona emri="ndrysho" madhesia={20} /></View>
            <Text style={st.emri} maxFontSizeMultiplier={shkalla} numberOfLines={1}>Shënim</Text>
          </Pressable>
        )}
      </View>}
      {p.kapurTe === null && p.onGjitheFjalia && (
        <Pressable accessibilityRole="button" accessibilityLabel="Gjithë fjalinë" testID="btn-gjithe-fjalia" onPress={p.onGjitheFjalia} style={({ pressed }) => [st.fjalia, pressed && SHTYPUR]}>
          <Text style={st.tekstiFjalise} maxFontSizeMultiplier={SHKALLA_MAKS}>Gjithë fjalinë</Text>
        </Pressable>
      )}
      {vazhdimi !== null && <Text style={st.vazhdimi} testID="vazhdon-fjalia">{vazhdimi}</Text>}
      {prerja !== null && <Text style={st.vazhdimi} testID="zgjedhja-u-pre">{prerja}</Text>}
      {p.gabimi !== null && <Text style={st.gabimi} testID="gabim-kapjes">{p.gabimi}</Text>}
    </Animated.View>
  );
}

/** The notice after a capture: the small figure with its new drop, "U kap te Zemra", "Bukuria mori një pikë bojë", and "Zhbëj". The reader
 *  says it aloud when it appears; two in a row can be the same words. `nga`: the sentence had been caught before (tekstetENjoftimit); without
 *  `onZhbej` nothing was written, so there is nothing to undo. */
export function NjoftimiIKapjes(p: { vendi: Vendi; nga?: Vendi | null; gabimi: string | null; erret: boolean; onZhbej?: () => void; onLartesia: (h: number) => void }): JSX.Element {
  const hyrja = useHyrja('poshte');
  const t = tekstetENjoftimit(p.vendi, p.nga);
  useThene(p.gabimi);
  return (
    <Animated.View style={[st.njoftimi, p.erret && st.sfondiErret, hyrja]} testID="njoftimi-kapjes" onLayout={(e: LayoutChangeEvent) => p.onLartesia(e.nativeEvent.layout.height)}>
      <View style={st.rreshtiNjoftimit}>
        <FiguraEVogel vendi={p.vendi} />
        <View style={st.tekstet}>
          <Text style={st.titulli} testID="njoftimi-titulli">{t.titulli}</Text>
          <Text style={st.nentitulli} testID="njoftimi-boja">{t.nentitulli}</Text>
        </View>
        {p.onZhbej && (
          <Pressable accessibilityRole="button" accessibilityLabel="Zhbëj" testID="btn-zhbej" onPress={p.onZhbej} style={({ pressed }) => [st.zhbej, pressed && SHTYPUR]}>
            <Text style={st.tekstiZhbej} maxFontSizeMultiplier={SHKALLA_MAKS}>Zhbëj</Text>
          </Pressable>
        )}
      </View>
      {p.gabimi !== null && <Text style={st.gabimi} testID="gabim-njoftimit">{p.gabimi}</Text>}
    </Animated.View>
  );
}

/** Where the drop sits on the small figure (centre, in points of the 40 × 52 drawing): Koka the head, Zemra the chest, Barku the belly,
 *  Duart both hands. */
const PIKAT: Record<Vendi, ReadonlyArray<{ x: number; y: number }>> = {
  koka: [{ x: 20, y: 8 }],
  zemra: [{ x: 23.5, y: 21 }],
  barku: [{ x: 20, y: 30 }],
  duart: [{ x: 8, y: 37 }, { x: 32, y: 37 }],
};
function FiguraEVogel(p: { vendi: Vendi }) {
  const ngjyra = ngjyraEVendit(p.vendi);
  return (
    <View style={st.figura} accessible={false} importantForAccessibility="no-hide-descendants" testID={`figura-${p.vendi}`}>
      <View style={st.trupi}>
        <View style={[st.pjesa, st.koka]} />
        <View style={[st.pjesa, st.gjoksi]} />
        <View style={[st.pjesa, st.krahu, st.krahuMajtas]} />
        <View style={[st.pjesa, st.krahu, st.krahuDjathtas]} />
        <View style={[st.pjesa, st.prehri]} />
      </View>
      {(PIKAT[p.vendi] ?? []).map((k, i) => (
        <View key={i} pointerEvents="none" style={[st.drita, { left: k.x - 11, top: k.y - 11 }]}>
          <View style={[StyleSheet.absoluteFill, st.rrethi, { backgroundColor: ngjyra, opacity: 0.35 }]} />
          <View style={[st.berthama, { backgroundColor: ngjyra }]}><View style={st.qendra} /></View>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  pilula: {
    position: 'absolute', left: PILULA.anesia, right: PILULA.anesia, backgroundColor: NGJYRA.nate, borderRadius: RREZE.l, borderWidth: 1, borderColor: NGJYRA.vijeHolle,
    paddingVertical: HAPESIRA.s, paddingHorizontal: HAPESIRA.s, gap: HAPESIRA.xs,
    shadowColor: NGJYRA.nateThelle, shadowOpacity: 0.3, shadowRadius: 15, shadowOffset: { width: 0, height: 10 }, elevation: 8,
  },
  sfondiErret: { backgroundColor: NGJYRA.nateLart },
  shigjeta: { position: 'absolute', width: PILULA.shigjeta * 2, height: PILULA.shigjeta * 2, backgroundColor: NGJYRA.nate, transform: [{ rotate: '45deg' }] },
  shigjetaLart: { top: -PILULA.shigjeta },
  shigjetaPoshte: { bottom: -PILULA.shigjeta },
  rreshti: { flexDirection: 'row' },
  rreshtiPalexueshem: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingLeft: HAPESIRA.s },
  palexueshme: { flex: 1, minWidth: 0, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  butoni: { flex: 1, minHeight: PREKJA_MIN + HAPESIRA.s, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.xs, borderRadius: RREZE.m, paddingVertical: HAPESIRA.xs, overflow: 'hidden' },
  nenshtresa: { ...StyleSheet.absoluteFill as object, opacity: 0.16, borderRadius: RREZE.m },
  unaza: { width: 30, height: 30, borderRadius: RREZE.rreth, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  pika: { width: 22, height: 22, borderRadius: RREZE.rreth },
  emri: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xs },
  emriZgjedhur: { fontWeight: '600' },
  fjalia: { alignSelf: 'stretch', minHeight: PREKJA_MIN, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle, alignItems: 'center', justifyContent: 'center' },
  tekstiFjalise: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '500', textAlign: 'center' },
  vazhdimi: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs, textAlign: 'center', paddingHorizontal: HAPESIRA.s },
  gabimi: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s, fontWeight: '600', paddingHorizontal: HAPESIRA.s, paddingBottom: HAPESIRA.xs },
  njoftimi: {
    position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.s, minHeight: 76, backgroundColor: NGJYRA.nate, borderRadius: RREZE.l,
    borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingVertical: HAPESIRA.s, paddingLeft: HAPESIRA.m, paddingRight: HAPESIRA.s, justifyContent: 'center', gap: HAPESIRA.xs,
  },
  rreshtiNjoftimit: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m },
  tekstet: { flex: 1, minWidth: 0, gap: 2 },
  titulli: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '600' },
  nentitulli: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs },
  zhbej: { minHeight: PREKJA_MIN, paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle, alignItems: 'center', justifyContent: 'center' },
  tekstiZhbej: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, fontWeight: '500' },
  figura: { width: 40, height: 52 },
  trupi: { ...StyleSheet.absoluteFill as object, opacity: 0.5 },
  pjesa: { position: 'absolute', backgroundColor: NGJYRA.koka },
  koka: { left: 14, top: 1, width: 12, height: 14, borderRadius: RREZE.rreth },
  gjoksi: { left: 12, top: 16, width: 16, height: 20, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  krahu: { top: 18, width: 5, height: 19, borderRadius: 3 },
  krahuMajtas: { left: 6, transform: [{ rotate: '12deg' }] },
  krahuDjathtas: { right: 6, transform: [{ rotate: '-12deg' }] },
  prehri: { left: 1, top: 38, width: 38, height: 12, borderRadius: RREZE.rreth },
  drita: { position: 'absolute', width: 22, height: 22, alignItems: 'center', justifyContent: 'center' },
  rrethi: { borderRadius: RREZE.rreth },
  berthama: { width: 9, height: 9, borderRadius: RREZE.rreth, alignItems: 'center', justifyContent: 'center' },
  qendra: { width: 3.5, height: 3.5, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vije },
});
