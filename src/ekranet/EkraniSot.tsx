import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { BackHandler, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { QELLIMI_BAZE, type Depo, type IdePerRikujtim, type LiberNeRaft, type RikujtimetESotme } from '../kontrata/depo';
import { useDitaERe } from '../kontrata/dita';
import type { Vendi } from '../kontrata/mesazhet';
import type { Id, Ide, Seanca } from '../kontrata/modeli';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { pasRikujtimit } from '../kontrata/ndihmese';
import { useLexuesiIEkranit } from '../kontrata/levizja';
import { edhePak, pasPergjigjes, pasZhberjes, porcioniIVlefshem, saPerSot, type Porcioni } from '../kontrata/porcioni';
import { Butoni, Cifti, Fleta, Gabimi, Grupi, Njoftimi, PikaEBojes, Pritja, Rresht, Seksion, VijaEEcurise, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, PERMBAJTJA_MAKS, RREZE, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { ChipetEQellimit } from './ChipetEQellimit';
import { FletaEVeprimit } from './FletaEVeprimit';
import { Koka } from './Koka';
import {
  FJALI_E_SHKURTER, GABIM_IDEJE, GABIM_LEXIMI, GABIM_QELLIMI, GABIM_RIKUJTIMI, GABIM_SOT, diteRresht, emriILibritTe, etiketaEShtylles,
  lartesiaEShtylles, maksimumiIJaves, mbrapaNeQellim, minutatESotme, ngaPerSeancat, pasRikujtimitLista, perqindjaPerKarten, pjesaEQellimit, shtyllatEJaves,
  tekstiBoshIIdeve, tekstiDiteveRresht, tekstiQellimit, vendiPerRikujtim,
} from './logjika';
import { tekstiKohes } from './logjikaEHistorise';
import { emriIVendit } from './logjikaEVendeve';
import { rreshtiIGurit } from './logjikaEGurit';
import {
  AFATI_ZHBERJES_ME_ZE_MS, AFATI_ZHBERJES_MS, EDHE_PAK, E_MESOVE, GABIM_ZHBERJA, MJAFTON_PER_SOT, PERGJIGJJA_U_RUAJT, PERGJIGJJA_U_ZHBE,
  TE_TJERAT_VIJNE, ZHBEJ, ditaEIdese, listaPasZhberjes, njoftimiIDites,
} from './logjikaESotit';

type Leximi = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; seancat: Seanca[]; qellimi: number; tani: Date };
type Idete = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; r: RikujtimetESotme };

/** The last answer, while it can still be undone: the idea as it was before it. */
type Zhberja = { ide: IdePerRikujtim; mesuar: boolean };

const SHTYLLA_MAKS = 72;

export function EkraniSot(p: { depo: Depo; vazhdo: LiberNeRaft | null; onVazhdo: (liberId: Id) => void; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onHistoria: () => void; onMbrapa: () => void; /** Opened from its row in Rruga: back goes there. */ mbrapaTe?: string;
  /** All the reader's drops of ink, oldest first: what the stone's words count; null until known. */
  pikat: readonly Vendi[] | null }): JSX.Element {
  const { depo, vazhdo, onVazhdo, onHapTe, onHistoria, onMbrapa } = p;
  const guri = useMemo(() => rreshtiIGurit(p.pikat), [p.pikat]);
  const [porcioni, setPorcioni] = useState<Porcioni | null>(null);
  const [zhberja, setZhberja] = useState<Zhberja | null>(null);
  const [gabimiIZhberjes, setGabimiIZhberjes] = useState(false);
  const meZe = useLexuesiIEkranit();
  const porcioniRef = useRef<Porcioni | null>(null);
  const leximiIPorcionit = useRef<Promise<void> | null>(null);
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

  /** Read once per visit; from then on the screen's own count is the newer one. When it cannot be read the portion lives on the screen only. */
  const lexoPorcionin = useCallback((): Promise<void> => (leximiIPorcionit.current ??= (async () => {
    try {
      porcioniRef.current = porcioniIVlefshem((await depo.merrPreferencat()).porcioni);
      if (gjalle.current) setPorcioni(porcioniRef.current);
    } catch (e) { console.warn('Porcioni nuk u lexua', e); }
  })()), [depo]);

  /** Also after the screen was left: an answer that was written counts. */
  const vendosPorcionin = useCallback((x: Porcioni) => {
    porcioniRef.current = x;
    if (gjalle.current) setPorcioni(x);
    void (async () => {
      try { await depo.ndryshoPreferencat({ porcioni: x }); } catch (e) { console.warn('Porcioni nuk u ruajt', e); }
    })();
  }, [depo]);

  const ngarkoIdete = useCallback(async (): Promise<RikujtimetESotme | null> => {
    const nr = ++nrIdete.current;
    setIdete({ lloji: 'ngarkim' });
    try {
      const [r] = await Promise.all([depo.rikujtimet(new Date().toISOString()), lexoPorcionin()]);
      if (!gjalle.current || nr !== nrIdete.current) return null;
      setIdete({ lloji: 'gati', r });
      return r;
    } catch (e) {
      console.warn('Idetë e sotme dështuan', e);
      if (gjalle.current && nr === nrIdete.current) setIdete({ lloji: 'gabim' });
      return null;
    }
  }, [depo, lexoPorcionin]);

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
    const aktuale = ditaEIdese(idete.r, porcioniRef.current, new Date());
    if (aktuale.lloji !== 'ide') return;
    rikujtimiRef.current = true;
    setZeneIdete(true);
    setGabimiIRikujtimit(null);
    setGabimiIZhberjes(false);
    try {
      const i = aktuale.ide;
      const ri = pasRikujtimit(i.rikujtim, eMbajMend, new Date());
      await depo.ruajRikujtimin(ri);
      vendosPorcionin(pasPergjigjes(porcioniRef.current, new Date()));
      if (!gjalle.current) return;
      const mesuar = ri.radhaTjeter === null;
      setZhberja({ ide: i, mesuar });
      const mbetur = pasRikujtimitLista(idete.r, i.ide.id);
      if (mbetur.sot.length > 0) setIdete({ lloji: 'gati', r: mbetur });
      const tani = mbetur.sot.length > 0 ? mbetur : await ngarkoIdete(); // the next date may have changed
      // The button stays where it is while the sentence over it changes.
      thuaj([mesuar ? E_MESOVE : PERGJIGJJA_U_RUAJT, `${ZHBEJ}: butoni poshtë.`, tani && njoftimiIDites(tani, porcioniRef.current, new Date())].filter(Boolean).join(' '));
    } catch (e) {
      console.warn('ruajRikujtimin dështoi', e);
      if (gjalle.current) setGabimiIRikujtimit(GABIM_RIKUJTIMI);
    } finally {
      rikujtimiRef.current = false;
      if (gjalle.current) setZeneIdete(false);
    }
  }, [depo, idete, ngarkoIdete, vendosPorcionin]);

  /** "Zhbëj": the review state from before the answer goes back, the idea stands first again and the portion goes one back. */
  const zhbej = useCallback(async () => {
    if (rikujtimiRef.current || zhberja === null) return;
    rikujtimiRef.current = true;
    setZeneIdete(true);
    setGabimiIZhberjes(false);
    setGabimiIRikujtimit(null);
    try {
      await depo.ruajRikujtimin(zhberja.ide.rikujtim);
      vendosPorcionin(pasZhberjes(porcioniRef.current, new Date()));
      if (!gjalle.current) return;
      setZhberja(null);
      if (idete.lloji === 'gati') setIdete({ lloji: 'gati', r: listaPasZhberjes(idete.r, zhberja.ide) });
      else await ngarkoIdete();
      thuaj(`${PERGJIGJJA_U_ZHBE} ${zhberja.ide.ide.teksti}`);
    } catch (e) {
      console.warn('Zhbërja dështoi', e);
      if (gjalle.current) { setGabimiIZhberjes(true); setZhberja({ ...zhberja }); } // still there to try again
    } finally {
      rikujtimiRef.current = false;
      if (gjalle.current) setZeneIdete(false);
    }
  }, [depo, idete, zhberja, ngarkoIdete, vendosPorcionin]);

  // "Zhbëj" stands for a while, counted from when nothing is being written.
  useEffect(() => {
    if (zhberja === null || zeneIdete) return undefined;
    const t = setTimeout(() => { setZhberja(null); setGabimiIZhberjes(false); }, meZe ? AFATI_ZHBERJES_ME_ZE_MS : AFATI_ZHBERJES_MS);
    return () => clearTimeout(t);
  }, [zhberja, zeneIdete, meZe]);

  const meShume = useCallback(() => {
    // The stored count is checked, so a second tap before the screen changes adds nothing.
    if (idete.lloji !== 'gati' || saPerSot(idete.r.sot.length, porcioniRef.current, new Date()) > 0) return;
    vendosPorcionin(edhePak(porcioniRef.current, new Date()));
    thuaj(njoftimiIDites(idete.r, porcioniRef.current, new Date()));
  }, [idete, vendosPorcionin]);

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
          {!asgjeSot && <PjesaEIdese i={idete} porcioni={porcioni} onMeShume={meShume} zene={zeneIdete} gabimi={gabimiIRikujtimit} onRikujto={(b) => void rikujto(b)} onHapTe={onHapTe} onVeprim={setVeprimIde} onProvo={() => void ngarkoIdete()} />}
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
            <Seksion titulli={guri.titulli}>
              <Text style={s.guri}>{guri.pershkrimi}</Text>
            </Seksion>
          )}
        </ScrollView>
        {/* under the page, so nothing above it moves when it comes and goes */}
        {zhberja !== null && (
          <View style={s.zhberja}>
            {gabimiIZhberjes && <Njoftimi tekst={GABIM_ZHBERJA} />}
            <View style={s.zhberjaRresht}>
              <Text style={[faqja.teksti, s.zhberjaTekst]}>{zhberja.mesuar ? E_MESOVE : PERGJIGJJA_U_RUAJT}</Text>
              <Butoni tekst={ZHBEJ} etiketa="Zhbëj përgjigjen" onPress={() => void zhbej()} zene={zeneIdete} />
            </View>
          </View>
        )}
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
  i: Idete; porcioni: Porcioni | null; onMeShume: () => void; zene: boolean; gabimi: string | null; onRikujto: (eMbajMend: boolean) => void;
  onHapTe: (liberId: Id, te: VendiNeLiber) => void; onVeprim: (ide: Ide) => void; onProvo: () => void;
}): JSX.Element {
  const { i } = p;
  if (i.lloji === 'ngarkim') return <Pritja etiketa="Po hapen idetë…" forma="karta" />;
  if (i.lloji === 'gabim') return <Gabimi tekst={GABIM_IDEJE} onProvo={p.onProvo} />;
  const a = ditaEIdese(i.r, p.porcioni, new Date());
  if (a.lloji === 'bosh') {
    return (
      <Seksion titulli="Ideja e ditës">
        <Text style={s.guri}>{tekstiBoshIIdeve(i.r)}</Text>
      </Seksion>
    );
  }
  if (a.lloji === 'mjafton') {
    return (
      <Seksion titulli="Ideja e ditës">
        <View style={[s.karta, s.mjafton]}>
          <Text style={s.fjaliaEMadhe}>{MJAFTON_PER_SOT}</Text>
          <Text style={s.guri}>{TE_TJERAT_VIJNE}</Text>
          <Butoni tekst={EDHE_PAK} onPress={p.onMeShume} />
        </View>
      </Seksion>
    );
  }
  const te = vendiPerRikujtim(a.ide);
  const { ide } = a.ide;
  const titulli = emriILibritTe(a.ide);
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
  mjafton: { paddingBottom: HAPESIRA.xl - 4 },
  zhberja: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s, gap: HAPESIRA.xs, borderTopWidth: 1, borderTopColor: NGJYRA.ndarese },
  zhberjaRresht: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: HAPESIRA.m, rowGap: HAPESIRA.xs },
  zhberjaTekst: { flexShrink: 1 },
  java: { flexDirection: 'row', justifyContent: 'space-between', gap: HAPESIRA.s },
  dita: { flex: 1, alignItems: 'center', gap: HAPESIRA.s },
  shtyllaVend: { height: SHTYLLA_MAKS, justifyContent: 'flex-end' },
  shtylla: { width: 22, borderRadius: RREZE.s / 2, backgroundColor: NGJYRA.shteg },
  shtyllaPlot: { backgroundColor: NGJYRA.vijeZbehte },
  shtyllaSot: { backgroundColor: NGJYRA.horizont },
  diteEtiketa: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs },
  diteEtiketaSot: { color: NGJYRA.horizont, fontWeight: '600' },
});
