import { useEffect, useRef, type JSX } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType, type ScrollViewInstance } from 'react-native';
import { shkallaPerFjalen } from '../kontrata/ndihmese';
import { Cipa, Ikona, Njoftimi, Seksion, Shpjegim, faqja } from '../kontrata/pamja';
import type { GjendjaEZgjedhur, LendaEFigures, PamjaEZgjedhur } from '../kontrata/pamjaEZgjedhur';
import { HAPESIRA, NGJYRA, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { Koka } from './Koka';
import { FJALIA_E_PAMJES, FJALIA_PA_FIGURE, TITULLI_I_PAMJES, fillimiIRreshtit, oretEPamjes, pllakatEGjendjes, pllakatELendes, type Pllaka } from './logjikaEPamjes';

// Pictures of the scene itself, made by /mnt/project-files/provat/figura-reale/skriptet/pllakat.py: made again whenever the figure changes.
const GJENDJET_ME_PAMJE: Record<GjendjaEZgjedhur, ImageSourcePropType> = {
  qetesi: require('../../assets/pamja/qetesi.jpg'), perqendrim: require('../../assets/pamja/perqendrim.jpg'), frymezim: require('../../assets/pamja/frymezim.jpg'),
  pritje: require('../../assets/pamja/pritje.jpg'), kremtim: require('../../assets/pamja/kremtim.jpg'),
};
const LENDET_ME_PAMJE: Record<LendaEFigures, ImageSourcePropType> = {
  w: require('../../assets/pamja/lenda-w.jpg'), q: require('../../assets/pamja/lenda-q.jpg'), k: require('../../assets/pamja/lenda-k.jpg'), d: require('../../assets/pamja/lenda-d.jpg'),
  r: require('../../assets/pamja/lenda-r.jpg'), f: require('../../assets/pamja/lenda-f.jpg'), t: require('../../assets/pamja/lenda-t.jpg'), s: require('../../assets/pamja/lenda-s.jpg'),
  l: require('../../assets/pamja/lenda-l.jpg'), m: require('../../assets/pamja/lenda-m.jpg'), h: require('../../assets/pamja/lenda-h.jpg'), u: require('../../assets/pamja/lenda-u.jpg'),
  b: require('../../assets/pamja/lenda-b.jpg'), n: require('../../assets/pamja/lenda-n.jpg'), a: require('../../assets/pamja/lenda-a.jpg'), o: require('../../assets/pamja/lenda-o.jpg'),
  j: require('../../assets/pamja/lenda-j.jpg'), e: require('../../assets/pamja/lenda-e.jpg'),
};
const GJERESIA = 80;
const HAPI = GJERESIA + HAPESIRA.s;
/** A name grows only as far as its longest word still fits the tile: "Përqendrim" broke before its last letter (rule 87). */
export const shkallaEEmrit = (emri: string): number => Math.min(SHKALLA_MAKS, shkallaPerFjalen(emri, SHKRONJA.madhesi.xs, GJERESIA));

/** The figure's look, chosen by hand (rules 144 and 145). The sheet stays half open, so every touch is seen on the figure above it at once. */
export function EkraniPamja(p: {
  pamja: PamjaEZgjedhur; onPamja: (v: PamjaEZgjedhur) => void;
  gjendja: GjendjaEZgjedhur | null; onGjendja: (v: GjendjaEZgjedhur | null) => void;
  /** The choice could not be stored: it shows now, and is gone at the next start. */ gabimi: string | null;
  paFigure: boolean; onMbrapa: () => void;
}): JSX.Element {
  const { pamja } = p;
  return (
    <View style={faqja.ekrani}>
      <Koka titulli={TITULLI_I_PAMJES} onMbrapa={p.onMbrapa} mbrapaTe="Cilësimet" />
      <ScrollView contentContainerStyle={[faqja.permbajtja, s.faqja]}>
        {p.paFigure && <Njoftimi tekst={FJALIA_PA_FIGURE} lloji="qete" />}
        {p.gabimi !== null && <Njoftimi tekst={p.gabimi} />}
        <Seksion titulli="Gjendja">
          <Rreshti emri="Gjendja e figurës" pllakat={pllakatEGjendjes()} pamjet={GJENDJET_ME_PAMJE} lartesia={GJERESIA} zgjedhur={p.gjendja} onZgjidh={p.onGjendja} />
        </Seksion>
        <Seksion titulli="Lënda">
          <Rreshti emri="Lënda e figurës" pllakat={pllakatELendes()} pamjet={LENDET_ME_PAMJE} lartesia={60} zgjedhur={pamja.lenda} onZgjidh={(lenda) => p.onPamja({ ...pamja, lenda })} />
        </Seksion>
        <Seksion titulli="Ora">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.rreshti} contentContainerStyle={s.pllakat} accessibilityRole="radiogroup" accessibilityLabel="Ora e ditës te figura">
            {oretEPamjes().map((o) => <Cipa key={o.emri} tekst={o.emri} zgjedhur={pamja.ora === o.ore} onPress={() => { if (pamja.ora !== o.ore) p.onPamja({ ...pamja, ora: o.ore }); }} />)}
          </ScrollView>
        </Seksion>
        <Shpjegim>{FJALIA_E_PAMJES}</Shpjegim>
      </ScrollView>
    </View>
  );
}

function Rreshti<K extends string>(p: { emri: string; pllakat: Pllaka<K>[]; pamjet: Record<K, ImageSourcePropType>; lartesia: number; zgjedhur: K | null; onZgjidh: (v: K | null) => void }): JSX.Element {
  const rreshti = useRef<ScrollViewInstance>(null);
  // Opened again with something chosen far along the row: it starts there. Only on opening: under a finger the row does not move by itself.
  const fillimi = useRef(fillimiIRreshtit(p.pllakat.findIndex((x) => x.celesi === p.zgjedhur), HAPI)).current;
  useEffect(() => {
    if (fillimi <= 0) return undefined;
    const t = setTimeout(() => rreshti.current?.scrollTo({ x: fillimi, animated: false }), 0);
    return () => clearTimeout(t);
  }, [fillimi]);
  return (
    <ScrollView ref={rreshti} horizontal showsHorizontalScrollIndicator={false} style={s.rreshti} contentContainerStyle={s.pllakat} accessibilityRole="radiogroup" accessibilityLabel={p.emri}>
      {p.pllakat.map((x) => {
        const zgjedhur = x.celesi === p.zgjedhur;
        return (
          <Pressable
            key={x.celesi ?? 'vete'} onPress={() => { if (!zgjedhur) p.onZgjidh(x.celesi); }}
            accessibilityRole="radio" accessibilityLabel={x.etiketa} accessibilityState={{ selected: zgjedhur, checked: Platform.OS === 'ios' ? undefined : zgjedhur }}
            style={({ pressed }) => [s.pllaka, pressed && SHTYPUR]}
          >
            <View style={[s.korniza, { height: p.lartesia }, zgjedhur && s.zgjedhur]}>
              {x.celesi === null ? <Ikona emri="libri" madhesia={26} /> : <Image source={p.pamjet[x.celesi]} style={s.pamja} resizeMode="cover" accessible={false} />}
            </View>
            <Text style={[s.emri, zgjedhur && s.emriZgjedhur]} numberOfLines={2} maxFontSizeMultiplier={shkallaEEmrit(x.emri)}>{x.emri}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  /** Closer together than other places: the three rows fit in half a sheet, with the figure in sight. */
  faqja: { gap: HAPESIRA.l },
  /** The row runs to the edges of the sheet, so a cut picture says that there is more. */
  rreshti: { marginHorizontal: -HAPESIRA.l, flexGrow: 0 },
  pllakat: { paddingHorizontal: HAPESIRA.l, gap: HAPESIRA.s },
  pllaka: { width: GJERESIA, gap: HAPESIRA.xs },
  korniza: { width: GJERESIA, borderRadius: RREZE.m, borderWidth: 2, borderColor: NGJYRA.nateLart, backgroundColor: NGJYRA.nateLart, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  zgjedhur: { borderColor: NGJYRA.vije },
  pamja: { width: '100%', height: '100%' },
  emri: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs, lineHeight: 16, textAlign: 'center' },
  emriZgjedhur: { color: NGJYRA.vije, fontWeight: '600' },
});
