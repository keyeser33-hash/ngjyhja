import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { BackHandler, FlatList, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { FlatListInstance, LayoutChangeEvent, ScrollViewInstance } from 'react-native';
import type { Preferencat } from '../kontrata/aplikacioni';
import { GabimDepoje, GJATESIA_MAKS_SHENIMIT, type Depo, type IdeNeThesar, type LiberNeRaft } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Vendi } from '../kontrata/mesazhet';
import type { Id, Ide } from '../kontrata/modeli';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { VENDET } from '../kontrata/ndihmese';
import { ButonIkone, Butoni, Cifti, Cipa, Fleta, Gabimi, Njoftimi, PikaEBojes, Pritja, Pyetja, Rresht, Shpjegim, faqja, useFletaEVendit } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { FletaENdryshimit, TITULLI_I_NDRYSHIMIT } from './FletaENdryshimit';
import { FletaEVeprimit } from './FletaEVeprimit';
import { Bosh } from './Bosh';
import { Koka } from './Koka';
import { BOSH_THESARI } from './kopjaBosh';
import {
  FJALI_E_SHKURTER, KONFIRMIMI_I_IDES, filtroIdete, gjurmaEKerkimit, kerkoIdete, mbrapaNeThesar, nentituIIdese, njoftimIKerkimit, numratEFiltrave, tekstiIThesaritBosh, tekstiPerDergim, vendiPerHapje,
  type FiltriThesarit, type FletaThesarit,
} from './logjika';
import { BUTONI_I_KOPJES, MBYLL_RRESHTIN, rreshtiIKopjes } from './logjikaEThesarit';
import { emriIVendit } from './logjikaEVendeve';

type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; idete: IdeNeThesar[]; /** For the line about a copy; null when they could not be read. */ prefs: Preferencat | null };

const GABIM_NGARKIMI = 'Thesari nuk u hap. Provo përsëri.';
const GABIM_HEQJE = 'Fjalia nuk u hoq. Provo përsëri.';
const GABIM_SHENIMI = 'Shënimi nuk u ruajt. Provo përsëri.';
/** A browser may have no list of apps; a phone always does. */
const GABIM_DERGIMI = Platform.OS === 'web' ? 'Fjalia dërgohet vetëm nga telefoni.' : 'Fjalia nuk u dërgua. Provo përsëri.';
const KERKO = 'Kërko te fjalitë e tua';
const KERKIMI_MAKS = 100;
/** The screen reader hears how many were found once the typing rests. */
const NJOFTIMI_MS = 800;

function tekstiGabimit(e: unknown, rezerva: string): string {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn(rezerva, e);
  return rezerva;
}

const FILTRAT: readonly { f: FiltriThesarit; emri: string }[] = [
  { f: 'te-gjitha', emri: 'Të gjitha' },
  ...VENDET.map((v) => ({ f: v.vendi as FiltriThesarit, emri: v.emri })),
];

export function EkraniThesari(p: { depo: Depo; /** To the copy in Cilësimet (rule 128). */ onKopja: () => void; /** `ideja`: the sentence that leads there (rule 205). */ onHapTe: (liberId: Id, te: VendiNeLiber, ideja?: Id) => void; /** Back from its book: the list stands at this sentence. */ ideja?: Id;
  /** The book in hand: from an empty Thesari it is the way forward (rule 210). */ vazhdo?: LiberNeRaft | null; onVazhdo?: (liberId: Id) => void; onMbrapa: () => void; onBiblioteka: () => void; /** The place whose sentences show now and the search, so a return from a book finds the same ones. */ onVendi?: (vendi: Vendi | null, kerkimi: string) => void; /** What was being looked for before the reader went to a book. */ kerkimi?: string; /** Opened from a place of the body: only the sentences that live there, until another filter is chosen. */ vendi?: Vendi }): JSX.Element {
  const { depo, onHapTe, onMbrapa, onBiblioteka, onVendi } = p;
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [filtri, setFiltri] = useState<FiltriThesarit>(p.vendi ?? 'te-gjitha');
  const [fleta, setFleta] = useState<FletaThesarit | null>(null);
  const [shenimi, setShenimi] = useState('');
  const [draftKthyer, setDraftKthyer] = useState(false); // the note opened with words that were never saved
  const [zene, setZene] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  const [veprimIde, setVeprimIde] = useState<Ide | null>(null);
  const [ideEReja, setIdeEReja] = useState<Ide | null>(null); // the sentence being corrected
  /** Closed here: it stays closed also if the write has not landed (or failed) when the list is read again. */
  const [kopjaMbyllur, setKopjaMbyllur] = useState(false);
  /** Opened at one place: the row of filters starts at the chosen one, which may stand beyond the edge of the screen. */
  const filtratRef = useRef<ScrollViewInstance>(null);
  const teFiltriNjeHere = useRef(false); // once: a chip changes its width when another is chosen, and the row must not jump back to it
  const teFiltri = (e: LayoutChangeEvent) => {
    if (teFiltriNjeHere.current) return;
    teFiltriNjeHere.current = true;
    filtratRef.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - HAPESIRA.xxl), animated: false });
  };
  /** null: the search is closed. */
  const [kerkimi, setKerkimi] = useState<string | null>(p.kerkimi ?? null);
  const pyetja = kerkimi ?? '', kerkimHapur = kerkimi !== null;
  useEffect(() => { onVendi?.(filtri === 'te-gjitha' ? null : filtri, pyetja.trim()); }, [filtri, pyetja, onVendi]);
  // Another search or another place starts at its first sentence, not where the last list was left.
  const listaRef = useRef<FlatListInstance>(null);
  const kerkuar = pyetja.trim();
  useEffect(() => { listaRef.current?.scrollToOffset({ offset: 0, animated: false }); }, [kerkuar, filtri]);
  const { top } = useSafeAreaInsets();
  const siper = useFletaEVendit()?.kreu ?? top; // KeyboardAvoidingView measures from its parent, not from the top of the screen (lesson 48)
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  /** Set synchronously (lesson 18): a second tap before the next render does nothing. */
  const zeneRef = useRef(false);
  const fletaRef = useRef<FletaThesarit | null>(null);
  fletaRef.current = fleta;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    try {
      // Both before the first draw: a line that came later would push the sentences down.
      const [idete, prefs] = await Promise.all([
        depo.listoIdete(),
        Promise.resolve().then(() => depo.merrPreferencat()).catch((e: unknown) => { console.warn('merrPreferencat dështoi', e); return null; }),
      ]);
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gati', idete, prefs });
    } catch (e) {
      console.warn('listoIdete dështoi', e);
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gabim' });
    }
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);

  const mbyllFleten = useCallback(() => {
    if (zeneRef.current) return;
    setFleta(null);
    setGabimiIFletes(null);
  }, []);

  // Android back closes the open sheet first (rule 15), only while a sheet is open.
  const fletaHapur = fleta !== null || veprimIde !== null || ideEReja !== null;
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const r = mbrapaNeThesar(fletaRef.current, zeneRef.current);
      if (r.mbyll) mbyllFleten();
      return r.konsumo;
    });
    return () => ab.remove();
  }, [fletaHapur, mbyllFleten]);

  const ruajShenimin = useCallback(async (id: Id, tekst: string) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.ndryshoShenimin(id, tekst.trim() === '' ? null : tekst);
      hiqDraftin('shenimi', id);
      if (gjalle.current) { setFleta(null); setMesazhi(null); await ngarko(false); }
    } catch (e) {
      if (gjalle.current) setGabimiIFletes(tekstiGabimit(e, GABIM_SHENIMI));
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const hiq = useCallback(async (id: Id) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.fshiIde(id);
      hiqDraftin('shenimi', id); hiqDraftin('veprimi', id); hiqDraftin('ideja', id);
      if (gjalle.current) { setFleta(null); setMesazhi(null); await ngarko(false); }
    } catch (e) {
      if (gjalle.current) { setFleta(null); setMesazhi(tekstiGabimit(e, GABIM_HEQJE)); }
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const idete = gjendja.lloji === 'gati' ? gjendja.idete : null;
  const gjurmet = useMemo(() => (kerkimHapur ? (idete ?? []).map(gjurmaEKerkimit) : []), [idete, kerkimHapur]);
  const gjetura = useMemo(() => (pyetja.trim() === '' ? idete ?? [] : kerkoIdete(idete ?? [], gjurmet, pyetja)), [idete, gjurmet, pyetja]);
  const numrat = useMemo(() => numratEFiltrave(gjetura), [gjetura]);
  const listaESiperfaqes = useMemo(() => filtroIdete(gjetura, filtri), [gjetura, filtri]);
  const poKerkon = pyetja.trim() !== '', saGjetura = listaESiperfaqes.length;
  useEffect(() => {
    if (!poKerkon || idete === null) return undefined;
    const k = setTimeout(() => thuaj(njoftimIKerkimit(saGjetura)), NJOFTIMI_MS);
    return () => clearTimeout(k);
  }, [pyetja, poKerkon, saGjetura, idete]);

  const pjesaPas = gjendja.lloji === 'gati' && gjendja.idete.length > 0;
  // Android back closes the search before it leaves the page; an open sheet goes first. Only once the sentences are here: by then the shell
  // listens too, and the one who listens last is asked first.
  const mbrapaMbyllKerkimin = pjesaPas && kerkimHapur && !fletaHapur;
  useEffect(() => {
    if (!mbrapaMbyllKerkimin || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { setKerkimi(null); return true; });
    return () => ab.remove();
  }, [mbrapaMbyllKerkimin]);

  const kopja = useMemo(() => (gjendja.lloji === 'gati' ? rreshtiIKopjes(gjendja.idete, gjendja.prefs, new Date()) : null), [gjendja]);
  // Not beside a search, and not where only one place of the body shows.
  const meKopje = kopja !== null && !kopjaMbyllur && !kerkimHapur && p.vendi === undefined && filtri === 'te-gjitha';
  const mbyllKopjen = () => {
    setKopjaMbyllur(true);
    depo.ndryshoPreferencat({ kopjaMeVone: new Date().toISOString() }).catch((e: unknown) => console.warn('kopjaMeVone', e));
  };

  const uNdryshua = (e: Ide) => {
    setIdeEReja(null); setMesazhi(null);
    // It leaves the filtered list in front of the reader: said, or it just vanishes.
    if (filtri !== 'te-gjitha' && e.vendi !== filtri) thuaj(`Fjalia kaloi te ${emriIVendit(e.vendi)}.`);
    void ngarko(false);
  };

  const dergo = (i: IdeNeThesar) => {
    mbyllFleten();
    // The phone's own list of apps: the sentence goes nowhere until one of them is chosen there.
    Share.share({ message: tekstiPerDergim(i) }).catch((e: unknown) => {
      if (e instanceof Error && e.name === 'AbortError') return; // a browser says so when the list is closed
      console.warn('Share dështoi', e);
      if (gjalle.current) setMesazhi(GABIM_DERGIMI);
    });
  };

  // The search may still hold the keyboard, and a sheet that opens under it would not know that it is there.
  const hapVeprimet = useCallback((i: IdeNeThesar) => { Keyboard.dismiss(); setMesazhi(null); setGabimiIFletes(null); setFleta({ lloji: 'veprime', ide: i.ide }); }, []);
  const hapShenimin = (ide: Ide) => {
    const d = merrDraftin('shenimi', ide.id);
    setShenimi(d?.teksti ?? ide.shenimi ?? ''); setDraftKthyer(d !== null); setGabimiIFletes(null); setFleta({ lloji: 'shenim', ide });
  };
  const ideEFletes = fleta ? idete?.find((i) => i.ide.id === fleta.ide.id) ?? null : null;

  return (
    <View style={faqja.ekrani}>
      {/* Android: the window keeps its height under the keyboard (lesson 157). Around the whole page: a view that starts lower than its parent
          can be asked for more room than it has (lesson 167). */}
      <KeyboardAvoidingView
        behavior="padding" enabled={Platform.OS === 'android'} keyboardVerticalOffset={siper}
        style={faqja.pjesaKryesore}
        importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={fletaHapur}
      >
        <Koka titulli="Thesari" onMbrapa={onMbrapa} djathtas={pjesaPas && !kerkimHapur ? <ButonIkone ikona="kerko" etiketa={KERKO} onPress={() => setKerkimi('')} /> : undefined} />
        {pjesaPas && kerkimHapur && (
          <View style={s.kerkimi}>
            <View style={s.fushaEKerkimit}>
              <TextInput
                value={pyetja} onChangeText={setKerkimi} maxLength={KERKIMI_MAKS} placeholder="Kërko një fjali" placeholderTextColor={NGJYRA.vijeZbehte} accessibilityLabel={KERKO}
                autoFocus={pyetja === ''} autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={s.tekstiIKerkimit}
              />
              <ButonIkone ikona="mbyll" etiketa="Mbyll kërkimin" onPress={() => setKerkimi(null)} pafund ngjyra={NGJYRA.vijeZbehte} />
            </View>
          </View>
        )}
        {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa="Po hapet Thesari…" sa={5} /></View>}
        {gjendja.lloji === 'gabim' && <Gabimi tekst={GABIM_NGARKIMI} onProvo={() => void ngarko(true)} neQender />}
        {pjesaPas && (
          <ScrollView ref={filtratRef} horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={s.filtratRrjedha} contentContainerStyle={s.filtrat} accessibilityRole="tablist">
            {FILTRAT.map(({ f, emri }) => (
              <View key={f} onLayout={f === p.vendi ? teFiltri : undefined}>
                <Cipa roli="tab" tekst={`${emri} · ${numrat[f]}`} etiketa={`Filtri ${emri}, ${numrat[f]}`} zgjedhur={f === filtri} onPress={() => setFiltri(f)} boja={f === 'te-gjitha' ? undefined : NGJYRA_E_VENDIT[f]} />
              </View>
            ))}
          </ScrollView>
        )}
        {gjendja.lloji === 'gati' && mesazhi !== null && <View style={s.mesazh}><Njoftimi tekst={mesazhi} /></View>}
        {gjendja.lloji === 'gati' && (gjendja.idete.length === 0 ? (
          <Bosh titulli={BOSH_THESARI.titulli} teksti={BOSH_THESARI.teksti} veprimi={{ etiketa: BOSH_THESARI.veprimi, onPress: onBiblioteka }} />
        ) : listaESiperfaqes.length === 0 ? (
          <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={[s.qender, kerkimHapur && s.qenderNenKerkim]}><Text style={s.asgje}>{tekstiIThesaritBosh(filtri, pyetja)}</Text></ScrollView>
        ) : (
          <FlatList
            ref={listaRef}
            data={listaESiperfaqes}
            ListHeaderComponent={meKopje ? (
              <View style={s.kopja}>
                <View style={s.kopjaTekst}>
                  <Text style={faqja.vogel}>{kopja}</Text>
                  <Butoni tekst={BUTONI_I_KOPJES} onPress={p.onKopja} stili={s.kopjaButoni} />
                </View>
                <ButonIkone ikona="mbyll" etiketa={MBYLL_RRESHTIN} onPress={mbyllKopjen} pafund ngjyra={NGJYRA.vijeZbehte} />
              </View>
            ) : undefined}
            keyExtractor={(i) => i.ide.id}
            contentContainerStyle={s.lista}
            initialNumToRender={8}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            windowSize={7}
            ItemSeparatorComponent={Vija}
            renderItem={({ item, index }) => <Fjalia i={item} pare={index === 0 && !poKerkon} onVeprime={hapVeprimet} />}
          />
        ))}
      </KeyboardAvoidingView>
      {fleta !== null && (
        <Fleta onMbyll={mbyllFleten} titulli={fleta.ide.teksti} rreshtaMaks={fleta.lloji === 'veprime' ? 3 : 2} tastiera>
          {fleta.lloji === 'veprime' && (
            <>
              <View>
                {ideEFletes !== null && vendiPerHapje(ideEFletes) !== null && (
                  <Rresht ikona="libri" titulli="Hap te libri" onPress={() => { const te = vendiPerHapje(ideEFletes); if (te) onHapTe(fleta.ide.liberId, te); }} />
                )}
                <Rresht ikona="veprimi" titulli="Ktheje në veprim" onPress={() => { setVeprimIde(fleta.ide); setFleta(null); }} />
                <Rresht ikona="ndrysho" titulli={TITULLI_I_NDRYSHIMIT} onPress={() => { setIdeEReja(fleta.ide); setFleta(null); }} />
                <Rresht ikona="shenimi" titulli={fleta.ide.shenimi ? 'Ndrysho shënimin' : 'Shto shënim'} onPress={() => hapShenimin(fleta.ide)} />
                <Rresht ikona="dergo" titulli="Dërgoje" nentitulli={fleta.ide.shenimi ? 'Pa shënimin tënd' : undefined} etiketa={`Dërgoje fjalinë në një aplikacion tjetër${fleta.ide.shenimi ? ', pa shënimin tënd' : ''}`} onPress={() => dergo(ideEFletes ?? { ide: fleta.ide, titulliLibrit: null, autoriLibrit: null })} />
                <Rresht ikona="hiq" titulli="Hiqe" etiketa="Hiqe fjalinë" rrezik onPress={() => setFleta({ lloji: 'konfirmo', ide: fleta.ide })} />
              </View>
              <Butoni tekst="Anulo" onPress={mbyllFleten} />
            </>
          )}
          {fleta.lloji === 'shenim' && (
            <>
              <TextInput
                value={shenimi}
                onChangeText={(t) => { setShenimi(t); mbajDraftin('shenimi', fleta.ide.id, { teksti: t }, fleta.ide.shenimi); }}
                multiline
                maxLength={GJATESIA_MAKS_SHENIMIT}
                placeholder="Shënimi yt…"
                placeholderTextColor={NGJYRA.vijeZbehte}
                accessibilityLabel="Shënimi për fjalinë"
                editable={!zene}
                autoFocus
                style={[faqja.fusheTeksti, s.fushe]}
              />
              {draftKthyer && gabimiIFletes === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
              {gabimiIFletes !== null && <Njoftimi tekst={gabimiIFletes} />}
              <Cifti>
                <Butoni tekst="Anulo" onPress={() => { hiqDraftin('shenimi', fleta.ide.id); mbyllFleten(); }} caktivizuar={zene} />
                <Butoni tekst={zene ? 'Po ruhet…' : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={() => void ruajShenimin(fleta.ide.id, shenimi)} zene={zene} />
              </Cifti>
            </>
          )}
          {fleta.lloji === 'konfirmo' && (
            <>
              <Pyetja tekst={KONFIRMIMI_I_IDES} />
              <Cifti>
                <Butoni tekst="Anulo" onPress={mbyllFleten} caktivizuar={zene} />
                <Butoni tekst={zene ? 'Po hiqet…' : 'Hiqe'} etiketa="Hiqe" lloji="rrezik" onPress={() => void hiq(fleta.ide.id)} zene={zene} />
              </Cifti>
            </>
          )}
        </Fleta>
      )}
      {veprimIde !== null && (
        <FletaEVeprimit depo={depo} ide={veprimIde} onMbyll={() => setVeprimIde(null)} />
      )}
      {ideEReja !== null && <FletaENdryshimit depo={depo} ide={ideEReja} onMbyll={() => setIdeEReja(null)} onRuajtur={uNdryshua} />}
    </View>
  );
}

function Vija(): JSX.Element { return <View style={s.vija} />; }

/** One caught sentence, set like a line in a book: the words, then the drop of the place it lives in, the book and the day. */
function Fjalia(p: { i: IdeNeThesar; /** The newest sentence is set larger: the page opens with it. */ pare: boolean; onVeprime: (i: IdeNeThesar) => void }): JSX.Element {
  const { i } = p;
  const nentitulli = nentituIIdese(i);
  const paThyer = nentitulli.replace(/\d+ \S+(?: \d{4})?$/, (d) => d.replace(/ /g, '\u00a0')); // the day, its month and its year stay on one line
  const vendi = emriIVendit(i.ide.vendi);
  return (
    <View style={s.fjaliaRresht}>
      <Pressable
        onLongPress={() => p.onVeprime(i)}
        // no onPress, so not announced as a button (a double tap would do nothing): the actions are a screen-reader action and the dots button
        accessibilityActions={[{ name: 'longpress', label: 'Veprime për fjalinë' }]}
        onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'longpress') p.onVeprime(i); }}
        accessibilityLabel={`${i.ide.teksti}. ${vendi}. ${nentitulli}${i.ide.shenimi ? `. Shënimi: ${i.ide.shenimi}` : ''}`}
        accessibilityHint="Mbaje shtypur për veprime"
        style={({ pressed }) => [s.fjaliaPermbajtja, pressed && SHTYPUR]}
      >
        <Text style={[faqja.fjalia, p.pare && i.ide.teksti.length <= FJALI_E_SHKURTER && s.fjaliaEPare]}>{i.ide.teksti}</Text>
        {!!i.ide.shenimi && <Text style={s.shenimi}>{i.ide.shenimi}</Text>}
        <View style={s.burimi}>
          <View style={s.pika}><PikaEBojes ngjyra={NGJYRA_E_VENDIT[i.ide.vendi]} /></View>
          <Text style={[faqja.vogel, s.burimiTekst]}><Text style={s.vendi}>{vendi}</Text>{` · ${paThyer}`}</Text>
        </View>
      </Pressable>
      <ButonIkone ikona="tripika" etiketa="Veprime për fjalinë" onPress={() => p.onVeprime(i)} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.tripika} />
    </View>
  );
}

const s = StyleSheet.create({
  kerkimi: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.s },
  fushaEKerkimit: { minHeight: PREKJA_MIN + 2, flexDirection: 'row', alignItems: 'center', backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingLeft: HAPESIRA.l + 2 },
  tekstiIKerkimit: { flex: 1, minWidth: 0, minHeight: PREKJA_MIN, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, paddingVertical: HAPESIRA.s },
  filtratRrjedha: { flexGrow: 0, flexShrink: 0, width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center' },
  filtrat: { gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.xs, paddingBottom: HAPESIRA.m },
  mesazh: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.s },
  qender: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: HAPESIRA.xl, paddingBottom: HAPESIRA.xxl * 3 },
  /** Under the search the keyboard takes the lower half: the message stands right below the filters. */
  qenderNenKerkim: { justifyContent: 'flex-start', paddingBottom: HAPESIRA.l },
  asgje: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, textAlign: 'center' },
  lista: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.xxl * 2 },
  vija: { height: 1, backgroundColor: NGJYRA.ndarese },
  kopja: { flexDirection: 'row', alignItems: 'flex-start', gap: HAPESIRA.s, paddingLeft: HAPESIRA.l, paddingVertical: HAPESIRA.m, marginBottom: HAPESIRA.xs, borderRadius: RREZE.l, backgroundColor: NGJYRA.nateLart },
  kopjaTekst: { flex: 1, minWidth: 0, gap: HAPESIRA.s, paddingTop: HAPESIRA.s },
  kopjaButoni: { alignSelf: 'flex-start', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  fjaliaRresht: { flexDirection: 'row', alignItems: 'flex-start' },
  fjaliaPermbajtja: { flex: 1, minWidth: 0, gap: HAPESIRA.s + 2, paddingVertical: HAPESIRA.l + 2 },
  fjaliaEPare: { fontSize: 23, lineHeight: 33 },
  shenimi: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serifPjerret, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  burimi: { flexDirection: 'row', alignItems: 'flex-start', gap: HAPESIRA.s },
  /** The drop sits on the first line, also when the line under the sentence wraps. */
  pika: { minHeight: 20, justifyContent: 'center' },
  burimiTekst: { flex: 1, minWidth: 0 },
  vendi: { color: NGJYRA.vije },
  tripika: { marginTop: HAPESIRA.s, marginRight: -HAPESIRA.m },
  fushe: { minHeight: 112, textAlignVertical: 'top' },
});
