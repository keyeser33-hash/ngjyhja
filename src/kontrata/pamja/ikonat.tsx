// Contract: the line icons of the whole app. Owner: orchestrator. The app has no icon package (a new native package means a new phone
// build, lesson 17), so every icon is drawn with small views: a stroke is a thin rounded bar turned to its angle. Coordinates are on a
// 24-unit grid. Never write a sign ("‹", "…", "+") where an icon belongs: a font draws it differently on every phone.
import { memo } from 'react';
import type { ReactElement } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import { NGJYRA, RREZE } from '../tema';

type Pika = readonly [number, number];
/** Stroke width, the same for every icon of the app: about 1.6, set to whole device pixels. A border is always cut to whole pixels and a
 *  bar is not, so without this the rings and boxes come out thinner than the bars beside them. */
const VIJA = Math.max(1, Math.round(1.6 * PixelRatio.get())) / PixelRatio.get();
/** On a whole device pixel, so a straight stroke is never smeared over one more. */
const plote = (v: number): number => Math.round(v * PixelRatio.get()) / PixelRatio.get();

/** `k` pixels per grid unit, `c` the colour of the strokes. */
type Stili = { k: number; c: string };

/** One straight stroke from `a` to `b` (grid units), `w` thick (pixels). Round ends reach half a stroke past each point; a square
 *  stroke (`katror`, the gear's teeth) ends at the points. */
function Vije({ a, b, k, c, w = VIJA, katror = false }: { a: Pika; b: Pika; w?: number; katror?: boolean } & Stili): ReactElement {
  const dx = (b[0] - a[0]) * k;
  const dy = (b[1] - a[1]) * k;
  const gjatesia = Math.hypot(dx, dy) + (katror ? 0 : w);
  const cx = ((a[0] + b[0]) / 2) * k;
  const cy = ((a[1] + b[1]) / 2) * k;
  const rreze = katror ? 0.5 : w / 2;
  // A level or upright stroke needs no turning; it sits on whole pixels, so the two bars of a plus come out the same.
  const iShtrire = Math.abs(dy) < 0.01;
  if (iShtrire || Math.abs(dx) < 0.01) {
    const [gjeresia, lartesia] = iShtrire ? [plote(gjatesia), w] : [w, plote(gjatesia)];
    return <View style={[s.vije, { left: plote(cx - gjeresia / 2), top: plote(cy - lartesia / 2), width: gjeresia, height: lartesia, borderRadius: rreze, backgroundColor: c }]} />;
  }
  const kendi = `${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(2)}deg`;
  return <View style={[s.vije, { left: cx - gjatesia / 2, top: cy - w / 2, width: gjatesia, height: w, borderRadius: rreze, backgroundColor: c, transform: [{ rotate: kendi }] }]} />;
}

/** A closed or open line through the points. */
function Linja({ pikat, mbyllur = false, ...st }: { pikat: readonly Pika[]; mbyllur?: boolean } & Stili): ReactElement {
  const n = mbyllur ? pikat.length : pikat.length - 1;
  return <>{Array.from({ length: n }, (_, j) => <Vije key={j} a={pikat[j]} b={pikat[(j + 1) % pikat.length]} {...st} />)}</>;
}

/** A ring of radius `r` around `q` (grid units); `plot` fills it. */
function Rreth({ q, r, k, c, plot = false }: { q: Pika; r: number; plot?: boolean } & Stili): ReactElement {
  const d = plot ? 2 * r * k : 2 * r * k + VIJA;
  return <View style={[s.rreth, plot ? { backgroundColor: c } : { borderWidth: VIJA, borderColor: c }, { left: q[0] * k - d / 2, top: q[1] * k - d / 2, width: d, height: d }]} />;
}

/** A rectangle outline (grid units). */
function Kuti({ x, y, w, h, k, c }: { x: number; y: number; w: number; h: number } & Stili): ReactElement {
  return <View style={[s.kuti, { borderColor: c, left: plote(x * k - VIJA / 2), top: plote(y * k - VIJA / 2), width: plote(w * k + VIJA), height: plote(h * k + VIJA) }]} />;
}

/** Eight short strokes around the centre, from radius `r1` to `r2`. */
const rrezet = (r1: number, r2: number): Array<[Pika, Pika]> =>
  Array.from({ length: 8 }, (_, j) => {
    const t = (j * Math.PI) / 4;
    return [[12 + r1 * Math.cos(t), 12 + r1 * Math.sin(t)], [12 + r2 * Math.cos(t), 12 + r2 * Math.sin(t)]];
  });
const RREZET_E_DIELLIT = rrezet(8, 9.2);
const DHEMBET = rrezet(6.4, 9.4);

// The path of "Rruga": from the lower circle right, a bend up on the right, back left, a bend up on the left, out to the upper circle,
// dashed (2 on, 3 off). Each dash is a short chord of the path.
const RRUGA_GJATESIA = 6 + 3 * Math.PI + 4 + 3 * Math.PI + 6;
function pikaERruges(d: number): Pika {
  const hark = 3 * Math.PI;
  if (d <= 6) return [8 + d, 19];
  d -= 6;
  if (d <= hark) { const t = Math.PI / 2 - d / 3; return [14 + 3 * Math.cos(t), 16 + 3 * Math.sin(t)]; }
  d -= hark;
  if (d <= 4) return [14 - d, 13];
  d -= 4;
  if (d <= hark) { const t = Math.PI / 2 + d / 3; return [10 + 3 * Math.cos(t), 10 + 3 * Math.sin(t)]; }
  d -= hark;
  return [10 + Math.min(d, 6), 7];
}
const VIZAT_E_RRUGES: Array<[Pika, Pika]> = [];
for (let d = 0; d + 2 <= RRUGA_GJATESIA; d += 5) VIZAT_E_RRUGES.push([pikaERruges(d), pikaERruges(d + 2)]);

const VIZATIMET = {
  // The four places.
  sot: (g: Stili) => <><Rreth q={[12, 12]} r={4} {...g} />{RREZET_E_DIELLIT.map(([a, b], j) => <Vije key={j} a={a} b={b} {...g} />)}</>,
  thesari: (g: Stili) => (
    <>
      <Linja pikat={[[6, 4], [18, 4], [21, 9], [12, 20], [3, 9]]} mbyllur {...g} />
      <Vije a={[3, 9]} b={[21, 9]} {...g} />
      <Linja pikat={[[9, 4], [12, 20], [15, 4]]} {...g} />
    </>
  ),
  rruga: (g: Stili) => <><Rreth q={[6, 19]} r={2} {...g} /><Rreth q={[18, 5]} r={2} {...g} />{VIZAT_E_RRUGES.map(([a, b], j) => <Vije key={j} a={a} b={b} {...g} />)}</>,
  biblioteka: (g: Stili) => (
    <>
      <Kuti x={4} y={4} w={4} h={16} {...g} />
      <Kuti x={10} y={4} w={4} h={16} {...g} />
      <Linja pikat={[[16, 5], [19.5, 4], [22, 19.5], [18.5, 20.5]]} mbyllur {...g} />
    </>
  ),
  /** A ring with eight teeth (not the rays of "Sot", so the two never look alike on one screen). */
  ingranazhi: (g: Stili) => <><Rreth q={[12, 12]} r={6} {...g} /><Rreth q={[12, 12]} r={2.4} {...g} />{DHEMBET.map(([a, b], j) => <Vije key={j} a={a} b={b} w={2.8} katror {...g} />)}</>,
  // Moving and closing.
  mbrapa: (g: Stili) => <Linja pikat={[[15, 5], [8, 12], [15, 19]]} {...g} />,
  para: (g: Stili) => <Linja pikat={[[9, 5], [16, 12], [9, 19]]} {...g} />,
  poshte: (g: Stili) => <Linja pikat={[[5, 9], [12, 16], [19, 9]]} {...g} />,
  mbyll: (g: Stili) => <><Vije a={[6, 6]} b={[18, 18]} {...g} /><Vije a={[18, 6]} b={[6, 18]} {...g} /></>,
  tripika: (g: Stili) => <><Rreth q={[5, 12]} r={2} plot {...g} /><Rreth q={[12, 12]} r={2} plot {...g} /><Rreth q={[19, 12]} r={2} plot {...g} /></>,
  // Doing.
  plus: (g: Stili) => <><Vije a={[12, 5]} b={[12, 19]} {...g} /><Vije a={[5, 12]} b={[19, 12]} {...g} /></>,
  minus: (g: Stili) => <Vije a={[5, 12]} b={[19, 12]} {...g} />,
  po: (g: Stili) => <Linja pikat={[[5, 12.5], [10, 17.5], [19, 7]]} {...g} />,
  kerko: (g: Stili) => <><Rreth q={[10.5, 10.5]} r={6} {...g} /><Vije a={[15, 15]} b={[20, 20]} {...g} /></>,
  shkarko: (g: Stili) => <><Vije a={[12, 4]} b={[12, 15]} {...g} /><Linja pikat={[[7, 10.5], [12, 15.5], [17, 10.5]]} {...g} /><Vije a={[5, 20]} b={[19, 20]} {...g} /></>,
  /** A sheet of paper that flies off: sending. */
  dergo: (g: Stili) => <><Linja pikat={[[3.5, 11], [20.5, 4], [14, 20.5], [11, 13.5]]} mbyllur {...g} /><Vije a={[11, 13.5]} b={[20.5, 4]} {...g} /></>,
  hiq: (g: Stili) => <><Vije a={[4.5, 7]} b={[19.5, 7]} {...g} /><Linja pikat={[[9, 7], [9.5, 4], [14.5, 4], [15, 7]]} {...g} /><Linja pikat={[[6.5, 7], [7.5, 20], [16.5, 20], [17.5, 7]]} {...g} /></>,
  ndrysho: (g: Stili) => <><Linja pikat={[[4.5, 19.5], [5.5, 15], [16, 4.5], [19.5, 8], [9, 18.5]]} mbyllur {...g} /><Vije a={[13.5, 7]} b={[17, 10.5]} {...g} /></>,
  // Things.
  libri: (g: Stili) => <><Linja pikat={[[12, 6.5], [8, 4.8], [3, 5], [3, 18], [8, 17.8], [12, 19.5], [16, 17.8], [21, 18], [21, 5], [16, 4.8]]} mbyllur {...g} /><Vije a={[12, 6.5]} b={[12, 19.5]} {...g} /></>,
  skedari: (g: Stili) => <><Linja pikat={[[6, 3.5], [14, 3.5], [18.5, 8], [18.5, 20.5], [6, 20.5]]} mbyllur {...g} /><Linja pikat={[[14, 3.5], [14, 8], [18.5, 8]]} {...g} /></>,
  shenimi: (g: Stili) => <><Kuti x={4.5} y={4} w={15} h={16} {...g} /><Vije a={[8.5, 9.5]} b={[15.5, 9.5]} {...g} /><Vije a={[8.5, 14]} b={[13, 14]} {...g} /></>,
  veprimi: (g: Stili) => <><Rreth q={[12, 12]} r={8} {...g} /><Linja pikat={[[8.5, 12.3], [11, 14.8], [15.7, 9.6]]} {...g} /></>,
  plani: (g: Stili) => <><Kuti x={4} y={4} w={6} h={6} {...g} /><Kuti x={14} y={4} w={6} h={6} {...g} /><Kuti x={4} y={14} w={6} h={6} {...g} /><Kuti x={14} y={14} w={6} h={6} {...g} /></>,
  ora: (g: Stili) => <><Rreth q={[12, 12]} r={8} {...g} /><Linja pikat={[[12, 7.5], [12, 12], [15.2, 14]]} {...g} /></>,
  qellimi: (g: Stili) => <><Rreth q={[12, 12]} r={8} {...g} /><Rreth q={[12, 12]} r={3.6} {...g} /></>,
} as const;

export type EmriIIkones = keyof typeof VIZATIMET;

/** One line icon. It is only a picture: the control around it carries the label for the screen reader. */
export const Ikona = memo(function Ikona({ emri, madhesia = 22, ngjyra = NGJYRA.vije }: { emri: EmriIIkones; madhesia?: number; ngjyra?: string }): ReactElement {
  return (
    <View style={{ width: madhesia, height: madhesia }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {VIZATIMET[emri]({ k: madhesia / 24, c: ngjyra })}
    </View>
  );
});

/** A drop of ink in the colour of a place: how an idea says where it lives. The place's name goes in the label of what holds it. */
export const PikaEBojes = memo(function PikaEBojes({ ngjyra, madhesia = 10 }: { ngjyra: string; madhesia?: number }): ReactElement {
  return (
    <View style={[s.pikaVendi, { width: madhesia * 1.3, height: madhesia * 1.4 }]} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={{ width: madhesia, height: madhesia, borderRadius: madhesia / 2, borderTopLeftRadius: 1, backgroundColor: ngjyra, transform: [{ rotate: '45deg' }] }} />
    </View>
  );
});

const s = StyleSheet.create({
  vije: { position: 'absolute' },
  rreth: { position: 'absolute', borderRadius: RREZE.rreth },
  kuti: { position: 'absolute', borderWidth: VIJA, borderRadius: 1 },
  pikaVendi: { alignItems: 'center', justifyContent: 'flex-end' },
});
