import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, AppState, BackHandler, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { shenoButonat } from './src/kontrata/matjet';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Depo, LiberNeRaft, NumratEIdeve } from './src/kontrata/depo';
import type { Id } from './src/kontrata/modeli';
import type { Ana, VendiNeLiber, Vendndodhja } from './src/kontrata/navigimi';
import type { KodiFushes } from './src/kontrata/plani';
import type { Preferencat } from './src/kontrata/aplikacioni';
import { figuraNgaLeximi, libriIRadhes, ngjarjetEFigures } from './src/kontrata/figura';
import type { Castja, FiguraTani, GjendjaBaze } from './src/kontrata/figura';
import { eshtePaSkedar } from './src/kontrata/kopja';
import { bojaNgaIdete } from './src/kontrata/ndihmese';
import { HAPESIRA, KALIMI, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from './src/kontrata/tema';
import { useHyrja, useLevizjaEReduktuar, type Drejtimi } from './src/kontrata/levizja';
import { SHKRONJAT } from './src/kontrata/shkronjat';
import { EkraniBota } from './src/bota';
import { EkraniBiblioteka, EkraniCilesimet, EkraniFusha, EkraniHapatEPare, EkraniHistoria, EkraniPlani, EkraniRaftiFalas, EkraniRruga, EkraniSot, EkraniThesari } from './src/ekranet';
import { EkraniLexuesi } from './src/lexuesi';
import { hapDepon } from './src/te-dhenat';
import { krijoRaftinFalas } from './src/rafti';
import { krijoKujtesen, sinkronizoKujtesen } from './src/kujtesa';

// The splash stays until Literata has loaded (or failed), so the first screen never shows in the wrong font or as a blank page.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

// The shell: the figure is the centre, four places around it. It owns the current place, the safe areas,
// the Android back button and the on-device store.
type GjendjaDepos = { faza: 'ngarkim' } | { faza: 'gati'; depo: Depo } | { faza: 'gabim'; mesazhi: string };

const BOTA: Vendndodhja = { ku: 'bota' };
const BIBLIOTEKA: Vendndodhja = { ku: 'biblioteka' };

/** Phase 9: where a place arrives from. The four places come from their side of the figure (Sot ahead, Thesari left, Rruga behind,
 *  Biblioteka right); a place inside another comes from the right, and from the left when going back to it; a book rises. */
function drejtimiIVendit(v: Vendndodhja, para: Vendndodhja): Drejtimi {
  switch (v.ku) {
    case 'sot': return para.ku === 'historia' ? 'majtas' : 'lart';
    case 'thesari': return 'majtas';
    case 'rruga': return 'poshte';
    case 'lexim': return 'poshte';
    case 'biblioteka': return para.ku === 'rafti' || para.ku === 'plani' ? 'majtas' : 'djathtas';
    case 'plani': return para.ku === 'fusha' ? 'majtas' : 'djathtas';
    default: return 'djathtas';
  }
}

/** A place as it arrives (useHyrja); a new key mounts a new arrival. */
function Kalimi({ nga, children }: { nga: Drejtimi; children: ReactNode }) {
  const h = useHyrja(nga);
  return <Animated.View style={[s.plot, h]}>{children}</Animated.View>;
}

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
  // Phase 9: Literata before the first screen (it is in the app, so this is quick); a failure falls back to the phone's fonts.
  const [shkronjatGati, gabimShkronjash] = useFonts(SHKRONJAT);
  useEffect(() => { if (gabimShkronjash) console.warn('shkronjat', gabimShkronjash); }, [gabimShkronjash]);
  const shkronjatPerfunduan = shkronjatGati || gabimShkronjash !== null;
  useEffect(() => { if (shkronjatPerfunduan) SplashScreen.hideAsync().catch(() => undefined); }, [shkronjatPerfunduan]);
  useEffect(() => { if (shkronjatPerfunduan) shenoButonat(); }, [shkronjatPerfunduan]); // phase 10: the figure screen and its buttons show once the fonts are settled
  useEffect(() => { const k = setTimeout(() => { SplashScreen.hideAsync().catch(() => undefined); }, 3000); return () => clearTimeout(k); }, []); // never held longer than 3 s
  const [gjendja, vendosGjendjen] = useState<GjendjaDepos>({ faza: 'ngarkim' });
  const [vendi, vendosVendin] = useState<Vendndodhja>(BOTA);
  // The place shown before this one decides where the new one arrives from (a render with the same place changes nothing).
  const iFundit = useRef<Vendndodhja>(BOTA);
  const ngaPara = useRef<Vendndodhja>(BOTA);
  if (iFundit.current !== vendi) { ngaPara.current = iFundit.current; iFundit.current = vendi; }
  // Back at the figure, it fades in (it stayed mounted behind the place); nothing moves with less motion.
  const reduktuar = useLevizjaEReduktuar();
  const dukjaEFigures = useRef(new Animated.Value(1)).current;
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
  // Phase 8: the living figure. Its lasting state and seams come from the stored reading; a moment (Frymëzim, Kremtim) and a new seam
  // are events, each played once (rule 48). The figure keeps its calm state until the store answers.
  const [figura, vendosFiguren] = useState<{ baza: GjendjaBaze; damare: number } | null>(null);
  const [preferencat, vendosPreferencat] = useState<Pick<Preferencat, 'tingulli' | 'dridhjet'> | null>(null);
  const [ngjarja, vendosNgjarjen] = useState<{ id: number; castja: Castja | null; damarIRi: boolean } | null>(null);
  const ngjarjaId = useRef(0);
  // The present for the event waiting to play: stored as seen only once the figure has played it (rule 48).
  const ngjarjaPritese = useRef<{ id: number; tani: FiguraTani } | null>(null);
  const [pasKremtimit, vendosPasKremtimit] = useState<{ titulli: string; iRadhes: { liberId: Id; titulli: string } | null } | null>(null);
  // The stone as the scene names it ("Guri yt" in Sot); the scene tells it after every start.
  const [guri, vendosGurin] = useState<{ emri: string; pershkrimi: string } | null>(null);
  // Bumped when the app comes back to the front: a day may have passed (the figure's ice, today's reviews).
  const [zgjimi, vendosZgjimin] = useState(0);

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
      if (st === 'active') { riplanifiko(); vendosZgjimin((z) => z + 1); }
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
  }, [depo, vendi, zgjimi]);

  // Phase 8: the figure from the reading (rule 47). Its state is computed on every change of place; the events only at the figure, by
  // comparing with what it last showed (kept in the preferences, so a moment plays once, also across restarts). Leaving the figure puts
  // its card back as it was.
  useEffect(() => {
    const neBote = vendi.ku === 'bota';
    // Opening a place, a book from the card included, puts the card back; an event not played yet is computed again on return.
    if (!neBote) { vendosPasKremtimit(null); vendosNgjarjen(null); ngjarjaPritese.current = null; }
    if (!depo || vendi.ku === 'lexim') return;
    let gjalle = true;
    Promise.all([depo.merrGjurmetELeximit(), depo.merrPreferencat(), neBote ? depo.listoLibrat() : null, neBote ? depo.listoVazot() : null]).then(
      ([g, p, librat, vazot]) => {
        if (!gjalle) return;
        const f = figuraNgaLeximi(g, new Date());
        vendosFiguren((v) => (v && v.baza === f.baza && v.damare === f.damare ? v : { baza: f.baza, damare: f.damare }));
        vendosPreferencat((v) => (v && v.tingulli === p.tingulli && v.dridhjet === p.dridhjet ? v : { tingulli: p.tingulli, dridhjet: p.dridhjet }));
        if (!librat || !vazot) return;
        // The book marked read most recently: its time is what a Kremtim compares.
        let iFundit: LiberNeRaft | null = null;
        for (const r of librat) if (r.liber.mbaruar && (!iFundit || r.liber.mbaruar > (iFundit.liber.mbaruar as string))) iFundit = r;
        const tani: FiguraTani = { ide: g.idete.length, mbaruar: iFundit?.liber.mbaruar ?? null, damare: f.damare };
        const pare = p.figura;
        const n = ngjarjetEFigures(pare, tani);
        if (!n.kremtim && !n.frymezim && !n.damarIRi) {
          // Nothing to play (also the first time, and after a restore): the present is simply taken as seen.
          if (!pare || pare.ide !== tani.ide || pare.mbaruar !== tani.mbaruar || pare.damare !== tani.damare) {
            depo.ndryshoPreferencat({ figura: tani }).catch((e: unknown) => console.warn('figura', e));
          }
          return;
        }
        if (n.kremtim && iFundit) vendosPasKremtimit({ titulli: iFundit.liber.titulli, iRadhes: libriIRadhes(iFundit.liber.id, librat, vazot) });
        ngjarjaId.current += 1;
        ngjarjaPritese.current = { id: ngjarjaId.current, tani };
        vendosNgjarjen({ id: ngjarjaId.current, castja: n.kremtim ? 'kremtim' : n.frymezim ? 'frymezim' : null, damarIRi: n.damarIRi });
      },
      (e: unknown) => console.warn('figura', e), // the figure keeps its last state
    );
    return () => { gjalle = false; };
  }, [depo, vendi, zgjimi]);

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
  // Phase 9: the ways forward from an empty Thesari and an empty Rruga (each is a place beside the figure).
  const hapThesarin = useCallback(() => vendosVendin({ ku: 'thesari' }), []);
  const hapBibliotekenNgaThesari = useCallback(() => vendosVendin(BIBLIOTEKA), []);
  const mbyllHapat = useCallback(() => vendosHapatShfaqur(false), []);
  const hapatTeRaftiFalas = useCallback(() => { vendosHapatShfaqur(false); vendosVendin({ ku: 'rafti' }); }, []);
  const hapatTeBiblioteka = useCallback(() => { vendosHapatShfaqur(false); vendosVendin(BIBLIOTEKA); }, []);
  const rihapHapat = useCallback(() => { vendosVendin(BOTA); vendosHapatShfaqur(true); }, []);
  const neBoteTani = vendi.ku === 'bota';
  const figuraPerSkenen = useMemo(() => (figura ? { ...figura, tingulli: preferencat?.tingulli ?? false } : null), [figura, preferencat]);
  // The figure played the event: now it counts as seen, and the shell forgets it (a remounted figure must not play it again).
  const ngjarjaULuajt = useCallback((id: number) => {
    const pr = ngjarjaPritese.current;
    vendosNgjarjen((n) => (n && n.id === id ? null : n));
    if (!pr || pr.id !== id || !depo) return;
    ngjarjaPritese.current = null;
    depo.ndryshoPreferencat({ figura: pr.tani }).catch((e: unknown) => console.warn('figura', e));
  }, [depo]);
  const boja = useMemo(() => (numrat && kryera !== null ? bojaNgaIdete({ ...numrat, duart: numrat.duart + kryera }) : null), [numrat, kryera]); // only once both counts are known (lesson 37)

  useEffect(() => {
    if (!neBoteTani) return;
    if (reduktuar || ngaPara.current.ku === 'bota') { dukjaEFigures.setValue(1); return; }
    dukjaEFigures.setValue(0);
    const an = Animated.timing(dukjaEFigures, { toValue: 1, duration: KALIMI.ms, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    an.start();
    return () => an.stop();
  }, [neBoteTani, reduktuar, dukjaEFigures]);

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
  else if (vendi.ku === 'rruga') ekrani = <EkraniRruga depo={depo} onHapTe={hapLibrin} onThesari={hapThesarin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'sot') ekrani = <EkraniSot depo={depo} guri={guri} vazhdo={vazhdo} onVazhdo={vazhdoLibrin} onHapTe={hapLibrin} onHistoria={hapHistorine} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'thesari') ekrani = <EkraniThesari depo={depo} onHapTe={hapLibrin} onBiblioteka={hapBibliotekenNgaThesari} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'biblioteka' && rafti) ekrani = <EkraniBiblioteka depo={depo} rafti={rafti} onHap={vazhdoLibrin} onRaftiFalas={hapRaftinFalas} onPlani={hapPlanin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'rafti' && rafti) ekrani = <EkraniRaftiFalas depo={depo} rafti={rafti} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'plani' && rafti) ekrani = <EkraniPlani depo={depo} rafti={rafti} onFusha={hapFushen} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'fusha' && rafti) ekrani = <EkraniFusha key={vendi.fusha} depo={depo} rafti={rafti} fusha={vendi.fusha} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'historia') ekrani = <EkraniHistoria depo={depo} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'cilesimet') ekrani = <EkraniCilesimet depo={depo} kujtesa={kujtesa} onKujtesa={riplanifiko} onHapatEPare={rihapHapat} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'lexim') ekrani = <EkraniLexuesi key={`${vendi.liberId}|${vendi.te?.faqja ?? ''}|${vendi.te?.cfi ?? ''}`} depo={depo} liberId={vendi.liberId} te={vendi.te} onMbyll={mbrapa} />;
  const neBote = vendi.ku === 'bota';
  const celesiIVendit = vendi.ku === 'fusha' ? `fusha|${vendi.fusha}` : vendi.ku === 'lexim' ? `lexim|${vendi.liberId}` : vendi.ku;
  const meHapat = neBote && hapatShfaqur && depo !== null;
  const figuraEArritshme = neBote && !meHapat; // while the first steps show, only their panel speaks to the screen reader

  if (!shkronjatGati && !gabimShkronjash) return <View style={s.rrenja} />;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.rrenja}>
        <StatusBar style="light" />
        {vendi.ku !== 'lexim' && (
          <Animated.View style={[neBote ? s.plot : s.fshehur, { opacity: dukjaEFigures }]} importantForAccessibility={figuraEArritshme ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!figuraEArritshme}>
            <EkraniBota
              vazhdo={vazhdo} kaLibra={kaLibra} boja={boja} sotPret={sotPret} aktiv={neBote}
              figura={figuraPerSkenen} ngjarja={ngjarja} pasKremtimit={pasKremtimit} dridhjet={preferencat?.dridhjet ?? true} onGuri={vendosGurin} onNgjarja={ngjarjaULuajt}
              onShko={shko} onVazhdo={vazhdoLibrin} onCilesimet={hapCilesimet}
            />
          </Animated.View>
        )}
        {meHapat && depo && (
          <View style={StyleSheet.absoluteFill}>
            <EkraniHapatEPare depo={depo} kujtesa={kujtesa} onLibraFalas={hapatTeRaftiFalas} onBiblioteka={hapatTeBiblioteka} onMbaro={mbyllHapat} onKujtesa={riplanifiko} />
          </View>
        )}
        {ekrani && <Kalimi key={celesiIVendit} nga={drejtimiIVendit(vendi, ngaPara.current)}>{ekrani}</Kalimi>}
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
          <Pressable style={({ pressed }) => [s.buton, pressed && SHTYPUR]} onPress={onProvo} accessibilityRole="button"><Text style={s.butonTekst}>Provo përsëri</Text></Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator color={NGJYRA.vije} />
          <Text style={s.tekst}>Po hapet rafti…</Text>
        </>
      )}
      <Pressable style={({ pressed }) => [s.butonIDyte, pressed && SHTYPUR]} onPress={onMbrapa} accessibilityRole="button"><Text style={s.tekst}>Kthehu</Text></Pressable>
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
