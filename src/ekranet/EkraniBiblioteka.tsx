import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ActivityIndicator, BackHandler, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import type { Depo, LiberNeRaft } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { RaftiFalas } from '../kontrata/rafti';
import type { KodiFushes, VazoNeFushe } from '../kontrata/plani';
import type { Id } from '../kontrata/modeli';
import type { LajmiPerFiguren } from '../kontrata/navigimi';
import type { Vendi } from '../kontrata/mesazhet';
import { shkallaPerFjalen } from '../kontrata/ndihmese';
import { ButonIkone, Butoni, Cifti, Fleta, Gabimi, Grupi, Ikona, Njoftimi, PikaEBojes, Pritja, Pyetja, Rresht, Seksion, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { Bosh } from './Bosh';
import { ESHTE_KY, ZGJIDH_TJETRIN, emriNdryshe, pyetjaEEmrit } from './logjikaEEmritTeSkedarit';
import { NDALO, PO_NDALET, butoniITeGjitheve, fjaliaEPerfundimit, hapiIShkarkimit, shkarkoNjeNgaNje } from './logjikaEShkarkimit';
import { FletaEEmrit } from './FletaEEmrit';
import { FletaEFushes } from './FletaEFushes';
import { Koka } from './Koka';
import { BOSH_BIBLIOTEKA } from './kopjaBosh';
import { etiketaEVeprimitTeFusha, njoftimIShenimit, njoftimIVendosjes, vazoELibrit } from './logjikaEPlanit';
import { Shishja } from './Shishja';
import { hiqMbetjetEZgjedhesit, pergatitSkedarin } from './skedari';
import { E_MBAROVA, NUK_E_KAM_MBARUAR, PRITJA_PAS_NDRYSHIMIT_MS, arsyejaE, asgjeNukHyri, eshteNeFund, etiketaNeRaft, fjaliaEDeshtimeve, fjaliaEShtimit, hapiIShtimit, fjaliaEBojes, gjendjaNeRaft, libriNeDore, meRrugedalje, mundetTeShkarkohetPerseri, njoftimIEmrit, njoftimIHeqjesNgaRafti, njoftimIShkarkimitPerseri, njoftimIZgjedhjesSeSkedarit, prekjaELibrit, sasiaELibrave, sasiaETeTjereve, shtoNjeNgaNje, type VendiILibrit } from './logjikaEBibliotekes';
import { useLevizjaEReduktuar } from '../kontrata/levizja';
import { MESAZHET, konfirmimiIHeqjes, gjeresiaECelules, kolonatERafit, ndajNeRreshta, ngjyraEShishes, permasatEShishes, pjesaELexuar } from './logjika';

type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; libra: LiberNeRaft[] };
type Veprimi = { liber: LiberNeRaft; hapi: 'veprime' | 'konfirmo' | 'fusha' | 'emri' };
/** The chosen file calls itself something else: asked once, calmly (rule 137). */
type Dyshimi = { liberId: Id; emri: string };
/** Where the download of all the free books stands. */
type Radha = { id: Id; i: number; n: number; titulli: string; ndalet: boolean };
/** A book on the shelf, with the place that colours its ink. */
type NeRaft = { l: LiberNeRaft; vendi: VendiILibrit };

const RAFTI_LARTESIA = 12;
/** How far the bottle sinks into the ledge, so it stands on it. */
const NGULJA = 4;
const ANESORE = HAPESIRA.l;
const HENDEKU = HAPESIRA.s;
const SHISHJA_NE_DORE = 78;
/** Inside the card of the book in hand: its edge, and between the bottle and the words. */
const MBUSHJA_NE_DORE = HAPESIRA.l + 2;
const ZGJIDH_NJE_TJETER = 'Zgjidh një skedar tjetër';

const tekstiGabimit = (e: unknown, rezerva: string): string => meRrugedalje(arsyejaE(e)) ?? rezerva;
/** How the phone's file list is asked. Any type: some Android providers report another type for an EPUB; the store checks the real type from the first
 *  bytes. Android gives only the addresses of the files (`content://`, as another app does, rule 123), and the store copies them one by one. Its list
 *  would copy them all before it answers, in the thread that draws: one that cannot be read (Drive without network) loses the whole choice, and
 *  nobody can say which it was. */
const pyetjaPerSkedare = (multiple: boolean): DocumentPicker.DocumentPickerOptions => ({ type: '*/*', copyToCacheDirectory: Platform.OS !== 'android', multiple, base64: false });
/** Files that are being read out of the picker's copies now, also for a place that was closed meanwhile: nobody clears those copies away. */
let poShtohen = 0;

export function EkraniBiblioteka(p: { depo: Depo; rafti: RaftiFalas; onHap: (liberId: Id) => void; onMbrapa: () => void; onRaftiFalas: () => void; onPlani: () => void; /** A new number: the shelf is read again, without a sign. */ zgjimi?: number; /** Opened by "Shto librin tim": the phone's file list opens by itself, once (rule 141). */ shto?: boolean;
  /** The sheet of this book opens by itself, once (rule 206). */ libri?: Id;
  /** Something ended after the place was closed: the shell reads the shelf again and says it at the figure (rule 204). */ onLajmi?: (l: LajmiPerFiguren) => void }): JSX.Element {
  const { depo, rafti, onHap, onMbrapa, onRaftiFalas, onPlani, zgjimi } = p;
  const { width: gjeresiaEEkranit, fontScale } = useWindowDimensions();
  const width = Math.min(gjeresiaEEkranit, PERMBAJTJA_MAKS);
  const levizjaEReduktuar = useLevizjaEReduktuar();
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  /** What stands on the sign while files are added. */
  const [shtimi, setShtimi] = useState<string | null>(null);
  const [dukeHequr, setDukeHequr] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  /** What went well and would not be seen otherwise: the new bottle stands at the end of the shelf, below what is on the screen. */
  const [lajmi, setLajmi] = useState<{ tekst: string; liber?: { id: Id; titulli: string } } | null>(null);
  const [dyshimi, setDyshimi] = useState<Dyshimi | null>(null);
  const [radha, setRadha] = useState<Radha | null>(null);
  const [perfundimi, setPerfundimi] = useState<string | null>(null);
  const radhaAbort = useRef<AbortController | null>(null);
  const [veprimi, setVeprimi] = useState<Veprimi | null>(null);
  /** Pots, to show "Fusha: ..." in the book sheet; a failed read only means every book says "Vendose në një fushë". */
  const [vazot, setVazot] = useState<VazoNeFushe[]>([]);
  /** The place of each book's ink; null until it is read, or when it could not be: the ink is then grey and nothing is said about it. */
  const [vendet, setVendet] = useState<ReadonlyMap<Id, Vendi> | null>(null);
  const [gabimiFushes, setGabimiFushes] = useState<string | null>(null);
  const [dukeVendosur, setDukeVendosur] = useState(false);
  /** The book's own file: picking it, or downloading it again. One at a time. */
  const [skedariZene, setSkedariZene] = useState<'zgjidh' | 'shkarko' | null>(null);
  const [gabimiSkedarit, setGabimiSkedarit] = useState<string | null>(null);
  const skedariRef = useRef(false);
  const shkarkimiAbort = useRef<AbortController | null>(null);
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  /** Set synchronously, so a second tap before the next render does nothing. */
  const shtimiRef = useRef(false);
  const hiqjaRef = useRef<Id | null>(null); // the book that is being taken off
  const shkarkohetRef = useRef<Id | null>(null); // the book in hand of the download of all
  const vendosjaRef = useRef(false);
  const shenimiRef = useRef(false); // "E mbarova" is being written
  /** What makes the page wait now (`prekja`): 0 is nothing. */
  const pushimi = useRef(0);
  const [dukeShenuar, setDukeShenuar] = useState(false);
  const onLajmi = useRef(p.onLajmi);
  onLajmi.current = p.onLajmi;
  const libraRef = useRef<readonly LiberNeRaft[]>([]);
  if (gjendja.lloji === 'gati') libraRef.current = gjendja.libra;

  useEffect(() => {
    gjalle.current = true;
    return () => { gjalle.current = false; shkarkimiAbort.current?.abort(); radhaAbort.current?.abort(); };
  }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    try {
      const libra = await depo.listoLibrat();
      const [vazotELexuara, vendetELexuara] = await Promise.all([
        depo.listoVazot().catch((e: unknown) => { console.warn('listoVazot dështoi', e); return null; }),
        depo.vendetELibrave().catch((e: unknown) => { console.warn('vendetELibrave dështoi', e); return null; }),
      ]);
      if (gjalle.current && nr === ngarkimi.current) {
        if (vazotELexuara !== null) setVazot(vazotELexuara);
        if (vendetELexuara !== null) setVendet(vendetELexuara);
        setGjendja({ lloji: 'gati', libra });
      }
    } catch (e) {
      console.warn('listoLibrat dështoi', e);
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gabim' });
    }
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);
  // The shelf changed or a day passed while this page is open (the first start of 1.9.0 gives older books their real titles).
  const zgjimiILexuar = useRef(zgjimi);
  useEffect(() => {
    if (zgjimiILexuar.current === zgjimi) return;
    zgjimiILexuar.current = zgjimi;
    void ngarko(false);
  }, [zgjimi, ngarko]);

  /** The + button (rule 207). The files go in one after the other, also when the place is closed meanwhile: then the shell says how it ended. */
  const shto = useCallback(async () => {
    if (shtimiRef.current) return;
    shtimiRef.current = true;
    setMesazhi(null); setLajmi(null);
    /** Nothing came of it. */
    const deshtoi = (tekst: string, teFigura = tekst) => { if (gjalle.current) setMesazhi(tekst); else onLajmi.current?.({ teksti: teFigura, gabim: true }); };
    try {
      let rezultati: DocumentPicker.DocumentPickerResult;
      try {
        rezultati = await DocumentPicker.getDocumentAsync(pyetjaPerSkedare(true));
      } catch (e) {
        if (poShtohen === 0) hiqMbetjetEZgjedhesit();
        deshtoi(tekstiGabimit(e, MESAZHET.gabimZgjedhjeje));
        return;
      }
      if (rezultati.canceled || !rezultati.assets || rezultati.assets.length === 0) return;
      const skedaret = rezultati.assets, n = skedaret.length;
      poShtohen++;
      try {
        const r = await shtoNjeNgaNje(skedaret, new Set(libraRef.current.filter((x) => eshtePaSkedar(x.liber)).map((x) => x.liber.id)), {
          hapi: (i) => { if (!gjalle.current) return; setShtimi(hapiIShtimit(i, n)); if (i === 1) thuaj(hapiIShtimit(i, n)); },
          prano: async (x) => depo.pranoSkedarin(await pergatitSkedarin(x)),
        });
        if (asgjeNukHyri(r)) { const u = fjaliaEDeshtimeve(r.deshtuan); deshtoi(n === 1 ? meRrugedalje(r.deshtuan[0].arsyeja) ?? MESAZHET.gabimShtimi : u, u); return; }
        const u = fjaliaEShtimit(r);
        if (!gjalle.current) { onLajmi.current?.({ teksti: u, gabim: false }); return; }
        setLajmi({ tekst: u, liber: n === 1 && r.liber ? { id: r.liber.id, titulli: r.liber.titulli } : undefined });
        thuaj(u);
        await ngarko(false);
      } finally {
        poShtohen--;
        if (gjalle.current) setShtimi(null);
      }
    } finally {
      shtimiRef.current = false;
    }
  }, [depo, ngarko]);

  const hiq = useCallback(async (l: LiberNeRaft) => {
    if (hiqjaRef.current !== null || shkarkohetRef.current === l.liber.id) return;
    hiqjaRef.current = l.liber.id;
    setDukeHequr(true);
    setMesazhi(null); setLajmi(null);
    try {
      await depo.fshiLiber(l.liber.id);
      if (gjalle.current) { setVeprimi(null); setPerfundimi(null); thuaj(njoftimIHeqjesNgaRafti(l.liber.titulli)); await ngarko(false); }
    } catch (e) {
      if (gjalle.current) { setVeprimi(null); setMesazhi(tekstiGabimit(e, MESAZHET.gabimHeqjeje)); }
    } finally {
      hiqjaRef.current = null;
      if (gjalle.current) setDukeHequr(false);
    }
  }, [depo, ngarko]);

  const vendos = useCallback(async (l: LiberNeRaft, fusha: KodiFushes, nendarja: string) => {
    if (vendosjaRef.current) return;
    vendosjaRef.current = true;
    setDukeVendosur(true);
    setGabimiFushes(null);
    try {
      await depo.shtoVazo({ fusha, nendarja, liberId: l.liber.id });
      if (!gjalle.current) return;
      const u = njoftimIVendosjes(l.liber.titulli, fusha, nendarja);
      setVeprimi(null);
      setMesazhi(null); setLajmi({ tekst: u });
      thuaj(u);
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current) return;
      setGabimiFushes(tekstiGabimit(e, 'Nuk u ruajt. Provo përsëri.'));
    } finally {
      vendosjaRef.current = false;
      if (gjalle.current) setDukeVendosur(false);
    }
  }, [depo, ngarko]);

  /** "E mbarova", or taken back: the reader's own word (rule 38), from the sheet of any book and from the card of the book in hand. */
  const sheno = useCallback(async (l: LiberNeRaft, mbaroi: boolean, ngaFleta: boolean) => {
    if (shenimiRef.current) return;
    shenimiRef.current = true;
    pushimi.current++;
    setDukeShenuar(true);
    setGabimiSkedarit(null);
    let iNjejti = false; // nothing moved under the finger
    try {
      await depo.shenoTeLexuar(l.liber.id, mbaroi ? new Date().toISOString() : null);
      if (!gjalle.current) return;
      const u = njoftimIShenimit(l.liber.titulli, mbaroi);
      if (ngaFleta) setVeprimi(null);
      setMesazhi(null); setLajmi({ tekst: u });
      thuaj(u);
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current) return;
      const g = tekstiGabimit(e, 'Libri nuk u shënua. Provo përsëri.');
      if (ngaFleta) { setGabimiSkedarit(g); iNjejti = true; } else setMesazhi(g);
    } finally {
      shenimiRef.current = false;
      if (gjalle.current) setDukeShenuar(false);
      setTimeout(() => { pushimi.current--; }, iNjejti ? 0 : PRITJA_PAS_NDRYSHIMIT_MS);
    }
  }, [depo, ngarko]);

  /** A touch on the page. While "E mbarova" is written, and a moment after anything that moved the page, it does nothing: it was meant for what stood
   *  there before. */
  const prekja = <A extends unknown[]>(f: (...a: A) => void) => (...a: A): void => { if (pushimi.current === 0) f(...a); };
  const mbyllRreshtin = () => {
    setMesazhi(null); setLajmi(null);
    pushimi.current++;
    setTimeout(() => { pushimi.current--; }, PRITJA_PAS_NDRYSHIMIT_MS);
  };

  // "Shto librin tim" (rule 141): once for this mount, also when the list is closed without a file.
  const uHap = useRef(false);
  useEffect(() => {
    if (!p.shto || uHap.current || gjendja.lloji !== 'gati') return;
    uHap.current = true;
    // A browser opens its file list only shortly after a touch; asked later it says nothing at all, and "Shto" would stay busy.
    if (Platform.OS === 'web' && (globalThis.navigator as { userActivation?: { isActive: boolean } } | undefined)?.userActivation?.isActive === false) return;
    void shto();
  }, [p.shto, gjendja.lloji, shto]);

  /** `zevendeso`: the book has a file already and it was the wrong one. */
  const zgjidhSkedarin = useCallback(async (l: LiberNeRaft, zevendeso = false) => {
    if (skedariRef.current) return;
    skedariRef.current = true;
    setGabimiSkedarit(null);
    try {
      let rezultati: DocumentPicker.DocumentPickerResult;
      try {
        rezultati = await DocumentPicker.getDocumentAsync(pyetjaPerSkedare(false));
      } catch (e) {
        if (poShtohen === 0) hiqMbetjetEZgjedhesit();
        if (gjalle.current) setGabimiSkedarit(tekstiGabimit(e, MESAZHET.gabimShtimi));
        return;
      }
      if (rezultati.canceled || !rezultati.assets || rezultati.assets.length === 0) return;
      if (gjalle.current) setSkedariZene('zgjidh');
      try {
        const skedari = await pergatitSkedarin(rezultati.assets[0]);
        if (zevendeso) await depo.zevendesoSkedarin(l.liber.id, skedari);
        else await depo.vendosSkedarin(l.liber.id, skedari);
        const neSkedar = await Promise.resolve().then(() => depo.titulliNeSkedar(l.liber.id)).catch((e: unknown) => { console.warn('titulliNeSkedar dështoi', e); return null; });
        if (!gjalle.current) return;
        const emri = emriNdryshe(l.liber, neSkedar, skedari.emri), u = njoftimIZgjedhjesSeSkedarit(l.liber.titulli);
        setVeprimi(null);
        setPerfundimi(null); // what did not come before is told by the shelf itself
        setDyshimi(emri === null ? null : { liberId: l.liber.id, emri });
        setMesazhi(null); setLajmi(emri === null ? { tekst: u } : null); // the question says it otherwise
        thuaj(u);
        setSkedariZene(null); // the question above must not look busy while the shelf is read
        await ngarko(false);
      } catch (e) {
        if (!gjalle.current) return;
        setGabimiSkedarit(tekstiGabimit(e, MESAZHET.gabimShtimi));
      } finally {
        if (gjalle.current) setSkedariZene(null);
      }
    } finally {
      skedariRef.current = false;
    }
  }, [depo, ngarko]);

  const shkarkoPerseri = useCallback(async (l: LiberNeRaft) => {
    if (skedariRef.current) return;
    skedariRef.current = true;
    setGabimiSkedarit(null);
    setSkedariZene('shkarko');
    const ac = new AbortController();
    shkarkimiAbort.current = ac;
    try {
      await rafti.shkarkoPerseri(l.liber, ac.signal);
      if (!gjalle.current) return;
      // Closed during the download: the file may have been attached anyway, so the shelf is read again either way.
      if (ac.signal.aborted) { await ngarko(false); return; }
      const u = njoftimIShkarkimitPerseri(l.liber.titulli);
      setVeprimi(null);
      setPerfundimi(null);
      setMesazhi(null); setLajmi({ tekst: u });
      thuaj(u);
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current) return;
      if (ac.signal.aborted) { await ngarko(false); return; }
      setGabimiSkedarit(tekstiGabimit(e, 'Libri nuk u shkarkua. Provo përsëri.'));
    } finally {
      if (shkarkimiAbort.current === ac) shkarkimiAbort.current = null;
      skedariRef.current = false;
      if (gjalle.current) setSkedariZene(null);
    }
  }, [rafti, ngarko]);

  const shkarkoTeGjitha = useCallback(async (libra: readonly LiberNeRaft[]) => {
    if (skedariRef.current) return;
    skedariRef.current = true;
    const ac = new AbortController();
    radhaAbort.current = ac;
    setPerfundimi(null); setMesazhi(null); setLajmi(null);
    const per = libra.filter((x) => mundetTeShkarkohetPerseri(x.liber)).map((x) => x.liber);
    try {
      const r = await shkarkoNjeNgaNje(per, {
        hapi: (i, l) => {
          shkarkohetRef.current = l.id;
          if (!gjalle.current) return;
          setRadha({ id: l.id, i, n: per.length, titulli: l.titulli, ndalet: false });
          thuaj(`Po shkarkohet ${hapiIShkarkimit(i, per.length)}: «${l.titulli}».`);
        },
        // Taken off the shelf, or being taken off right now: bringing its file would bring the book back.
        ende: async (l) => hiqjaRef.current !== l.id && (await depo.listoLibrat()).some((x) => x.liber.id === l.id && mundetTeShkarkohetPerseri(x.liber)),
        shkarko: (l) => rafti.shkarkoPerseri(l, ac.signal),
        pas: async () => { if (gjalle.current) await ngarko(false); },
      }, ac.signal);
      if (!gjalle.current) return;
      const u = fjaliaEPerfundimit(r);
      setPerfundimi(u);
      thuaj(u);
      await ngarko(false);
    } finally {
      if (radhaAbort.current === ac) radhaAbort.current = null;
      shkarkohetRef.current = null;
      skedariRef.current = false;
      if (gjalle.current) setRadha(null);
    }
  }, [depo, rafti, ngarko]);

  const ndalo = useCallback(() => {
    radhaAbort.current?.abort();
    setRadha((x) => (x === null ? null : { ...x, ndalet: true }));
  }, []);

  /** Closing the sheet during a download stops the download; while the file is being copied it waits. */
  const mbyllFleten = useCallback(() => {
    if (hiqjaRef.current || shenimiRef.current) return;
    if (shkarkimiAbort.current) shkarkimiAbort.current.abort();
    else if (skedariRef.current && !radhaAbort.current) return; // the download of all books goes on behind any sheet
    setGabimiSkedarit(null);
    setVeprimi(null);
    setDyshimi(null);
  }, []);

  // Android back closes the open sheet or confirmation instead of leaving the Library.
  const fletaHapur = veprimi !== null || dyshimi !== null;
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!vendosjaRef.current) mbyllFleten();
      return true;
    });
    return () => ab.remove();
  }, [fletaHapur, mbyllFleten]);

  const kolonat = kolonatERafit(width, fontScale);
  const gjeresiaCelules = gjeresiaECelules(width, kolonat, ANESORE, HENDEKU);
  const libra = gjendja.lloji === 'gati' ? gjendja.libra : null;
  const neDore = useMemo(() => libriNeDore(libra ?? []), [libra]);
  const paSkedarFalas = useMemo(() => (libra ?? []).filter((x) => mundetTeShkarkohetPerseri(x.liber)).length, [libra]);
  const vendiI = useCallback((l: LiberNeRaft): VendiILibrit => (vendet === null ? undefined : vendet.get(l.liber.id) ?? null), [vendet]);
  const rreshtat = useMemo(() => {
    const neRaft = (libra ?? []).filter((_, i) => i !== neDore).map((l): NeRaft => ({ l, vendi: vendiI(l) }));
    return ndajNeRreshta(neRaft, kolonat);
  }, [libra, neDore, kolonat, vendiI]);
  // The next thing begins: the line about the last one goes.
  const hapVeprimet = useCallback((l: LiberNeRaft) => { setGabimiSkedarit(null); setMesazhi(null); setLajmi(null); setVeprimi({ liber: l, hapi: 'veprime' }); }, []);
  // Sent here for this book, which has no file to open (rule 206): its sheet, once.
  const fletaEHapur = useRef<Id | null>(null);
  useEffect(() => {
    if (!p.libri || fletaEHapur.current === p.libri || libra === null) return;
    fletaEHapur.current = p.libri;
    const l = libra.find((x) => x.liber.id === p.libri);
    if (l) hapVeprimet(l);
  }, [p.libri, libra, hapVeprimet]);
  /** The book of the open sheet, as the shelf has it now (its name may have changed meanwhile). */
  const iHapur = veprimi === null ? null : libra?.find((x) => x.liber.id === veprimi.liber.liber.id) ?? veprimi.liber;

  const tePlani = <Rresht ikona="plani" titulli="Plani i zhvillimit" vlera="7 fusha" shigjete onPress={prekja(onPlani)} etiketa="Plani i zhvillimit. 7 fusha." />;
  const teLibraFalas = <Rresht ikona="libri" titulli="Libra falas" nentitulli="Gutenberg dhe Wikisource" shigjete onPress={prekja(onRaftiFalas)} etiketa="Libra falas. Gutenberg dhe Wikisource." />;
  const rruget = (
    <Grupi>
      {teLibraFalas}
      {tePlani}
      <Rresht ikona="skedari" titulli="Shto nga telefoni" nentitulli="PDF ose EPUB, një ose disa; mbeten në telefon" onPress={prekja(() => void shto())} zene={shtimi !== null} etiketa="Shto libra nga telefoni. PDF ose EPUB, një ose disa njëherësh. Skedarët mbeten në telefon." />
    </Grupi>
  );
  const kreu = libra !== null && (
    <View style={s.kreu}>
      {radha !== null ? (
        <View style={s.radha}>
          <View style={s.radhaTekst}>
            <Text style={faqja.teksti}>{hapiIShkarkimit(radha.i, radha.n)}</Text>
            <Text style={faqja.vogel}>{radha.titulli}</Text>
          </View>
          <ActivityIndicator color={NGJYRA.vije} />
          <Butoni tekst={radha.ndalet ? PO_NDALET : NDALO} etiketa="Ndalo shkarkimin" onPress={ndalo} caktivizuar={radha.ndalet} />
        </View>
      ) : paSkedarFalas > 0 ? (
        <Grupi><Rresht ikona="shkarko" titulli={butoniITeGjitheve(paSkedarFalas)} onPress={prekja(() => void shkarkoTeGjitha(libra))} caktivizuar={skedariZene !== null} /></Grupi>
      ) : null}
      {perfundimi !== null && radha === null && <Njoftimi tekst={perfundimi} lloji="qete" />}
      {neDore !== null && <NeDore x={{ l: libra[neDore], vendi: vendiI(libra[neDore]) }} gjeresia={width} levizjaEReduktuar={levizjaEReduktuar} onHap={prekja(onHap)} onVeprime={prekja(hapVeprimet)} onMbarova={prekja((l: LiberNeRaft) => void sheno(l, true, false))} dukeShenuar={dukeShenuar} />}
      {rreshtat.length > 0 && <Seksion titulli="Rafti" djathtas={neDore === null ? sasiaELibrave(libra.length) : sasiaETeTjereve(libra.length - 1)} />}
    </View>
  );

  return (
    <View style={faqja.ekrani}>
      <View
        style={faqja.pjesaKryesore}
        importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={fletaHapur}
      >
        <Koka titulli="Biblioteka" onMbrapa={onMbrapa} djathtas={<ButonIkone ikona="plus" etiketa="Shto një libër" ndihme="PDF ose EPUB nga telefoni, një ose disa njëherësh. Skedarët mbeten në telefon" onPress={() => void shto()} caktivizuar={shtimi !== null || gjendja.lloji !== 'gati'} />} />
        {mesazhi !== null ? <RreshtiILajmit tekst={mesazhi} gabim onMbyll={mbyllRreshtin} /> : lajmi !== null && shtimi === null && (
          <RreshtiILajmit tekst={lajmi.tekst} liber={lajmi.liber} onLexo={onHap} onMbyll={mbyllRreshtin} />
        )}
        {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa="Po hapet rafti…" forma="rafti" sa={kolonat * 2} /></View>}
        {gjendja.lloji === 'gabim' && (
          <View style={s.plot}>
            <Gabimi tekst={MESAZHET.gabimNgarkimi} onProvo={() => void ngarko(true)} neQender />
            <View style={s.fundi}><Grupi>{teLibraFalas}{tePlani}</Grupi></View>
          </View>
        )}
        {gjendja.lloji === 'gati' && gjendja.libra.length === 0 && (
          <Bosh pamja={(ngushte) => <RaftiBosh ngushte={ngushte} onShto={() => void shto()} />} titulli={BOSH_BIBLIOTEKA.titulli} teksti={BOSH_BIBLIOTEKA.teksti} veprimi={{ etiketa: BOSH_BIBLIOTEKA.veprimi, onPress: () => void shto() }} tjetri={{ etiketa: BOSH_BIBLIOTEKA.tjetri, onPress: onRaftiFalas }} pas={<Grupi>{tePlani}</Grupi>} />
        )}
        {gjendja.lloji === 'gati' && gjendja.libra.length > 0 && (
          <FlatList
            key={`kolonat-${kolonat}`}
            data={rreshtat}
            keyExtractor={(r) => r.map((x) => x.l.liber.id).join('|')}
            ListHeaderComponent={kreu || undefined}
            ListFooterComponent={rruget}
            contentContainerStyle={s.lista}
            initialNumToRender={6}
            windowSize={7}
            removeClippedSubviews
            renderItem={({ item }) => (
              <Rafti librat={item} gjeresia={gjeresiaCelules} rreshtaTitulli={fontScale > 1.3 ? 5 : 3} levizjaEReduktuar={levizjaEReduktuar} onHap={prekja(onHap)} onVeprime={prekja(hapVeprimet)} />
            )}
          />
        )}
        {shtimi !== null && (
          <View style={s.shtimi} accessibilityRole="alert">
            <ActivityIndicator color={NGJYRA.vije} />
            <Text style={[faqja.teksti, s.shtimiTekst]}>{shtimi}</Text>
          </View>
        )}
      </View>
      {veprimi !== null && iHapur !== null && (veprimi.hapi === 'veprime' || veprimi.hapi === 'konfirmo') && (
        <FletaELibrit
          veprimi={{ ...veprimi, liber: iHapur }}
          vendi={vendiI(iHapur)}
          zene={dukeHequr}
          etiketaEFushes={etiketaEVeprimitTeFusha(vazoELibrit(vazot, iHapur.liber.id))}
          etiketaPerLexues={etiketaEVeprimitTeFusha(vazoELibrit(vazot, iHapur.liber.id), true)}
          kaVend={vazoELibrit(vazot, iHapur.liber.id) !== undefined}
          paSkedar={eshtePaSkedar(iHapur.liber)}
          vetjak={!iHapur.liber.burimi && iHapur.liber.lloji !== 'leter'}
          radha={radha === null ? null : radha.id === iHapur.liber.id ? 'ky' : 'tjeter'}
          onZevendeso={() => void zgjidhSkedarin(iHapur, true)}
          mundShkarkim={mundetTeShkarkohetPerseri(iHapur.liber)}
          dukeShenuar={dukeShenuar}
          onSheno={() => void sheno(iHapur, iHapur.liber.mbaruar === null, true)}
          skedariZene={skedariZene}
          gabimiSkedarit={gabimiSkedarit}
          onZgjidhSkedarin={() => void zgjidhSkedarin(iHapur)}
          onShkarkoPerseri={() => void shkarkoPerseri(iHapur)}
          onMbyll={mbyllFleten}
          onFusha={() => { setGabimiFushes(null); setVeprimi({ liber: iHapur, hapi: 'fusha' }); }}
          onEmri={() => setVeprimi({ liber: iHapur, hapi: 'emri' })}
          onKonfirmo={() => setVeprimi({ liber: iHapur, hapi: 'konfirmo' })}
          onHiq={() => void hiq(iHapur)}
        />
      )}
      {dyshimi !== null && (() => {
        const l = libra?.find((x) => x.liber.id === dyshimi.liberId);
        if (l === undefined) return null;
        return (
          <Fleta
            onMbyll={mbyllFleten}
            titulli={l.liber.titulli}
            rreshtaMaks={3}
            fundi={(
              <>
                {gabimiSkedarit !== null && <Njoftimi tekst={gabimiSkedarit} />}
                <Cifti>
                  <Butoni tekst={skedariZene === 'zgjidh' ? 'Po shtohet skedari…' : ZGJIDH_TJETRIN} etiketa={ZGJIDH_TJETRIN} onPress={() => void zgjidhSkedarin(l, true)} zene={skedariZene === 'zgjidh'} />
                  <Butoni tekst={ESHTE_KY} lloji="kryesor" onPress={mbyllFleten} caktivizuar={skedariZene !== null} />
                </Cifti>
              </>
            )}
          >
            <Pyetja tekst={pyetjaEEmrit(dyshimi.emri)} />
          </Fleta>
        );
      })()}
      {veprimi !== null && iHapur !== null && veprimi.hapi === 'emri' && (
        <FletaEEmrit depo={depo} liber={iHapur.liber} onMbyll={() => setVeprimi(null)} onRuajtur={(l) => { thuaj(njoftimIEmrit(l.titulli)); if (gjalle.current) { setVeprimi(null); setLajmi(null); void ngarko(false); } }} />
      )}
      {veprimi !== null && iHapur !== null && veprimi.hapi === 'fusha' && (
        <FletaEFushes
          titulli={iHapur.liber.titulli}
          aktuale={(() => { const v = vazoELibrit(vazot, iHapur.liber.id); return v ? { fusha: v.vazo.fusha, nendarja: v.vazo.nendarja } : null; })()}
          zene={dukeVendosur}
          gabimi={gabimiFushes}
          onMbyll={() => { if (!vendosjaRef.current) setVeprimi(null); }}
          onZgjidh={(fusha, nendarja) => void vendos(iHapur, fusha, nendarja)}
        />
      )}
    </View>
  );
}

/** Of the screen: the line over the shelf never takes more, whatever it says and however large the text is. What is left of it scrolls in its place. */
const PJESA_E_RRESHTIT = 0.34;
/** What just happened, between the header and the shelf, so it is in sight wherever the shelf stands. The way on, when there is one, or a cross that
 *  gives its room back. */
function RreshtiILajmit(p: { tekst: string; gabim?: boolean; liber?: { id: Id; titulli: string }; onLexo?: (id: Id) => void; onMbyll: () => void }): JSX.Element {
  const { height } = useWindowDimensions();
  const { liber } = p;
  return (
    <View style={[faqja.nenKoke, s.lajmi]}>
      <ScrollView style={[s.lajmiTekst, { maxHeight: Math.round(height * PJESA_E_RRESHTIT) }]}><Njoftimi tekst={p.tekst} lloji={p.gabim ? 'gabim' : 'qete'} /></ScrollView>
      {liber !== undefined ? <Butoni tekst="Lexo" etiketa={`Lexo «${liber.titulli}»`} onPress={() => p.onLexo?.(liber.id)} />
        : <ButonIkone ikona="mbyll" etiketa="Mbyll njoftimin" onPress={p.onMbyll} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.lajmiKryqi} />}
    </View>
  );
}

/** The book in hand: the one read last and not finished. The first thing on the page, with the one thing to do. */
function NeDore(p: { x: NeRaft; /** Of the page, for the size of the name. */ gjeresia: number; levizjaEReduktuar: boolean; onHap: (id: Id) => void; onVeprime: (l: LiberNeRaft) => void; onMbarova: (l: LiberNeRaft) => void; dukeShenuar: boolean }): JSX.Element {
  const { l, vendi } = p.x;
  const { fontScale } = useWindowDimensions();
  const nen = [l.liber.autori?.trim(), gjendjaNeRaft(l).tekst].filter(Boolean).join(' · ');
  const vendiIEmrit = p.gjeresia - 2 * ANESORE - 3 * MBUSHJA_NE_DORE - SHISHJA_NE_DORE - HAPESIRA.xl;
  return (
    <View style={s.neDore}>
      <Pressable
        onPress={() => p.onHap(l.liber.id)}
        onLongPress={() => p.onVeprime(l)}
        accessibilityRole="button"
        accessibilityLabel={etiketaNeRaft(l, vendi)}
        style={({ pressed }) => [s.neDoreHap, pressed && SHTYPUR]}
      >
        <Shishja pjesa={pjesaELexuar(l.pozicioni)} ngjyra={ngjyraEShishes(vendi)} gjeresia={SHISHJA_NE_DORE} levizjaEReduktuar={p.levizjaEReduktuar} />
        <View style={s.neDoreTekst}>
          <Text style={s.neDoreTitull} numberOfLines={3} maxFontSizeMultiplier={shkallaPerFjalen(l.liber.titulli, SHKRONJA.madhesi.l, vendiIEmrit)}>{l.liber.titulli}</Text>
          <Text style={faqja.vogel}>{nen}</Text>
          <View style={s.lexo}><Text style={s.lexoTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>Lexo</Text></View>
        </View>
      </Pressable>
      {/* Beside the touch that opens the book, not inside it. Under "Lexo", or from the edge of the card when large words need the room. */}
      {eshteNeFund(l) && (
        <View style={[s.neDoreMbarova, fontScale > SHKALLA_MAKS && { paddingLeft: MBUSHJA_NE_DORE }]}>
          <Butoni tekst={E_MBAROVA} ikona="po" etiketa={`${E_MBAROVA} «${l.liber.titulli}»`} onPress={() => p.onMbarova(l)} caktivizuar={p.dukeShenuar} />
        </View>
      )}
      <ButonIkone ikona="tripika" etiketa={`Më shumë për «${l.liber.titulli}»`} onPress={() => p.onVeprime(l)} pafund stili={s.tripikaNeDore} />
    </View>
  );
}

/** One row of the shelf: the bottles side by side on one continuous stone ledge. */
function Rafti(p: { librat: NeRaft[]; gjeresia: number; /** Large text needs more lines for the same name. */ rreshtaTitulli: number; levizjaEReduktuar: boolean; onHap: (id: Id) => void; onVeprime: (l: LiberNeRaft) => void }): JSX.Element {
  const { gjeresia: gj } = p;
  const sh = permasatEShishes(gj);
  return (
    <View style={s.rafti}>
      <View style={[s.guri, { top: sh.lartesia - NGULJA, height: RAFTI_LARTESIA }]} />
      <View style={s.rreshti}>
        {p.librat.map(({ l, vendi }) => {
          const paSkedar = eshtePaSkedar(l.liber);
          const gjendja = gjendjaNeRaft(l);
          return (
            <View key={l.liber.id} style={{ width: gj }}>
              <Pressable
                onPress={() => (prekjaELibrit(l.liber) === 'lexo' ? p.onHap(l.liber.id) : p.onVeprime(l))}
                onLongPress={() => p.onVeprime(l)}
                accessibilityRole="button"
                accessibilityLabel={etiketaNeRaft(l, vendi)}
                style={({ pressed }) => [s.qeliza, pressed && SHTYPUR]}
              >
                <View style={[{ height: sh.lartesia + RAFTI_LARTESIA - NGULJA }, paSkedar && s.zbehur]}>
                  <Shishja pjesa={pjesaELexuar(l.pozicioni)} ngjyra={ngjyraEShishes(vendi)} gjeresia={sh.gjeresia} levizjaEReduktuar={p.levizjaEReduktuar} />
                </View>
                <Text style={s.titulliLibrit} numberOfLines={p.rreshtaTitulli}>{l.liber.titulli}</Text>
                <View style={s.gjendja}>
                  {gjendja.lexuar && <Ikona emri="po" madhesia={14} ngjyra={NGJYRA.duart} />}
                  <Text style={faqja.vogel}>{gjendja.tekst}</Text>
                </View>
              </Pressable>
              <ButonIkone ikona="tripika" etiketa={`Më shumë për «${l.liber.titulli}»`} onPress={() => p.onVeprime(l)} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.tripika} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

function FletaELibrit(p: { /** An own book: its file may be changed. */ vetjak: boolean; /** The download of all books runs, and this book is the one in hand or another. */ radha: 'ky' | 'tjeter' | null; onZevendeso: () => void; veprimi: Veprimi; vendi: VendiILibrit; zene: boolean; paSkedar: boolean; mundShkarkim: boolean; skedariZene: 'zgjidh' | 'shkarko' | null; gabimiSkedarit: string | null; onZgjidhSkedarin: () => void; onShkarkoPerseri: () => void; etiketaEFushes: string; etiketaPerLexues: string; kaVend: boolean; onMbyll: () => void; dukeShenuar: boolean; onSheno: () => void; onFusha: () => void; onEmri: () => void; onKonfirmo: () => void; onHiq: () => void }): JSX.Element {
  const { liber, pozicioni } = p.veprimi.liber;
  const { titulli } = liber;
  const ndalur = p.skedariZene !== null || p.dukeShenuar;
  const skedaretZene = p.radha !== null; // one file at a time
  const boja = fjaliaEBojes(p.vendi);
  if (p.veprimi.hapi === 'konfirmo') {
    return (
      <Fleta
        onMbyll={p.onMbyll}
        hapi="konfirmo"
        fundi={(
          <Cifti>
            <Butoni tekst="Anulo" onPress={p.onMbyll} caktivizuar={p.zene} />
            <Butoni tekst={p.zene ? 'Po hiqet…' : 'Hiqe'} etiketa="Hiqe" lloji="rrezik" onPress={p.onHiq} zene={p.zene} caktivizuar={p.radha === 'ky'} />
          </Cifti>
        )}
      >
        <Pyetja
          tekst={konfirmimiIHeqjes(titulli, {
            perqind: pjesaELexuar(pozicioni), mbaruar: liber.mbaruar !== null, kaIde: p.vendi === undefined ? undefined : p.vendi !== null,
            skedari: liber.burimi ? 'falas' : p.vetjak && !p.paSkedar ? 'imi' : null, kaVendNePlan: p.kaVend,
          })}
        />
      </Fleta>
    );
  }
  return (
    <Fleta
      onMbyll={p.onMbyll}
      titulli={titulli}
      rreshtaMaks={5}
      hapi="veprime"
      fundi={(
        <>
          {p.gabimiSkedarit !== null && <Njoftimi tekst={p.gabimiSkedarit} />}
          <Butoni tekst="Anulo" onPress={p.onMbyll} />
        </>
      )}
    >
      {!!liber.autori?.trim() && <Text style={faqja.vogel}>{liber.autori.trim()}</Text>}
      {boja !== null && <View style={s.boja}><PikaEBojes ngjyra={ngjyraEShishes(p.vendi)} /><Text style={[faqja.vogel, s.bojaTekst]}>{boja}</Text></View>}
      {p.paSkedar && <Shpjegim>Ky libër nuk ka skedar në këtë telefon.</Shpjegim>}
      <View>
        {p.paSkedar && <Rresht ikona="skedari" titulli={p.skedariZene === 'zgjidh' ? 'Po shtohet skedari…' : 'Zgjidh skedarin'} etiketa="Zgjidh skedarin" onPress={p.onZgjidhSkedarin} caktivizuar={skedaretZene || p.skedariZene === 'shkarko'} zene={p.skedariZene === 'zgjidh'} />}
        {p.paSkedar && p.mundShkarkim && <Rresht ikona="shkarko" titulli={p.skedariZene === 'shkarko' ? 'Po shkarkohet…' : 'Shkarko përsëri'} etiketa="Shkarko përsëri" onPress={p.onShkarkoPerseri} caktivizuar={skedaretZene || p.skedariZene === 'zgjidh'} zene={p.skedariZene === 'shkarko'} pas={p.skedariZene === 'shkarko' ? <ActivityIndicator color={NGJYRA.vije} /> : undefined} />}
        <Rresht ikona="po" titulli={liber.mbaruar === null ? E_MBAROVA : NUK_E_KAM_MBARUAR} onPress={p.onSheno} caktivizuar={ndalur} />
        <Rresht ikona="ndrysho" titulli="Ndrysho titullin" etiketa={`Ndrysho titullin ose autorin e librit «${titulli}»`} onPress={p.onEmri} caktivizuar={ndalur} />
        <Rresht ikona="plani" titulli={p.etiketaEFushes} etiketa={p.etiketaPerLexues} onPress={p.onFusha} caktivizuar={ndalur} />
        <Rresht ikona="hiq" titulli="Hiqe nga rafti" etiketa={`Hiqe «${titulli}» nga rafti`} rrezik onPress={p.onKonfirmo} caktivizuar={ndalur || p.radha === 'ky'} />
        {!p.paSkedar && p.vetjak && <Rresht ikona="skedari" titulli={p.skedariZene === 'zgjidh' ? 'Po shtohet skedari…' : ZGJIDH_NJE_TJETER} etiketa={ZGJIDH_NJE_TJETER} qete onPress={p.onZevendeso} caktivizuar={skedaretZene} zene={p.skedariZene === 'zgjidh'} />}
      </View>
    </Fleta>
  );
}

/** The empty library: the stone ledge of the shelf with one bottle still to be filled. A tap on it adds a book, like the button below; the
 *  screen reader hears only the button. */
function RaftiBosh(p: { ngushte: boolean; onShto: () => void }): JSX.Element {
  return (
    <Pressable onPress={p.onShto} focusable={false} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={({ pressed }) => [s.raftiBosh, pressed && SHTYPUR]}>
      <View style={s.shishjaBosh}><Shishja pjesa={0} ngjyra={NGJYRA.vijeZbehte} gjeresia={p.ngushte ? 48 : 74} bosh levizjaEReduktuar /></View>
      <View style={[s.guri, s.guriBosh]} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  radha: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.m, paddingVertical: HAPESIRA.s },
  radhaTekst: { flexGrow: 1, flexShrink: 1, flexBasis: 120, minWidth: 0, gap: 2 },
  lajmi: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.m },
  lajmiTekst: { flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0 },
  /** The touch keeps its size; its empty edges give the words the room. */
  lajmiKryqi: { marginHorizontal: -HAPESIRA.s },
  plot: { flex: 1 },
  boja: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  bojaTekst: { flexShrink: 1 },
  lista: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: ANESORE, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.xxl * 2 },
  kreu: { gap: HAPESIRA.xl, paddingBottom: HAPESIRA.l },
  fundi: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: ANESORE, paddingBottom: HAPESIRA.l },
  neDore: { borderRadius: RREZE.l, backgroundColor: NGJYRA.nateLart },
  neDoreHap: { flexDirection: 'row', alignItems: 'center', gap: MBUSHJA_NE_DORE, padding: MBUSHJA_NE_DORE },
  neDoreMbarova: { alignItems: 'flex-start', paddingLeft: 2 * MBUSHJA_NE_DORE + SHISHJA_NE_DORE, paddingRight: MBUSHJA_NE_DORE, paddingBottom: MBUSHJA_NE_DORE },
  neDoreTekst: { flex: 1, minWidth: 0, gap: HAPESIRA.xs, alignItems: 'flex-start' },
  neDoreTitull: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.l, lineHeight: 27, paddingRight: HAPESIRA.xl },
  lexo: { minHeight: PREKJA_MIN - 4, justifyContent: 'center', marginTop: HAPESIRA.s, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.krem },
  lexoTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  tripikaNeDore: { position: 'absolute', top: HAPESIRA.xs, right: HAPESIRA.xs },
  rafti: { marginBottom: HAPESIRA.xl },
  rreshti: { flexDirection: 'row', gap: HENDEKU, alignItems: 'flex-start' },
  guri: {
    position: 'absolute', left: 0, right: 0, borderRadius: RREZE.s / 2, backgroundColor: NGJYRA.nateLart,
    borderTopWidth: 1, borderTopColor: NGJYRA.vijeHolle, borderBottomWidth: 3, borderBottomColor: NGJYRA.nateThelle,
  },
  raftiBosh: { width: 220, alignItems: 'center', marginBottom: HAPESIRA.s },
  shishjaBosh: { zIndex: 1, marginBottom: -NGULJA },
  guriBosh: { position: 'relative', alignSelf: 'stretch', height: RAFTI_LARTESIA },
  // Only the bottle is dimmed, never the text (lesson 49).
  zbehur: { opacity: 0.4 },
  qeliza: { alignItems: 'center', minHeight: PREKJA_MIN },
  titulliLibrit: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.s, lineHeight: 20, textAlign: 'center', marginTop: HAPESIRA.s, paddingHorizontal: 2 },
  gjendja: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.xs },
  tripika: { position: 'absolute', top: -HAPESIRA.m, right: -HAPESIRA.s },
  shtimiTekst: { flexShrink: 1 },
  shtimi: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.l, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, borderWidth: 1, borderColor: NGJYRA.vijeHolle, padding: HAPESIRA.l, minHeight: PREKJA_MIN },
});
