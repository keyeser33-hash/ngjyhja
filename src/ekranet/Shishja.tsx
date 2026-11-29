import { useEffect, useRef, type JSX } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { NGJYRA, RREZE } from '../kontrata/tema';
import { lartesiaEBlozes } from './logjika';

const GJURMA = 2;

/**
 * An ink bottle drawn with plain Views: cork, neck, rounded shoulders, glass body, ink from the bottom up
 * with a lighter meniscus on top. `gjeresia` is the bottle width in px; the height is 1.45 times that.
 * `bosh` draws a dashed, empty outline with a plus sign inside.
 */
export function Shishja(p: { pjesa: number; ngjyra: string; gjeresia: number; bosh?: boolean; levizjaEReduktuar: boolean }): JSX.Element {
  const w = p.gjeresia;
  const lartesia = Math.round(w * 1.45);
  const kapakuL = Math.round(lartesia * 0.07);
  const qafaL = Math.round(lartesia * 0.14);
  const shpatullat = Math.round(w * 0.36);
  const qafaG = Math.max(8, w - 2 * shpatullat);
  const kapakuG = qafaG + 8;
  const trupiL = lartesia - kapakuL - qafaL + GJURMA;
  const brenda = trupiL - 2 * GJURMA;

  const synimi = lartesiaEBlozes(p.pjesa, brenda);
  const h = useRef(new Animated.Value(p.levizjaEReduktuar ? synimi : 0)).current;
  useEffect(() => {
    if (p.levizjaEReduktuar) { h.setValue(synimi); return; }
    const a = Animated.timing(h, { toValue: synimi, duration: 450, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [synimi, p.levizjaEReduktuar, h]);

  const kontura = p.bosh ? NGJYRA.vijeZbehte : NGJYRA.vije;
  const stili = p.bosh ? 'dashed' : 'solid';
  const gjatesiaPlusit = Math.round(w * 0.3);
  return (
    <View style={{ width: w, height: lartesia, alignItems: 'center' }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={[s.kapaku, { width: kapakuG, height: kapakuL }, p.bosh ? s.kapakuBosh : s.kapakuPlote]} />
      <View style={[s.qafa, { width: qafaG, height: qafaL + GJURMA, marginBottom: -GJURMA, borderColor: kontura, borderStyle: stili }]} />
      <View style={[s.trupi, { width: w, height: trupiL, borderColor: kontura, borderStyle: stili, borderTopLeftRadius: shpatullat, borderTopRightRadius: shpatullat, borderBottomLeftRadius: RREZE.m, borderBottomRightRadius: RREZE.m }]}>
        {!p.bosh && (
          <Animated.View style={[s.boja, { height: h, backgroundColor: p.ngjyra }]}>
            <View style={s.menisku} />
          </Animated.View>
        )}
        {!p.bosh && <View style={[s.shkelqimi, { top: Math.round(brenda * 0.28), height: Math.round(brenda * 0.5), left: Math.round(w * 0.12) }]} />}
        {p.bosh && (
          <View style={s.plusi}>
            <View style={[s.plusiVija, { width: gjatesiaPlusit, height: 3 }]} />
            <View style={[s.plusiVija, { width: 3, height: gjatesiaPlusit }]} />
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  kapaku: { borderRadius: 3, zIndex: 3 },
  kapakuPlote: { backgroundColor: NGJYRA.horizont },
  kapakuBosh: { borderWidth: 1, borderStyle: 'dashed', borderColor: NGJYRA.vijeZbehte },
  qafa: { borderLeftWidth: GJURMA, borderRightWidth: GJURMA, backgroundColor: NGJYRA.nateThelle, zIndex: 2 },
  trupi: { borderWidth: GJURMA, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: NGJYRA.nateThelle },
  boja: { width: '100%' },
  menisku: { height: 3, width: '100%', backgroundColor: NGJYRA.vijeHolle },
  shkelqimi: { position: 'absolute', width: 5, borderRadius: 3, backgroundColor: NGJYRA.vijeHolle },
  plusi: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  plusiVija: { position: 'absolute', borderRadius: 2, backgroundColor: NGJYRA.vijeZbehte },
});
