import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type JSX } from 'react';
import { ActivityIndicator, Keyboard, Linking, Platform, SectionList, StyleSheet, Text, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { type Depo } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import type { KthimiNeRaft } from '../kontrata/navigimi';
import type { Shkarkimet } from '../kontrata/shkarkimet';
import { RAFTI_I_KURUAR, emriIGjuhes, type BurimiFalas, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import { ButonIkone, Butoni, Cipa, Gabimi, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { Koka } from './Koka';
import { Lajmi } from './Lajmi';
import { NDALO } from './logjikaEShkarkimit';
import { lajmiIFundit, type LajmiNeEkran } from './logjikaEPlanit';
import { RreshtiILibrit } from './RreshtiILibrit';
import {
  BURIMET, EMRAT_E_BURIMEVE, KUFIRI_I_KERKIMIT, MESAZHET_E_RAFTIT, burimiTjeter, etiketaEButonit, gjendjaEKartes, kaTeTjere, kerkimiMeRezultate, kerkoNeRaftinTone, mesazhiIGabimit,
  meLiberin, mundetPerseri, ndertoHartenERaftit, njoftimIKerkimit, njoftimINgaRafti, njoftimIShkarkimit, paTeRaftit, pyetjaEPastruar, rreshtiAutorGjuhe, seksionetEShfaqura,
  eVjeter, tekstiPaRezultate, tekstiVetemTanet, type GjendjaEKartes, type HartaERaftit, type KerkimiIRaftit, type Kerkuar,
} from './logjikaERaftit';
import { perdorShkarkimet } from './perdorShkarkimet';

interface Pjese { title: string; data: LiberFalas[] }
const SEKSIONET: Pjese[] = seksionetEShfaqura(RAFTI_I_KURUAR).map((x) => ({ title: x.titulli, data: x.librat }));
const ASNJE: LiberFalas[] = [];
/** More rows than either list has: back from a book, everything is drawn at once, so the place where the reader stood exists. */
const TE_GJITHA = 200;

export function EkraniRaftiFalas(p: { depo: Depo; rafti: RaftiFalas; /** Downloads outlive the screen (rule 204). */ shkarkimet?: Shkarkimet; onLexo: (liberId: Id) => void; onMbrapa: () => void;
  /** What stood here before a book was opened, and the word to the shell when it changes (rule 205). */ kthimi?: KthimiNeRaft | null; onKthimi?: (k: KthimiNeRaft) => void }): JSX.Element {
  const { depo, rafti, onLexo, onMbrapa, onKthimi } = p;
  const [fillimi] = useState(() => p.kthimi ?? null);
  const [tekst, setTekst] = useState(fillimi?.teksti ?? '');
  const [burimi, setBurimi] = useState<BurimiFalas>(fillimi?.burimi ?? 'gutenberg');
  /** The search whose answer (or waiting, or failure) `kerkimi` is; null on the shelf of our choosing. A new one is a new list, from its top. */
  const [kerkuar, setKerkuar] = useState<(Kerkuar & { nr: number }) | null>(fillimi?.kerkuar ? { pyetja: fillimi.kerkuar.pyetja, burimi: fillimi.kerkuar.burimi, nr: 0 } : null);
  const [kerkimi, setKerkimi] = useState<KerkimiIRaftit>(fillimi?.kerkuar ? kerkimiMeRezultate(fillimi.kerkuar.libra) : { lloji: 'kuruar' });
  const [harta, setHarta] = useState<HartaERaftit>(new Map());
  const [lajmi, setLajmi] = useState<LajmiNeEkran | null>(null);
  const gjalle = useRef(true);
  const numriIKerkimit = useRef(0);
  const kerkimiAbort = useRef<AbortController | null>(null);
  const listaRef = useRef<ComponentRef<typeof SectionList<LiberFalas, Pjese>>>(null);
  const y = useRef(fillimi?.y ?? 0);
  const yPret = useRef(fillimi?.y ?? 0); // where to stand once the rows are there

  useEffect(() => {
    gjalle.current = true;
    return () => { gjalle.current = false; kerkimiAbort.current?.abort(); }; // only the search: a download goes on (rule 204)
  }, []);

  // Which books are already on the shelf: read once on open. A failure only means every card says "Shkarko".
  useEffect(() => {
    let aktiv = true;
    depo.listoLibrat().then(
      (libra) => { if (aktiv && gjalle.current) setHarta((h) => new Map([...ndertoHartenERaftit(libra), ...h])); },
      (e) => console.warn('listoLibrat dështoi', e),
    );
    return () => { aktiv = false; };
  }, [depo]);

  const nisKerkimin = useCallback(async (teksti: string, b: BurimiFalas) => {
    const pyetja = pyetjaEPastruar(teksti);
    const nr = ++numriIKerkimit.current;
    kerkimiAbort.current?.abort();
    kerkimiAbort.current = null;
    y.current = 0; yPret.current = 0;
    setLajmi(null);
    if (pyetja === '') { setKerkuar(null); setKerkimi({ lloji: 'kuruar' }); return; }
    Keyboard.dismiss(); // the results must not sit behind the keyboard (lesson 43)
    const ac = new AbortController();
    kerkimiAbort.current = ac;
    const k = { pyetja, burimi: b, nr };
    const tanet = kerkoNeRaftinTone(RAFTI_I_KURUAR, pyetja);
    setKerkuar(k);
    setKerkimi({ lloji: 'ngarkim' });
    thuaj(njoftimINgaRafti(tanet.length)); // our own shelf needs no network
    try {
      const libra = await rafti.kerko(b, pyetja, ac.signal);
      if (gjalle.current && !ac.signal.aborted && !eVjeter(nr, numriIKerkimit.current)) {
        const r = kerkimiMeRezultate(libra);
        setKerkimi(r);
        thuaj(njoftimIKerkimit(r, k, tanet));
      }
    } catch (e) {
      if (!gjalle.current || ac.signal.aborted || eVjeter(nr, numriIKerkimit.current)) return;
      console.warn('kërkimi dështoi', e);
      setKerkimi({ lloji: 'gabim', mesazhi: mesazhiIGabimit(e) }); // `Gabimi` says it (rule 84)
    }
  }, [rafti]);

  const ndrysho = (t: string) => {
    setTekst(t);
    // Clearing the field goes back to the curated shelf at once.
    if (pyetjaEPastruar(t) === '' && kerkuar !== null) void nisKerkimin('', burimi);
  };
  const zgjidhBurimin = (b: BurimiFalas) => {
    if (b === burimi) return;
    setBurimi(b);
    if (pyetjaEPastruar(tekst) !== '') void nisKerkimin(tekst, b);
  };

  const tanet = useMemo(() => (kerkuar === null ? ASNJE : kerkoNeRaftinTone(RAFTI_I_KURUAR, kerkuar.pyetja)), [kerkuar]);
  const teGjetur = useMemo(() => (kerkimi.lloji === 'rezultate' ? paTeRaftit(kerkimi.libra, tanet) : ASNJE), [kerkimi, tanet]);
  /** What the list shows. The source is named over its books only when ours stand above them. */
  const pjeset = useMemo((): Pjese[] => (kerkuar === null ? SEKSIONET : [
    { title: MESAZHET_E_RAFTIT.ngaRaftiYne, data: tanet }, { title: tanet.length > 0 ? `Te ${EMRAT_E_BURIMEVE[kerkuar.burimi]}` : '', data: teGjetur },
  ].filter((x) => x.data.length > 0)), [kerkuar, tanet, teGjetur]);
  const pjesetRef = useRef(pjeset);
  pjesetRef.current = pjeset;

  const shkarkimet = perdorShkarkimet({ shkarkimet: p.shkarkimet, rafti, depo }, (f) => {
    if (f.lloji === 'gati') setHarta((h) => meLiberin(h, f.celesi, f.liber.id));
    if (f.lloji === 'ndalur') { thuaj(MESAZHET_E_RAFTIT.uNdal); return; }
    // The card says it. When its card is not in this list (another search, a download from the plan), the page does.
    if (pjesetRef.current.some((x) => x.data.some((l) => l.celesi === f.celesi)) && !(f.lloji === 'gati' && f.vendi)) {
      thuaj(f.lloji === 'gati' ? njoftimIShkarkimit(f.liber.titulli, null) : f.mesazhi);
      return;
    }
    const l = lajmiIFundit(f);
    setLajmi(l);
    if (l !== null && !l.gabim) thuaj(l.teksti); // a failure says itself
  });
  const { gjendja, nis, ndalo } = shkarkimet;
  const shkarko = useCallback((l: LiberFalas) => { setLajmi(null); nis(l); }, [nis]);

  // What stands here, for the way back from a book (rule 205). Only an answer that came is kept: nothing is asked of the network again.
  const tani = useRef<Omit<KthimiNeRaft, 'y'>>({ teksti: '', burimi, kerkuar: null });
  tani.current = {
    teksti: tekst, burimi,
    kerkuar: kerkuar !== null && (kerkimi.lloji === 'rezultate' || kerkimi.lloji === 'bosh') ? { pyetja: kerkuar.pyetja, burimi: kerkuar.burimi, libra: kerkimi.lloji === 'rezultate' ? kerkimi.libra : [] } : null,
  };
  const mbaj = useCallback(() => onKthimi?.({ ...tani.current, y: y.current }), [onKthimi]);
  useEffect(() => { mbaj(); }, [mbaj, tekst, burimi, kerkuar, kerkimi]);
  const lexo = useCallback((id: Id) => { mbaj(); onLexo(id); }, [mbaj, onLexo]);

  const hapFaqen = useCallback((l: LiberFalas) => {
    Linking.openURL(l.faqja).catch(() => undefined);
  }, []);

  const renderKarte = useCallback(({ item }: { item: LiberFalas }) => (
    <Libri l={item} g={gjendjaEKartes(item, harta, { [item.celesi]: gjendja(item.celesi) })} onShkarko={shkarko} onNdalo={ndalo} onLexo={lexo} onHapFaqen={hapFaqen} />
  ), [harta, gjendja, shkarko, ndalo, lexo, hapFaqen]);

  const kaPyetje = pyetjaEPastruar(tekst) !== '';
  const kembim = useMemo(() => ({ harta, gjendja }), [harta, gjendja]);
  const kapaku = (
    <View>
      {kerkuar !== null && (kerkimi.lloji !== 'rezultate' || teGjetur.length === 0 || kaTeTjere(kerkimi)) && (
        <View style={s.pergjigja}>
          {/* a search the reader started and the web answers: it can take 15 s, so it says what it is doing (rule 63) */}
          {kerkimi.lloji === 'ngarkim' && (
            <View style={s.duke} accessible accessibilityLabel={MESAZHET_E_RAFTIT.poKerkohet} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
              <ActivityIndicator color={NGJYRA.vije} />
              <Text style={s.asgje}>{MESAZHET_E_RAFTIT.poKerkohet}</Text>
            </View>
          )}
          {(kerkimi.lloji === 'bosh' || (kerkimi.lloji === 'rezultate' && teGjetur.length === 0)) && (
            <View style={s.duke}>
              <Text style={s.asgje}>{kerkimi.lloji === 'bosh' ? tekstiPaRezultate(kerkuar) : tekstiVetemTanet(kerkuar)}</Text>
              <Butoni tekst={`Kërko te ${EMRAT_E_BURIMEVE[burimiTjeter(kerkuar.burimi)]}`} onPress={() => { const b = burimiTjeter(kerkuar.burimi); setTekst(kerkuar.pyetja); setBurimi(b); void nisKerkimin(kerkuar.pyetja, b); }} />
            </View>
          )}
          {kerkimi.lloji === 'gabim' && <Gabimi tekst={kerkimi.mesazhi} onProvo={() => void nisKerkimin(kerkuar.pyetja, kerkuar.burimi)} />}
          {kaTeTjere(kerkimi) && <Text style={faqja.vogel}>{KUFIRI_I_KERKIMIT}</Text>}
        </View>
      )}
      <Text style={[faqja.vogel, s.atribuimi]}>{MESAZHET_E_RAFTIT.atribuimi}</Text>
    </View>
  );

  return (
    <View style={faqja.ekrani}>
      <Koka titulli="Libra falas" mbrapaTe="Biblioteka" onMbrapa={onMbrapa} />
      <View style={s.kerkimi}>
        <View style={s.fusha}>
          <TextInput
            value={tekst}
            onChangeText={ndrysho}
            onSubmitEditing={() => void nisKerkimin(tekst, burimi)}
            placeholder="Kërko titull ose autor"
            placeholderTextColor={NGJYRA.vijeZbehte}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Kërko titull ose autor"
            style={s.fushaTeksti}
          />
          {tekst !== '' && <ButonIkone ikona="mbyll" etiketa="Pastro kërkimin" onPress={() => ndrysho('')} pafund ngjyra={NGJYRA.vijeZbehte} />}
          <ButonIkone ikona="kerko" etiketa="Kërko" onPress={() => void nisKerkimin(tekst, burimi)} caktivizuar={!kaPyetje} pafund />
        </View>
        {/* Where to search only matters once there is something to search for. */}
        {tekst.trim() !== '' && (
          <View style={faqja.cipat} accessibilityRole="radiogroup">
            {BURIMET.map((b) => <Cipa key={b} tekst={EMRAT_E_BURIMEVE[b]} zgjedhur={b === burimi} onPress={() => zgjidhBurimin(b)} />)}
          </View>
        )}
      </View>

      <Lajmi lajmi={lajmi} onLexo={lexo} />
      {/* The keyboard goes away on scroll, and on iPhone the list leaves room for it, so the last cards can always be reached (lesson 43). */}
      <SectionList<LiberFalas, Pjese>
        key={kerkuar === null ? 'kuruar' : `kerkimi-${kerkuar.nr}`}
        ref={listaRef}
        sections={pjeset}
        keyExtractor={(l) => l.celesi}
        renderItem={renderKarte}
        renderSectionHeader={({ section }) => (section.title === '' ? null : <Text accessibilityRole="header" style={s.seksioni}>{section.title}</Text>)}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        contentContainerStyle={s.lista}
        ItemSeparatorComponent={Vija}
        ListFooterComponent={kapaku}
        extraData={kembim}
        initialNumToRender={(fillimi?.y ?? 0) > 0 ? TE_GJITHA : undefined}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => { y.current = Math.max(0, e.nativeEvent.contentOffset.y); }}
        scrollEventThrottle={64}
        onScrollEndDrag={mbaj}
        onMomentumScrollEnd={mbaj}
        onContentSizeChange={(_, h) => {
          if (yPret.current <= 0 || h < yPret.current) return;
          const ku = yPret.current;
          yPret.current = 0;
          listaRef.current?.getScrollResponder()?.scrollTo({ y: ku, animated: false });
        }}
      />
    </View>
  );
}

function Vija(): JSX.Element { return <View style={s.vija} />; }

function Libri(p: { l: LiberFalas; g: GjendjaEKartes; onShkarko: (l: LiberFalas) => void; onNdalo: (celesi: string) => void; onLexo: (id: Id) => void; onHapFaqen: (l: LiberFalas) => void }): JSX.Element {
  const { l, g } = p;
  const meta = [rreshtiAutorGjuhe(l.autori, emriIGjuhes(l.gjuha)), EMRAT_E_BURIMEVE[l.burimi]].filter(Boolean).join(' · ');
  const etiketa = etiketaEButonit(g, l.titulli);
  return (
    <RreshtiILibrit
      titulli={l.titulli}
      rreshta={[meta, l.pershkrimi]}
      veprimi={g.lloji === 'neRaft' ? { tekst: 'Lexo', etiketa, onPress: () => p.onLexo(g.liberId) } : g.lloji === 'gati' ? { tekst: 'Shkarko', etiketa, onPress: () => p.onShkarko(l) } : null}
      poShkarkohet={g.lloji === 'shkarkim' ? { tekst: MESAZHET_E_RAFTIT.poShkarkohet, etiketa, ndalo: NDALO, onNdalo: () => p.onNdalo(l.celesi) } : null}
      gabimi={g.lloji === 'gabim' ? g.mesazhi : null}
      poshte={g.lloji === 'gabim' ? (
        <View style={s.veprimet}>
          {mundetPerseri(g.mesazhi) && <Butoni tekst="Provo përsëri" etiketa={etiketa} onPress={() => p.onShkarko(l)} />}
          <Butoni lloji="qete" tekst="Hape faqen" etiketa={`Hape faqen e «${l.titulli}»`} onPress={() => p.onHapFaqen(l)} />
        </View>
      ) : null}
    />
  );
}

const s = StyleSheet.create({
  kerkimi: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', gap: HAPESIRA.m, paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.xs, paddingBottom: HAPESIRA.m },
  fusha: { minHeight: PREKJA_MIN + 2, flexDirection: 'row', alignItems: 'center', backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingLeft: HAPESIRA.l + 2 },
  fushaTeksti: { flex: 1, minWidth: 0, minHeight: PREKJA_MIN, borderRadius: RREZE.rreth, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, paddingVertical: HAPESIRA.s },
  lista: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.xxl * 2 },
  seksioni: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 25, paddingTop: HAPESIRA.xl, paddingBottom: HAPESIRA.xs },
  vija: { height: 1, backgroundColor: NGJYRA.ndarese },
  veprimet: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  duke: { alignItems: 'center', gap: HAPESIRA.m },
  pergjigja: { paddingTop: HAPESIRA.xl },
  asgje: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, textAlign: 'center' },
  atribuimi: { paddingTop: HAPESIRA.xl },
});
