import { useCallback, useDeferredValue, useEffect, useRef, useState, type JSX } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Depo, PlanNeRruge } from '../kontrata/depo';
import { useDitaERe } from '../kontrata/dita';
import type { Ide, Liber, Seanca } from '../kontrata/modeli';
import type { VazoNeFushe } from '../kontrata/plani';
import { bashkoPerZe } from '../kontrata/ndihmese';
import { Gabimi, Grupi, Ikona, Pritja, Rresht, Seksion, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, RREZE, SHKALLA_MAKS, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { Bosh } from './Bosh';
import { Koka } from './Koka';
import { BOSH_HISTORIA_E_RE } from './kopjaBosh';
import { lartesiaEShtylles } from './logjika';
import {
  GABIM_HISTORIA, HISTORIA_U_HAP, NGA_FILLIMI, PO_HAPET_HISTORIA, TITULLI_I_HISTORISE,
  emratEHequr, etiketaEJaves, etiketatEMuajve, historiaEshteBosh, javetEHistorise, maksimumiIJaveve, muajtEHistorise, muajtSePari, numratEHistorise,
  permbledhjaEGrafikut, rreshtiILibrit, rreshtiIMbaruar, tekstiKohes, tekstiKohesNgaSekondat, vleraELibrit, type JavaNeHistori, type MuajNeHistori, type NumratEHistorise,
} from './logjikaEHistorise';

type Gjendja =
  | { lloji: 'ngarkim' }
  | { lloji: 'gabim' }
  | { lloji: 'gati'; seancat: Seanca[]; javet: JavaNeHistori[]; muajt: MuajNeHistori[]; numrat: NumratEHistorise };

const SHTYLLA_MAKS = 88;

export function EkraniHistoria(p: { depo: Depo; onMbrapa: () => void; /** Opened from the figure's rings: back returns there, not to Sot. */ ngaFigura?: boolean }): JSX.Element {
  const { depo, onMbrapa } = p;
  const [g, setG] = useState<Gjendja>({ lloji: 'ngarkim' });
  const gjalle = useRef(true);
  const nr = useRef(0);

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarko = useCallback(async () => {
    const k = ++nr.current;
    setG({ lloji: 'ngarkim' });
    try {
      const tani = new Date();
      // Every session, not a window: the history lists months back to the first one, and a cut month would show a smaller time (rule 40).
      // Pots only add the books that were read and later removed from the shelf; without them the rest of the history still opens.
      const [seancat, librat, idete, veprime, vazot, planet, gjurmet] = await Promise.all([
        depo.listoSeancat(NGA_FILLIMI), depo.listoLibrat(), depo.listoIdete(), depo.numeroPlanetEKryera(),
        depo.listoVazot().catch((e: unknown): VazoNeFushe[] => { console.warn('vazot nuk u lexuan', e); return []; }),
        // Only for the names of removed books: without them they stay unnamed, and the history still opens.
        depo.listoPlanet().catch((e: unknown): PlanNeRruge[] => { console.warn('veprimet nuk u lexuan', e); return []; }),
        // The finished books as the figure's rings count them, also those taken off the shelf.
        depo.merrGjurmetELeximit().catch((e: unknown): null => { console.warn('gjurmët nuk u lexuan', e); return null; }),
      ]);
      if (!gjalle.current || k !== nr.current) return;
      const libra: Liber[] = librat.map((x) => x.liber);
      const ide: Ide[] = idete.map((x) => x.ide);
      setG({
        lloji: 'gati', seancat,
        javet: javetEHistorise(seancat, tani),
        muajt: muajtEHistorise(seancat, libra, ide, vazot, emratEHequr([
          ...planet, ...idete.map((x) => ({ liberId: x.ide.liberId, titulliLibrit: x.titulliLibrit })),
        ]), gjurmet?.mbaruarTeHequr),
        numrat: numratEHistorise(seancat, libra, ide.length, veprime, tani, vazot, gjurmet?.mbaruar.length ?? null),
      });
      thuaj(HISTORIA_U_HAP);
    } catch (e) {
      console.warn('Historia dështoi', e);
      if (!gjalle.current || k !== nr.current) return;
      setG({ lloji: 'gabim' });
    }
  }, [depo]);

  // The screen mounts on each visit, so this reloads every time it is shown.
  useEffect(() => { void ngarko(); }, [ngarko]);
  useDitaERe(() => void ngarko());

  return (
    <View style={faqja.ekrani}>
      <Koka titulli={TITULLI_I_HISTORISE} onMbrapa={onMbrapa} mbrapaTe={p.ngaFigura ? undefined : 'Sot'} />
      {g.lloji === 'gabim' && <Gabimi tekst={GABIM_HISTORIA} onProvo={() => void ngarko()} neQender />}
      {g.lloji === 'gati' && historiaEshteBosh(g.seancat, g.muajt) && <Bosh titulli={BOSH_HISTORIA_E_RE.titulli} teksti={BOSH_HISTORIA_E_RE.teksti} />}
      {g.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa={PO_HAPET_HISTORIA} sa={5} /></View>}
      {g.lloji === 'gati' && !historiaEshteBosh(g.seancat, g.muajt) && (
        <ScrollView contentContainerStyle={faqja.permbajtja}><Permbajtja g={g} /></ScrollView>
      )}
    </View>
  );
}

function Permbajtja(p: { g: Extract<Gjendja, { lloji: 'gati' }> }): JSX.Element {
  const { javet, numrat } = p.g;
  // The chart, the numbers and the last year stand there at once; the older months are drawn after them, unseen, below.
  const muajt = useDeferredValue(p.g.muajt, muajtSePari(p.g.muajt));
  const maks = maksimumiIJaveve(javet);
  const permbledhja = permbledhjaEGrafikut(javet);
  const muajt12 = etiketatEMuajve(javet);
  const lartesite = javet.map((x) => Math.max(4, Math.round(lartesiaEShtylles(x.minuta, maks) * SHTYLLA_MAKS)));
  const numri = (titulli: string, vlera: string) => <Rresht titulli={titulli} etiketa={`${titulli} ${vlera}`} pas={<Text style={s.vlera}>{vlera}</Text>} />;
  return (
    <>
      <Seksion titulli="12 javët e fundit">
        <View style={s.grafiku}>
          {javet.map((x, k) => (
            <View key={x.dita} style={x.eKetije ? s.javaETanishme : s.java} accessible accessibilityLabel={etiketaEJaves(x)}>
              <View style={s.shtyllaVend}>
                {/* only this week says its time, on its own bar: hours over minutes, so it stays as narrow as the column */}
                {x.eKetije && x.minuta > 0 && <Text style={s.koha} maxFontSizeMultiplier={SHKALLA_MAKS}>{tekstiKohes(x.minuta).replace(' orë ', ' orë\n')}</Text>}
                <View style={[s.shtylla, x.minuta > 0 && s.shtyllaPlot, x.eKetije && x.minuta > 0 && s.shtyllaKetije, { height: lartesite[k] }]} />
              </View>
              <View style={s.muajiVendi}><Text style={s.muaji} maxFontSizeMultiplier={SHKALLA_MAKS}>{muajt12[k]}</Text></View>
            </View>
          ))}
        </View>
        {permbledhja !== null && <Text style={faqja.teksti}>{permbledhja}</Text>}
      </Seksion>

      <Grupi>
        {numri('Këtë javë', tekstiKohes(numrat.keteJave))}
        {numri('Këtë muaj', tekstiKohes(numrat.keteMuaj))}
        {numri('Libra të lexuar', String(numrat.libraTeLexuar))}
        {numri('Ide', String(numrat.ide))}
        {numri('Veprime të bëra', String(numrat.veprimeTeBera))}
      </Grupi>

      {muajt.map((m) => (
        <Seksion key={m.celesi} titulli={m.emri} djathtas={m.sekonda > 0 ? tekstiKohesNgaSekondat(m.sekonda) : undefined}>
          <Grupi>
            {m.libra.map((l) => <Rresht key={l.liberId} serif titulli={l.titulli} vlera={vleraELibrit(l)} etiketa={bashkoPerZe(rreshtiILibrit(l))} />)}
            {m.mbaruar.map((l) => <Rresht key={`m${l.liberId}`} serif titulli={l.titulli} nentitulli={`E mbarove më ${l.data}`} etiketa={bashkoPerZe(rreshtiIMbaruar(l))} pas={<Ikona emri="po" madhesia={20} ngjyra={NGJYRA.duart} />} />)}
          </Grupi>
        </Seksion>
      ))}
    </>
  );
}

const s = StyleSheet.create({
  vlera: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 24, flexShrink: 1, maxWidth: '55%', textAlign: 'right' },
  grafiku: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2 },
  java: { flex: 1, alignItems: 'center', gap: HAPESIRA.xs },
  /** As wide as its time, so the number never reaches over last week's bar. */
  javaETanishme: { minWidth: 28, alignItems: 'center', gap: HAPESIRA.xs },
  koha: { textAlign: 'center', color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.xs, lineHeight: 15, fontWeight: '600' },
  shtyllaVend: { minHeight: SHTYLLA_MAKS, gap: HAPESIRA.xs, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' },
  shtylla: { width: 14, borderRadius: RREZE.s / 2, backgroundColor: NGJYRA.shteg },
  shtyllaPlot: { backgroundColor: NGJYRA.vijeZbehte },
  shtyllaKetije: { backgroundColor: NGJYRA.horizont },
  /** Wider than a bar's column (20 px on a small phone), so a month is never cut. */
  muajiVendi: { width: 44, minHeight: 16, alignItems: 'center' },
  muaji: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs },
});
