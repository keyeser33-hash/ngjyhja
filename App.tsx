import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Depo, LiberNeRaft, NumratEIdeve } from './src/kontrata/depo';
import type { Id } from './src/kontrata/modeli';
import type { Ana, VendiNeLiber, Vendndodhja } from './src/kontrata/navigimi';
import type { KodiFushes } from './src/kontrata/plani';
import { eshtePaSkedar } from './src/kontrata/kopja';
import { bojaNgaIdete } from './src/kontrata/ndihmese';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA } from './src/kontrata/tema';
import { EkraniBota } from './src/bota';
import { EkraniBiblioteka, EkraniCilesimet, EkraniFusha, EkraniHapatEPare, EkraniHistoria, EkraniPlani, EkraniRaftiFalas, EkraniRruga, EkraniSot, EkraniThesari } from './src/ekranet';
import { EkraniLexuesi } from './src/lexuesi';
import { hapDepon } from './src/te-dhenat';
import { krijoRaftinFalas } from './src/rafti';
import { krijoKujtesen, sinkronizoKujtesen } from './src/kujtesa';

// The shell: the figure is the centre, four places around it. It owns the current place, the safe areas,
// the Android back button and the on-device store.
type GjendjaDepos = { faza: 'ngarkim' } | { faza: 'gati'; depo: Depo } | { faza: 'gabim'; mesazhi: string };

const BOTA: Vendndodhja = { ku: 'bota' };
const BIBLIOTEKA: Vendndodhja = { ku: 'biblioteka' };

/** One step back towards the figure (phases 5 and 6 add places inside Biblioteka and Sot; settings go straight back). Reading is
 *  handled by the caller. */
function njeHapMbrapa(v: Vendndodhja): Vendndodhja {
  switch (v.ku) {
    case 'rafti': case 'plani': return BIBLIOTEKA;
    case 'fusha': return { ku: 'plani' };
    case 'historia': return { ku: 'sot' };
    default: return BOTA;
  }
}

export default function App() {
  const [gjendja, vendosGjendjen] = useState<GjendjaDepos>({ faza: 'ngarkim' });
  const [vendi, vendosVendin] = useState<Vendndodhja>(BOTA);
  const [vazhdo, vendosVazhdo] = useState<LiberNeRaft | null>(null);
  const [kaLibra, vendosKaLibra] = useState(false);
  // Ideas per place: the figure's ink. Refreshed with the shelf, so a sentence caught while reading shows on the figure on return.
  // Ideas due for review today: the dot on the figure's "Sot" button.
  const [sotPret, vendosSotPret] = useState(0);
  // Done actions (Rruga): each adds ink to Duart, like an idea caught there. null until the store answers.
  const [kryera, vendosKryera] = useState<number | null>(null);
  const [numrat, vendosNumrat] = useState<NumratEIdeve | null>(null); // null until the store answers: the figure keeps its own ink meanwhile
  // Where "Mbaro" and the back button return to after reading.
  const ngaErdha = useRef<Vendndodhja>(BOTA);
  // Phase 7: the first steps, drawn over the figure. Decided once the store answers (shown only on an empty shelf, never seen before).
  const [hapatShfaqur, vendosHapatShfaqur] = useState(false);
  // The daily reminder: one per app run; it only plans local notifications and never asks for permission by itself (rule 41).
  const kujtesa = useMemo(() => krijoKujtesen(), []);
  const ishteNeLexim = useRef(false);

  const hap = useCallback(() => {
    vendosGjendjen({ faza: 'ngarkim' });
    hapDepon().then(
      (depo) => vendosGjendjen({ faza: 'gati', depo }),
      (e: unknown) => {
        console.warn('depo', e);
        const m = e && typeof e === 'object' && 'mesazhi' in e && typeof e.mesazhi === 'string' ? e.mesazhi : 'Rafti nuk u hap. Provo përsëri.';
        vendosGjendjen({ faza: 'gabim', mesazhi: m });
      },
    );
  }, []);
  useEffect(hap, [hap]);

  const depo = gjendja.faza === 'gati' ? gjendja.depo : null;
  // One free shelf per store: it only talks to the network when the user searches or downloads (contract rule 31).
  const rafti = useMemo(() => (depo ? krijoRaftinFalas(depo) : null), [depo]);

  // Plans the reminders again: on opening, on coming back to the front, after reading and after a change in the settings. Today's
  // reminder goes away once the day's goal is reached (rule 44). sinkronizoKujtesen never throws.
  const riplanifiko = useCallback(() => {
    if (depo) void sinkronizoKujtesen(depo, kujtesa, new Date());
  }, [depo, kujtesa]);
  useEffect(() => {
    if (!depo) return;
    riplanifiko();
    // Going to the back counts too: someone who reads, then locks the phone, must not get today's reminder. The reader saves its
    // session in its own listener, registered after this one, so the plan waits one turn for that write to be on its way.
    const a = AppState.addEventListener('change', (st) => {
      if (st === 'active') riplanifiko();
      else setTimeout(riplanifiko, 0);
    });
    return () => a.remove();
  }, [depo, riplanifiko]);
  // Someone who opens a place from the figure while the first steps show has found the way alone: the steps count as seen.
  useEffect(() => {
    if (vendi.ku === 'bota' || !hapatShfaqur || !depo) return;
    vendosHapatShfaqur(false);
    depo.ndryshoPreferencat({ hapatEPare: new Date().toISOString() }).catch((e: unknown) => console.warn('hapatEPare', e));
  }, [vendi, hapatShfaqur, depo]);
  useEffect(() => {
    if (vendi.ku === 'lexim') { ishteNeLexim.current = true; return; }
    if (ishteNeLexim.current) { ishteNeLexim.current = false; riplanifiko(); }
  }, [vendi, riplanifiko]);

  // First steps: shown on an empty shelf when they were never seen. Someone who already has books (an older build) is not shown them:
  // they are marked as seen without a sound. Settings can open them again.
  useEffect(() => {
    if (!depo) return;
    let gjalle = true;
    Promise.all([depo.merrPreferencat(), depo.listoLibrat()]).then(
      ([p, l]) => {
        if (!gjalle || p.hapatEPare) return;
        if (l.length === 0) vendosHapatShfaqur(true);
        else depo.ndryshoPreferencat({ hapatEPare: new Date().toISOString() }).catch((e: unknown) => console.warn('hapatEPare', e));
      },
      (e: unknown) => console.warn('hapat e para', e), // without an answer the figure simply shows, as before
    );
    return () => { gjalle = false; };
  }, [depo]);

  // "Vazhdo aty ku e le" and "is the shelf empty" are refreshed every time the user leaves a book or changes place, not only on
  // arriving at the figure: after "Mbaro" the reader goes back to the Library, and the figure (kept mounted behind it) must already
  // hold the book just read when the user returns, instead of showing the previous one until the list comes back.
  useEffect(() => {
    if (!depo || vendi.ku === 'lexim') return;
    let gjalle = true;
    depo.listoLibrat().then(
      (l) => {
        if (!gjalle) return;
        vendosKaLibra(l.length > 0);
        // A book restored without its file cannot be read: "Vazhdo" offers the newest one that can.
        const iLexueshem = l.find((x) => !eshtePaSkedar(x.liber));
        vendosVazhdo(iLexueshem && iLexueshem.pozicioni ? iLexueshem : null);
      },
      (e: unknown) => { console.warn('listoLibrat', e); if (gjalle) { vendosVazhdo(null); vendosKaLibra(false); } },
    );
    depo.numeroIdete().then(
      (n) => { if (gjalle) vendosNumrat(n); },
      (e: unknown) => console.warn('numeroIdete', e), // the figure keeps its last ink
    );
    depo.numeroPlanetEKryera().then(
      (n) => { if (gjalle) vendosKryera(n); },
      (e: unknown) => { console.warn('numeroPlanetEKryera', e); if (gjalle) vendosKryera((k) => k ?? 0); }, // a failed count must not hold the ink back
    );
    depo.rikujtimet(new Date().toISOString()).then(
      (r) => { if (gjalle) vendosSotPret(r.sot.length); },
      (e: unknown) => console.warn('rikujtimet', e),
    );
    return () => { gjalle = false; };
  }, [depo, vendi]);

  const mbrapa = useCallback(() => {
    vendosVendin((v) => (v.ku === 'lexim' ? ngaErdha.current : njeHapMbrapa(v)));
  }, []);
  const shko = useCallback((a: Ana) => vendosVendin({ ku: a }), []);
  const hapLibrin = useCallback((liberId: Id, te?: VendiNeLiber) => {
    vendosVendin((v) => { if (v.ku !== 'lexim') ngaErdha.current = v; return te ? { ku: 'lexim', liberId, te } : { ku: 'lexim', liberId }; });
  }, []);
  const vazhdoLibrin = useCallback((liberId: Id) => hapLibrin(liberId), [hapLibrin]);
  const hapRaftinFalas = useCallback(() => vendosVendin({ ku: 'rafti' }), []);
  const hapPlanin = useCallback(() => vendosVendin({ ku: 'plani' }), []);
  const hapFushen = useCallback((fusha: KodiFushes) => vendosVendin({ ku: 'fusha', fusha }), []);
  const hapHistorine = useCallback(() => vendosVendin({ ku: 'historia' }), []);
  const hapCilesimet = useCallback(() => vendosVendin({ ku: 'cilesimet' }), []);
  const mbyllHapat = useCallback(() => vendosHapatShfaqur(false), []);
  const hapatTeRaftiFalas = useCallback(() => { vendosHapatShfaqur(false); vendosVendin({ ku: 'rafti' }); }, []);
  const hapatTeBiblioteka = useCallback(() => { vendosHapatShfaqur(false); vendosVendin(BIBLIOTEKA); }, []);
  const rihapHapat = useCallback(() => { vendosVendin(BOTA); vendosHapatShfaqur(true); }, []);
  const boja = useMemo(() => (numrat && kryera !== null ? bojaNgaIdete({ ...numrat, duart: numrat.duart + kryera }) : null), [numrat, kryera]); // only once both counts are known (lesson 37)

  // Android back: one step towards the figure; at the figure the system closes the app as usual.
  useEffect(() => {
    if (Platform.OS === 'web') return; // the web check build has no hardware back button
    const s = BackHandler.addEventListener('hardwareBackPress', () => {
      if (vendi.ku === 'bota') return false;
      mbrapa();
      return true;
    });
    return () => s.remove();
  }, [vendi, mbrapa]);

  // The figure stays mounted (hidden) while the user visits a place, so the scene does not reload on every return.
  // During reading it is unmounted: a reading session is long and the scene would only use memory and battery.
  let ekrani = null;
  if (vendi.ku === 'bota') ekrani = null;
  else if (!depo) ekrani = <PritjaERaftit gjendja={gjendja} onProvo={hap} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'rruga') ekrani = <EkraniRruga depo={depo} onHapTe={hapLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'sot') ekrani = <EkraniSot depo={depo} vazhdo={vazhdo} onVazhdo={vazhdoLibrin} onHapTe={hapLibrin} onHistoria={hapHistorine} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'thesari') ekrani = <EkraniThesari depo={depo} onHapTe={hapLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'biblioteka' && rafti) ekrani = <EkraniBiblioteka depo={depo} rafti={rafti} onHap={vazhdoLibrin} onRaftiFalas={hapRaftinFalas} onPlani={hapPlanin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'rafti' && rafti) ekrani = <EkraniRaftiFalas depo={depo} rafti={rafti} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'plani' && rafti) ekrani = <EkraniPlani depo={depo} rafti={rafti} onFusha={hapFushen} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'fusha' && rafti) ekrani = <EkraniFusha key={vendi.fusha} depo={depo} rafti={rafti} fusha={vendi.fusha} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'historia') ekrani = <EkraniHistoria depo={depo} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'cilesimet') ekrani = <EkraniCilesimet depo={depo} kujtesa={kujtesa} onKujtesa={riplanifiko} onHapatEPare={rihapHapat} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'lexim') ekrani = <EkraniLexuesi key={`${vendi.liberId}|${vendi.te?.faqja ?? ''}|${vendi.te?.cfi ?? ''}`} depo={depo} liberId={vendi.liberId} te={vendi.te} onMbyll={mbrapa} />;
  const neBote = vendi.ku === 'bota';
  const meHapat = neBote && hapatShfaqur && depo !== null;
  const figuraEArritshme = neBote && !meHapat; // while the first steps show, only their panel speaks to the screen reader

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.rrenja}>
        <StatusBar style="light" />
        {vendi.ku !== 'lexim' && (
          <View style={neBote ? s.plot : s.fshehur} importantForAccessibility={figuraEArritshme ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!figuraEArritshme}>
            <EkraniBota vazhdo={vazhdo} kaLibra={kaLibra} boja={boja} sotPret={sotPret} aktiv={neBote} onShko={shko} onVazhdo={vazhdoLibrin} onCilesimet={hapCilesimet} />
          </View>
        )}
        {meHapat && depo && (
          <View style={StyleSheet.absoluteFill}>
            <EkraniHapatEPare depo={depo} kujtesa={kujtesa} onLibraFalas={hapatTeRaftiFalas} onBiblioteka={hapatTeBiblioteka} onMbaro={mbyllHapat} onKujtesa={riplanifiko} />
          </View>
        )}
        {ekrani && <View style={s.plot}>{ekrani}</View>}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** Shown instead of a place that needs the store while the store is opening or has failed. The figure never waits for it. */
function PritjaERaftit({ gjendja, onProvo, onMbrapa }: { gjendja: GjendjaDepos; onProvo: () => void; onMbrapa: () => void }) {
  return (
    <View style={s.pritja}>
      {gjendja.faza === 'gabim' ? (
        <>
          <Text style={s.tekst} accessibilityRole="alert">{gjendja.mesazhi}</Text>
          <Pressable style={s.buton} onPress={onProvo} accessibilityRole="button"><Text style={s.butonTekst}>Provo përsëri</Text></Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator color={NGJYRA.vije} />
          <Text style={s.tekst}>Po hapet rafti…</Text>
        </>
      )}
      <Pressable style={s.butonIDyte} onPress={onMbrapa} accessibilityRole="button"><Text style={s.tekst}>Kthehu</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  rrenja: { flex: 1, backgroundColor: NGJYRA.nate },
  plot: { flex: 1 },
  fshehur: { display: 'none' },
  pritja: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  tekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, textAlign: 'center' },
  buton: { minHeight: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.m, backgroundColor: NGJYRA.vije, alignItems: 'center', justifyContent: 'center' },
  butonTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  butonIDyte: { minHeight: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, alignItems: 'center', justifyContent: 'center' },
});
