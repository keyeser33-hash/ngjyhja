import { useEffect, useRef } from 'react';
import type { ReactElement } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { HostInstance } from 'react-native';
import type { EmriIMendimit, HapjaNgaFigura, Mendimi } from '../kontrata/mesazhet';
import { Butoni, Grupi, PikaEBojes, Rresht } from '../kontrata/pamja';
import type { EmriIIkones } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, PERMBAJTJA_MAKS, SHKRONJA } from '../kontrata/tema';
import { KOHA_E_MBERRITJES_MS, perqendro, thuaj } from '../kontrata/zeri';
import type { AriIFigures, FjalaEArit, QielliIFigures } from './logjikaEMendimeve';

/** The book first: it is what most openings of the app are for. */
const RENDI: readonly { cka: Mendimi; ikona: EmriIIkones }[] = [
  { cka: 'libri', ikona: 'libri' },
  { cka: 'rruga', ikona: 'rruga' },
  { cka: 'biblioteka', ikona: 'biblioteka' },
  { cka: 'thesari', ikona: 'thesari' },
  { cka: 'cilesimet', ikona: 'ingranazhi' },
];

const NUK_U_HAP = 'Figura nuk u hap.';

/** The row that opened the place now in front. Kept outside the list: while a book is read there is no list. */
type EmriIRreshtit = HapjaNgaFigura | keyof AriIFigures;
let rreshtiQeHapi: EmriIRreshtit | null = null;
/** The living figure is home again: no row is waited for. */
export function harroRreshtin(): void { rreshtiQeHapi = null; }

/** The five thoughts as a plain list, for whenever the figure cannot give them: while it opens slowly, on a phone without 3D, when it did not
 *  open, and for someone who uses a screen reader. Same names and same places, so nothing is learnt twice. */
export function VendetNeListe(p: {
  emrat: Record<Mendimi, EmriIMendimit>; qielli: QielliIFigures | null; onHap: (cka: HapjaNgaFigura) => void;
  /** Today's reading in words: with the list as home the light that shows it is not here. */ dita: string | null;
  /** The still figure on top, when there is no living one to come. */ meFigure: boolean;
  /** A place stands over the list: only the figure stays in sight above it, where it is; the rows wait, unseen. */ vetemFigura: boolean;
  /** The figure did not open: this tries it again. */ onProvo?: (() => void) | null;
  siper: number; poshte: number;
  /** The stone, the rings and the seams in words, when there is no figure to touch for them (rule 140). */
  ari?: AriIFigures | null; onAri?: (ku: FjalaEArit['ku']) => void;
}): ReactElement {
  const q = p.qielli;
  const fshehur = p.vetemFigura && s.fshehur;
  // Said once for each time it did not open, not at every return from a place.
  const nukUHap = !!p.onProvo;
  const uTha = useRef(false);
  useEffect(() => {
    if (!nukUHap) uTha.current = false;
    else if (!p.vetemFigura && !uTha.current) { uTha.current = true; thuaj(NUK_U_HAP); }
  }, [nukUHap, p.vetemFigura]);
  // Back from a place, the screen reader stands on the row that opened it, not at the top of the screen.
  const rreshti = useRef<Partial<Record<EmriIRreshtit, HostInstance | null>>>({});
  const hap = (cka: HapjaNgaFigura) => { rreshtiQeHapi = cka; p.onHap(cka); };
  const hapArin = (cka: keyof AriIFigures, ku: FjalaEArit['ku']) => { rreshtiQeHapi = cka; p.onAri?.(ku); };
  useEffect(() => {
    const cka = rreshtiQeHapi;
    if (p.vetemFigura || cka === null) return undefined;
    rreshtiQeHapi = null;
    const t = setTimeout(() => perqendro(rreshti.current[cka] ?? null), KOHA_E_MBERRITJES_MS);
    return () => clearTimeout(t);
  }, [p.vetemFigura]);
  return (
    <ScrollView style={s.rrjedha} contentContainerStyle={[s.permbajtja, { paddingTop: p.siper + HAPESIRA.xl, paddingBottom: p.poshte + HAPESIRA.xl }]}>
      {p.meFigure && (
        <Image source={require('../../assets/bosh/figura.png')} style={s.figura} resizeMode="contain" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      )}
      {!!p.onProvo && (
        <View style={[s.gabimi, fshehur]}>
          <Text style={s.titulli} accessibilityRole="header">{NUK_U_HAP}</Text>
          <Butoni tekst="Provo përsëri" onPress={p.onProvo} />
        </View>
      )}
      <View style={[s.rreshtat, fshehur]}>
        {q !== null && (
          <Grupi>
            <Rresht
              ref={(x) => { rreshti.current.qielli = x; }}
              titulli={q.fjalia.teksti} nentitulli={q.fjalia.poshte || null} serif etiketa={q.fjalia.etiketa}
              para={q.fjalia.vendi === null ? undefined : <PikaEBojes ngjyra={NGJYRA_E_VENDIT[q.fjalia.vendi]} />}
              shigjete={q.veprimi !== null} onPress={q.veprimi === null ? undefined : () => hap('qielli')}
            />
          </Grupi>
        )}
        <Grupi>
          {RENDI.map(({ cka, ikona }) => {
            const e = p.emrat[cka];
            return <Rresht key={cka} ref={(x) => { rreshti.current[cka] = x; }} ikona={ikona} titulli={e.emri} serif={cka === 'libri'} vlera={e.poshte || null} etiketa={cka === 'rruga' && p.dita !== null ? `${e.emri}. ${p.dita}` : undefined} shigjete onPress={() => hap(cka)} />;
          })}
        </Grupi>
        {!!p.ari && (
          <Grupi>
            {(['guri', 'unaza', 'damari'] as const).map((cka) => {
              const f = p.ari?.[cka];
              return f ? <Rresht key={cka} ref={(x) => { rreshti.current[cka] = x; }} titulli={f.titulli} nentitulli={f.teksti} etiketa={`${f.titulli}. ${f.teksti}`} shigjete onPress={() => hapArin(cka, f.ku)} /> : null;
            })}
          </Grupi>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  rrjedha: { flex: 1, alignSelf: 'stretch' },
  permbajtja: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, gap: HAPESIRA.l },
  figura: { width: 168, height: 168, alignSelf: 'center' },
  rreshtat: { gap: HAPESIRA.l },
  fshehur: { opacity: 0 },
  gabimi: { alignItems: 'center', gap: HAPESIRA.m, paddingBottom: HAPESIRA.s },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.l, textAlign: 'center' },
});
