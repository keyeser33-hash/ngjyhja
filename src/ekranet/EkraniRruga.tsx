import { memo, useCallback, useEffect, useMemo, useRef, useState, type JSX, type RefObject } from 'react';
import { BackHandler, FlatList, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { FlatListInstance, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { GabimDepoje, GJATESIA_MAKS_SHENIMIT, type Depo, type LiberNeRaft, type PlanNeRruge } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Id, Plan } from '../kontrata/modeli';
import type { KthimiNeRruge, VendiNeLiber } from '../kontrata/navigimi';
import { useDitaERe } from '../kontrata/dita';
import { bashkoPerZe, ditaVendore } from '../kontrata/ndihmese';
import { ButonIkone, Butoni, Cifti, Fleta, Gabimi, Grupi, Ikona, Njoftimi, Pritja, Pyetja, Rresht, Seksion, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { FletaEVeprimit } from './FletaEVeprimit';
import { Bosh } from './Bosh';
import { Koka } from './Koka';
import { BOSH_RRUGA_E_RE } from './kopjaBosh';
import {
  FJALIA_U_HOQ, GABIM_RRUGA, KONFIRMIMI_I_VEPRIMIT, guraEVeprimeve, mbrapaNeRruge, mbushjaEGurit, permbledhjaERruges,
  tekstiIAfatit, tekstiIGurit, tekstiISotPret, vendiPerVeprim, type FletaERruges, type Guri,
} from './logjika';
import { PER_KETE_JAVE, boshPaFjali, guriINisjes, mePrekjen, preketNeKthim, renditGurat, renditjaMbiTastiere, rreshtatERruges, veprimetEJaves, vleraESotme, type KthimiIRruges, type Preket, type RreshtiIRruges } from './logjikaERruges';
import { CiftiMbiTastiere, useVendiMbiTastiere } from './mbiTastiere';

const celesiIRreshtit = (r: RreshtiIRruges): string => r.celesi;

type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; lista: PlanNeRruge[] };

/** The column of the path, as wide as the widest stone. */
const GURI = 56;
/** Three pebbles, none a circle: width, height, the four corners (top left, top right, bottom right, bottom left) and how it leans. The path
 *  takes them in turn. The gold seam stays out: gold means a pause and a return (the figure and its stone). */
const GURET = [
  { w: 54, h: 44, r: [27, 20, 24, 17], k: -8 },
  { w: 52, h: 40, r: [16, 24, 17, 23], k: 7 },
  { w: 54, h: 40, r: [19, 23, 17, 22], k: -4 },
] as const;
/** How far the fill reaches past the edges of the stone, so its turned corners never show. */
const DERDHJA = 8;
/** The row of a stone and its book, so the title sits at the middle of the stone. */
const GURI_REND = 52;
/** So much of the sentence behind an action is drawn; a touch opens the rest in place. */
const RRESHTA_TE_BURIMIT = 3, RRESHTI_I_BURIMIT = 21;
/** The field of "Si shkoi?" before anything is written in it. */
const FUSHA_MIN = 96;
/** The rows drawn at once: a full screen of the lowest of them. */
const RRESHTA_NE_FILLIM = 14;
/** The scroll has stopped once no news of it came for this long. */
const QETESIA_E_RRESHQITJES_MS = 150;
const GABIM_VEPRIMI = 'Ndryshimi nuk u ruajt. Provo përsëri.';
const GABIM_RIFRESKIMI = 'Ndryshimi u bë, por lista nuk u rifreskua. Provo përsëri.';
/** The store says why a write failed (a full phone, rule 142); anything else gets the plain sentence. */
const pseNuk = (e: unknown, tjeter: string): string => (e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : tjeter);

export function EkraniRruga(p: { depo: Depo;
  /** What stood here before a book was opened, and the word to the shell when it changes (rule 205). */ kthimi?: KthimiNeRruge | null; onKthimi?: (k: KthimiNeRruge) => void;
  /** Is there any caught sentence? null: not known. With none, the empty place leads to the book in hand, or to Biblioteka (rule 210). */ kaIde?: boolean | null; vazhdo?: LiberNeRaft | null; onVazhdo?: (liberId: Id) => void; onBiblioteka?: () => void;
  onHapTe: (liberId: Id, te: VendiNeLiber) => void; onMbrapa: () => void; onThesari: () => void;
  /** Today's reading and the ideas that wait: the first row of the place, the way to Sot on any day. */ sot: { minuta: number; qellimi: number } | null; sotPret: number; onSot: () => void }): JSX.Element {
  const { depo, onHapTe, onMbrapa, onThesari, onKthimi } = p;
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [kthimi] = useState<KthimiIRruges | null>(() => p.kthimi ?? null); // only what this visit began with
  /** The open stone; null: none. `undefined` until the first list says which one stands open (`guriINisjes`). */
  const [zgjedhur, setZgjedhur] = useState<string | null | undefined>(kthimi?.guri);
  const [fleta, setFleta] = useState<FletaERruges | null>(null);
  /** The words of "Si shkoi?", written by its field and read on "Ruaj": as state here they would draw the whole path again at each letter. */
  const siShkoi = useRef('');
  const [draftKthyer, setDraftKthyer] = useState(false); // "Si shkoi?" opened with words that were never saved
  /** A save or a removal of the open sheet is running. */
  const [zene, setZene] = useState(false);
  /** The action whose tick is being written. */
  const [poShenohet, setPoShenohet] = useState<Id | null>(null);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  /** A change was made, but the list on the screen is still the one before it. */
  const [eVjeter, setEVjeter] = useState(false);
  const [tani, setTani] = useState(() => new Date());
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  const [preket, setPreket] = useState<Preket>(() => preketNeKthim(kthimi, new Date()));
  /** The rows whose sentence stands open whole: kept here, because a row far from the screen is not kept at all. */
  const [fjalite, setFjalite] = useState<ReadonlySet<string>>(() => kthimi?.fjalite ?? new Set());
  const vendiIFletes = useVendiMbiTastiere();
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  const zeneRef = useRef(false); // set synchronously (lesson 18)
  const fletaRef = useRef<FletaERruges | null>(null);
  fletaRef.current = fleta;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    setEVjeter(false); // a new try: when it fails too, that is said again
    try {
      const lista = await depo.listoPlanet();
      if (gjalle.current && nr === ngarkimi.current) {
        const ora = new Date();
        setGjendja({ lloji: 'gati', lista });
        setTani((x) => (ditaVendore(x) === ditaVendore(ora) ? x : ora)); // only the day matters here
        setZgjedhur((z) => (z === undefined ? guriINisjes(lista, ora) : z));
      }
    } catch (e) {
      console.warn('listoPlanet dështoi', e);
      if (gjalle.current && nr === ngarkimi.current) {
        // A silent refresh keeps the list on screen; only a visible (first or retried) load shows the error screen.
        if (dukshem) setGjendja({ lloji: 'gabim' });
        else { setGjendja((g) => (g.lloji === 'gati' ? g : { lloji: 'gabim' })); setEVjeter(true); }
      }
    }
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);
  // Another day, also with the page open: "deri sot" does not outlive midnight, and what was done yesterday leaves "Për këtë javë". A sheet that is open keeps its words.
  useDitaERe(() => { setTani(new Date()); setPreket(new Map()); });

  // ---- The place as it stands, for the way back from a book (rule 205)
  const listaRef = useRef<FlatListInstance>(null);
  const y = useRef(kthimi?.y ?? 0);
  const teY = useRef(kthimi?.y ?? 0); // where the page goes once it is drawn; 0: nowhere
  const pamja = useRef({ guri: zgjedhur, preket, fjalite });
  pamja.current = { guri: zgjedhur, preket, fjalite };
  const ora = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const thuajKthimin = useCallback(() => {
    clearTimeout(ora.current);
    const { guri, ...x } = pamja.current;
    if (guri === undefined) return;
    const k: KthimiIRruges = { guri, y: y.current, ...(x.fjalite.size > 0 ? { fjalite: x.fjalite } : {}), ...(x.preket.size > 0 ? { preket: x.preket, dita: ditaVendore(new Date()) } : {}) };
    onKthimi?.(k);
  }, [onKthimi]);
  useEffect(() => { thuajKthimin(); }, [zgjedhur, preket, fjalite, thuajKthimin]);
  useEffect(() => () => clearTimeout(ora.current), []);
  const rreshqiti = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    y.current = Math.max(0, Math.round(e.nativeEvent.contentOffset.y));
    clearTimeout(ora.current);
    ora.current = setTimeout(thuajKthimin, QETESIA_E_RRESHQITJES_MS);
  }, [thuajKthimin]);
  const uVizatua = useCallback(() => {
    if (teY.current > 0) listaRef.current?.scrollToOffset({ offset: teY.current, animated: false });
    teY.current = 0;
  }, []);

  const mbyllFleten = useCallback(() => {
    if (zeneRef.current) return;
    setFleta(null);
    setGabimiIFletes(null);
  }, []);

  const fletaHapur = fleta !== null;
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const r = mbrapaNeRruge(fletaRef.current, zeneRef.current);
      if (r.mbyll) mbyllFleten();
      return r.konsumo;
    });
    return () => ab.remove();
  }, [fletaHapur, mbyllFleten]);

  const teSiShkoi = useCallback((pl: Plan) => {
    const d = merrDraftin('siShkoi', pl.id);
    siShkoi.current = d?.teksti ?? pl.siShkoi ?? '';
    setDraftKthyer(d !== null); setGabimiIFletes(null); setFleta({ lloji: 'sishkoi', plan: pl });
  }, []);

  /** What was just written shows at once; the list is read again behind it, and the next touch does not wait for that. */
  const mePlanin = useCallback((id: Id, n: Partial<Plan>) => {
    setGjendja((g) => (g.lloji === 'gati' ? { ...g, lista: g.lista.map((x) => (x.plan.id === id ? { ...x, plan: { ...x.plan, ...n } } : x)) } : g));
    void ngarko(false);
  }, [ngarko]);

  const shenoKryer = useCallback(async (pl: Plan) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setPoShenohet(pl.id);
    setMesazhi(null);
    const kryer = pl.kryer === null ? new Date().toISOString() : null;
    try {
      await depo.shenoKryer(pl.id, kryer);
      if (!gjalle.current) return;
      setPreket((x) => mePrekjen(x, pl.id, kryer !== null));
      mePlanin(pl.id, { kryer });
      // Open "Si shkoi?" only if the user has not opened another sheet while the write was slow.
      if (kryer !== null && fletaRef.current === null) teSiShkoi(pl);
    } catch (e) {
      console.warn('shenoKryer dështoi', e);
      if (gjalle.current) setMesazhi(pseNuk(e, GABIM_VEPRIMI));
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setPoShenohet(null);
    }
  }, [depo, mePlanin, teSiShkoi]);

  const ruajSiShkoi = useCallback(async (id: Id) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    const tekst = siShkoi.current.trim() === '' ? null : siShkoi.current;
    try {
      await depo.ruajSiShkoi(id, tekst);
      hiqDraftin('siShkoi', id);
      if (gjalle.current) { setFleta(null); mePlanin(id, { siShkoi: tekst === null ? null : tekst.trim() }); }
    } catch (e) {
      console.warn('ruajSiShkoi dështoi', e);
      if (gjalle.current) setGabimiIFletes(pseNuk(e, 'Nuk u ruajt. Provo përsëri.'));
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, mePlanin]);

  const hiq = useCallback(async (id: Id) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    try {
      await depo.fshiPlan(id);
      hiqDraftin('siShkoi', id); hiqDraftin('plani', id);
      if (gjalle.current) {
        setFleta(null); setMesazhi(null);
        setGjendja((g) => (g.lloji === 'gati' ? { ...g, lista: g.lista.filter((x) => x.plan.id !== id) } : g)); // gone, whatever the next read says
        void ngarko(false);
      }
    } catch (e) {
      console.warn('fshiPlan dështoi', e);
      if (gjalle.current) { setFleta(null); setMesazhi(pseNuk(e, 'Veprimi nuk u hoq. Provo përsëri.')); }
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const lista = gjendja.lloji === 'gati' ? gjendja.lista : null;
  const gurat = useMemo(() => renditGurat(guraEVeprimeve(lista ?? []), preket), [lista, preket]);
  const javes = useMemo(() => veprimetEJaves(lista ?? [], tani, preket), [lista, tani, preket]);
  const rreshtat = useMemo(() => rreshtatERruges(javes, gurat, zgjedhur ?? null), [javes, gurat, zgjedhur]);
  const permbledhja = useMemo(() => permbledhjaERruges(lista ?? []), [lista]);
  const mbyllEdit = useCallback(() => setFleta(null), []);
  const rifresko = useCallback(() => { void ngarko(false); }, [ngarko]);
  const prekGurin = useCallback((celesi: string) => setZgjedhur((z) => (z === celesi ? null : celesi)), []);
  const prekFjaline = useCallback((celesi: string) => setFjalite((x) => { const n = new Set(x); if (!n.delete(celesi)) n.add(celesi); return n; }), []);
  const teVeprimet = useCallback((pn: PlanNeRruge) => { setMesazhi(null); setFleta({ lloji: 'veprime', p: pn }); }, []);
  const hapTe = useCallback((liberId: Id, te: VendiNeLiber) => { thuajKthimin(); onHapTe(liberId, te); }, [thuajKthimin, onHapTe]);

  const { sot, sotPret, onSot } = p;
  const rreshtiISotem = useMemo(() => (
    <Grupi>
      <Rresht ikona="sot" titulli="Sot" nentitulli={tekstiISotPret(sotPret)} vlera={sot && vleraESotme(sot)} shigjete onPress={onSot} />
    </Grupi>
  ), [sot, sotPret, onSot]);
  const vizatoRreshtin = useCallback(({ item: r }: { item: RreshtiIRruges }) => {
    if (r.lloji === 'java') return <View style={s.java}><Seksion titulli={PER_KETE_JAVE} /></View>;
    if (r.lloji === 'permbledhja') return <Permbledhja tekst={permbledhja} />;
    if (r.lloji === 'guri') return <GuriNeShteg celesi={r.g.celesi} titulli={r.g.titulli} tekst={tekstiIGurit(r.g)} pjesa={r.g.pjesa} forma={r.nr % GURET.length} fundi={r.iFundit} hapur={r.hapur} onPrek={prekGurin} />;
    const { pn } = r;
    const v = <Veprimi celesi={r.celesi} pn={pn} fjaliaHapur={fjalite.has(r.celesi)} onFjalia={prekFjaline} afati={tekstiIAfatit(pn.plan.afati, pn.plan.kryer !== null, tani)} zene={poShenohet === pn.plan.id} onKryer={shenoKryer} onVeprime={teVeprimet} />;
    if (r.shtegu === 'pa') return v;
    return (
      <View style={s.guriRresht}>
        <View style={s.shtegu}>{r.shtegu === 'vije' && <View style={[s.vija, r.mbyll ? s.vijaMbyll : s.vijaVazhdon]} />}</View>
        <View style={[s.guriPermbajtja, !r.mbyll && s.paFund]}>{v}</View>
      </View>
    );
  }, [permbledhja, tani, poShenohet, fjalite, prekFjaline, prekGurin, shenoKryer, teVeprimet]);

  const neDore = p.vazhdo ?? null;
  const pafjali = boshPaFjali(p.kaIde, neDore?.liber.titulli ?? null);
  const perpara = pafjali === null ? onThesari : neDore === null ? p.onBiblioteka : p.onVazhdo && (() => p.onVazhdo?.(neDore.liber.id));
  const teThesari = pafjali === null || perpara === undefined;
  // The keyboard comes with "Si shkoi?": the action it is about stands over the field while there is room for both, and under it when there is not.
  const rSiShkoi = renditjaMbiTastiere(vendiIFletes, { fusha: { rreshta: 2, min: FUSHA_MIN }, titulli: { min: 1, maks: 1 }, sqarimet: fleta?.lloji === 'sishkoi' ? [fleta.plan.veprimi] : [], gabimi: gabimiIFletes });
  const titulliIFletes = fleta === null ? undefined : fleta.lloji === 'sishkoi' ? 'Si shkoi?' : fleta.p.plan.veprimi;

  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fletaHapur}>
        <Koka titulli="Rruga" onMbrapa={onMbrapa} />
        {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa="Po hapet Rruga…" /></View>}
        {gjendja.lloji === 'gabim' && <Gabimi tekst={GABIM_RRUGA} onProvo={() => void ngarko(true)} neQender />}
        {gjendja.lloji === 'gati' && mesazhi !== null && <View style={faqja.nenKoke}><Njoftimi tekst={mesazhi} /></View>}
        {/* not behind a sheet: it speaks when it comes, and the reader may be writing there */}
        {gjendja.lloji === 'gati' && eVjeter && !fletaHapur && <View style={faqja.nenKoke}><Gabimi tekst={GABIM_RIFRESKIMI} onProvo={() => void ngarko(false)} /></View>}
        {!(gjendja.lloji === 'gati' && gjendja.lista.length > 0) && <View style={s.sot}>{rreshtiISotem}</View>}
        {gjendja.lloji === 'gati' && gjendja.lista.length === 0 && (
          <Bosh
            titulli={BOSH_RRUGA_E_RE.titulli}
            teksti={teThesari ? BOSH_RRUGA_E_RE.teksti : pafjali.teksti}
            veprimi={{ etiketa: teThesari ? BOSH_RRUGA_E_RE.veprimi : pafjali.veprimi, onPress: perpara ?? onThesari }}
          />
        )}
        {gjendja.lloji === 'gati' && gjendja.lista.length > 0 && (
          <FlatList
            ref={listaRef}
            data={rreshtat}
            keyExtractor={celesiIRreshtit}
            renderItem={vizatoRreshtin}
            ListHeaderComponent={rreshtiISotem}
            contentContainerStyle={s.rruga}
            // Back from a book the rows down to where the page stood are drawn at once, so that it can stand there again.
            initialNumToRender={RRESHTA_NE_FILLIM + Math.ceil((kthimi?.y ?? 0) / GURI_REND)}
            windowSize={7}
            onScroll={rreshqiti}
            onContentSizeChange={uVizatua}
          />
        )}
      </View>

      {fleta !== null && fleta.lloji !== 'ndrysho' && (
        <Fleta
          onMbyll={mbyllFleten}
          titulli={titulliIFletes}
          hapi={fleta.lloji}
          tastiera
          fundi={(
            <>
              {fleta.lloji === 'sishkoi' && gabimiIFletes !== null && <Njoftimi tekst={gabimiIFletes} />}
              {fleta.lloji === 'veprime' && <Butoni tekst="Anulo" onPress={mbyllFleten} />}
              {fleta.lloji === 'konfirmo' && (
                <Cifti>
                  <Butoni tekst="Anulo" onPress={mbyllFleten} caktivizuar={zene} />
                  <Butoni tekst={zene ? 'Po hiqet…' : 'Hiqe'} etiketa="Hiqe" lloji="rrezik" onPress={() => void hiq(fleta.p.plan.id)} zene={zene} />
                </Cifti>
              )}
              {fleta.lloji === 'sishkoi' && (
                <CiftiMbiTastiere krah={rSiShkoi.krah}>
                  {fleta.plan.siShkoi === null
                    ? <Butoni tekst="Më vonë" onPress={mbyllFleten} caktivizuar={zene} />
                    : <Butoni tekst="Anulo" onPress={() => { hiqDraftin('siShkoi', fleta.plan.id); mbyllFleten(); }} caktivizuar={zene} />}
                  <Butoni tekst={zene ? 'Po ruhet…' : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={() => void ruajSiShkoi(fleta.plan.id)} zene={zene} />
                </CiftiMbiTastiere>
              )}
            </>
          )}
        >
          {fleta.lloji === 'veprime' && (() => {
            const pn = fleta.p;
            const te = vendiPerVeprim(pn);
            return (
              <View>
                {pn.plan.kryer !== null && <Rresht ikona="shenimi" titulli="Si shkoi?" onPress={() => teSiShkoi(pn.plan)} />}
                <Rresht ikona="ndrysho" titulli="Ndrysho" etiketa="Ndrysho veprimin" onPress={() => setFleta({ lloji: 'ndrysho', p: pn })} />
                {te !== null && pn.liberId !== null && <Rresht ikona="libri" titulli="Hap te libri" onPress={() => hapTe(pn.liberId as Id, te)} />}
                <Rresht ikona="hiq" titulli="Hiqe" etiketa="Hiqe veprimin" rrezik onPress={() => setFleta({ lloji: 'konfirmo', p: pn })} />
              </View>
            );
          })()}
          {fleta.lloji === 'konfirmo' && <Pyetja tekst={KONFIRMIMI_I_VEPRIMIT} />}
          {fleta.lloji === 'sishkoi' && (
            <>
              {rSiShkoi.siper && <Shpjegim>{fleta.plan.veprimi}</Shpjegim>}
              <FushaESiShkoi key={fleta.plan.id} plan={fleta.plan} teksti={siShkoi} zene={zene} />
              {!rSiShkoi.siper && <Shpjegim>{fleta.plan.veprimi}</Shpjegim>}
              {draftKthyer && gabimiIFletes === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
            </>
          )}
        </Fleta>
      )}
      {fleta !== null && fleta.lloji === 'ndrysho' && (
        <FletaEVeprimit
          depo={depo}
          ide={{ id: fleta.p.plan.ideId, teksti: fleta.p.ide?.teksti ?? FJALIA_U_HOQ, vendi: fleta.p.ide?.vendi ?? null }}
          plan={fleta.p.plan}
          onMbyll={mbyllEdit}
          onRuajtur={rifresko}
        />
      )}
    </View>
  );
}

/** The field of "Si shkoi?" keeps its letters to itself and leaves them in `teksti` for "Ruaj": nothing behind it is drawn again while it is written in. */
function FushaESiShkoi(p: { plan: Plan; teksti: RefObject<string>; zene: boolean }): JSX.Element {
  const [shkruar, setShkruar] = useState(p.teksti.current);
  return (
    <TextInput
      value={shkruar}
      onChangeText={(t) => { setShkruar(t); p.teksti.current = t; mbajDraftin('siShkoi', p.plan.id, { teksti: t }, p.plan.siShkoi); }}
      multiline
      maxLength={GJATESIA_MAKS_SHENIMIT}
      placeholder="Një fjalë a dy, nëse do…"
      placeholderTextColor={NGJYRA.vijeZbehte}
      accessibilityLabel="Si shkoi?"
      editable={!p.zene}
      autoFocus
      style={[faqja.fusheTeksti, s.fushe]}
    />
  );
}

const Permbledhja = memo(function Permbledhja(p: { tekst: string }): JSX.Element {
  return <Text style={[faqja.vogel, s.permbledhja]} accessibilityLiveRegion="polite" accessibilityLabel={bashkoPerZe(p.tekst)}>{p.tekst}</Text>;
});

/** One stone on the path and its book: it fills from below as the actions of the book are done, and opens to show them in the rows under it. */
const GuriNeShteg = memo(function GuriNeShteg(p: {
  celesi: string; titulli: string; /** "2 nga 3". */ tekst: string; pjesa: number; forma: number; fundi: boolean; hapur: boolean; onPrek: (celesi: string) => void;
}): JSX.Element {
  const { w, h, r, k } = GURET[p.forma];
  const mbushja = mbushjaEGurit(p.pjesa, h);
  const bera = `${p.tekst} të bëra`;
  return (
    <View style={s.guriRresht}>
      <View style={s.shtegu}>
        <View style={s.guriVendi}>
          <View style={[s.guri, { width: w, height: h, borderTopLeftRadius: r[0], borderTopRightRadius: r[1], borderBottomRightRadius: r[2], borderBottomLeftRadius: r[3], transform: [{ rotate: `${k}deg` }] }]}>
            {/* the stone leans, what fills it stays level */}
            {mbushja > 0 && <View style={[s.mbushja, { height: mbushja + DERDHJA, transform: [{ rotate: `${-k}deg` }] }]} />}
          </View>
        </View>
        {!p.fundi && <View style={[s.vija, p.hapur && s.vijaVazhdon]} />}
      </View>
      <View style={[s.guriPermbajtja, p.hapur && s.paFund]}>
        <Pressable
          onPress={() => p.onPrek(p.celesi)}
          accessibilityRole="button"
          accessibilityLabel={`Guri i librit ${p.titulli}, ${bera}`}
          accessibilityState={{ expanded: p.hapur }}
          style={({ pressed }) => [s.guriTitulli, pressed && SHTYPUR]}
        >
          <View style={s.guriEmri}>
            <Text style={s.titulli}>{p.titulli}</Text>
            <Text style={faqja.vogel}>{bera}</Text>
          </View>
          <Ikona emri={p.hapur ? 'poshte' : 'para'} madhesia={16} ngjyra={NGJYRA.vijeZbehte} />
        </Pressable>
      </View>
    </View>
  );
});

const Veprimi = memo(function Veprimi(p: { celesi: string; pn: PlanNeRruge; fjaliaHapur: boolean; onFjalia: (celesi: string) => void; /** "deri sot", or nothing. */ afati: string; zene: boolean; onKryer: (pl: Plan) => void; onVeprime: (pn: PlanNeRruge) => void }): JSX.Element {
  const { pn } = p;
  const kryer = pn.plan.kryer !== null;
  return (
    <View style={s.veprimi}>
      <Pressable
        onPress={() => p.onKryer(pn.plan)}
        disabled={p.zene}
        accessibilityRole="checkbox"
        accessibilityLabel={`${kryer ? 'E bërë' : 'Ende pa bërë'}: ${pn.plan.veprimi}`}
        accessibilityState={{ checked: kryer, busy: p.zene }}
        style={({ pressed }) => [s.rrethZona, pressed && SHTYPUR]}
      >
        <View style={[s.rreth, kryer && s.rrethBere]}>{kryer && <Ikona emri="po" madhesia={16} ngjyra={NGJYRA.nate} />}</View>
      </Pressable>
      <View style={s.veprimiTeksti}>
        <Text style={[faqja.teksti, kryer && s.bere]}>{pn.plan.veprimi}</Text>
        {p.afati !== '' && <Text style={s.afati}>{p.afati}</Text>}
        {pn.ide === null ? <Text style={s.burimi}>{FJALIA_U_HOQ}</Text> : <Burimi teksti={pn.ide.teksti} hapur={p.fjaliaHapur} onPrek={() => p.onFjalia(p.celesi)} />}
        {kryer && !!pn.plan.siShkoi && <Text style={faqja.vogel}>{`Si shkoi: ${pn.plan.siShkoi}`}</Text>}
      </View>
      <ButonIkone ikona="tripika" etiketa={`Më shumë për «${pn.plan.veprimi}»`} onPress={() => p.onVeprime(pn)} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.tripika} />
    </View>
  );
});

/** The sentence an action came from. Only one that goes on after its three lines is a button: a touch opens it whole in place, another closes it. */
function Burimi(p: { teksti: string; hapur: boolean; onPrek: () => void }): JSX.Element {
  const { fontScale } = useWindowDimensions();
  /** `per`: the width and the text size it was measured at. `vazhdon` null: the three lines are full, and a hidden copy with one line more tells
   *  whether it goes on (the phones do not say that a text was cut). */
  const [masa, setMasa] = useState<{ per: string; vazhdon: boolean | null }>({ per: '', vazhdon: p.hapur });
  const meShume = (rreshta: number, lartesia: number) => lartesia > rreshta * RRESHTI_I_BURIMIT * fontScale;
  const teksti = (
    <Text
      style={s.burimi}
      numberOfLines={p.hapur ? undefined : RRESHTA_TE_BURIMIT}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout, per = `${Math.round(width)} ${fontScale}`;
        if (per !== masa.per) setMasa({ per, vazhdon: p.hapur || (meShume(RRESHTA_TE_BURIMIT - 0.7, height) ? null : false) });
      }}
    >
      {p.teksti}
    </Text>
  );
  if (masa.vazhdon === true) {
    return (
      <Pressable onPress={p.onPrek} hitSlop={{ top: HAPESIRA.xs, bottom: HAPESIRA.xs }} accessibilityRole="button" accessibilityState={{ expanded: p.hapur }} style={({ pressed }) => pressed && SHTYPUR}>
        {teksti}
      </Pressable>
    );
  }
  return (
    <>
      {teksti}
      {masa.vazhdon === null && (
        <Text
          style={[s.burimi, s.hije]} numberOfLines={RRESHTA_TE_BURIMIT + 1} accessible={false} aria-hidden importantForAccessibility="no-hide-descendants"
          onLayout={(e) => { const vazhdon = meShume(RRESHTA_TE_BURIMIT + 0.3, e.nativeEvent.layout.height); setMasa((m) => ({ ...m, vazhdon })); }}
        >
          {p.teksti}
        </Text>
      )}
    </>
  );
}

const s = StyleSheet.create({
  rruga: { ...StyleSheet.flatten(faqja.permbajtja), gap: 0 },
  sot: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.l },
  java: { paddingTop: HAPESIRA.xl, paddingBottom: HAPESIRA.m },
  permbledhja: { paddingVertical: HAPESIRA.xl },
  guriRresht: { flexDirection: 'row', gap: HAPESIRA.l },
  shtegu: { width: GURI, alignItems: 'center' },
  guriVendi: { minHeight: GURI_REND, justifyContent: 'center' },
  guri: { borderWidth: 1.5, borderColor: NGJYRA.vijeHolle, backgroundColor: NGJYRA.nateLart, overflow: 'hidden', justifyContent: 'flex-end' },
  mbushja: { position: 'absolute', left: -DERDHJA, right: -DERDHJA, bottom: -DERDHJA, backgroundColor: NGJYRA.duart },
  vija: { flex: 1, width: 2, marginVertical: HAPESIRA.xs, borderRadius: 1, backgroundColor: NGJYRA.vijeHolle },
  /** The path beside the rows of an open stone: pieces that meet. */
  vijaVazhdon: { marginVertical: 0, borderRadius: 0 },
  vijaMbyll: { marginTop: 0 },
  guriPermbajtja: { flex: 1, minWidth: 0, paddingBottom: HAPESIRA.xxl },
  paFund: { paddingBottom: 0 },
  guriTitulli: { minHeight: GURI_REND, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, paddingBottom: HAPESIRA.xs },
  guriEmri: { flex: 1, minWidth: 0, gap: 2 },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 24 },
  veprimi: { flexDirection: 'row', alignItems: 'flex-start', borderTopWidth: 1, borderTopColor: NGJYRA.ndarese, paddingVertical: HAPESIRA.xs },
  rrethZona: { width: PREKJA_MIN, minHeight: PREKJA_MIN, marginLeft: -HAPESIRA.m, alignItems: 'center', justifyContent: 'center' },
  rreth: { width: 26, height: 26, borderRadius: RREZE.rreth, borderWidth: 1.5, borderColor: NGJYRA.vijeZbehte, alignItems: 'center', justifyContent: 'center' },
  rrethBere: { backgroundColor: NGJYRA.duart, borderColor: NGJYRA.duart },
  veprimiTeksti: { flex: 1, minWidth: 0, gap: HAPESIRA.xs, paddingVertical: HAPESIRA.m },
  bere: { color: NGJYRA.vijeZbehte },
  afati: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  burimi: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.s, lineHeight: RRESHTI_I_BURIMIT },
  hije: { position: 'absolute', left: 0, right: 0, opacity: 0 },
  tripika: { marginRight: -HAPESIRA.m },
  fushe: { minHeight: FUSHA_MIN, textAlignVertical: 'top' },
});
