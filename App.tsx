import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, AppState, BackHandler, Easing, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GabimDepoje, type Depo, type IdePerRikujtim, type LiberNeRaft } from './src/kontrata/depo';
import type { Id } from './src/kontrata/modeli';
import { njeHapMbrapa, thellesia, type KthimiNeRaft, type KthimiNeRruge, type VendiNeLiber, type Vendndodhja } from './src/kontrata/navigimi';
import { useDitaERe } from './src/kontrata/dita';
import type { KodiFushes } from './src/kontrata/plani';
import type { GjendjaEKujteses, Preferencat } from './src/kontrata/aplikacioni';
import { SEKONDA_KREMTIMI, krahasoFiguren, libriIRadhes, shenimiIPare, type FiguraEPare, type KrahasimiIFigures } from './src/kontrata/figura';
import type { Vendi } from './src/kontrata/mesazhet';
import { ditaVendore, minutatESotme } from './src/kontrata/ndihmese';
import { PAMJA_SIPAS_LEXIMIT, rreshtiIPamjes, type GjendjaEZgjedhur, type PamjaEZgjedhur } from './src/kontrata/pamjaEZgjedhur';
import { saPerSot, type Porcioni } from './src/kontrata/porcioni';
import { Butoni, FletaEVendit, Gabimi, Mburoja, Njoftimi, Pritja, SkajiPoshte, faqja, vendetEFletes } from './src/kontrata/pamja';
import { HAPESIRA, NGJYRA } from './src/kontrata/tema';
import { useHyrja, useLevizjaEReduktuar, type Drejtimi } from './src/kontrata/levizja';
import { SHKRONJAT } from './src/kontrata/shkronjat';
import { EkraniBota, lajmiIShkarkimit, ngritjaEFigures, rreshtiICastit, trupiIFigures, type LajmiIFigures, type PasKremtimit, type PropsEkraniBota, type TeDhenatEFigures, type NgjarjaPerSkenen, type TrupiIFigures, type VeprimiIFigures } from './src/bota';
import { EkraniBiblioteka, EkraniCilesimet, EkraniFusha, EkraniHapatEPare, EkraniHistoria, EkraniPamja, EkraniPlani, EkraniRaftiFalas, EkraniRruga, EkraniSot, EkraniThesari, Koka, MberritjaELibrit, libriNeDore, ndajSkedarin, ruajNjeKopje } from './src/ekranet';
import { EkraniLexuesi } from './src/lexuesi';
import { bazaPerRuajtje, hapDepon, krijoRegjistrin } from './src/te-dhenat';
import { krijoRaftinFalas, krijoShkarkimet } from './src/rafti';
import { krijoKujtesen, sinkronizoKujtesen } from './src/kujtesa';

// The splash stays until Literata has loaded (or failed), so the first screen never shows in the wrong font or as a blank page.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

// The errors the app catches in itself (rule 139): kept on the phone, outside the database. An error outside the drawing is written down on its way to
// React Native, which decides about it as always.
const gabimet = krijoRegjistrin();
const shenoGabimin = (vendi: string, e: unknown): void => gabimet.shto(vendi, e);
type MbajtesiIGabimit = (e: unknown, fatal?: boolean) => void;
const gabimetERN = (globalThis as { ErrorUtils?: { getGlobalHandler(): MbajtesiIGabimit; setGlobalHandler(f: MbajtesiIGabimit): void } }).ErrorUtils;
if (gabimetERN && Platform.OS !== 'web') {
  const iPari = gabimetERN.getGlobalHandler();
  gabimetERN.setGlobalHandler((e, fatal) => { shenoGabimin(fatal ? 'fatal' : 'sfond', e); iPari(e, fatal); });
}
/** The store once it is open, for "Ruaj një kopje" when the whole shell has fallen. */
let depoEHapur: Depo | null = null;

// The shell: the figure is the screen, and every place comes out of it as a sheet (the owner's choice, 22 Dec 2026: no menu). It owns the
// current place, the safe areas, the Android back button and the on-device store.
/** An event with the comparison it came from: what counts as seen once the page has shown it. */
type NgjarjaMeFiguren = NgjarjaPerSkenen & { k: KrahasimiIFigures };
/** `sa`: how many times in a row the store has failed to open. */
type GjendjaDepos = { faza: 'ngarkim' } | { faza: 'gati'; depo: Depo } | { faza: 'gabim'; mesazhi: string; sa: number };

const BOTA: Vendndodhja = { ku: 'bota' };
const PA_ZGJEDHJE: { tani: GjendjaEZgjedhur | null; para: GjendjaEZgjedhur | null } = { tani: null, para: null };
const BIBLIOTEKA: Vendndodhja = { ku: 'biblioteka' };
/** The places that show a download by themselves, and say how it ended, whoever started it. */
const SHFAQIN_SHKARKIME: ReadonlySet<Vendndodhja['ku']> = new Set(['rafti', 'plani', 'fusha']);
/** On a screen lower than this an ordinary sentence and its two answers do not fit in half a sheet, so Sot opens fully when one waits. A long
 *  sentence needs more: about one line of the sheet, so two of the screen, for every 24 letters (measured at 390x844 and 393x852). */
const SOT_I_PLOTE_NEN = 820, FJALI_E_ZAKONSHME = 180, PX_PER_SHKRONJE = 2.5;

/** Where a place arrives from. The first one comes with its sheet, so it does not move by itself; a place inside it comes from the right, and
 *  going back from the left; a book rises. */
function drejtimiIVendit(v: Vendndodhja, para: Vendndodhja): Drejtimi | null {
  if (v.ku === 'lexim') return 'poshte';
  if (para.ku === 'bota' || para.ku === 'lexim') return null;
  return thellesia(v) < thellesia(para) ? 'majtas' : 'djathtas';
}

/** A place as it arrives (useHyrja); a new key mounts a new arrival. */
function Kalimi({ nga, children }: { nga: Drejtimi | null; children: ReactNode }) {
  return nga === null ? <View style={s.plot}>{children}</View> : <Ardhja nga={nga}>{children}</Ardhja>;
}
function Ardhja({ nga, children }: { nga: Drejtimi; children: ReactNode }) {
  const h = useHyrja(nga);
  return <Animated.View style={[s.plot, h]}>{children}</Animated.View>;
}

/** Midnight of the phone's own day, as stored times are written. */
function filliminISotem(tani: Date): string { return new Date(tani.getFullYear(), tani.getMonth(), tani.getDate()).toISOString(); }

export default function App() {
  const nisja = useRef<{ marre: string | null }>({ marre: null }).current; // outside the guard, so that "Provo përsëri" does not open the same file again
  return (
    <SafeAreaProvider>
      <Mburoja vendi="aplikacioni" onGabim={shenoGabimin} rezerva={(provo) => <AplikacioniRa onProvo={provo} />}><Guaska nisja={nisja} /></Mburoja>
    </SafeAreaProvider>
  );
}

function Guaska({ nisja }: { nisja: { marre: string | null } }) {
  // Phase 9: Literata before the first screen (it is in the app, so this is quick); a failure falls back to the phone's fonts.
  const [shkronjatGati, gabimShkronjash] = useFonts(SHKRONJAT);
  useEffect(() => { if (gabimShkronjash) console.warn('shkronjat', gabimShkronjash); }, [gabimShkronjash]);
  const shkronjatPerfunduan = shkronjatGati || gabimShkronjash !== null;
  useEffect(() => { if (shkronjatPerfunduan) SplashScreen.hideAsync().catch(() => undefined); }, [shkronjatPerfunduan]);
  useEffect(() => { const k = setTimeout(() => { SplashScreen.hideAsync().catch(() => undefined); }, 3000); return () => clearTimeout(k); }, []); // never held longer than 3 s
  const [gjendja, vendosGjendjen] = useState<GjendjaDepos>({ faza: 'ngarkim' });
  const [vendi, vendosVendin] = useState<Vendndodhja>(BOTA);
  // The place shown before this one decides where the new one arrives from (a render with the same place changes nothing).
  const iFundit = useRef<Vendndodhja>(BOTA);
  const ngaPara = useRef<Vendndodhja>(BOTA);
  // What Rruga and Libra falas looked like when a book was opened from them (rule 205): given back only on the way straight back from it, and
  // forgotten in every other way. In memory only.
  const kthimet = useRef<{ rruga: KthimiNeRruge | null; rafti: KthimiNeRaft | null }>({ rruga: null, rafti: null }).current;
  if (iFundit.current !== vendi) {
    ngaPara.current = iFundit.current; iFundit.current = vendi;
    if (vendi.ku !== 'lexim') for (const ku of ['rruga', 'rafti'] as const) if (vendi.ku !== ku || ngaPara.current.ku !== 'lexim') kthimet[ku] = null;
  }
  const mbajRrugen = useCallback((k: KthimiNeRruge) => { kthimet.rruga = k; }, [kthimet]);
  const mbajRaftin = useCallback((k: KthimiNeRaft) => { kthimet.rafti = k; }, [kthimet]);
  // The sheet a place stands in: half open (the figure in sight) or full. `y` is where its top is now; the figure is lifted with it.
  const siper = useSafeAreaInsets();
  const dritarja = useWindowDimensions();
  const [ekrani, vendosEkranin] = useState({ w: dritarja.width, h: dritarja.height });
  const matEkranin = useCallback((e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    vendosEkranin((v) => (v.w === w && v.h === h ? v : { w, h }));
  }, []);
  const y = useRef(new Animated.Value(dritarja.height)).current;
  const [plote, vendosPlote] = useState(false);
  const [mbuluar, vendosMbuluar] = useState(false);
  const [errur, vendosErrur] = useState(false); // a small sheet is open inside the place: the strip with the figure is dark
  const [ndritur, vendosNdritur] = useState(false);
  const ngritja = useMemo(() => {
    const { gjysme } = vendetEFletes(ekrani.h, siper.top);
    return y.interpolate({ inputRange: [gjysme, Math.max(gjysme + 1, ekrani.h)], outputRange: [ngritjaEFigures(ekrani.w, ekrani.h, siper.top), 0], extrapolate: 'clamp' });
  }, [y, ekrani, siper.top]);
  const [vazhdo, vendosVazhdo] = useState<LiberNeRaft | null>(null);
  const [libra, vendosLibra] = useState<number | null>(null);
  // Ideas due for review today, oldest first: the first one is the sentence in the sky.
  // `porcioni`: how much of them today still asks for (rule 134); what is over it is not mentioned anywhere.
  const [rikujtimet, vendosRikujtimet] = useState<{ sot: IdePerRikujtim[]; porcioni: Porcioni | null }>({ sot: [], porcioni: null });
  const [sot, vendosSot] = useState<{ minuta: number; qellimi: number } | null>(null);
  const [trupi, vendosTrupin] = useState<TrupiIFigures | null>(null);
  // Where "Mbaro" and the back button return to after reading.
  const ngaErdha = useRef<Vendndodhja>(BOTA);
  // Phase 7: the first steps, drawn over the figure. Decided once the store answers (shown only on an empty shelf, never seen before).
  const [hapatShfaqur, vendosHapatShfaqur] = useState(false);
  /** Opened again from Cilësimet: they end with "Mbyll" (rule 211). */
  const [hapatPerseri, vendosHapatPerseri] = useState(false);
  // The daily reminder: one per app run; it only plans local notifications and never asks for permission by itself (rule 41).
  const kujtesa = useMemo(() => krijoKujtesen(), []);
  const ishteNeLexim = useRef(false);
  // Phase 8: the living figure. Its ink, its lasting state and its seams come from the stored reading; what is new (ideas, done actions, a
  // finished book, a new seam) is an event, shown once before the reader's eyes (rules 48 and 105). null until the store answers.
  const depoRef = useRef<Depo | null>(null);
  const [figura, vendosFiguren] = useState<KrahasimiIFigures | null>(null);
  // What the reader chose by hand for the figure (rules 144 and 145): the material and the light stay in the preferences, the state only until the next
  // reading or the next thing that falls into the figure. `para`: what a Kremtim, which plays once, gives back.
  const [pamja, vendosPamjen] = useState<PamjaEZgjedhur | null>(null);
  const [zgjedhja, vendosZgjedhjen] = useState<{ tani: GjendjaEZgjedhur | null; para: GjendjaEZgjedhur | null }>(PA_ZGJEDHJE);
  const [gabimiIPamjes, vendosGabiminEPamjes] = useState<string | null>(null);
  const [preferencat, vendosPreferencat] = useState<Pick<Preferencat, 'tingulli' | 'dridhjet'> | null>(null);
  const [ngjarja, vendosNgjarjen] = useState<NgjarjaMeFiguren | null>(null);
  const ngjarjaId = useRef(0);
  // What the reader has seen of the figure, known at once: a comparison that began before the preferences were written must not show it again.
  const ePara = useRef<FiguraEPare | null>(null);
  const shenoTePare = useCallback((f: FiguraEPare) => {
    ePara.current = f;
    depoRef.current?.ndryshoPreferencat({ figura: f }).catch((e: unknown) => console.warn('figura', e));
  }, []);
  const [pasKremtimit, vendosPasKremtimit] = useState<PasKremtimit | null>(null);
  const ditaEKremtimit = useRef(''); // the sentence about a finished book belongs to its own day; the next one has its own idea
  // The frame line for a phone test, switched on in the settings; off at every start.
  const [diag, vendosDiag] = useState(false);
  // Bumped when the app comes back to the front: a day may have passed (the figure's ice, today's reviews).
  const [zgjimi, vendosZgjimin] = useState(0);
  /** The figure cannot be shown on this phone, or did not open: the home is a plain list, and the first steps speak of that. */
  const [paFigure, vendosPaFigure] = useState(false);

  const deshtime = useRef(0);
  const hap = useCallback(() => {
    vendosGjendjen({ faza: 'ngarkim' });
    hapDepon().then(
      (depo) => { deshtime.current = 0; depoEHapur = depo; vendosGjendjen({ faza: 'gati', depo }); },
      (e: unknown) => {
        console.warn('depo', e);
        shenoGabimin('baza', e);
        deshtime.current += 1;
        const m = e && typeof e === 'object' && 'mesazhi' in e && typeof e.mesazhi === 'string' ? e.mesazhi : 'Rafti nuk u hap. Provo përsëri.';
        vendosGjendjen({ faza: 'gabim', mesazhi: m, sa: deshtime.current });
      },
    );
  }, []);
  useEffect(hap, [hap]);

  const depo = gjendja.faza === 'gati' ? gjendja.depo : null;
  depoRef.current = depo;
  // One free shelf per store: it only talks to the network when the user searches or downloads (contract rule 31).
  const rafti = useMemo(() => (depo ? krijoRaftinFalas(depo) : null), [depo]);
  // The downloads belong to the app, not to the screen where they were asked for (rule 204).
  const shkarkimet = useMemo(() => (depo && rafti ? krijoShkarkimet(rafti, depo) : undefined), [depo, rafti]);

  // What ended after its place was closed: the shelf is read again, and the figure says it when it stands in front (rule 204).
  const [lajmet, vendosLajmet] = useState<readonly LajmiIFigures[]>([]);
  const merrLajmin = useCallback((l: LajmiIFigures) => { vendosZgjimin((z) => z + 1); vendosLajmet((x) => [...x, l]); }, []);
  const lajmetUThane = useCallback((thene: readonly LajmiIFigures[]) => vendosLajmet((x) => x.filter((l) => !thene.includes(l))), []);
  const vendiRef = useRef(vendi);
  vendiRef.current = vendi;
  useEffect(() => shkarkimet?.degjo((f) => {
    const l = f && lajmiIShkarkimit(f), { ku } = vendiRef.current;
    if (!l || SHFAQIN_SHKARKIME.has(ku)) return;
    if (ku === 'biblioteka' && !l.gabim) vendosZgjimin((z) => z + 1); // the book itself appears on the shelf in front of the reader
    else merrLajmin(l);
  }), [shkarkimet, merrLajmin]);

  // 1.9.0, once per phone: the picked EPUBs of the older versions get the title and the author they carry inside (rule 125).
  useEffect(() => {
    if (!depo) return undefined;
    let gjalle = true;
    depo.plotesoTitujt().then((sa) => { if (gjalle && sa > 0) vendosZgjimin((z) => z + 1); }, (e: unknown) => console.warn('plotesoTitujt', e));
    return () => { gjalle = false; };
  }, [depo]);

  // Plans the reminders again: on opening, on coming back to the front, after reading and after a change in the settings. Today's
  // reminder goes away once the day's goal is reached (rule 44). sinkronizoKujtesen never throws.
  const riplanifiko = useCallback((): Promise<GjendjaEKujteses> => (depo ? sinkronizoKujtesen(depo, kujtesa, new Date()) : kujtesa.gjendja()), [depo, kujtesa]);
  useEffect(() => {
    if (!depo) return;
    void riplanifiko();
    // Going to the back counts too: someone who reads, then locks the phone, must not get today's reminder. The reader saves its
    // session in its own listener, registered after this one, so the plan waits until all of them have run. Not with a timer: Android stops the
    // app's timers in this very moment, and the plan would wait until the app is opened again.
    const a = AppState.addEventListener('change', (st) => {
      if (st === 'active') { void riplanifiko(); vendosZgjimin((z) => z + 1); }
      else void Promise.resolve().then(riplanifiko);
    });
    return () => a.remove();
  }, [depo, riplanifiko]);
  // Midnight with the app open: today's minutes, the ideas that wait and the light over the head belong to the new day. The clock runs only where
  // these show (rule 14); the other places have their own.
  useDitaERe(() => vendosZgjimin((z) => z + 1), vendi.ku === 'bota' || vendi.ku === 'rruga');
  // Someone who opens a place from the figure while the first steps show has found the way alone: the steps count as seen. A book that another
  // app opened was not that way: the steps wait behind it and show when the reader comes to the figure.
  const ngaJashte = useRef(false);
  useEffect(() => {
    if (vendi.ku !== 'lexim') ngaJashte.current = false;
    if (vendi.ku === 'bota' || ngaJashte.current || !hapatShfaqur || !depo) return;
    vendosHapatShfaqur(false);
    depo.ndryshoPreferencat({ hapatEPare: new Date().toISOString() }).catch((e: unknown) => console.warn('hapatEPare', e));
  }, [vendi, hapatShfaqur, depo]);
  useEffect(() => {
    if (vendi.ku === 'lexim') { ishteNeLexim.current = true; return; }
    if (ishteNeLexim.current) { ishteNeLexim.current = false; void riplanifiko(); }
  }, [vendi, riplanifiko]);

  // First steps: shown on an empty shelf when they were never seen, and from then on until they are (the app may end while a first book from
  // another app is open). Someone who already has books (an older build) is not shown them: they are marked as seen without a sound.
  // Settings can open them again.
  useEffect(() => {
    if (!depo) return;
    let gjalle = true;
    Promise.all([depo.merrPreferencat(), depo.listoLibrat()]).then(
      ([p, l]) => {
        if (!gjalle || p.hapatEPare) return;
        if (l.length === 0 || p.hapatPresin) {
          vendosHapatShfaqur(true);
          if (!p.hapatPresin) depo.ndryshoPreferencat({ hapatPresin: true }).catch((e: unknown) => console.warn('hapatPresin', e));
        } else depo.ndryshoPreferencat({ hapatEPare: new Date().toISOString() }).catch((e: unknown) => console.warn('hapatEPare', e));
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
        vendosLibra(l.length);
        // The same book the Library calls the one in hand: started, not marked read, and with its file (a restored one may lack it).
        const i = libriNeDore(l);
        vendosVazhdo(i === null ? null : l[i]);
      },
      (e: unknown) => { console.warn('listoLibrat', e); if (gjalle) { vendosVazhdo(null); vendosLibra(null); } },
    );
    const tani = new Date();
    Promise.all([depo.rikujtimet(tani.toISOString()), depo.merrPreferencat().then((p) => p.porcioni ?? null, () => null)]).then(
      ([r, porcioni]) => { if (gjalle) vendosRikujtimet({ sot: r.sot, porcioni }); },
      (e: unknown) => console.warn('rikujtimet', e),
    );
    Promise.all([depo.listoSeancat(filliminISotem(tani)), depo.merrQellimin()]).then(
      ([seancat, qellimi]) => {
        if (!gjalle) return;
        const minuta = minutatESotme(seancat, tani);
        vendosSot((x) => (x && x.minuta === minuta && x.qellimi === qellimi ? x : { minuta, qellimi }));
      },
      (e: unknown) => console.warn('leximi i sotëm', e), // the thought "Rruga" keeps its last line
    );
    // The reader's own sentences around the body: only read when the figure is in front, where they can be touched.
    if (vendi.ku === 'bota') {
      Promise.all([depo.listoIdete(), depo.listoPlanet()]).then(
        ([idete, planet]) => { if (gjalle) vendosTrupin(trupiIFigures(idete, planet)); },
        (e: unknown) => console.warn('trupi i figurës', e),
      );
    }
    return () => { gjalle = false; };
  }, [depo, vendi, zgjimi]);

  // Phase 8: the figure from the reading (rule 47), compared with what the reader last saw of it (kept in the preferences, so an event is shown
  // once, also across restarts). Until it has been shown the figure stays as it was, also above a place; only the figure in front shows it.
  // Leaving the figure puts its card back as it was.
  useEffect(() => {
    const neBote = vendi.ku === 'bota';
    // Opening a place, a book from the card included, puts the card back; an event not shown yet is computed again on return.
    if (!neBote) { vendosPasKremtimit(null); vendosNgjarjen(null); }
    else if (ditaEKremtimit.current !== ditaVendore(new Date())) vendosPasKremtimit(null);
    if (!depo || vendi.ku === 'lexim') return;
    let gjalle = true;
    const lexo = async () => {
      const [g, p, librat, vazot, planet] = await Promise.all([depo.merrGjurmetELeximit(), depo.merrPreferencat(), depo.listoLibrat(), neBote ? depo.listoVazot() : [], neBote ? depo.listoPlanet() : []]);
      if (!gjalle) return;
      const koha = new Date(), deriTani = koha.toISOString();
      // The book marked read most recently: its time is what a Kremtim compares. A mark dated later than now (the clock was once ahead) is not it.
      let iFundit: LiberNeRaft | null = null;
      for (const r of librat) if (r.liber.mbaruar && r.liber.mbaruar <= deriTani && (!iFundit || r.liber.mbaruar > (iFundit.liber.mbaruar as string))) iFundit = r;
      if (p.figura === null) ePara.current = null; // never seen, or a copy was restored: the present is taken as seen
      const pare = ePara.current ?? p.figura;
      ePara.current = pare; // the part of an event that has not been shown yet keeps what was seen before it
      const k = krahasoFiguren(pare, g, koha);
      const n = k.ngjarja;
      vendosPamjen((v) => v ?? p.pamja ?? PAMJA_SIPAS_LEXIMIT); // read once: from here on this screen knows it first
      vendosPreferencat((v) => (v && v.tingulli === p.tingulli && v.dridhjet === p.dridhjet ? v : { tingulli: p.tingulli, dridhjet: p.dridhjet }));
      vendosFiguren(k);
      if (!n) {
        // Nothing to show (also the first time, and after a restore): the present is simply taken as seen, with how the figure stands in it.
        const f = shenimiIPare(pare, k.tani, neBote);
        if (f) shenoTePare(f);
        if (neBote) vendosNgjarjen(null);
        return;
      }
      if (!neBote) return;
      if (n.castja === 'kremtim' && iFundit?.liber.mbaruar === k.tani.mbaruar) { // a book taken off the shelf before its Kremtim has the ring, not the sentence
        ditaEKremtimit.current = ditaVendore(new Date());
        vendosPasKremtimit({ titulli: iFundit.liber.titulli, iRadhes: libriIRadhes(iFundit.liber.id, librat, vazot) });
      }
      const bere = planet.flatMap((x) => (x.plan.kryer && x.plan.kryer <= deriTani ? [{ kur: x.plan.kryer, teksti: x.plan.veprimi }] : [])).sort((a, b) => (a.kur < b.kur ? 1 : a.kur > b.kur ? -1 : 0));
      ngjarjaId.current += 1;
      vendosNgjarjen({ id: ngjarjaId.current, cfare: n, pas: k.pas, k, rreshti: rreshtiICastit(n, bere.slice(0, k.veprimeTeReja).map((x) => x.teksti), pare?.ide === 0 && pare.veprime === 0) });
    };
    lexo().catch((e: unknown) => console.warn('figura', e)); // the figure keeps its last state
    return () => { gjalle = false; };
  }, [depo, vendi, zgjimi, shenoTePare]);

  // For a while after a reading the figure stays gathered in it; then it is calm again, also when nothing was touched.
  const perqendrimMs = figura?.perqendrimMs ?? 0;
  useEffect(() => {
    if (!perqendrimMs) return undefined;
    const t = setTimeout(() => vendosZgjimin((z) => z + 1), perqendrimMs + 1000);
    return () => clearTimeout(t);
  }, [perqendrimMs]);

  /** What Thesari shows: the place chosen there and the search. */
  const neThesar = useRef<{ vendi?: Vendi; kerkimi?: string }>({});
  const mbrapa = useCallback(() => {
    vendosVendin((v) => {
      if (v.ku === 'lexim') return ngaErdha.current;
      const para = njeHapMbrapa(v);
      return para.ku === 'thesari' ? { ...para, ...neThesar.current } : para; // back from the copy (rule 128): the same sentences
    });
  }, []);
  const teFigura = useCallback(() => vendosVendin(BOTA), []);
  const shenoThesarin = useCallback((v: Vendi | null, kerkimi: string) => { neThesar.current = { ...(v ? { vendi: v } : {}), ...(kerkimi ? { kerkimi } : {}) }; }, []);
  const hapLibrin = useCallback((liberId: Id, te?: VendiNeLiber, ideja?: Id) => {
    vendosVendin((v) => {
      // Back in Thesari after the book the same sentences show, whatever it was opened with: the place chosen there, the search, and the list at
      // the sentence that led to the book.
      if (v.ku === 'thesari') ngaErdha.current = { ku: 'thesari', ...neThesar.current, ...(ideja ? { ideja } : {}) };
      else if (v.ku === 'biblioteka') ngaErdha.current = BIBLIOTEKA; // without `shto` and `libri`: the list of files, or a book's sheet, opens only once (rules 141 and 206)
      else if (v.ku !== 'lexim') ngaErdha.current = v;
      else if (!te && v.liberId === liberId) return v; // another app sent the book that is open: the page stays, also one opened at a sentence
      return te ? { ku: 'lexim', liberId, te } : { ku: 'lexim', liberId };
    });
  }, []);
  const vazhdoLibrin = useCallback((liberId: Id) => hapLibrin(liberId), [hapLibrin]);
  /** Counts the books that other apps open: the reader that already shows this one leaves its closing card or its error for the page. */
  const [hera, vendosHeren] = useState(0);
  const hapNgaJashte = useCallback((liberId: Id) => { ngaJashte.current = true; vendosHeren((h) => h + 1); hapLibrin(liberId); }, [hapLibrin]);
  const hapRaftinFalas = useCallback(() => vendosVendin({ ku: 'rafti' }), []);
  const hapPlanin = useCallback(() => vendosVendin({ ku: 'plani' }), []);
  const hapFushen = useCallback((fusha: KodiFushes) => vendosVendin({ ku: 'fusha', fusha }), []);
  const hapHistorine = useCallback(() => vendosVendin((v) => (v.ku === 'sot' && v.nga ? { ku: 'historia', nga: v.nga } : { ku: 'historia' })), []);
  /** Sot opens fully now: an idea waits, and half a sheet would hide the answers. */
  const sotIPlote = useRef(false);
  const hapNeFlete = useCallback((v: Vendndodhja) => { if (v.ku === 'sot' && sotIPlote.current) vendosPlote(true); vendosVendin(v); }, []);
  const hapSot = useCallback(() => hapNeFlete({ ku: 'sot', nga: 'rruga' }), [hapNeFlete]);
  // What a touch on the figure asked for: a book, or a place in its sheet.
  const hapNgaFigura = useCallback((v: VeprimiIFigures) => { if (v.lloji === 'liber') hapLibrin(v.liberId); else hapNeFlete(v.vendi); }, [hapLibrin, hapNeFlete]);
  // Phase 9: the ways forward from an empty Thesari and an empty Rruga (each opens in the same sheet).
  const hapThesarin = useCallback(() => vendosVendin({ ku: 'thesari' }), []);
  const hapKopjen = useCallback(() => vendosVendin({ ku: 'cilesimet', nga: 'thesari' }), []);
  const hapBiblioteken = useCallback(() => vendosVendin(BIBLIOTEKA), []);
  /** From a book without its file to its own sheet, where a file is given to it (rule 206). */
  const hapFletenELibrit = useCallback((libri: Id) => vendosVendin({ ku: 'biblioteka', libri }), []);
  const mbyllHapat = useCallback(() => { vendosHapatShfaqur(false); vendosZgjimin((z) => z + 1); }, []); // the goal chosen there shows at once
  const hapatTeRaftiFalas = useCallback(() => { vendosHapatShfaqur(false); vendosVendin({ ku: 'rafti' }); }, []);
  const hapatTeBiblioteka = useCallback(() => { vendosHapatShfaqur(false); vendosVendin({ ku: 'biblioteka', shto: true }); }, []);
  const hapatTeKopja = useCallback(() => { vendosHapatShfaqur(false); vendosVendin({ ku: 'cilesimet', nga: 'hapat' }); }, []);
  // From the settings the sheet goes first and the steps come after it: both move the figure, one at a time.
  const hapatPasIkjes = useRef(false);
  const rihapHapat = useCallback(() => { hapatPasIkjes.current = true; vendosVendin(BOTA); }, []);
  const fletaIku = useCallback(() => { if (hapatPasIkjes.current) { hapatPasIkjes.current = false; vendosHapatPerseri(true); vendosHapatShfaqur(true); } }, []);
  const neBoteTani = vendi.ku === 'bota';
  const figuraPerSkenen = useMemo(() => (figura ? { ...figura.para, tingulli: preferencat?.tingulli ?? false } : null), [figura, preferencat]);
  // The figure shows the event: from now on it counts as seen, and the shell forgets it (a remounted figure must not show it again). A Kremtim that has
  // not begun yet stays new, so a book opened in between does not lose it. The answer speaks of the event it was given (`n`), also when the figure
  // was compared again before the page answered: that one is seen, and what is still new is asked once more.
  const ngjarjaRef = useRef(ngjarja);
  ngjarjaRef.current = ngjarja;
  const ngjarjaULuajt = useCallback((n: NgjarjaPerSkenen, gjithcka: boolean) => {
    vendosZgjedhjen(PA_ZGJEDHJE); // what the reading brings goes before what was chosen by hand; the page has already let go of it
    const { id, k } = n as NgjarjaMeFiguren;
    shenoTePare(gjithcka ? k.tani : { ...k.tani, mbaruar: ePara.current?.mbaruar ?? null, parakohe: ePara.current?.parakohe ?? [] });
    vendosFiguren({ ...k, para: gjithcka ? k.pas : { ...k.pas, unaza: k.para.unaza }, ngjarja: null }); // the ring of a book comes with its Kremtim
    if (ngjarjaRef.current && ngjarjaRef.current.id !== id) vendosZgjimin((z) => z + 1);
    else vendosNgjarjen(null);
  }, [shenoTePare]);

  // While the first steps speak about it, the figure stands higher, whole above their panel; then it comes back down.
  const meHapat = neBoteTani && hapatShfaqur && depo !== null;
  const reduktuar = useLevizjaEReduktuar();
  useEffect(() => {
    if (!meHapat) return undefined;
    const te = (v: number, ms: number) => Animated.timing(y, { toValue: v, duration: reduktuar ? 0 : ms, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    te(vendetEFletes(ekrani.h, siper.top).gjysme, 320).start();
    return () => { te(ekrani.h, 240).start(); }; // a place opened from the steps starts its own movement after this one and takes over
  }, [meHapat, reduktuar, y, ekrani.h, siper.top]);

  const zgjidhGjendjen = useCallback((v: GjendjaEZgjedhur | null) => {
    vendosZgjedhjen((z) => (v === 'kremtim' ? { tani: v, para: z.tani === 'kremtim' ? z.para : z.tani } : { tani: v, para: v }));
  }, []);
  useEffect(() => {
    if (zgjedhja.tani !== 'kremtim') return undefined;
    const t = setTimeout(() => vendosZgjedhjen((z) => ({ tani: z.para, para: z.para })), (SEKONDA_KREMTIMI + 1) * 1000);
    return () => clearTimeout(t);
  }, [zgjedhja]);
  useEffect(() => { if (vendi.ku === 'lexim') vendosZgjedhjen(PA_ZGJEDHJE); if (vendi.ku !== 'pamja') vendosGabiminEPamjes(null); }, [vendi.ku]);
  const zgjidhPamjen = useCallback((v: PamjaEZgjedhur) => {
    vendosPamjen(v);
    depoRef.current?.ndryshoPreferencat({ pamja: v }).then(
      () => vendosGabiminEPamjes(null),
      (e: unknown) => { console.warn('pamja', e); vendosGabiminEPamjes('Zgjedhja nuk u ruajt. Duket tani, por jo pasi ta mbyllësh aplikacionin.'); },
    );
  }, []);
  const hapPamjen = useCallback(() => vendosVendin({ ku: 'pamja' }), []);
  // The look is chosen with the figure in sight, whatever the sheet was before.
  useEffect(() => { if (vendi.ku === 'pamja') vendosPlote(false); }, [vendi.ku]);

  // Every way from the figure starts with half a sheet (only Sot with an idea that waits opens fully, on a low screen or when it is long); going deeper or returning
  // from a book keeps what the reader chose.
  useEffect(() => { if (neBoteTani) vendosPlote(false); else hapatPasIkjes.current = false; }, [neBoteTani]);

  const sotPret = saPerSot(rikujtimet.sot.length, rikujtimet.porcioni, new Date());
  const meEGjata = Math.max(0, ...rikujtimet.sot.slice(0, sotPret).map((i) => i.ide.teksti.length));
  sotIPlote.current = sotPret > 0 && ekrani.h < (SOT_I_PLOTE_NEN + Math.max(0, meEGjata - FJALI_E_ZAKONSHME) * PX_PER_SHKRONJE) * Math.max(1, dritarja.fontScale);
  const ideja = sotPret > 0 ? rikujtimet.sot[0].ide : null;
  const raftiNukUHap = gjendja.faza === 'gabim';
  const teDhenat = useMemo<TeDhenatEFigures>(() => ({
    vazhdo, libra, sot, ideja: ideja ? { teksti: ideja.teksti, vendi: ideja.vendi } : null, baza: figura?.pas.baza ?? 'qetesi', pasKremtimit,
    pikat: figura?.pikat ?? null, raftiNukUHap,
  }), [vazhdo, libra, sot, ideja, figura, pasKremtimit, raftiNukUHap]);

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
  const ngaLibri = ngaPara.current.ku === 'lexim'; // this place is the one a book was opened from
  let vendiTani: ReactNode = null;
  if (vendi.ku === 'bota') vendiTani = null;
  else if (!depo) vendiTani = <PritjaERaftit gjendja={gjendja} onProvo={hap} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'rruga') vendiTani = <EkraniRruga depo={depo} kthimi={ngaLibri ? kthimet.rruga : null} onKthimi={mbajRrugen} kaIde={figura ? figura.tani.ide > 0 : null} vazhdo={vazhdo} onVazhdo={vazhdoLibrin} onBiblioteka={hapBiblioteken} sot={sot} sotPret={sotPret} onSot={hapSot} onHapTe={hapLibrin} onThesari={hapThesarin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'sot') vendiTani = <EkraniSot depo={depo} pikat={figura?.pikat ?? null} vazhdo={vazhdo} onVazhdo={vazhdoLibrin} onHapTe={hapLibrin} onHistoria={hapHistorine} onMbrapa={mbrapa} mbrapaTe={vendi.nga ? 'Rruga' : undefined} />;
  else if (vendi.ku === 'thesari') vendiTani = <EkraniThesari depo={depo} vendi={vendi.vendi} kerkimi={vendi.kerkimi} ideja={vendi.ideja} vazhdo={vazhdo} onVazhdo={vazhdoLibrin} onVendi={shenoThesarin} onHapTe={hapLibrin} onBiblioteka={hapBiblioteken} onKopja={hapKopjen} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'biblioteka' && rafti) vendiTani = <EkraniBiblioteka depo={depo} rafti={rafti} onHap={vazhdoLibrin} onRaftiFalas={hapRaftinFalas} onPlani={hapPlanin} onMbrapa={mbrapa} zgjimi={zgjimi} shto={vendi.shto} libri={vendi.libri} onLajmi={merrLajmin} />;
  else if (vendi.ku === 'rafti' && rafti) vendiTani = <EkraniRaftiFalas depo={depo} rafti={rafti} shkarkimet={shkarkimet} kthimi={ngaLibri ? kthimet.rafti : null} onKthimi={mbajRaftin} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'plani' && rafti) vendiTani = <EkraniPlani depo={depo} rafti={rafti} shkarkimet={shkarkimet} onFusha={hapFushen} onLexo={vazhdoLibrin} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'fusha' && rafti) vendiTani = <EkraniFusha key={vendi.fusha} depo={depo} rafti={rafti} shkarkimet={shkarkimet} fusha={vendi.fusha} onLexo={vazhdoLibrin} onMbrapa={mbrapa} onLajmi={merrLajmin} />;
  else if (vendi.ku === 'historia') vendiTani = <EkraniHistoria depo={depo} onMbrapa={mbrapa} ngaFigura={vendi.nga === 'bota'} />;
  else if (vendi.ku === 'cilesimet') vendiTani = <EkraniCilesimet depo={depo} kujtesa={kujtesa} onKujtesa={riplanifiko} diag={diag} onDiag={vendosDiag} gabimet={gabimet} teKopja={vendi.nga} onHapatEPare={rihapHapat} rreshtiIPamjes={rreshtiIPamjes(pamja ?? PAMJA_SIPAS_LEXIMIT, zgjedhja.tani)} onPamja={hapPamjen} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'pamja') vendiTani = <EkraniPamja pamja={pamja ?? PAMJA_SIPAS_LEXIMIT} onPamja={zgjidhPamjen} gjendja={zgjedhja.tani} onGjendja={zgjidhGjendjen} gabimi={gabimiIPamjes} paFigure={paFigure} onMbrapa={mbrapa} />;
  else if (vendi.ku === 'lexim') vendiTani = <EkraniLexuesi key={`${vendi.liberId}|${vendi.te?.faqja ?? ''}|${vendi.te?.cfi ?? ''}|${vendi.te?.ide ?? ''}`} depo={depo} liberId={vendi.liberId} te={vendi.te} hera={hera} onMbyll={mbrapa} onFigura={ngaErdha.current.ku === 'bota' ? undefined : teFigura} onBiblioteka={hapFletenELibrit} />;
  const celesiIVendit = vendi.ku === 'fusha' ? `fusha|${vendi.fusha}` : vendi.ku === 'lexim' ? `lexim|${vendi.liberId}` : vendi.ku === 'thesari' ? `thesari|${vendi.vendi ?? ''}` : vendi.ku;
  const neLexim = vendi.ku === 'lexim';
  const figuraEArritshme = neBoteTani && !meHapat; // while the first steps or a sheet show, only they speak to the screen reader

  if (!shkronjatGati && !gabimShkronjash) return <View style={s.rrenja} onLayout={matEkranin} />;

  const kalimi = vendiTani && (
    <Kalimi key={celesiIVendit} nga={drejtimiIVendit(vendi, ngaPara.current)}>
      <Mburoja vendi={vendi.ku} onGabim={shenoGabimin} rezerva={(provo) => <VendiRa tekst={neLexim ? 'Libri nuk u hap. Provo përsëri.' : 'Ky vend nuk u hap. Provo përsëri.'} onProvo={provo} onMbrapa={mbrapa} />}>{vendiTani}</Mburoja>
    </Kalimi>
  );
  return (
    <View style={s.rrenja} onLayout={matEkranin}>
      {/* The figure runs under the phone's clock: on a bright sky the signs over it are dark. */}
      <StatusBar style={ndritur && !neLexim && !errur && !(plote && !neBoteTani) ? 'dark' : 'light'} />
      {neLexim ? <SafeAreaView style={s.plot}><SkajiPoshte.Provider value={siper.bottom}>{kalimi}</SkajiPoshte.Provider></SafeAreaView> : (
        <>
          <View style={s.plot} importantForAccessibility={figuraEArritshme ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!figuraEArritshme}>
            <EkraniBota
              teDhenat={teDhenat} trupi={trupi} ideteGjithsej={figura?.tani.ide ?? null} aktiv={figuraEArritshme} neSkene={neBoteTani} mbuluar={mbuluar} ngritja={ngritja}
              figura={figuraPerSkenen} ngjarja={ngjarja} dridhjet={preferencat?.dridhjet ?? true} pamja={pamja} gjendja={zgjedhja.tani} diag={diag} onNgjarja={ngjarjaULuajt}
              lajmet={lajmet} onLajmet={lajmetUThane}
              onHap={hapNgaFigura} onDrita={vendosNdritur} onPaFigure={vendosPaFigure} onGabim={shenoGabimin}
            />
          </View>
          {meHapat && depo && (
            <View style={StyleSheet.absoluteFill}>
              <EkraniHapatEPare depo={depo} kujtesa={kujtesa} onLibraFalas={hapatTeRaftiFalas} onBiblioteka={hapatTeBiblioteka} onMbaro={mbyllHapat} onKujtesa={riplanifiko} paFigure={paFigure} perseri={hapatPerseri} onKopja={hapatTeKopja} />
            </View>
          )}
          <FletaEVendit celesi={celesiIVendit} lartesia={ekrani.h} siper={siper.top} poshte={siper.bottom} plote={plote} onPlote={vendosPlote} y={y} onMbyll={teFigura} onMbuluar={vendosMbuluar} onIku={fletaIku} onErrur={vendosErrur}>
            {kalimi}
          </FletaEVendit>
        </>
      )}
      <Mburoja vendi="mberritja" onGabim={shenoGabimin} rezerva={() => null}>
        <MberritjaELibrit nisja={nisja} depo={depo} gabimiIRaftit={gjendja.faza === 'gabim' ? gjendja.mesazhi : null} onProvoRaftin={hap} onHap={hapNgaJashte} onLajmi={merrLajmin} />
      </Mburoja>
    </View>
  );
}

/** Shown instead of a place that needs the store while the store is opening or has failed: the way back stays where every place has it.
 *  The figure never waits for it. After the second failure the data itself can be taken out of the phone (rule 138). */
function PritjaERaftit({ gjendja, onProvo, onMbrapa }: { gjendja: GjendjaDepos; onProvo: () => void; onMbrapa: () => void }) {
  return (
    <View style={faqja.ekrani}>
      <Koka titulli="" onMbrapa={onMbrapa} />
      {gjendja.faza === 'gabim'
        ? (
          <>
            <Gabimi tekst={gjendja.mesazhi} onProvo={onProvo} neQender />
            {gjendja.sa > 1 && Platform.OS !== 'web' && <View style={faqja.permbajtja}><RuajtjaEFundit tekst="Skedari me fjalitë e tua është ende në telefon. Ruaje diku para se të provosh gjë tjetër." butoni="Ruaj skedarin e të dhënave" bej={ruajBazen} /></View>}
          </>
        )
        : <View style={faqja.permbajtja}><Pritja etiketa="Po hapet rafti…" /></View>}
    </View>
  );
}
async function ruajBazen(): Promise<void> {
  const b = await bazaPerRuajtje();
  if (b === null) throw new GabimDepoje('Në këtë telefon nuk u gjet asnjë skedar të dhënash.');
  await ndajSkedarin(b);
}
async function ruajKopjen(): Promise<void> { await ruajNjeKopje(depoEHapur ?? await hapDepon()); }

/** The last way out for the reader's work: one sentence and one button, which says when it did not work. */
function RuajtjaEFundit({ tekst, butoni, bej }: { tekst: string; butoni: string; bej: () => Promise<void> }) {
  const [zene, vendosZene] = useState(false);
  const [gabimi, vendosGabimin] = useState<string | null>(null);
  const po = useRef(false);
  const ruaj = async () => {
    if (po.current) return;
    po.current = true;
    vendosZene(true); vendosGabimin(null);
    try { await bej(); } catch (e) {
      shenoGabimin('ruajtja', e);
      vendosGabimin(e instanceof GabimDepoje ? e.mesazhi : 'Nuk u ruajt. Provo përsëri.');
    } finally { po.current = false; vendosZene(false); }
  };
  return (
    <View style={s.ruajtja}>
      <Text style={faqja.teksti}>{tekst}</Text>
      {gabimi !== null && <Njoftimi tekst={gabimi} />}
      <Butoni tekst={butoni} zene={zene} onPress={() => void ruaj()} />
    </View>
  );
}

/** One place fell while it was drawn (rule 139): the others stand, and the way back is where it always is. */
function VendiRa({ tekst, onProvo, onMbrapa }: { tekst: string; onProvo: () => void; onMbrapa: () => void }) {
  return (
    <View style={faqja.ekrani}>
      <Koka titulli="" onMbrapa={onMbrapa} />
      <Gabimi tekst={tekst} onProvo={onProvo} neQender />
    </View>
  );
}

/** Everything fell. The splash may still stand over it: the shell that hides it is gone. */
function AplikacioniRa({ onProvo }: { onProvo: () => void }) {
  useEffect(() => { SplashScreen.hideAsync().catch(() => undefined); }, []);
  return (
    <SafeAreaView style={s.rrenja}>
      <StatusBar style="light" />
      <Gabimi tekst="Diçka u prish dhe Ngjyhja u ndal. Çfarë ke ruajtur mbetet në telefon." onProvo={onProvo} neQender />
      <View style={faqja.permbajtja}><RuajtjaEFundit tekst="Nëse ndodh përsëri, ruaj një kopje jashtë telefonit." butoni="Ruaj një kopje" bej={ruajKopjen} /></View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  rrenja: { flex: 1, backgroundColor: NGJYRA.nate },
  plot: { flex: 1 },
  ruajtja: { gap: HAPESIRA.m },
});
