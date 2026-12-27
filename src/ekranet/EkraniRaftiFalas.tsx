import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Linking, Platform, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { type Depo } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import type { KthimiNeRaft } from '../kontrata/navigimi';
import type { Shkarkimet } from '../kontrata/shkarkimet';
import { RAFTI_I_KURUAR, emriIGjuhes, type BurimiFalas, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import { ButonIkone, Butoni, Cipa, Gabimi, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { Koka } from './Koka';
import { RreshtiILibrit } from './RreshtiILibrit';
import {
  BURIMET, EMRAT_E_BURIMEVE, MESAZHET_E_RAFTIT, etiketaEButonit, gjendjaEKartes, kerkimiMeRezultate, mesazhiIGabimit, meLiberin, meShkarkim,
  ndertoHartenERaftit, njoftimIKerkimit, njoftimIShkarkimit, pyetjaEPastruar, rreshtiAutorGjuhe, seksionetEShfaqura, eVjeter,
  type GjendjaEKartes, type HartaERaftit, type KerkimiIRaftit, type ShkarkimiIKartes,
} from './logjikaERaftit';

const SEKSIONET = seksionetEShfaqura(RAFTI_I_KURUAR).map((x) => ({ title: x.titulli, data: x.librat }));

export function EkraniRaftiFalas(p: { depo: Depo; rafti: RaftiFalas; /** Downloads outlive the screen (rule 204). */ shkarkimet?: Shkarkimet; onLexo: (liberId: Id) => void; onMbrapa: () => void;
  /** What stood here before a book was opened, and the word to the shell when it changes (rule 205). */ kthimi?: KthimiNeRaft | null; onKthimi?: (k: KthimiNeRaft) => void }): JSX.Element {
  const { depo, rafti, onLexo, onMbrapa } = p;
  const [tekst, setTekst] = useState('');
  const [burimi, setBurimi] = useState<BurimiFalas>('gutenberg');
  const [kerkimi, setKerkimi] = useState<KerkimiIRaftit>({ lloji: 'kuruar' });
  const [harta, setHarta] = useState<HartaERaftit>(new Map());
  const [shkarkimet, setShkarkimet] = useState<Record<string, ShkarkimiIKartes | undefined>>({});
  const gjalle = useRef(true);
  const numriIKerkimit = useRef(0);
  const kerkimiAbort = useRef<AbortController | null>(null);
  const shkarkimetAbort = useRef(new Map<string, AbortController>());

  useEffect(() => {
    gjalle.current = true;
    const abortet = shkarkimetAbort.current;
    return () => {
      gjalle.current = false;
      kerkimiAbort.current?.abort();
      for (const c of abortet.values()) c.abort();
      abortet.clear();
    };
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
    if (pyetja === '') { setKerkimi({ lloji: 'kuruar' }); return; }
    Keyboard.dismiss(); // the results must not sit behind the keyboard (lesson 43)
    const ac = new AbortController();
    kerkimiAbort.current = ac;
    setKerkimi({ lloji: 'ngarkim' });
    try {
      const libra = await rafti.kerko(b, pyetja, ac.signal);
      if (gjalle.current && !ac.signal.aborted && !eVjeter(nr, numriIKerkimit.current)) {
        const k = kerkimiMeRezultate(libra);
        setKerkimi(k);
        thuaj(njoftimIKerkimit(k));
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
    if (pyetjaEPastruar(t) === '') void nisKerkimin('', burimi);
  };
  const zgjidhBurimin = (b: BurimiFalas) => {
    if (b === burimi) return;
    setBurimi(b);
    if (pyetjaEPastruar(tekst) !== '') void nisKerkimin(tekst, b);
  };

  const shkarko = useCallback(async (l: LiberFalas) => {
    if (shkarkimetAbort.current.has(l.celesi)) return;
    const ac = new AbortController();
    shkarkimetAbort.current.set(l.celesi, ac);
    setShkarkimet((r) => meShkarkim(r, l.celesi, { lloji: 'shkarkim' }));
    try {
      const liber = await rafti.shkarko(l, ac.signal);
      if (!gjalle.current) return;
      setHarta((h) => meLiberin(h, l.celesi, liber.id));
      setShkarkimet((r) => meShkarkim(r, l.celesi, null));
      thuaj(njoftimIShkarkimit(l.titulli, null));
    } catch (e) {
      if (!gjalle.current || ac.signal.aborted) return;
      console.warn('shkarkimi dështoi', e);
      const mesazhi = mesazhiIGabimit(e, MESAZHET_E_RAFTIT.gabimShkarkimi);
      setShkarkimet((r) => meShkarkim(r, l.celesi, { lloji: 'gabim', mesazhi }));
      thuaj(njoftimIShkarkimit(l.titulli, mesazhi));
    } finally {
      if (shkarkimetAbort.current.get(l.celesi) === ac) shkarkimetAbort.current.delete(l.celesi);
    }
  }, [rafti]);

  const hapFaqen = useCallback((l: LiberFalas) => {
    Linking.openURL(l.faqja).catch(() => undefined);
  }, []);

  const renderKarte = useCallback(({ item }: { item: LiberFalas }) => (
    <Libri l={item} g={gjendjaEKartes(item, harta, shkarkimet)} onShkarko={shkarko} onLexo={onLexo} onHapFaqen={hapFaqen} />
  ), [harta, shkarkimet, shkarko, onLexo, hapFaqen]);

  const kaPyetje = pyetjaEPastruar(tekst) !== '';
  const kembim = useMemo(() => ({ harta, shkarkimet }), [harta, shkarkimet]);
  const kapaku = <Text style={[faqja.vogel, s.atribuimi]}>{MESAZHET_E_RAFTIT.atribuimi}</Text>;
  // The keyboard goes away on scroll, and on iPhone the list leaves room for it, so the last cards can always be reached (lesson 43).
  const lista = {
    keyboardShouldPersistTaps: 'handled' as const, keyboardDismissMode: 'on-drag' as const, automaticallyAdjustKeyboardInsets: Platform.OS === 'ios',
    contentContainerStyle: s.lista, ListFooterComponent: kapaku, ItemSeparatorComponent: Vija, extraData: kembim,
  };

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

      {!kaPyetje || kerkimi.lloji === 'kuruar' ? (
        <SectionList
          sections={SEKSIONET}
          keyExtractor={(l) => l.celesi}
          renderItem={renderKarte}
          renderSectionHeader={({ section }) => <Text accessibilityRole="header" style={s.seksioni}>{section.title}</Text>}
          stickySectionHeadersEnabled={false}
          {...lista}
        />
      ) : kerkimi.lloji === 'rezultate' ? (
        <FlatList data={kerkimi.libra} keyExtractor={(l) => l.celesi} renderItem={renderKarte} {...lista} />
      ) : (
        <FlatList
          data={[]}
          renderItem={() => null}
          {...lista}
          ListHeaderComponent={
            <View style={s.pergjigja}>
              {/* a search the reader started and the web answers: it can take 15 s, so it says what it is doing (rule 63) */}
              {kerkimi.lloji === 'ngarkim' && (
                <View style={s.duke} accessible accessibilityLabel={MESAZHET_E_RAFTIT.poKerkohet} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
                  <ActivityIndicator color={NGJYRA.vije} />
                  <Text style={s.asgje}>{MESAZHET_E_RAFTIT.poKerkohet}</Text>
                </View>
              )}
              {kerkimi.lloji === 'bosh' && <Text style={s.asgje}>{MESAZHET_E_RAFTIT.asgjeNukUGjet}</Text>}
              {kerkimi.lloji === 'gabim' && <Gabimi tekst={kerkimi.mesazhi} onProvo={() => void nisKerkimin(tekst, burimi)} />}
            </View>
          }
        />
      )}
    </View>
  );
}

function Vija(): JSX.Element { return <View style={s.vija} />; }

function Libri(p: { l: LiberFalas; g: GjendjaEKartes; onShkarko: (l: LiberFalas) => void; onLexo: (id: Id) => void; onHapFaqen: (l: LiberFalas) => void }): JSX.Element {
  const { l, g } = p;
  const meta = [rreshtiAutorGjuhe(l.autori, emriIGjuhes(l.gjuha)), EMRAT_E_BURIMEVE[l.burimi]].filter(Boolean).join(' · ');
  const etiketa = etiketaEButonit(g, l.titulli);
  return (
    <RreshtiILibrit
      titulli={l.titulli}
      rreshta={[meta, l.pershkrimi]}
      veprimi={g.lloji === 'neRaft' ? { tekst: 'Lexo', etiketa, onPress: () => p.onLexo(g.liberId) } : g.lloji === 'gati' ? { tekst: 'Shkarko', etiketa, onPress: () => p.onShkarko(l) } : null}
      poShkarkohet={g.lloji === 'shkarkim' ? { tekst: MESAZHET_E_RAFTIT.poShkarkohet, etiketa } : null}
      gabimi={g.lloji === 'gabim' ? g.mesazhi : null}
      poshte={g.lloji === 'gabim' ? (
        <View style={s.veprimet}>
          <Butoni tekst="Provo përsëri" etiketa={etiketa} onPress={() => p.onShkarko(l)} />
          <Butoni lloji="qete" tekst="Hape faqen" etiketa={`Hape faqen e «${l.titulli}»`} onPress={() => p.onHapFaqen(l)} />
        </View>
      ) : null}
    />
  );
}

const s = StyleSheet.create({
  kerkimi: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', gap: HAPESIRA.m, paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.xs, paddingBottom: HAPESIRA.m },
  fusha: { minHeight: PREKJA_MIN + 2, flexDirection: 'row', alignItems: 'center', backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingLeft: HAPESIRA.l + 2 },
  fushaTeksti: { flex: 1, minWidth: 0, minHeight: PREKJA_MIN, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, paddingVertical: HAPESIRA.s },
  lista: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.xxl * 2 },
  seksioni: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.l, lineHeight: 27, paddingTop: HAPESIRA.xl, paddingBottom: HAPESIRA.xs },
  vija: { height: 1, backgroundColor: NGJYRA.ndarese },
  veprimet: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  duke: { alignItems: 'center', gap: HAPESIRA.m },
  pergjigja: { paddingTop: HAPESIRA.xl },
  asgje: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, textAlign: 'center' },
  atribuimi: { paddingTop: HAPESIRA.xl },
});
