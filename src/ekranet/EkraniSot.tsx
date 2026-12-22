import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { BackHandler, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { QELLIMI_BAZE, type Depo, type LiberNeRaft, type RikujtimetESotme } from '../kontrata/depo';
import { useDitaERe } from '../kontrata/dita';
import type { Id, Ide, Seanca } from '../kontrata/modeli';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { pasRikujtimit } from '../kontrata/ndihmese';
import { Butoni, Cifti, Fleta, Gabimi, Grupi, Njoftimi, PikaEBojes, Pritja, Rresht, Seksion, VijaEEcurise, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, RREZE, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { ChipetEQellimit } from './ChipetEQellimit';
import { FletaEVeprimit } from './FletaEVeprimit';
import { Koka } from './Koka';
import {
  FJALI_E_SHKURTER, GABIM_IDEJE, GABIM_LEXIMI, GABIM_QELLIMI, GABIM_RIKUJTIMI, GABIM_SOT, LIBER_I_HEQUR, diteRresht, etiketaEShtylles, ideaESotme,
  lartesiaEShtylles, maksimumiIJaves, mbrapaNeQellim, minutatESotme, ngaPerSeancat, njoftimiPasRikujtimit, pasRikujtimitLista, perqindjaPerKarten, pjesaEQellimit, shtyllatEJaves,
  tekstiBoshIIdeve, tekstiDiteveRresht, tekstiQellimit, vendiPerRikujtim,
} from './logjika';
import { tekstiKohes } from './logjikaEHistorise';
import { emriIVendit } from './logjikaEVendeve';
import { rreshtiIGurit } from './logjikaECilesimeve';

type Leximi = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; seancat: Seanca[]; qellimi: number; tani: Date };
type Idete = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; r: RikujtimetESotme };

const SHTYLLA_MAKS = 72;

export function EkraniSot(p: { depo: Depo; vazhdo: LiberNeRaft | null; onVazhdo: (liberId: Id) => void; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onHistoria: () => void; onMbrapa: () => void; /** Opened from its row in Rruga: back goes there. */ mbrapaTe?: string;
  /** Phase 8: the stone the scene has shown (its own words), or null when it has not shown one yet. */
  guri: { emri: string; pershkrimi: string } | null }): JSX.Element {
  const { depo, vazhdo, onVazhdo, onHapTe, onHistoria, onMbrapa } = p;
  const guri = rreshtiIGurit(p.guri);
  const [leximi, setLeximi] = useState<Leximi>({ lloji: 'ngarkim' });
  const [idete, setIdete] = useState<Idete>({ lloji: 'ngarkim' });
  const [fleta, setFleta] = useState(false);
  const [zene, setZene] = useState(false);
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  const [gabimiIRikujtimit, setGabimiIRikujtimit] = useState<string | null>(null);
  const [zeneIdete, setZeneIdete] = useState(false);
  const [veprimIde, setVeprimIde] = useState<Ide | null>(null);
  const gjalle = useRef(true);
  const nrLeximi = useRef(0);
  const nrIdete = useRef(0);
  const zeneRef = useRef(false);
  const rikujtimiRef = useRef(false);
  const fletaRef = useRef(false);
  fletaRef.current = fleta;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarkoLeximin = useCallback(async () => {
    const nr = ++nrLeximi.current;
    setLeximi({ lloji: 'ngarkim' });
    try {
      const tani = new Date();
      const [seancat, qellimi] = await Promise.all([depo.listoSeancat(ngaPerSeancat(tani)), depo.merrQellimin()]);
      if (gjalle.current && nr === nrLeximi.current) setLeximi({ lloji: 'gati', seancat, qellimi, tani });
    } catch (e) {
      console.warn('Leximi i sotëm dështoi', e);
      if (gjalle.current && nr === nrLeximi.current) setLeximi({ lloji: 'gabim' });
    }
  }, [depo]);

  const ngarkoIdete = useCallback(async (): Promise<RikujtimetESotme | null> => {
    const nr = ++nrIdete.current;
    setIdete({ lloji: 'ngarkim' });
    try {
      const r = await depo.rikujtimet(new Date().toISOString());
      if (!gjalle.current || nr !== nrIdete.current) return null;
      setIdete({ lloji: 'gati', r });
      return r;
    } catch (e) {
      console.warn('Idetë e sotme dështuan', e);
      if (gjalle.current && nr === nrIdete.current) setIdete({ lloji: 'gabim' });
      return null;
    }
  }, [depo]);

  // The screen mounts on each visit, so this reloads every time it is shown.
  useEffect(() => { void ngarkoLeximin(); void ngarkoIdete(); }, [ngarkoLeximin, ngarkoIdete]);
  useDitaERe(() => { void ngarkoLeximin(); void ngarkoIdete(); });

  const mbyllFleten = useCallback(() => {
    if (zeneRef.current) return;
    setFleta(false);
    setGabimiIFletes(null);
  }, []);

  // Android back closes the goal sheet first (rule 15), only while it is open.
  useEffect(() => {
    if (!fleta || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const r = mbrapaNeQellim(fletaRef.current, zeneRef.current);
      if (r.mbyll) mbyllFleten();
      return r.konsumo;
    });
    return () => ab.remove();
  }, [fleta, mbyllFleten]);

  const zgjidhQellimin = useCallback(async (minuta: number) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.ruajQellimin(minuta);
      if (gjalle.current) {
        setLeximi((l) => (l.lloji === 'gati' ? { ...l, qellimi: minuta } : l));
        setFleta(false);
      }
    } catch (e) {
      console.warn('ruajQellimin dështoi', e);
      if (gjalle.current) setGabimiIFletes(GABIM_QELLIMI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo]);

  const rikujto = useCallback(async (eMbajMend: boolean) => {
    if (rikujtimiRef.current || idete.lloji !== 'gati') return;
    const aktuale = ideaESotme(idete.r);
    if (aktuale === null) return;
    rikujtimiRef.current = true;
    setZeneIdete(true);
    setGabimiIRikujtimit(null);
    try {
      await depo.ruajRikujtimin(pasRikujtimit(aktuale.ide.rikujtim, eMbajMend, new Date()));
      if (!gjalle.current) return;
      const mbetur = pasRikujtimitLista(idete.r, aktuale.ide.ide.id);
      if (mbetur.sot.length > 0) setIdete({ lloji: 'gati', r: mbetur });
      const tani = mbetur.sot.length > 0 ? mbetur : await ngarkoIdete(); // the next date may have changed
      if (tani !== null) thuaj(njoftimiPasRikujtimit(tani)); // the button stays where it is while the sentence over it changes
    } catch (e) {
      console.warn('ruajRikujtimin dështoi', e);
      if (gjalle.current) setGabimiIRikujtimit(GABIM_RIKUJTIMI);
    } finally {
      rikujtimiRef.current = false;
      if (gjalle.current) setZeneIdete(false);
    }
  }, [depo, idete, ngarkoIdete]);

  const eMbuluar = fleta || veprimIde !== null;
  /** Neither part opened: one sentence and one button, not the same pair twice. */
  const asgjeSot = leximi.lloji === 'gabim' && idete.lloji === 'gabim';
  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={eMbuluar ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={eMbuluar}>
        <Koka titulli="Sot" onMbrapa={onMbrapa} mbrapaTe={p.mbrapaTe} />
        <ScrollView contentContainerStyle={faqja.permbajtja}>
          {asgjeSot
            ? <Gabimi tekst={GABIM_SOT} onProvo={() => { void ngarkoLeximin(); void ngarkoIdete(); }} />
            : <PjesaELeximit l={leximi} onProvo={() => void ngarkoLeximin()} />}
          {!asgjeSot && <PjesaEIdese i={idete} zene={zeneIdete} gabimi={gabimiIRikujtimit} onRikujto={(b) => void rikujto(b)} onHapTe={onHapTe} onVeprim={setVeprimIde} onProvo={() => void ngarkoIdete()} />}
          {leximi.lloji === 'gati' && <Java seancat={leximi.seancat} tani={leximi.tani} />}
          <Grupi>
            {vazhdo !== null && (
              <Rresht ikona="libri" titulli={`Vazhdo «${vazhdo.liber.titulli}»`} vlera={perqindjaPerKarten(vazhdo.pozicioni)} shigjete onPress={() => onVazhdo(vazhdo.liber.id)} etiketa={`Vazhdo leximin e «${vazhdo.liber.titulli}», ${perqindjaPerKarten(vazhdo.pozicioni)}`} />
            )}
            {leximi.lloji === 'gati' && (
              <Rresht ikona="qellimi" titulli="Qëllimi ditor" vlera={`${leximi.qellimi} min`} shigjete onPress={() => { setGabimiIFletes(null); setFleta(true); }} etiketa={`Qëllimi, ${leximi.qellimi} minuta. Ndryshoje`} />
            )}
            <Rresht ikona="ora" titulli="Historia e leximit" shigjete onPress={onHistoria} />
          </Grupi>
          {guri !== null && (
            <Seksion titulli={`Guri yt: ${guri.emri}`}>
              {guri.pershkrimi !== '' && <Text style={s.guri}>{guri.pershkrimi}</Text>}
            </Seksion>
          )}
        </ScrollView>
      </View>

      {veprimIde !== null && <FletaEVeprimit depo={depo} ide={veprimIde} onMbyll={() => setVeprimIde(null)} />}
      {fleta && (
        <Fleta onMbyll={mbyllFleten} titulli="Qëllimi ditor">
          <ChipetEQellimit qellimi={leximi.lloji === 'gati' ? leximi.qellimi : QELLIMI_BAZE} zene={zene} onZgjidh={(m) => void zgjidhQellimin(m)} />
          {gabimiIFletes !== null && <Njoftimi tekst={gabimiIFletes} />}
          <Butoni tekst="Anulo" onPress={mbyllFleten} caktivizuar={zene} />
        </Fleta>
      )}
    </View>
  );
}

/** Today's reading: how much of the goal, as one line that fills. */
function PjesaELeximit(p: { l: Leximi; onProvo: () => void }): JSX.Element {
  const { l } = p;
  if (l.lloji === 'ngarkim') return <Pritja etiketa="Po hapet leximi i sotëm…" sa={1} />;
  if (l.lloji === 'gabim') return <Gabimi tekst={GABIM_LEXIMI} onProvo={p.onProvo} />;
  const minuta = minutatESotme(l.seancat, l.tani);
  const rresht = tekstiDiteveRresht(diteRresht(l.seancat, l.tani));
  const tekst = tekstiQellimit(minuta, l.qellimi);
  return (
    <View style={s.leximi}>
      <View style={s.leximiKreu}>
        <Text style={s.qellimi} accessibilityRole="header" accessibilityLabel={`Sot ${tekst}`}>{tekst}</Text>
        {rresht !== null && <Text style={faqja.vogel}>{rresht}</Text>}
      </View>
      <View accessible accessibilityRole="progressbar" accessibilityLabel="Leximi i sotëm" accessibilityValue={{ min: 0, max: l.qellimi, now: Math.min(minuta, l.qellimi) }}>
        <VijaEEcurise pjesa={pjesaEQellimit(minuta, l.qellimi)} ngjyra={NGJYRA.horizont} trashesia={6} />
      </View>
    </View>
  );
}

/** The one big thing of the place: a sentence to remember, and what to answer. */
function PjesaEIdese(p: {
  i: Idete; zene: boolean; gabimi: string | null; onRikujto: (eMbajMend: boolean) => void;
  onHapTe: (liberId: Id, te: VendiNeLiber) => void; onVeprim: (ide: Ide) => void; onProvo: () => void;
}): JSX.Element {
  const { i } = p;
  if (i.lloji === 'ngarkim') return <Pritja etiketa="Po hapen idetë…" forma="karta" />;
  if (i.lloji === 'gabim') return <Gabimi tekst={GABIM_IDEJE} onProvo={p.onProvo} />;
  const a = ideaESotme(i.r);
  if (a === null) {
    return (
      <Seksion titulli="Ideja e ditës">
        <Text style={s.guri}>{tekstiBoshIIdeve(i.r)}</Text>
      </Seksion>
    );
  }
  const te = vendiPerRikujtim(a.ide);
  const { ide } = a.ide;
  const titulli = a.ide.titulliLibrit === null ? LIBER_I_HEQUR : (a.ide.titulliLibrit.trim() || 'Pa titull');
  return (
    <Seksion titulli="Ideja e ditës" djathtas={a.numri ?? undefined}>
      <View style={s.karta}>
        <Text style={ide.teksti.length <= FJALI_E_SHKURTER ? s.fjaliaEMadhe : faqja.fjalia}>{ide.teksti}</Text>
        <View style={s.burimi}>
          <PikaEBojes ngjyra={NGJYRA_E_VENDIT[ide.vendi]} />
          <Text style={[faqja.vogel, s.burimiTekst]}>{`${emriIVendit(ide.vendi)} · ${titulli}`}</Text>
        </View>
        {p.gabimi !== null && <Njoftimi tekst={p.gabimi} />}
        <Cifti>
          <Butoni tekst="E mbaj mend" lloji="kryesor" onPress={() => p.onRikujto(true)} zene={p.zene} />
          <Butoni tekst="Përsërite" onPress={() => p.onRikujto(false)} zene={p.zene} />
        </Cifti>
        <View style={s.meTej}>
          <Butoni tekst="Ktheje në veprim" lloji="qete" ikona="veprimi" onPress={() => p.onVeprim(ide)} />
          {te !== null && <Butoni tekst="Hap te libri" lloji="qete" ikona="libri" onPress={() => p.onHapTe(ide.liberId, te)} />}
        </View>
      </View>
    </Seksion>
  );
}

function Java(p: { seancat: Seanca[]; tani: Date }): JSX.Element {
  const sh = shtyllatEJaves(p.seancat, p.tani);
  const maks = maksimumiIJaves(sh);
  const gjithsej = sh.reduce((t, x) => t + x.minuta, 0);
  return (
    <Seksion titulli="Java" djathtas={gjithsej > 0 ? tekstiKohes(gjithsej) : undefined}>
      <View style={s.java}>
        {sh.map((x, k) => (
          <View key={x.dita} style={s.dita} accessible accessibilityLabel={etiketaEShtylles(x, k)}>
            <View style={s.shtyllaVend}>
              <View style={[s.shtylla, x.minuta > 0 && s.shtyllaPlot, x.sot && s.shtyllaSot, { height: Math.max(4, Math.round(lartesiaEShtylles(x.minuta, maks) * SHTYLLA_MAKS)) }]} />
            </View>
            <Text style={[s.diteEtiketa, x.sot && s.diteEtiketaSot]}>{x.etiketa}</Text>
          </View>
        ))}
      </View>
    </Seksion>
  );
}

const s = StyleSheet.create({
  leximi: { gap: HAPESIRA.m },
  leximiKreu: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: HAPESIRA.m },
  /** Quiet, like the title of a part: the sentence below is the one big thing here. */
  qellimi: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 25, flexShrink: 1 },
  guri: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  karta: { backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, padding: HAPESIRA.xl - 4, paddingBottom: HAPESIRA.s, gap: HAPESIRA.l },
  fjaliaEMadhe: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: 26, lineHeight: 37 },
  burimi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  burimiTekst: { flex: 1 },
  meTej: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: NGJYRA.ndarese, paddingTop: HAPESIRA.xs },
  java: { flexDirection: 'row', justifyContent: 'space-between', gap: HAPESIRA.s },
  dita: { flex: 1, alignItems: 'center', gap: HAPESIRA.s },
  shtyllaVend: { height: SHTYLLA_MAKS, justifyContent: 'flex-end' },
  shtylla: { width: 22, borderRadius: RREZE.s / 2, backgroundColor: NGJYRA.shteg },
  shtyllaPlot: { backgroundColor: NGJYRA.vijeZbehte },
  shtyllaSot: { backgroundColor: NGJYRA.horizont },
  diteEtiketa: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs },
  diteEtiketaSot: { color: NGJYRA.horizont, fontWeight: '600' },
});
