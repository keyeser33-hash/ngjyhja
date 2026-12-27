import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { QELLIMI_BAZE, type Depo, type IdePerRikujtim, type LiberNeRaft, type RikujtimetESotme } from '../kontrata/depo';
import { useDitaERe } from '../kontrata/dita';
import type { Vendi } from '../kontrata/mesazhet';
import type { Id, Ide, Seanca } from '../kontrata/modeli';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { bashkoPerZe, pasRikujtimit } from '../kontrata/ndihmese';
import { useLevizjaEReduktuar, useLexuesiIEkranit } from '../kontrata/levizja';
import { edhePak, pasPergjigjes, pasZhberjes, porcioniIVlefshem, saPerSot, type Porcioni } from '../kontrata/porcioni';
import { Butoni, Cifti, Fleta, Gabimi, Grupi, Ikona, Njoftimi, PikaEBojes, Pritja, Rresht, Seksion, VijaEEcurise, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { thuaj, useThene } from '../kontrata/zeri';
import { ChipetEQellimit } from './ChipetEQellimit';
import { FletaEVeprimit } from './FletaEVeprimit';
import { Koka } from './Koka';
import {
  GABIM_IDEJE, GABIM_LEXIMI, GABIM_QELLIMI, GABIM_RIKUJTIMI, GABIM_SOT, diteRresht, emriILibritTe, etiketaEShtylles, lartesiaEShtylles, maksimumiIJaves,
  mbrapaNeQellim, minutatEJaves, minutatESotme, pasRikujtimitLista, perqindjaPerKarten, pjesaEQellimit, shtyllatEJaves, tekstiBoshIIdeve,
  tekstiDiteveRresht, tekstiILeximit, vendiPerRikujtim, type ShtyllaEJaves,
} from './logjika';
import { NGA_FILLIMI, tekstiKohes } from './logjikaEHistorise';
import { emriIVendit } from './logjikaEVendeve';
import { rreshtiIGurit } from './logjikaEGurit';
import {
  AFATI_ZHBERJES_ME_ZE_MS, AFATI_ZHBERJES_MS, EDHE_PAK, E_MESOVE, GABIM_ZHBERJA, KU_ESHTE_ZHBEJ, MADHESITE_E_FJALISE, MJAFTON_PER_SOT, PERGJIGJJA_U_ZHBE,
  TE_TJERAT_VIJNE, ZHBEJ, arsyejaOse, ditaEIdese, eshteHeret, listaPasZhberjes, madhesiaEFjalise, njoftimiIDites, rreshtiITitullit, tekstiIKthimit, type DitaEIdese,
} from './logjikaESotit';

type Leximi = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; qellimi: number; dita: DitaELeximit };
/** What the sessions say about today, counted once when they are read: after years there are thousands of them. */
type DitaELeximit = { minuta: number; rresht: string | null; java: ShtyllaEJaves[] };
type Idete = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; r: RikujtimetESotme };

/** The last answer, while it can still be undone: the idea as it was before it, and what the answer did. */
type Zhberja = { ide: IdePerRikujtim; teksti: string };

const SHTYLLA_MAKS = 72;
const ditaELeximit = (seancat: readonly Seanca[], tani: Date): DitaELeximit =>
  ({ minuta: minutatESotme(seancat, tani), rresht: tekstiDiteveRresht(diteRresht(seancat, tani)), java: shtyllatEJaves(seancat, tani) });

export function EkraniSot(p: { depo: Depo; vazhdo: LiberNeRaft | null; onVazhdo: (liberId: Id) => void; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onHistoria: () => void; onMbrapa: () => void; /** Opened from its row in Rruga: back goes there. */ mbrapaTe?: string;
  /** All the reader's drops of ink, oldest first: what the stone's words count; null until known. */
  pikat: readonly Vendi[] | null }): JSX.Element {
  const { depo, vazhdo, onVazhdo, onHapTe, onHistoria, onMbrapa } = p;
  const guri = useMemo(() => rreshtiIGurit(p.pikat), [p.pikat]);
  const [porcioni, setPorcioni] = useState<Porcioni | null>(null);
  const [zhberja, setZhberja] = useState<Zhberja | null>(null);
  const [gabimiIZhberjes, setGabimiIZhberjes] = useState<string | null>(null);
  const meZe = useLexuesiIEkranit();
  const reduktuar = useLevizjaEReduktuar();
  const porcioniRef = useRef<Porcioni | null>(null);
  const leximiIPorcionit = useRef<Promise<void> | null>(null);
  const [leximi, setLeximi] = useState<Leximi>({ lloji: 'ngarkim' });
  const [idete, setIdete] = useState<Idete>({ lloji: 'ngarkim' });
  const [fleta, setFleta] = useState(false);
  const [zene, setZene] = useState(false);
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  /** An answer that was not saved. `neKarte`: the title was out of sight, so it is said over the buttons instead. */
  const [gabimiIRikujtimit, setGabimiIRikujtimit] = useState<{ teksti: string; neKarte: boolean } | null>(null);
  const [zeneIdete, setZeneIdete] = useState(false);
  const [veprimIde, setVeprimIde] = useState<Ide | null>(null);
  const gjalle = useRef(true);
  const nrLeximi = useRef(0);
  const nrIdete = useRef(0);
  const zeneRef = useRef(false);
  const rikujtimiRef = useRef(false);
  const fletaRef = useRef(false);
  fletaRef.current = fleta;
  const faqjaRef = useRef<ScrollViewInstance | null>(null);
  const rrotullimi = useRef(0);
  const vendiIIdese = useRef(0);
  const ndryshoi = useRef(0);

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarkoLeximin = useCallback(async () => {
    const nr = ++nrLeximi.current;
    setLeximi({ lloji: 'ngarkim' });
    try {
      const tani = new Date();
      const [seancat, qellimi] = await Promise.all([depo.listoSeancat(NGA_FILLIMI), depo.merrQellimin()]);
      if (gjalle.current && nr === nrLeximi.current) setLeximi({ lloji: 'gati', qellimi, dita: ditaELeximit(seancat, tani) });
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

  /** `qete`: what stands on the page stays until the new list is there, and also when it cannot be read. */
  const ngarkoIdete = useCallback(async (qete = false): Promise<RikujtimetESotme | null> => {
    const nr = ++nrIdete.current;
    if (!qete) setIdete({ lloji: 'ngarkim' });
    try {
      const [r] = await Promise.all([depo.rikujtimet(new Date().toISOString()), lexoPorcionin()]);
      if (!gjalle.current || nr !== nrIdete.current) return null;
      setIdete({ lloji: 'gati', r });
      return r;
    } catch (e) {
      console.warn('Idetë e sotme dështuan', e);
      if (!qete && gjalle.current && nr === nrIdete.current) setIdete({ lloji: 'gabim' });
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
      if (gjalle.current) setGabimiIFletes(arsyejaOse(e, GABIM_QELLIMI));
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
    setGabimiIZhberjes(null);
    try {
      const i = aktuale.ide;
      const ri = pasRikujtimit(i.rikujtim, eMbajMend, new Date());
      await depo.ruajRikujtimin(ri);
      vendosPorcionin(pasPergjigjes(porcioniRef.current, new Date()));
      if (!gjalle.current) return;
      const teksti = tekstiIKthimit(ri.radhaTjeter, new Date());
      setZhberja({ ide: i, teksti });
      const mbetur = pasRikujtimitLista(idete.r, i.ide.id, ri.radhaTjeter);
      setIdete({ lloji: 'gati', r: mbetur });
      ndryshoi.current = Date.now();
      const tani = mbetur.sot.length > 0 ? mbetur : (await ngarkoIdete(true)) ?? mbetur; // something else may have come due meanwhile
      // The button stays where it is while the sentence over it changes.
      if (gjalle.current) thuaj(`${teksti} ${KU_ESHTE_ZHBEJ} ${njoftimiIDites(tani, porcioniRef.current, new Date())}`);
    } catch (e) {
      console.warn('ruajRikujtimin dështoi', e);
      if (!gjalle.current) return;
      const neKarte = rrotullimi.current > vendiIIdese.current;
      setGabimiIRikujtimit({ teksti: arsyejaOse(e, GABIM_RIKUJTIMI), neKarte });
      if (!neKarte) setZhberja(null); // beside the failure "Zhbëj" would look like the way out of it, and take back the good answer before it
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
    setGabimiIZhberjes(null);
    setGabimiIRikujtimit(null);
    try {
      await depo.ruajRikujtimin(zhberja.ide.rikujtim);
      vendosPorcionin(pasZhberjes(porcioniRef.current, new Date()));
      if (!gjalle.current) return;
      setZhberja(null);
      ndryshoi.current = Date.now();
      if (idete.lloji === 'gati') setIdete({ lloji: 'gati', r: listaPasZhberjes(idete.r, zhberja.ide) });
      else await ngarkoIdete();
      thuaj(`${PERGJIGJJA_U_ZHBE} ${zhberja.ide.ide.teksti}`);
    } catch (e) {
      console.warn('Zhbërja dështoi', e);
      if (gjalle.current) { setGabimiIZhberjes(arsyejaOse(e, GABIM_ZHBERJA)); setZhberja({ ...zhberja }); } // still there to try again
    } finally {
      rikujtimiRef.current = false;
      if (gjalle.current) setZeneIdete(false);
    }
  }, [depo, idete, zhberja, ngarkoIdete, vendosPorcionin]);

  // "Zhbëj" stands for a while, counted from when nothing is being written.
  useEffect(() => {
    if (zhberja === null || zeneIdete) return undefined;
    const t = setTimeout(() => { setZhberja(null); setGabimiIZhberjes(null); }, meZe ? AFATI_ZHBERJES_ME_ZE_MS : AFATI_ZHBERJES_MS);
    return () => clearTimeout(t);
  }, [zhberja, zeneIdete, meZe]);

  const meShume = useCallback(() => {
    // The stored count is checked, so a second tap before the screen changes adds nothing.
    if (idete.lloji !== 'gati' || saPerSot(idete.r.sot.length, porcioniRef.current, new Date()) > 0) return;
    vendosPorcionin(edhePak(porcioniRef.current, new Date()));
    thuaj(njoftimiIDites(idete.r, porcioniRef.current, new Date()));
  }, [idete, vendosPorcionin]);

  const dita = idete.lloji === 'gati' ? ditaEIdese(idete.r, porcioni, new Date()) : null;
  /** Which thing stands in the idea's place: a sentence, "enough for today", or nothing due. */
  const celesi = dita === null ? null : dita.lloji === 'ide' ? dita.ide.ide.id : dita.lloji;
  const celesiPara = useRef<string | null>(null);
  // Something else stands there now: from here on its buttons wait a moment, and it is seen from its beginning, with "Zhbëj" over it. Not when the
  // page has just opened, and not when its title is in sight already.
  useEffect(() => {
    const para = celesiPara.current;
    celesiPara.current = celesi;
    if (para === null || celesi === null || para === celesi) return;
    ndryshoi.current = Date.now();
    if (rrotullimi.current > vendiIIdese.current) faqjaRef.current?.scrollTo({ y: vendiIIdese.current, animated: !reduktuar });
  }, [celesi, reduktuar]);
  /** For every button in the idea's place. A screen reader opens what it stands on, so it never hits by accident what has just come. */
  const pasPritjes = (bej: () => void) => { if (meZe || !eshteHeret(ndryshoi.current, Date.now())) bej(); };

  const eMbuluar = fleta || veprimIde !== null;
  /** Neither part opened: one sentence and one button, not the same pair twice. */
  const asgjeSot = leximi.lloji === 'gabim' && idete.lloji === 'gabim';
  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={eMbuluar ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={eMbuluar}>
        <Koka titulli="Sot" onMbrapa={onMbrapa} mbrapaTe={p.mbrapaTe} />
        <ScrollView ref={faqjaRef} contentContainerStyle={faqja.permbajtja} scrollEventThrottle={16} onScroll={(e) => { rrotullimi.current = e.nativeEvent.contentOffset.y; }}>
          {asgjeSot
            ? <Gabimi tekst={GABIM_SOT} onProvo={() => { void ngarkoLeximin(); void ngarkoIdete(); }} />
            : <PjesaELeximit l={leximi} onProvo={() => void ngarkoLeximin()} />}
          {!asgjeSot && (
            <PjesaEIdese
              i={idete} dita={dita} zene={zeneIdete} zhberja={zhberja} onVendi={(y) => { vendiIIdese.current = y; }}
              gabimiTeTitulli={gabimiIZhberjes ?? (gabimiIRikujtimit?.neKarte === false ? gabimiIRikujtimit.teksti : null)} gabimiNeKarte={gabimiIRikujtimit?.neKarte ? gabimiIRikujtimit.teksti : null}
              onMeShume={() => pasPritjes(meShume)} onRikujto={(b) => pasPritjes(() => void rikujto(b))} onZhbej={() => pasPritjes(() => void zhbej())}
              onHapTe={(id, te) => pasPritjes(() => onHapTe(id, te))} onVeprim={(ide) => pasPritjes(() => setVeprimIde(ide))} onProvo={() => void ngarkoIdete()}
            />
          )}
          {leximi.lloji === 'gati' && <Java shtyllat={leximi.dita.java} onHistoria={onHistoria} />}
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
      </View>

      {veprimIde !== null && <FletaEVeprimit depo={depo} ide={veprimIde} onMbyll={() => setVeprimIde(null)} />}
      {fleta && (
        <Fleta
          onMbyll={mbyllFleten} titulli="Qëllimi ditor"
          // A failure is said over the choices, which have to be pressed again, and the sheet goes back up to it. A screen reader hears it where it stands.
          hapi={meZe ? undefined : gabimiIFletes ?? undefined}
          fundi={<Butoni tekst="Anulo" onPress={mbyllFleten} caktivizuar={zene} />}
        >
          {gabimiIFletes !== null && <Njoftimi tekst={gabimiIFletes} />}
          <ChipetEQellimit qellimi={leximi.lloji === 'gati' ? leximi.qellimi : QELLIMI_BAZE} zene={zene} onZgjidh={(m) => void zgjidhQellimin(m)} />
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
  const { minuta, rresht } = l.dita;
  const tekst = tekstiILeximit(minuta, l.qellimi);
  return (
    <View style={s.leximi}>
      <View style={s.leximiKreu}>
        <Text style={s.qellimi} accessibilityRole="header" accessibilityLabel={bashkoPerZe(`Sot ${tekst}`)}>{tekst}</Text>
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
  i: Idete; dita: DitaEIdese | null; zene: boolean; zhberja: Zhberja | null; gabimiTeTitulli: string | null; gabimiNeKarte: string | null; onVendi: (y: number) => void;
  onMeShume: () => void; onRikujto: (eMbajMend: boolean) => void; onZhbej: () => void;
  onHapTe: (liberId: Id, te: VendiNeLiber) => void; onVeprim: (ide: Ide) => void; onProvo: () => void;
}): JSX.Element {
  const { i, dita } = p;
  if (i.lloji === 'gabim') return <Gabimi tekst={GABIM_IDEJE} onProvo={p.onProvo} />;
  if (i.lloji === 'ngarkim' || dita === null) return <Pritja etiketa="Po hapen idetë…" forma="karta" />;
  return (
    <View style={s.pjesaEIdese} onLayout={(e) => p.onVendi(e.nativeEvent.layout.y)}>
      <KreuIIdese pret={dita.lloji === 'ide'} numri={dita.lloji === 'ide' ? dita.numri : null} zhberja={p.zhberja} gabimi={p.gabimiTeTitulli} zene={p.zene} onZhbej={p.onZhbej} />
      {dita.lloji === 'bosh' && <Text style={s.guri}>{tekstiBoshIIdeve(i.r)}</Text>}
      {dita.lloji === 'mjafton' && (
        <View style={[s.karta, s.mjafton]}>
          <Text style={s.fjaliaEMadhe}>{MJAFTON_PER_SOT}</Text>
          <Text style={s.guri}>{TE_TJERAT_VIJNE}</Text>
          <Butoni tekst={EDHE_PAK} onPress={p.onMeShume} />
        </View>
      )}
      {dita.lloji === 'ide' && <KartaEIdese ide={dita.ide} zene={p.zene} gabimi={p.gabimiNeKarte} onRikujto={p.onRikujto} onHapTe={p.onHapTe} onVeprim={p.onVeprim} />}
    </View>
  );
}

/** The title of the idea's place, and in the same row what the last answer did and the way to undo it, or why it was not saved. It stands over
 *  the card, far from the two answers, and the row is as tall without it as with it, so nothing under a finger moves when it comes and goes.
 *  Where the text is large it stands under the title, in the place of "2 nga 5". `pret`: there is a sentence to answer. */
function KreuIIdese(p: { pret: boolean; numri: string | null; zhberja: Zhberja | null; gabimi: string | null; zene: boolean; onZhbej: () => void }): JSX.Element {
  const { width, fontScale } = useWindowDimensions();
  const { pret, zhberja, gabimi } = p;
  useThene(gabimi);
  // Kept from the first sentence on, also when none is left: "Zhbëj" of the last answer goes away over "Edhe pak".
  const mbahet = useRef(pret);
  mbahet.current ||= pret;
  const vendi = rreshtiITitullit(Math.min(width, PERMBAJTJA_MAKS) - 2 * HAPESIRA.l, Math.max(1, fontScale));
  const poshte = vendi.poshte && mbahet.current;
  // What took more room than that (a long failure, a phone with wider letters) keeps it.
  const [lartesia, setLartesia] = useState(0);
  const teksti = gabimi ?? (zhberja?.teksti === E_MESOVE ? vendi.eMesove : zhberja?.teksti);
  return (
    <View
      style={[s.kreu, poshte && s.kreuPoshte, { minHeight: Math.max(PREKJA_MIN, lartesia, mbahet.current ? vendi.lartesia : 0) }]}
      onLayout={(e) => { const h = e.nativeEvent.layout.height; if (teksti !== undefined) setLartesia((x) => Math.max(x, h)); }}
    >
      <View>
        <Text style={s.titulli} accessibilityRole="header">Ideja e ditës</Text>
        {p.numri !== null && !(poshte && teksti !== undefined) && <Text style={faqja.vogel}>{p.numri}</Text>}
      </View>
      {teksti !== undefined && (
        <View style={[s.zhberja, poshte && s.zhberjaPoshte]}>
          {/* the last two words stay on one line: "3 jan." */}
          <Text style={[faqja.vogel, s.zhberjaTekst, poshte && s.zhberjaTekstPoshte, gabimi !== null && s.gabimi]} accessibilityRole={gabimi === null ? undefined : 'alert'}>{teksti.replace(/(\S+ \S+) (\S+)$/, '$1\u00a0$2')}</Text>
          {zhberja !== null && <Butoni tekst={ZHBEJ} etiketa="Zhbëj përgjigjen" onPress={p.onZhbej} zene={p.zene} stili={s.zhberjaButoni} />}
        </View>
      )}
    </View>
  );
}

function KartaEIdese(p: {
  ide: IdePerRikujtim; zene: boolean; gabimi: string | null; onRikujto: (eMbajMend: boolean) => void;
  onHapTe: (liberId: Id, te: VendiNeLiber) => void; onVeprim: (ide: Ide) => void;
}): JSX.Element {
  const { width, fontScale } = useWindowDimensions();
  const { ide } = p.ide;
  const te = vendiPerRikujtim(p.ide);
  const burimi = `${emriIVendit(ide.vendi)} · ${emriILibritTe(p.ide)}`;
  const madhesia = madhesiaEFjalise(ide.teksti.length, Math.min(width, PERMBAJTJA_MAKS) - 2 * (HAPESIRA.l + ANESORJA_E_KARTES), fontScale);
  return (
    <View style={s.karta}>
      <Text style={[faqja.fjalia, MADHESITE_E_FJALISE[madhesia]]}>{ide.teksti}</Text>
      <View style={s.burimi}>
        <PikaEBojes ngjyra={NGJYRA_E_VENDIT[ide.vendi]} />
        <Text style={[faqja.vogel, s.burimiTekst]} accessibilityLabel={bashkoPerZe(burimi)}>{burimi}</Text>
      </View>
      {p.gabimi !== null && <Njoftimi tekst={p.gabimi} />}
      <Cifti>
        <Butoni tekst="E mbaj mend" lloji="kryesor" onPress={() => p.onRikujto(true)} zene={p.zene} stili={s.pergjigjja} />
        <Butoni tekst="Përsërite" onPress={() => p.onRikujto(false)} zene={p.zene} stili={s.pergjigjja} />
      </Cifti>
      {/* the reader's own words, under the answers: they can be long, and the sentence is what has to be remembered */}
      {!!ide.shenimi && <Text style={s.shenimi}>{ide.shenimi}</Text>}
      <View style={s.meTej}>
        <Butoni tekst="Ktheje në veprim" lloji="qete" ikona="veprimi" onPress={() => p.onVeprim(ide)} />
        {te !== null && <Butoni tekst="Hap te libri" lloji="qete" ikona="libri" onPress={() => p.onHapTe(ide.liberId, te)} />}
      </View>
    </View>
  );
}

/** The week, one bar a day. Its title is the way to the whole history; the bars keep their own words for the screen reader. */
function Java(p: { shtyllat: ShtyllaEJaves[]; onHistoria: () => void }): JSX.Element {
  const maks = maksimumiIJaves(p.shtyllat);
  const gjithsej = minutatEJaves(p.shtyllat);
  const koha = gjithsej > 0 ? tekstiKohes(gjithsej) : null;
  return (
    <View style={s.pjesaEJaves}>
      <Pressable onPress={p.onHistoria} accessibilityRole="button" accessibilityLabel={`Java${koha === null ? '' : `, ${koha}`}. Hap historinë e leximit`} style={({ pressed }) => [s.kreuIJaves, pressed && SHTYPUR]}>
        <Text style={[s.titulli, s.titulliIJaves]}>Java</Text>
        {koha !== null && <Text style={faqja.vogel}>{koha}</Text>}
        <Ikona emri="para" madhesia={16} ngjyra={NGJYRA.vijeZbehte} />
      </Pressable>
      <View style={s.java}>
        {p.shtyllat.map((x, k) => (
          <View key={x.dita} style={s.dita} accessible accessibilityLabel={etiketaEShtylles(x, k)}>
            <View style={s.shtyllaVend}>
              <View style={[s.shtylla, x.minuta > 0 && s.shtyllaPlot, x.sot && s.shtyllaSot, { height: Math.max(4, Math.round(lartesiaEShtylles(x.minuta, maks) * SHTYLLA_MAKS)) }]} />
            </View>
            <Text style={[s.diteEtiketa, x.sot && s.diteEtiketaSot]}>{x.etiketa}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const ANESORJA_E_KARTES = HAPESIRA.l + 2;
const s = StyleSheet.create({
  leximi: { gap: HAPESIRA.m },
  leximiKreu: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: HAPESIRA.m },
  /** Quiet, like the title of a part: the sentence below is the one big thing here. */
  qellimi: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 25, flexShrink: 1 },
  guri: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  karta: { backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, padding: ANESORJA_E_KARTES, paddingBottom: HAPESIRA.s, gap: HAPESIRA.l },
  fjaliaEMadhe: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, ...MADHESITE_E_FJALISE.madhe },
  shenimi: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serifPjerret, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  burimi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  burimiTekst: { flex: 1 },
  /** They fill their half anyway; on a 320 px phone "E mbaj mend" stays on one line. */
  pergjigjja: { paddingHorizontal: HAPESIRA.s },
  meTej: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', borderTopWidth: 1, borderTopColor: NGJYRA.ndarese, paddingTop: HAPESIRA.xs },
  mjafton: { paddingBottom: ANESORJA_E_KARTES },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 24 },
  /** The title row has room of its own over the title, so the part stands a little closer to what is above it. */
  pjesaEIdese: { marginTop: -HAPESIRA.s, gap: HAPESIRA.xs },
  kreu: { flexDirection: 'row', alignItems: 'center', columnGap: HAPESIRA.m },
  kreuPoshte: { flexDirection: 'column', alignItems: 'stretch' },
  zhberja: { flexGrow: 1, flexShrink: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: HAPESIRA.s },
  zhberjaPoshte: { minHeight: PREKJA_MIN },
  zhberjaTekst: { flexShrink: 1, textAlign: 'right' },
  zhberjaTekstPoshte: { flexGrow: 1, textAlign: 'left' },
  gabimi: { color: NGJYRA.gabim },
  zhberjaButoni: { paddingHorizontal: HAPESIRA.m, flexShrink: 0 },
  pjesaEJaves: { gap: HAPESIRA.xs },
  kreuIJaves: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  titulliIJaves: { flexGrow: 1, flexShrink: 1 },
  java: { flexDirection: 'row', justifyContent: 'space-between', gap: HAPESIRA.s },
  dita: { flex: 1, alignItems: 'center', gap: HAPESIRA.s },
  shtyllaVend: { height: SHTYLLA_MAKS, justifyContent: 'flex-end' },
  shtylla: { width: 22, borderRadius: RREZE.s / 2, backgroundColor: NGJYRA.shteg },
  shtyllaPlot: { backgroundColor: NGJYRA.vijeZbehte },
  shtyllaSot: { backgroundColor: NGJYRA.horizont },
  diteEtiketa: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs },
  diteEtiketaSot: { color: NGJYRA.horizont, fontWeight: '600' },
});
