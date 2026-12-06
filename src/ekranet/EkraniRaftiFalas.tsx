import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, FlatList, Keyboard, Linking, Platform, Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { type Depo } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import { RAFTI_I_KURUAR, emriIGjuhes, type BurimiFalas, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { Koka } from './Koka';
import {
  BURIMET, EMRAT_E_BURIMEVE, MESAZHET_E_RAFTIT, etiketaEButonit, gjendjaEKartes, kerkimiMeRezultate, mesazhiIGabimit, meLiberin, meShkarkim,
  ndertoHartenERaftit, njoftimIKerkimit, njoftimIShkarkimit, pyetjaEPastruar, rreshtiAutorGjuhe, seksionetEShfaqura, eVjeter,
  type GjendjaEKartes, type HartaERaftit, type KerkimiIRaftit, type ShkarkimiIKartes,
} from './logjikaERaftit';

/** iPhone has no live regions: results and failures are announced (Android reads the live regions as well). */
function njofto(tekst: string | null): void {
  if (tekst) AccessibilityInfo.announceForAccessibility(tekst);
}

const SEKSIONET = seksionetEShfaqura(RAFTI_I_KURUAR).map((x) => ({ title: x.titulli, data: x.librat }));

export function EkraniRaftiFalas(p: { depo: Depo; rafti: RaftiFalas; onLexo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element {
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
        njofto(njoftimIKerkimit(k));
      }
    } catch (e) {
      if (!gjalle.current || ac.signal.aborted || eVjeter(nr, numriIKerkimit.current)) return;
      console.warn('kërkimi dështoi', e);
      const k: KerkimiIRaftit = { lloji: 'gabim', mesazhi: mesazhiIGabimit(e) };
      setKerkimi(k);
      njofto(njoftimIKerkimit(k));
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
      njofto(njoftimIShkarkimit(l.titulli, null));
    } catch (e) {
      if (!gjalle.current || ac.signal.aborted) return;
      console.warn('shkarkimi dështoi', e);
      const mesazhi = mesazhiIGabimit(e, MESAZHET_E_RAFTIT.gabimShkarkimi);
      setShkarkimet((r) => meShkarkim(r, l.celesi, { lloji: 'gabim', mesazhi }));
      njofto(njoftimIShkarkimit(l.titulli, mesazhi));
    } finally {
      if (shkarkimetAbort.current.get(l.celesi) === ac) shkarkimetAbort.current.delete(l.celesi);
    }
  }, [rafti]);

  const hapFaqen = useCallback((l: LiberFalas) => {
    Linking.openURL(l.faqja).catch(() => undefined);
  }, []);

  const renderKarte = useCallback(({ item }: { item: LiberFalas }) => (
    <Karta l={item} g={gjendjaEKartes(item, harta, shkarkimet)} onShkarko={shkarko} onLexo={onLexo} onHapFaqen={hapFaqen} />
  ), [harta, shkarkimet, shkarko, onLexo, hapFaqen]);

  const kaPyetje = pyetjaEPastruar(tekst) !== '';
  const poKerkohet = kerkimi.lloji === 'ngarkim';
  const kembim = useMemo(() => ({ harta, shkarkimet }), [harta, shkarkimet]);
  const kapaku = <Text style={s.atribuimi}>{MESAZHET_E_RAFTIT.atribuimi}</Text>;
  // The keyboard goes away on scroll, and on iPhone the list leaves room for it, so the last cards can always be reached (lesson 43).
  const lista = {
    keyboardShouldPersistTaps: 'handled' as const, keyboardDismissMode: 'on-drag' as const, automaticallyAdjustKeyboardInsets: Platform.OS === 'ios',
    contentContainerStyle: s.lista, ListFooterComponent: kapaku, extraData: kembim,
  };

  return (
    <View style={s.ekrani}>
      <Koka titulli="Libra falas" mbrapaTe="Biblioteka" onMbrapa={onMbrapa} />
      <View style={s.kerkimi}>
        <View style={s.rreshtiKerkimit}>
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
            style={s.fusha}
          />
          <Pressable
            onPress={() => void nisKerkimin(tekst, burimi)}
            disabled={!kaPyetje}
            accessibilityRole="button"
            accessibilityLabel="Kërko"
            accessibilityState={{ disabled: !kaPyetje }}
            style={({ pressed }) => [s.buton, !kaPyetje && s.ceket, pressed && SHTYPUR]}
          >
            <Text style={s.butonTekst}>Kërko</Text>
          </Pressable>
        </View>
        <View style={s.cipat}>
          {BURIMET.map((b) => {
            const zgjedhur = b === burimi;
            return (
              <Pressable
                key={b}
                onPress={() => zgjidhBurimin(b)}
                accessibilityRole="button"
                accessibilityLabel={EMRAT_E_BURIMEVE[b]}
                accessibilityState={{ selected: zgjedhur }}
                style={({ pressed }) => [s.cipa, zgjedhur && s.cipaZgjedhur, pressed && SHTYPUR]}
              >
                <Text style={[s.cipaTekst, zgjedhur && s.cipaTekstZgjedhur]}>{EMRAT_E_BURIMEVE[b]}</Text>
              </Pressable>
            );
          })}
        </View>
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
            <View style={s.qender} accessibilityLiveRegion="polite">
              {poKerkohet && (<><ActivityIndicator color={NGJYRA.vije} size="large" /><Text style={s.teksti}>{MESAZHET_E_RAFTIT.poKerkohet}</Text></>)}
              {kerkimi.lloji === 'bosh' && <Text style={s.teksti}>{MESAZHET_E_RAFTIT.asgjeNukUGjet}</Text>}
              {kerkimi.lloji === 'gabim' && (
                <>
                  <Text style={s.teksti} accessibilityRole="alert">{kerkimi.mesazhi}</Text>
                  <Pressable onPress={() => void nisKerkimin(tekst, burimi)} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
                    <Text style={s.butonTekst}>Provo përsëri</Text>
                  </Pressable>
                </>
              )}
            </View>
          }
        />
      )}
    </View>
  );
}

function Karta(p: { l: LiberFalas; g: GjendjaEKartes; onShkarko: (l: LiberFalas) => void; onLexo: (id: Id) => void; onHapFaqen: (l: LiberFalas) => void }): JSX.Element {
  const { l, g } = p;
  const rreshti = rreshtiAutorGjuhe(l.autori, emriIGjuhes(l.gjuha));
  const shkarkim = g.lloji === 'shkarkim';
  return (
    <View style={s.karta}>
      <Text style={s.titulli}>{l.titulli}</Text>
      {rreshti !== null && <Text style={s.autori}>{rreshti}</Text>}
      {l.pershkrimi ? <Text style={s.pershkrimi}>{l.pershkrimi}</Text> : null}
      <Text style={s.burimi}>{EMRAT_E_BURIMEVE[l.burimi]}</Text>
      {g.lloji === 'gabim' && <Text style={s.gabimi} accessibilityRole="alert" accessibilityLiveRegion="polite">{g.mesazhi}</Text>}
      <View style={s.veprimet}>
        <Pressable
          onPress={() => (g.lloji === 'neRaft' ? p.onLexo(g.liberId) : p.onShkarko(l))}
          disabled={shkarkim}
          accessibilityRole="button"
          accessibilityLabel={etiketaEButonit(g, l.titulli)}
          accessibilityState={{ disabled: shkarkim, busy: shkarkim }}
          style={({ pressed }) => [s.buton, g.lloji === 'neRaft' && s.butonLexo, pressed && SHTYPUR]}
        >
          {shkarkim ? (
            <View style={s.brenda} accessibilityLiveRegion="polite">
              <ActivityIndicator color={NGJYRA.vije} />
              <Text style={s.butonTekst}>{MESAZHET_E_RAFTIT.poShkarkohet}</Text>
            </View>
          ) : (
            <Text style={s.butonTekst}>{g.lloji === 'neRaft' ? 'Lexo' : g.lloji === 'gabim' ? 'Provo përsëri' : 'Shkarko'}</Text>
          )}
        </Pressable>
        {g.lloji === 'gabim' && (
          <Pressable onPress={() => p.onHapFaqen(l)} accessibilityRole="button" accessibilityLabel={`Hape faqen e «${l.titulli}»`} style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
            <Text style={s.butonTekst}>Hape faqen</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  kerkimi: { paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.s, gap: HAPESIRA.s },
  rreshtiKerkimit: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s, alignItems: 'center' },
  fusha: { flexGrow: 1, flexBasis: 200, minWidth: 160, minHeight: PREKJA_MIN, color: NGJYRA.vije, backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingHorizontal: HAPESIRA.l, fontSize: SHKRONJA.madhesi.m },
  cipat: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  cipa: { minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  cipaZgjedhur: { backgroundColor: NGJYRA.nateLart, borderColor: NGJYRA.koka },
  cipaTekst: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  cipaTekstZgjedhur: { color: NGJYRA.vije },
  lista: { paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.xxl * 2, flexGrow: 1 },
  seksioni: { color: NGJYRA.vijeZbehte, ...SHKRONJA.etikete, paddingTop: HAPESIRA.xl, paddingBottom: HAPESIRA.s },
  karta: { backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.m, padding: HAPESIRA.l, marginBottom: HAPESIRA.m, gap: HAPESIRA.xs },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  autori: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  pershkrimi: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, lineHeight: 20, marginTop: HAPESIRA.xs },
  burimi: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs, marginTop: HAPESIRA.xs },
  gabimi: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s, marginTop: HAPESIRA.s },
  veprimet: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s, marginTop: HAPESIRA.m },
  brenda: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nate, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonLexo: { borderColor: NGJYRA.duart },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  ceket: { opacity: 0.5 },
  qender: { alignItems: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, textAlign: 'center' },
  atribuimi: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs, textAlign: 'center', paddingTop: HAPESIRA.xl },
});
