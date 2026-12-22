import type { ReactElement } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { EmriIMendimit, HapjaNgaFigura, Mendimi } from '../kontrata/mesazhet';
import { Butoni, Grupi, PikaEBojes, Rresht } from '../kontrata/pamja';
import type { EmriIIkones } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, PERMBAJTJA_MAKS, SHKRONJA } from '../kontrata/tema';
import type { QielliIFigures } from './logjikaEMendimeve';

/** The book first: it is what most openings of the app are for. */
const RENDI: readonly { cka: Mendimi; ikona: EmriIIkones }[] = [
  { cka: 'libri', ikona: 'libri' },
  { cka: 'rruga', ikona: 'rruga' },
  { cka: 'biblioteka', ikona: 'biblioteka' },
  { cka: 'thesari', ikona: 'thesari' },
  { cka: 'cilesimet', ikona: 'ingranazhi' },
];

/** The five thoughts as a plain list, for whenever the figure cannot give them: while it opens slowly, on a phone without 3D, when it did not
 *  open, and for someone who uses a screen reader. Same names and same places, so nothing is learnt twice. */
export function VendetNeListe(p: {
  emrat: Record<Mendimi, EmriIMendimit>; qielli: QielliIFigures | null; onHap: (cka: HapjaNgaFigura) => void;
  /** The still figure on top, when there is no living one to come. */ meFigure: boolean;
  /** A place stands over the list: only the figure stays in sight above it, where it is; the rows wait, unseen. */ vetemFigura: boolean;
  /** What happened, when the figure did not open: a title and the way to try again. */ gabimi?: { titulli: string; teksti: string; onProvo: () => void } | null;
  siper: number; poshte: number;
}): ReactElement {
  const q = p.qielli;
  const fshehur = p.vetemFigura && s.fshehur;
  return (
    <ScrollView style={s.rrjedha} contentContainerStyle={[s.permbajtja, { paddingTop: p.siper + HAPESIRA.xl, paddingBottom: p.poshte + HAPESIRA.xl }]}>
      {p.meFigure && (
        <Image source={require('../../assets/bosh/figura.png')} style={s.figura} resizeMode="contain" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      )}
      {!!p.gabimi && (
        <View style={[s.gabimi, fshehur]}>
          <Text style={s.titulli} accessibilityRole="header">{p.gabimi.titulli}</Text>
          <Text style={s.teksti} accessibilityRole="alert">{p.gabimi.teksti}</Text>
          <Butoni tekst="Provo përsëri" onPress={p.gabimi.onProvo} />
        </View>
      )}
      <View style={[s.rreshtat, fshehur]}>
        {q !== null && (
          <Grupi>
            <Rresht
              titulli={q.fjalia.teksti} nentitulli={q.fjalia.poshte || null} serif etiketa={q.fjalia.etiketa}
              para={q.fjalia.vendi === null ? undefined : <PikaEBojes ngjyra={NGJYRA_E_VENDIT[q.fjalia.vendi]} />}
              shigjete={q.veprimi !== null} onPress={q.veprimi === null ? undefined : () => p.onHap('qielli')}
            />
          </Grupi>
        )}
        <Grupi>
          {RENDI.map(({ cka, ikona }) => {
            const e = p.emrat[cka];
            return <Rresht key={cka} ikona={ikona} titulli={e.emri} serif={cka === 'libri'} vlera={e.poshte || null} shigjete onPress={() => p.onHap(cka)} />;
          })}
        </Grupi>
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
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, lineHeight: 21, textAlign: 'center' },
});
