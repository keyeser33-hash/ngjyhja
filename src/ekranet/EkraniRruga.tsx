import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AppState, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GabimDepoje, GJATESIA_MAKS_SHENIMIT, type Depo, type LiberNeRaft, type PlanNeRruge } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Id, Plan } from '../kontrata/modeli';
import type { KthimiNeRruge, VendiNeLiber } from '../kontrata/navigimi';
import { useDitaERe } from '../kontrata/dita';
import { ButonIkone, Butoni, Cifti, Fleta, Gabimi, Grupi, Ikona, Njoftimi, Pritja, Pyetja, Rresht, Seksion, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { FletaEVeprimit } from './FletaEVeprimit';
import { Bosh } from './Bosh';
import { Koka } from './Koka';
import { BOSH_RRUGA_E_RE } from './kopjaBosh';
import {
  FJALIA_U_HOQ, GABIM_RRUGA, KONFIRMIMI_I_VEPRIMIT, guraEVeprimeve, mbrapaNeRruge, mbushjaEGurit, permbledhjaERruges,
  tekstiIAfatit, tekstiIGurit, tekstiISotPret, tekstiQellimit, vendiPerVeprim, type FletaERruges, type Guri,
} from './logjika';
import { PER_KETE_JAVE, mePrekjen, renditGurat, veprimetEJaves, type Preket } from './logjikaERruges';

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
const GABIM_VEPRIMI = 'Ndryshimi nuk u ruajt. Provo përsëri.';
const GABIM_RIFRESKIMI = 'Ndryshimi u bë, por lista nuk u rifreskua. Provo përsëri.';

export function EkraniRruga(p: { depo: Depo;
  /** What stood here before a book was opened, and the word to the shell when it changes (rule 205). */ kthimi?: KthimiNeRruge | null; onKthimi?: (k: KthimiNeRruge) => void;
  /** Is there any caught sentence? null: not known. With none, the empty place leads to the book in hand, or to Biblioteka (rule 210). */ kaIde?: boolean | null; vazhdo?: LiberNeRaft | null; onVazhdo?: (liberId: Id) => void; onBiblioteka?: () => void;
  onHapTe: (liberId: Id, te: VendiNeLiber) => void; onMbrapa: () => void; onThesari: () => void;
  /** Today's reading and the ideas that wait: the first row of the place, the way to Sot on any day. */ sot: { minuta: number; qellimi: number } | null; sotPret: number; onSot: () => void }): JSX.Element {
  const { depo, onHapTe, onMbrapa, onThesari } = p;
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  /** The open stone; `undefined` until the person opens or closes one, and then the first stone (the newest book) stands open. */
  const [zgjedhur, setZgjedhur] = useState<string | null | undefined>(undefined);
  const [fleta, setFleta] = useState<FletaERruges | null>(null);
  const [siShkoi, setSiShkoi] = useState('');
  const [draftKthyer, setDraftKthyer] = useState(false); // "Si shkoi?" opened with words that were never saved
  const [zene, setZene] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  /** A change was made, but the list on the screen is still the one before it. */
  const [eVjeter, setEVjeter] = useState(false);
  const [tani, setTani] = useState(() => new Date());
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  const [preket, setPreket] = useState<Preket>(() => new Map());
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  const zeneRef = useRef(false); // set synchronously (lesson 18)
  const fletaRef = useRef<FletaERruges | null>(null);
  fletaRef.current = fleta;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  // "Now" for the deadline texts: renew when the app comes back to the foreground (so "deri sot" does not outlive midnight).
  useEffect(() => {
    const ab = AppState.addEventListener('change', (st) => { if (st === 'active') setTani(new Date()); });
    return () => ab.remove();
  }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    setEVjeter(false); // a new try: when it fails too, that is said again
    try {
      const lista = await depo.listoPlanet();
      if (gjalle.current && nr === ngarkimi.current) { setGjendja({ lloji: 'gati', lista }); setTani(new Date()); }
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
  useDitaERe(() => setPreket(new Map())); // what was done yesterday no longer stands in "Për këtë javë"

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
    setSiShkoi(d?.teksti ?? pl.siShkoi ?? ''); setDraftKthyer(d !== null); setGabimiIFletes(null); setFleta({ lloji: 'sishkoi', plan: pl });
  }, []);

  const shenoKryer = useCallback(async (pl: Plan) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setMesazhi(null);
    const taniKryer = pl.kryer === null;
    try {
      await depo.shenoKryer(pl.id, taniKryer ? new Date().toISOString() : null);
      if (!gjalle.current) return;
      setPreket((x) => mePrekjen(x, pl.id, taniKryer));
      await ngarko(false);
      // Open "Si shkoi?" only if the user has not opened another sheet while the write was slow.
      if (gjalle.current && taniKryer && fletaRef.current === null) teSiShkoi(pl);
    } catch (e) {
      console.warn('shenoKryer dështoi', e);
      if (gjalle.current) setMesazhi(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : GABIM_VEPRIMI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const ruajSiShkoi = useCallback(async (id: Id, tekst: string) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.ruajSiShkoi(id, tekst.trim() === '' ? null : tekst);
      hiqDraftin('siShkoi', id);
      if (gjalle.current) { setFleta(null); await ngarko(false); }
    } catch (e) {
      console.warn('ruajSiShkoi dështoi', e);
      if (gjalle.current) setGabimiIFletes(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : 'Nuk u ruajt. Provo përsëri.');
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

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
        await ngarko(false);
      }
    } catch (e) {
      console.warn('fshiPlan dështoi', e);
      if (gjalle.current) { setFleta(null); setMesazhi('Veprimi nuk u hoq. Provo përsëri.'); }
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const lista = gjendja.lloji === 'gati' ? gjendja.lista : null;
  const gurat = useMemo(() => renditGurat(guraEVeprimeve(lista ?? []), preket), [lista, preket]);
  const javes = useMemo(() => veprimetEJaves(lista ?? [], tani, preket), [lista, tani, preket]);
  const hapur = zgjedhur === undefined ? gurat[0]?.celesi ?? null : zgjedhur;
  const mbyllEdit = useCallback(() => setFleta(null), []);
  const rifresko = useCallback(() => { void ngarko(false); }, [ngarko]);

  const rreshtiISotem = (
    <Grupi>
      <Rresht ikona="sot" titulli="Sot" nentitulli={tekstiISotPret(p.sotPret)} vlera={p.sot && tekstiQellimit(p.sot.minuta, p.sot.qellimi)} shigjete onPress={p.onSot} />
    </Grupi>
  );
  const teVeprimet = (pn: PlanNeRruge) => { setMesazhi(null); setFleta({ lloji: 'veprime', p: pn }); };
  const titulliIFletes = fleta === null ? undefined : fleta.lloji === 'sishkoi' ? 'Si shkoi?' : fleta.p.plan.veprimi;

  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fletaHapur}>
        <Koka titulli="Rruga" onMbrapa={onMbrapa} />
        {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa="Po hapet Rruga…" /></View>}
        {gjendja.lloji === 'gabim' && <Gabimi tekst={GABIM_RRUGA} onProvo={() => void ngarko(true)} neQender />}
        {gjendja.lloji === 'gati' && mesazhi !== null && <View style={faqja.nenKoke}><Njoftimi tekst={mesazhi} /></View>}
        {gjendja.lloji === 'gati' && eVjeter && <View style={faqja.nenKoke}><Gabimi tekst={GABIM_RIFRESKIMI} onProvo={() => void ngarko(false)} /></View>}
        {!(gjendja.lloji === 'gati' && gjendja.lista.length > 0) && <View style={s.sot}>{rreshtiISotem}</View>}
        {gjendja.lloji === 'gati' && gjendja.lista.length === 0 && (
          <Bosh titulli={BOSH_RRUGA_E_RE.titulli} teksti={BOSH_RRUGA_E_RE.teksti} veprimi={{ etiketa: BOSH_RRUGA_E_RE.veprimi, onPress: onThesari }} />
        )}
        {gjendja.lloji === 'gati' && gjendja.lista.length > 0 && (
          <ScrollView contentContainerStyle={[faqja.permbajtja, s.rruga]}>
            {rreshtiISotem}
            {javes.length > 0 && (
              <View style={s.java}>
                <Seksion titulli={PER_KETE_JAVE}>
                  <View>{javes.map((pn) => <Veprimi key={pn.plan.id} pn={pn} tani={tani} zene={zene} onKryer={(pl) => void shenoKryer(pl)} onVeprime={teVeprimet} />)}</View>
                </Seksion>
              </View>
            )}
            <Text style={[faqja.vogel, s.permbledhja]} accessibilityLiveRegion="polite">{permbledhjaERruges(gjendja.lista)}</Text>
            {gurat.map((g, k) => (
              <GuriNeShteg
                key={g.celesi}
                g={g}
                forma={GURET[k % GURET.length]}
                fundi={k === gurat.length - 1}
                hapur={hapur === g.celesi}
                tani={tani}
                zene={zene}
                onPrek={() => setZgjedhur(hapur === g.celesi ? null : g.celesi)}
                onKryer={(pl) => void shenoKryer(pl)}
                onVeprime={teVeprimet}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {fleta !== null && fleta.lloji !== 'ndrysho' && (
        <Fleta onMbyll={mbyllFleten} titulli={titulliIFletes} tastiera>
          {fleta.lloji === 'veprime' && (() => {
            const pn = fleta.p;
            const te = vendiPerVeprim(pn);
            return (
              <>
                <View>
                  {pn.plan.kryer !== null && <Rresht ikona="shenimi" titulli="Si shkoi?" onPress={() => teSiShkoi(pn.plan)} />}
                  <Rresht ikona="ndrysho" titulli="Ndrysho" etiketa="Ndrysho veprimin" onPress={() => setFleta({ lloji: 'ndrysho', p: pn })} />
                  {te !== null && pn.liberId !== null && <Rresht ikona="libri" titulli="Hap te libri" onPress={() => onHapTe(pn.liberId as Id, te)} />}
                  <Rresht ikona="hiq" titulli="Hiqe" etiketa="Hiqe veprimin" rrezik onPress={() => setFleta({ lloji: 'konfirmo', p: pn })} />
                </View>
                <Butoni tekst="Anulo" onPress={mbyllFleten} />
              </>
            );
          })()}
          {fleta.lloji === 'konfirmo' && (
            <>
              <Pyetja tekst={KONFIRMIMI_I_VEPRIMIT} />
              <Cifti>
                <Butoni tekst="Anulo" onPress={mbyllFleten} caktivizuar={zene} />
                <Butoni tekst={zene ? 'Po hiqet…' : 'Hiqe'} etiketa="Hiqe" lloji="rrezik" onPress={() => void hiq(fleta.p.plan.id)} zene={zene} />
              </Cifti>
            </>
          )}
          {fleta.lloji === 'sishkoi' && (
            <>
              <Shpjegim>{fleta.plan.veprimi}</Shpjegim>
              <TextInput
                value={siShkoi}
                onChangeText={(t) => { setSiShkoi(t); mbajDraftin('siShkoi', fleta.plan.id, { teksti: t }, fleta.plan.siShkoi); }}
                multiline
                maxLength={GJATESIA_MAKS_SHENIMIT}
                placeholder="Një fjalë a dy, nëse do…"
                placeholderTextColor={NGJYRA.vijeZbehte}
                accessibilityLabel="Si shkoi?"
                editable={!zene}
                autoFocus
                style={[faqja.fusheTeksti, s.fushe]}
              />
              {draftKthyer && gabimiIFletes === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
              {gabimiIFletes !== null && <Njoftimi tekst={gabimiIFletes} />}
              <Cifti>
                {fleta.plan.siShkoi === null
                  ? <Butoni tekst="Më vonë" onPress={mbyllFleten} caktivizuar={zene} />
                  : <Butoni tekst="Anulo" onPress={() => { hiqDraftin('siShkoi', fleta.plan.id); mbyllFleten(); }} caktivizuar={zene} />}
                <Butoni tekst={zene ? 'Po ruhet…' : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={() => void ruajSiShkoi(fleta.plan.id, siShkoi)} zene={zene} />
              </Cifti>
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

/** One stone on the path: it fills from below as the actions of its book are done, and opens to show them. */
function GuriNeShteg(p: {
  g: Guri; forma: (typeof GURET)[number]; fundi: boolean; hapur: boolean; tani: Date; zene: boolean;
  onPrek: () => void; onKryer: (pl: Plan) => void; onVeprime: (pn: PlanNeRruge) => void;
}): JSX.Element {
  const { g } = p;
  const { w, h, r, k } = p.forma;
  const mbushja = mbushjaEGurit(g.pjesa, h);
  const tekstGurit = tekstiIGurit(g);
  return (
    <View style={s.guriRresht}>
      <View style={s.shtegu}>
        <View style={s.guriVendi}>
          <View style={[s.guri, { width: w, height: h, borderTopLeftRadius: r[0], borderTopRightRadius: r[1], borderBottomRightRadius: r[2], borderBottomLeftRadius: r[3], transform: [{ rotate: `${k}deg` }] }]}>
            {/* the stone leans, what fills it stays level */}
            {mbushja > 0 && <View style={[s.mbushja, { height: mbushja + DERDHJA, transform: [{ rotate: `${-k}deg` }] }]} />}
          </View>
        </View>
        {!p.fundi && <View style={s.vija} />}
      </View>
      <View style={s.guriPermbajtja}>
        <Pressable
          onPress={p.onPrek}
          accessibilityRole="button"
          accessibilityLabel={`Guri i librit ${g.titulli}, ${tekstGurit}`}
          accessibilityState={{ expanded: p.hapur }}
          style={({ pressed }) => [s.guriTitulli, pressed && SHTYPUR]}
        >
          <View style={s.guriEmri}>
            <Text style={s.titulli}>{g.titulli}</Text>
            <Text style={faqja.vogel}>{`${tekstGurit} të bëra`}</Text>
          </View>
          <Ikona emri={p.hapur ? 'poshte' : 'para'} madhesia={16} ngjyra={NGJYRA.vijeZbehte} />
        </Pressable>
        {p.hapur && g.veprimet.map((pn) => <Veprimi key={pn.plan.id} pn={pn} tani={p.tani} zene={p.zene} onKryer={p.onKryer} onVeprime={p.onVeprime} />)}
      </View>
    </View>
  );
}

function Veprimi(p: { pn: PlanNeRruge; tani: Date; zene: boolean; onKryer: (pl: Plan) => void; onVeprime: (pn: PlanNeRruge) => void }): JSX.Element {
  const { pn } = p;
  const kryer = pn.plan.kryer !== null;
  const afati = tekstiIAfatit(pn.plan.afati, kryer, p.tani);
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
        {afati !== '' && <Text style={s.afati}>{afati}</Text>}
        <Text style={s.burimi} numberOfLines={2}>{pn.ide === null ? FJALIA_U_HOQ : pn.ide.teksti}</Text>
        {kryer && !!pn.plan.siShkoi && <Text style={faqja.vogel}>{`Si shkoi: ${pn.plan.siShkoi}`}</Text>}
      </View>
      <ButonIkone ikona="tripika" etiketa={`Veprime për «${pn.plan.veprimi}»`} onPress={() => p.onVeprime(pn)} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.tripika} />
    </View>
  );
}

const s = StyleSheet.create({
  rruga: { gap: 0 },
  sot: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.l },
  java: { paddingTop: HAPESIRA.xl },
  permbledhja: { paddingVertical: HAPESIRA.xl },
  guriRresht: { flexDirection: 'row', gap: HAPESIRA.l },
  shtegu: { width: GURI, alignItems: 'center' },
  guriVendi: { minHeight: GURI_REND, justifyContent: 'center' },
  guri: { borderWidth: 1.5, borderColor: NGJYRA.vijeHolle, backgroundColor: NGJYRA.nateLart, overflow: 'hidden', justifyContent: 'flex-end' },
  mbushja: { position: 'absolute', left: -DERDHJA, right: -DERDHJA, bottom: -DERDHJA, backgroundColor: NGJYRA.duart },
  vija: { flex: 1, width: 2, marginVertical: HAPESIRA.xs, borderRadius: 1, backgroundColor: NGJYRA.vijeHolle },
  guriPermbajtja: { flex: 1, minWidth: 0, paddingBottom: HAPESIRA.xxl },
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
  burimi: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.s, lineHeight: 21 },
  tripika: { marginRight: -HAPESIRA.m },
  fushe: { minHeight: 96, textAlignVertical: 'top' },
});
