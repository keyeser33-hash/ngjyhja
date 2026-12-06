import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Depo } from '../kontrata/depo';
import type { Ide, Liber, Seanca } from '../kontrata/modeli';
import type { VazoNeFushe } from '../kontrata/plani';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { Bosh } from './Bosh';
import { Koka } from './Koka';
import { BOSH_HISTORIA_E_RE } from './kopjaBosh';
import { lartesiaEShtylles } from './logjika';
import {
  BOSH_HISTORIA, GABIM_HISTORIA, HISTORIA_U_HAP, PO_HAPET_HISTORIA, TITULLI_I_HISTORISE,
  etiketaEJaves, etiketaESipermeJaves, historiaEshteBosh, javetEHistorise, maksimumiIJaveve, muajtEHistorise, numratEHistorise,
  permbledhjaEGrafikut, rreshtiILibrit, rreshtiIMbaruar, tekstiKohes, tekstiKohesNgaSekondat, type JavaNeHistori, type MuajNeHistori, type NumratEHistorise,
} from './logjikaEHistorise';

type Gjendja =
  | { lloji: 'ngarkim' }
  | { lloji: 'gabim' }
  | { lloji: 'gati'; seancat: Seanca[]; javet: JavaNeHistori[]; muajt: MuajNeHistori[]; numrat: NumratEHistorise };

const SHTYLLA_MAKS = 88;
const NGA_FILLIMI = '1970-01-01T00:00:00.000Z';

export function EkraniHistoria(p: { depo: Depo; onMbrapa: () => void }): JSX.Element {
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
      const [seancat, librat, idete, veprime, vazot] = await Promise.all([
        depo.listoSeancat(NGA_FILLIMI), depo.listoLibrat(), depo.listoIdete(), depo.numeroPlanetEKryera(),
        depo.listoVazot().catch((e: unknown): VazoNeFushe[] => { console.warn('vazot nuk u lexuan', e); return []; }),
      ]);
      if (!gjalle.current || k !== nr.current) return;
      const libra: Liber[] = librat.map((x) => x.liber);
      const ide: Ide[] = idete.map((x) => x.ide);
      setG({
        lloji: 'gati', seancat,
        javet: javetEHistorise(seancat, tani),
        muajt: muajtEHistorise(seancat, libra, ide, vazot),
        numrat: numratEHistorise(seancat, libra, ide.length, veprime, tani, vazot),
      });
      AccessibilityInfo.announceForAccessibility(HISTORIA_U_HAP);
    } catch (e) {
      console.warn('Historia dështoi', e);
      if (!gjalle.current || k !== nr.current) return;
      setG({ lloji: 'gabim' });
      AccessibilityInfo.announceForAccessibility(GABIM_HISTORIA);
    }
  }, [depo]);

  // The screen mounts on each visit, so this reloads every time it is shown.
  useEffect(() => { void ngarko(); }, [ngarko]);

  return (
    <View style={s.ekrani}>
      <Koka titulli={TITULLI_I_HISTORISE} onMbrapa={onMbrapa} mbrapaTe="Sot" />
      {g.lloji === 'gati' && historiaEshteBosh(g.seancat, g.muajt) ? (
        <Bosh titulli={BOSH_HISTORIA_E_RE.titulli} teksti={BOSH_HISTORIA_E_RE.teksti} />
      ) : (
      <ScrollView contentContainerStyle={s.permbajtja}>
        {g.lloji === 'ngarkim' && (
          <View style={s.rreshtPritjes} accessibilityLiveRegion="polite">
            <ActivityIndicator color={NGJYRA.vije} />
            <Text style={s.teksti}>{PO_HAPET_HISTORIA}</Text>
          </View>
        )}
        {g.lloji === 'gabim' && (
          <View style={s.bllok}>
            <Text style={s.teksti} accessibilityRole="alert">{GABIM_HISTORIA}</Text>
            <Pressable onPress={() => void ngarko()} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Provo përsëri</Text>
            </Pressable>
          </View>
        )}
        {g.lloji === 'gati' && <Permbajtja g={g} />}
      </ScrollView>
      )}
    </View>
  );
}

function Numri(p: { vlera: string; etiketa: string }): JSX.Element {
  return (
    <View style={s.numri} accessible accessibilityLabel={`${p.etiketa} ${p.vlera}`}>
      <Text style={s.numriVlera}>{p.vlera}</Text>
      <Text style={s.numriEtiketa}>{p.etiketa}</Text>
    </View>
  );
}

function Permbajtja(p: { g: Extract<Gjendja, { lloji: 'gati' }> }): JSX.Element {
  const { javet, muajt, numrat, seancat } = p.g;
  const bosh = historiaEshteBosh(seancat, muajt);
  const maks = maksimumiIJaveve(javet);
  const permbledhja = permbledhjaEGrafikut(javet);
  return (
    <>
      <View style={s.numrat}>
        <Numri etiketa="Këtë javë" vlera={tekstiKohes(numrat.keteJave)} />
        <Numri etiketa="Këtë muaj" vlera={tekstiKohes(numrat.keteMuaj)} />
        <Numri etiketa="Libra të lexuar" vlera={String(numrat.libraTeLexuar)} />
        <Numri etiketa="Ide" vlera={String(numrat.ide)} />
      </View>
      <Text style={s.teksti} accessibilityLabel={`Veprime të bëra ${numrat.veprimeTeBera}`}>Veprime të bëra {numrat.veprimeTeBera}</Text>

      {bosh ? (
        <Text style={s.teksti}>{BOSH_HISTORIA}</Text>
      ) : (
        <>
          <View style={s.bllok}>
            <Text accessibilityRole="header" style={s.etikete}>12 javët e fundit</Text>
            <View style={s.grafiku}>
              {javet.map((x) => (
                <View key={x.dita} style={s.java} accessible accessibilityLabel={etiketaEJaves(x)}>
                  <Text style={[s.sipermja, x.eKetije && s.sipermjaKetije]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{etiketaESipermeJaves(x.minuta)}</Text>
                  <View style={s.shtyllaVend}>
                    <View style={[s.shtylla, x.eKetije && s.shtyllaKetije, { height: Math.max(3, Math.round(lartesiaEShtylles(x.minuta, maks) * SHTYLLA_MAKS)) }]} />
                  </View>
                  <Text style={[s.diteEtiketa, x.eKetije && s.diteEtiketaKetije]}>{x.nga.getDate()}</Text>
                </View>
              ))}
            </View>
            <Text style={s.vogel}>Çdo shtyllë është një javë, nga e hëna; numri poshtë është dita e së hënës.</Text>
            {permbledhja !== null && <Text style={s.vogel}>{permbledhja}</Text>}
          </View>

          <Text accessibilityRole="header" style={s.etikete}>Sipas muajve</Text>
          {muajt.map((m) => (
            <View key={m.celesi} style={s.bllok}>
              <View style={s.rreshtSpace}>
                <Text accessibilityRole="header" style={s.muajiTitulli}>{m.emri}</Text>
                {m.sekonda > 0 && <Text style={s.vogel}>{tekstiKohesNgaSekondat(m.sekonda)}</Text>}
              </View>
              {m.libra.map((l) => (
                <Text key={l.liberId} style={s.libri}>{rreshtiILibrit(l)}</Text>
              ))}
              {m.mbaruar.map((l) => (
                <Text key={`m${l.liberId}`} style={s.mbaruar}>{rreshtiIMbaruar(l)}</Text>
              ))}
            </View>
          ))}
        </>
      )}
    </>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  permbajtja: { padding: HAPESIRA.l, gap: HAPESIRA.xl, paddingBottom: HAPESIRA.xxl * 2 },
  bllok: { gap: HAPESIRA.m },
  rreshtPritjes: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, minHeight: PREKJA_MIN },
  rreshtSpace: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: HAPESIRA.m },
  etikete: { ...SHKRONJA.etikete, color: NGJYRA.horizont },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, flexShrink: 1 },
  vogel: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, alignSelf: 'flex-start', paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  numrat: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.m },
  numri: { flexGrow: 1, flexBasis: '45%', backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, padding: HAPESIRA.l, gap: HAPESIRA.xs },
  numriVlera: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  numriEtiketa: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  grafiku: { flexDirection: 'row', justifyContent: 'space-between', gap: 2 },
  java: { flex: 1, alignItems: 'center', gap: HAPESIRA.xs },
  sipermja: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs, minHeight: 16, alignSelf: 'stretch', textAlign: 'center' },
  sipermjaKetije: { color: NGJYRA.horizont, fontWeight: '600' },
  shtyllaVend: { height: SHTYLLA_MAKS, justifyContent: 'flex-end' },
  shtylla: { width: 14, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vijeHolle },
  shtyllaKetije: { backgroundColor: NGJYRA.horizont },
  diteEtiketa: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs },
  diteEtiketaKetije: { color: NGJYRA.horizont, fontWeight: '600' },
  muajiTitulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  libri: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  mbaruar: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
});
