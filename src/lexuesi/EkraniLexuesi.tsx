import { useCallback, useEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react';
import { Animated, AppState, BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import type { Id, Ide, Pozicioni, Seanca } from '../kontrata/modeli';
import { CILESIMET_BAZE, GJATESIA_MAKS_SHENIMIT, GabimDepoje, type CilesimetLeximit, type Depo, type IdeNeThesar, type TemaLeximit } from '../kontrata/depo';
import type { VendiNeLiber } from '../kontrata/navigimi';
import type { Vendi } from '../kontrata/mesazhet';
import { DRAFTI_U_KTHYE, hiqDraftin, kaloDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import { GABIM_JO_LIBER, VENDET, bashkoPerZe, ditaVendore, paProvoPerseri, shkallaPerFjalen } from '../kontrata/ndihmese';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHyrja, useLevizjaEReduktuar, useLexuesiIEkranit } from '../kontrata/levizja';
import { shenoLibrin } from '../kontrata/matjet';
import { ButonIkone, Butoni, Celesi, Cifti, Gabimi, Ikona, Njoftimi as Lajmerimi, PikaEBojes, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { dridh } from '../kontrata/dridhja';
import { thuaj, useTheksi, useThene } from '../kontrata/zeri';
import { Host } from './Host';
import { NjoftimiIKapjes, PilulaEKapjes } from './Kapja';
import { ButoniIKthimit, KeshillaEKapjes, NjoftimiIVogel, hynNeDyRreshta } from './Poshte';
import { FletaEIdese } from './FletaEIdese';
import { FletaEPermbajtjes } from './FletaEPermbajtjes';
import { PyetjaEFjalekalimit } from './Fjalekalimi';
import { LIBER_I_SKANUAR, type Etiketat } from './pdf';
import type { HostiLexuesit } from './host.types';
import { nisKercimin, pasVendit, tekstiIKthimit, type Kthimi } from './kthimi';
import { rreshtatEPermbajtjes, type RreshtiIPermbajtjes } from './permbajtja';
import { krijoEkraninZgjuar } from './zgjuar';
import {
  AFATI_NJOFTIMIT_MS, AFATI_NJOFTIMIT_ME_ZE_MS, AFATI_RUAJTJES_MS, AFATI_I_MBARIMIT_MS, AFATI_I_SKAJIT_MS, BUTONI_I_MBARIMIT, FJALIA_U_HOQ, GABIM_MBARIMI, RUAJTJA_E_SEANCES_MS, eshteEKapur, fillimiIFjalise, gabimiPerLibrin, njoftimIKalimit, ofrohetMbarimi, tekstetENjoftimit, tekstiIMbarimit, tekstiISkajit, zgjidhetNeBiblioteke, VONESA_E_NJOFTIMIT_MS, vendiIKercimit, GABIM_AFATI, GABIM_KAPJA, GABIM_LEXIMI, LEXIMI_U_RUAJT, GABIM_SHENIMI, GABIM_ZHBERJA, GABIM_ZHVENDOSJA, FJALIA_U_ZGJODH, mesazhiIShkrimit, tekstiShikoPiken, NJOFTIMI_LARTESIA_FILLESTARE, KESHILLA_LARTESIA_FILLESTARE, PILULA, vendiIKeshilles, vendiIPilules, GABIM_DEPOJA, GABIM_EPUB_I_PAVLEFSHEM, GABIM_FAQJA, GABIM_JO_NE_RAFT, GABIM_LEXUESI_MBYLLUR, pengesaPaSkedar, TEMAT,
  SEANCA_KARTA_MIN_SEKONDA, UDHETIMI_BOSH, aktivitet, krijoIdSeance, ndertoSeancen, nisSeancen, plan, sekondatAktive, sfond, tekstetESeances, udhetimiPasPozicionit,
  celesiPozicionit, detajiGabimit, duhetRuajtur, gjeneroMesazhet, kontrolloMadhesine, krijoPamjen, kufijteEMadhesise, llojiNgaBase64, cilaMbyllet, mesazhiShko, ngjyraEVendit, shenjatNgaIdete, shenjatPdf, tekstiNumritTeIdeve, vendiIHapjes,
  mesazhiGabimit, mundetProvohet, ndryshimiMadhesise, ngjyratETemes, parsoMesazhin, pozicioniFillestar, pozicioniNgaMesazhi,
  type PjesaQeMbyllet, duhetDridhur, cilesimetEHapjes, cilesimetPasNdryshimit, nisTani, ruajHapjenFillestare, tekstiMadhesise, vendiPerShirit, vleraEMadhesise,
  type KutiaEZgjedhjes, type LlojiSkedarit, type MesazhNgaFaqja, type MesazhPerFaqen, type Vazhdimi, type Akumulatori, type NgjyratTemes, type UdhetimiISeances, type VendiIHapjes, VENDI_NUK_U_GJET,
} from './logjika';
import { ngarkoFaqen } from './skedaret';

type Faza = 'ngarkim' | 'gati' | 'mungon' | 'gabim';
type PozMesazh = Extract<MesazhNgaFaqja, { t: 'pozicioni' }>;
const AFATI_MS = 30_000; // longest silence while waiting for the reader page, or for the book to open (restarted on every sign of progress)
const AFATI_MAKS_MS = 180_000; // overall ceiling for opening, however much progress there is
const AFATI_I_PERMBAJTJES_MS = 10_000; // the chapters did not come: the sheet says so instead of waiting on

/** `kuti`: where the sentence sits in the reading area (concept 6); without it the pill waits at the bottom of the area. */
type Zgjedhja = { teksti: string; faqja: number | null; cfi: string | null; kuti?: KutiaEZgjedhjes; fjalia?: true; vazhdon?: Vazhdimi; prere?: true; palexueshme?: true };
/** `nga`: the sentence had been caught before and nothing new was stored; null when it lives in this very place, else the place it came from. */
type Njoftimi = { ideId: Id; vendi: Vendi; nga?: Vendi | null };

/** The gesture is learnt, in this book and in every other (rule 119). */
function shenoTeMesuar(depo: Depo): void {
  void nisTani(() => depo.ndryshoPreferencat({ kapjaUMesua: new Date().toISOString() })).catch((e: unknown) => console.warn('lexuesi: këshilla nuk u shënua:', detajiGabimit(e)));
}

export function EkraniLexuesi(p: { depo: Depo; liberId: Id; te?: VendiNeLiber; /** A new number: another app opened this same book once more (rule 123). */ hera?: number; onMbyll: () => void; /** Rule 129: leaves for the figure, to see the drop. */ onFigura?: () => void;
  /** To this book's sheet in Biblioteka, where a file is given to it (rule 206). */ onBiblioteka?: (liberId: Id) => void }): JSX.Element {
  const { depo, liberId, onMbyll } = p;
  const { top: siper } = useSafeAreaInsets(); // the note sheet sits below the safe area: KeyboardAvoidingView needs that offset on a notched iPhone (lesson 48)
  const [faqjaHtml, setFaqjaHtml] = useState<string | null>(null);
  const faqjaPer = useRef<LlojiSkedarit | null>(null); // the kind of book that page is for (skedaret.ts)
  const [faza, setFaza] = useState<Faza>('ngarkim');
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [titulli, setTitulli] = useState('');
  const [lloji, setLloji] = useState<LlojiSkedarit | null>(null);
  const [poz, setPoz] = useState<PozMesazh | null>(null);
  const [cil, setCil] = useState<CilesimetLeximit>(CILESIMET_BAZE);
  const { width: gjeresia, fontScale } = useWindowDimensions();
  const shkallaERef = useRef(fontScale);
  shkallaERef.current = fontScale;
  // The two page buttons share a row with "Aa": on a narrow phone "Mbrapa" grows only as far as it stays one word.
  const shkallaEFaqes = Math.min(SHKALLA_MAKS, shkallaPerFjalen('Mbrapa', SHKRONJA.madhesi.m, (gjeresia - 2 * HAPESIRA.m - 2 * HAPESIRA.s - PREKJA_MIN) / 2 - 3 * HAPESIRA.s - 18));
  const [paneliHapur, setPaneliHapur] = useState(false);
  const paAnimacion = useLevizjaEReduktuar(); // starts calm (true) until the phone has answered
  const meLexues = useLexuesiIEkranit();
  const meLexuesRef = useRef(meLexues); meLexuesRef.current = meLexues;
  useThene(faza === 'gabim' ? gabimi : faza === 'mungon' ? GABIM_JO_NE_RAFT : null);
  const titulliRef = useTheksi(faza === 'gati'); // the book is open: the screen reader starts at its name
  // A PDF alone: the numbers printed in it, that its pages are pictures, and its password while it is asked (kept nowhere).
  const [etiketat, setEtiketat] = useState<Etiketat>(null);
  const etiketatRef = useRef<Etiketat>(null); etiketatRef.current = etiketat;
  const [skanuar, setSkanuar] = useState(false);
  const [fjalekalimi, setFjalekalimi] = useState<{ gabuar: boolean; zene: boolean } | null>(null);
  const [provo, setProvo] = useState(0); // remounts the reader page and reloads everything
  const [hostiNdez, setHostiNdez] = useState(false);
  // phase 2: capture
  const [zgj, setZgj] = useState<Zgjedhja | null>(null); // the selected sentence the capture pill is for
  const [njoftimi, setNjoftimi] = useState<Njoftimi | null>(null);
  const [gabimiKapjes, setGabimiKapjes] = useState<string | null>(null); // shown in the pill
  // concept 6: after a capture the pill stays next to the sentence while the notice lasts (chosen place marked, the others move the idea,
  // "Shënim"); a page turn, a scroll, a new selection or "mbrapa" takes it away, and the notice stays.
  const [pilulaPas, setPilulaPas] = useState<Zgjedhja | null>(null);
  const [gabimiNjoftimit, setGabimiNjoftimit] = useState<string | null>(null); // shown in the notice ("Zhbëj")
  const [masa, setMasa] = useState({ w: 0, h: 0 }); // the reading area, where the pill is placed
  const [lartesiaPilules, setLartesiaPilules] = useState<number>(PILULA.lartesiaFillestare);
  const [lartesiaNjoftimit, setLartesiaNjoftimit] = useState(NJOFTIMI_LARTESIA_FILLESTARE);
  const [idete, setIdete] = useState<IdeNeThesar[]>([]);
  const [ideteHapur, setIdeteHapur] = useState(false);
  // the sheet of one idea, over the list: its place, its note, away with it (rule 133); `pyet`: the question before the last
  const [veprimet, setVeprimet] = useState<{ id: Id; pyet: boolean } | null>(null);
  const [ideaZene, setIdeaZene] = useState(false);
  const [gabimiIdese, setGabimiIdese] = useState<string | null>(null);
  // a page button found no page: said in a line at the foot of the page, and at the end of an unmarked book with "E mbarova" beside it
  const [skaj, setSkaj] = useState<{ /** Null: not an end of the book, but a place that was not found. */ drejt: 'para' | 'mbrapa' | null; mbarimi: boolean } | null>(null);
  const [mbaruar, setMbaruar] = useState(false); // the book is marked read
  const [gabimiMbarimit, setGabimiMbarimit] = useState<string | null>(null);
  const [shenimiId, setShenimiId] = useState<Id | null>(null); // the note sheet is open for this idea
  const [shenimiTeksti, setShenimiTeksti] = useState('');
  const [gabimiShenimit, setGabimiShenimit] = useState<string | null>(null);
  const [draftKthyer, setDraftKthyer] = useState(false); // the note opened with words that were never saved
  // rule 117: the place the reader left with a jump, and the list of chapters. The ref is the truth (messages arrive between renders).
  const [kthimi, setKthimi] = useState<Kthimi | null>(null);
  const kthimiRef = useRef<Kthimi | null>(null);
  const vendosKthimin = useCallback((k: Kthimi | null) => { kthimiRef.current = k; setKthimi(k); }, []);
  const [permbajtjaHapur, setPermbajtjaHapur] = useState(false);
  const [kapitujt, setKapitujt] = useState<RreshtiIPermbajtjes[] | null>(null); // null: asked for, not here yet
  // rule 119: how a sentence is caught, shown in the book until the first one is caught or the advice is closed
  const [keshilla, setKeshilla] = useState(false);
  const [lartesiaKeshilles, setLartesiaKeshilles] = useState<number>(KESHILLA_LARTESIA_FILLESTARE);
  // The first advice stands in a strip of its own under the page, never on the text. When a sentence is selected or caught it leaves and the
  // strip stays, so the book is not laid out again under the finger; it goes when the advice is closed by hand, or with the book.
  // Empty, it also gives the header the line it takes for "1 ide": the book keeps the height it had beside the advice.
  const [rripi, setRripi] = useState(false);
  const [lartesiaRripit, setLartesiaRripit] = useState(0);
  const [lartesiaELibrit, setLartesiaELibrit] = useState<number | null>(null);
  const [paRuajtur, setPaRuajtur] = useState<string | null>(null); // the card says that the reading was not stored
  const gabimiLeximit = useRef(GABIM_LEXIMI); // what the last failed save of the place or the session said
  const fjaliaKerkuar = useRef(false); // "Gjithë fjalinë" was tapped: the next selection is that sentence
  const ikur = useRef(false); // the closing card was already left by one of its buttons
  const [karta, setKarta] = useState<{ koha: string; rruga: string; ide: string | null; sa: number; /** The book ends here and is not marked read: "E mbarova". */ mbarimi: boolean } | null>(null); // phase 3: the closing card of the session

  const host = useRef<HostiLexuesit>(null);
  const depoRef = useRef(depo); depoRef.current = depo;
  const b64Ref = useRef<{ b64: string; lloji: LlojiSkedarit; nga: VendiIHapjes | undefined } | null>(null);
  const faqjaPergjigjur = useRef(false); // the page said faqja_gati: it can take messages
  const gatiRef = useRef(false); // the book has finished opening: only now may a position be saved
  const kufiriHapjes = useRef(0); // time after which the open timer is no longer restarted
  const matjaEHapjes = useRef<{ filloi: number; mb: number; lloji: LlojiSkedarit } | null>(null); // phase 10: reader opening to first page, shown in Cilësimet
  const pozRef = useRef<Pozicioni | null>(null);
  const ruajtur = useRef<string | null>(null);
  const kaPozicionTeRuajtur = useRef(false); // the store had a position for this book when it was opened
  const kohaNdryshimit = useRef(0);
  const rrjeta = useRef<ReturnType<typeof setTimeout> | null>(null); // position debounce
  const afatiRef = useRef<ReturnType<typeof setTimeout> | null>(null); // open timeout
  const cilRef = useRef(cil); cilRef.current = cil;
  const paAnimRef = useRef(paAnimacion); paAnimRef.current = paAnimacion;
  const zinxhiriCil = useRef<Promise<void>>(Promise.resolve());
  const teRef = useRef(p.te); teRef.current = p.te; // read once per opening, never a reason to reopen the book
  const rihapja = useRef<{ kthimi: Kthimi; pz: Pozicioni } | null>(null); // "Vazhdo leximin" after a jump that is not reading yet: the page that was on the screen, once
  const teVendiIRuajtur = useRef(false); // opened again by another app: at the saved place, no longer at the sentence it was first opened at
  const dridhjetRef = useRef<boolean | null>(null); // Preferencat.dridhjet, read once per opening; null (not read yet or failed) counts as on
  useEffect(() => {
    let gjalle = true;
    void Promise.resolve().then(() => depo.merrPreferencat()).then(async (pr) => {
      if (!gjalle) return;
      dridhjetRef.current = pr.dridhjet;
      if (pr.kapjaUMesua !== undefined) return;
      if ((await depo.listoIdete()).length > 0) shenoTeMesuar(depo); // caught before the advice existed: noted once, so that no opening reads every idea again
      else if (gjalle) { setKeshilla(true); setRripi(true); }
    }).catch((e: unknown) => console.warn('lexuesi: preferencat nuk u lexuan, dridhja mbetet e ndezur:', detajiGabimit(e)));
    return () => { gjalle = false; };
  }, [depo, liberId]);
  const kapjaRef = useRef(false); // a capture, an undo or a note save is running: a second tap does nothing (lesson 18)
  const njoftimiAfati = useRef<ReturnType<typeof setTimeout> | null>(null);
  const njoftimiKoha = useRef(0); // when the notice appeared: its buttons ignore taps in the first moments (a double tap on a place must not hit "Zhbëj")
  const gjalleRef = useRef(true); useEffect(() => { gjalleRef.current = true; return () => { gjalleRef.current = false; }; }, []);
  const ngaButoni = useRef(false); // the page is being turned with one of the two buttons
  const [zgjuar] = useState(() => krijoEkraninZgjuar()); // the screen stays on while someone reads
  // ---- reading session (phase 3): see logjika.ts. `seanca` is null until the book has opened.
  const seanca = useRef<{ id: string; filloi: number; ak: Akumulatori } | null>(null);
  const udhetimi = useRef<UdhetimiISeances>(UDHETIMI_BOSH);
  const ruajturNeHapje = useRef<{ perqind: number; faqja: number | null } | null>(null); // the saved place at opening
  const ideNeSeance = useRef(0); // ideas caught in this session: successful captures minus undone ones
  const kapjaEPare = useRef(false); // the reader's very first sentence was caught here: its drop is offered also after a short reading
  const seancaMbyllur = useRef(false); // the exit save was made: no other exit path saves again
  const seancaPaRuajtur = useRef<Seanca | null>(null); // the exit save failed: this row still has to be stored
  const seancaERuajtur = useRef(0); // when the session was last stored (or began)
  const ditaESfondit = useRef<string | null>(null); // local day of the last save made on going to the background
  const kartaRef = useRef(false); useEffect(() => { kartaRef.current = karta !== null; }, [karta]);
  const llojiRef = useRef<LlojiSkedarit | null>(null); llojiRef.current = lloji;
  const mbaruarRef = useRef(false); mbaruarRef.current = mbaruar;
  const falasRef = useRef(false); // a free book: a bad file of it is downloaded again, not chosen
  const poShenohet = useRef(false); // "E mbarova" is being stored
  const skajAfati = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skajKoha = useRef(0); // when the line at the end appeared: its button ignores the second of two quick touches on the page's edge
  const seriaIdeve = useRef(0); // only the newest list refresh may set the list
  const vendiIFaqes = useRef(''); // the page last reported (without its percent): a new one takes the capture pill off its sentence

  // ---- saving the position
  /** Resolves true when the place is stored, or there was nothing new to store. */
  const ruaj = useCallback((kaluarMs: number, menjehere: boolean): Promise<boolean> => {
    if (rrjeta.current !== null) { clearTimeout(rrjeta.current); rrjeta.current = null; }
    const pz = pozRef.current;
    if (!pz || !duhetRuajtur({ gati: gatiRef.current, pozicioni: pz, celesiRuajtur: ruajtur.current, kaluarMs, menjehere })) return Promise.resolve(true);
    const celesi = celesiPozicionit(pz), para = ruajtur.current;
    ruajtur.current = celesi; // set before the write so a second call cannot write the same place twice
    return depoRef.current.ruajPozicionin(pz).then(() => true, (e: unknown) => {
      console.warn('lexuesi: pozicioni nuk u ruajt:', detajiGabimit(e));
      gabimiLeximit.current = mesazhiIShkrimit(e, GABIM_LEXIMI);
      if (ruajtur.current === celesi) ruajtur.current = para;
      return false;
    });
  }, []);
  const shkruajSeancen = useCallback((rreshti: Seanca): Promise<boolean> => nisTani(() => depoRef.current.ruajSeancen(rreshti)).then(() => true, (e: unknown) => {
    console.warn('lexuesi: seanca nuk u ruajt:', detajiGabimit(e));
    gabimiLeximit.current = mesazhiIShkrimit(e, GABIM_LEXIMI);
    return false;
  }), []);
  // Saves the session (same id every time: the store replaces it). `dalje`: an exit path, made at most once. When that one fails, the very
  // same row is kept and tried again by every later call: the session itself is over, so its time never runs on.
  const ruajSeancen = useCallback((dalje: boolean): Promise<boolean> => {
    const pa = seancaPaRuajtur.current;
    if (pa) return shkruajSeancen(pa).then((ok) => { if (ok && seancaPaRuajtur.current === pa) seancaPaRuajtur.current = null; return ok; });
    const se = seanca.current;
    if (!se || seancaMbyllur.current) return Promise.resolve(true);
    if (dalje) seancaMbyllur.current = true;
    const tani = Date.now();
    seancaERuajtur.current = tani;
    const rreshti = ndertoSeancen({ id: se.id, liberId, filloi: se.filloi, mbaroi: tani, sekonda: sekondatAktive(se.ak, tani), udhetimi: udhetimi.current, ide: ideNeSeance.current });
    return shkruajSeancen(rreshti).then((ok) => { if (!ok && dalje) seancaPaRuajtur.current = rreshti; return ok; });
  }, [liberId, shkruajSeancen]);
  /** The place, once it has been still for a moment; with it, now and then, the session (the same row): a phone that dies takes a minute, not the evening. */
  const planifikoRuajtjen = useCallback(() => {
    if (rrjeta.current !== null) clearTimeout(rrjeta.current);
    rrjeta.current = setTimeout(() => {
      rrjeta.current = null; void ruaj(AFATI_RUAJTJES_MS, false);
      if (Date.now() - seancaERuajtur.current >= RUAJTJA_E_SEANCES_MS) void ruajSeancen(false); // a failure is only logged: leaving tries again, and says so
    }, AFATI_RUAJTJES_MS);
  }, [ruaj, ruajSeancen]);
  const aktivitetiTani = useCallback(() => { const se = seanca.current; if (se) se.ak = aktivitet(se.ak, Date.now()); zgjuar.shenje(); }, [zgjuar]);

  const fshiAfatin = useCallback(() => {
    if (afatiRef.current !== null) { clearTimeout(afatiRef.current); afatiRef.current = null; }
  }, []);
  const filloAfatin = useCallback(() => {
    fshiAfatin();
    const mbetur = Math.max(0, Math.min(AFATI_MS, kufiriHapjes.current - Date.now()));
    afatiRef.current = setTimeout(() => { afatiRef.current = null; ruaj(0, true); gatiRef.current = false; setGabimi(GABIM_AFATI); setFaza('gabim'); }, mbetur);
  }, [fshiAfatin, ruaj]);

  // leaving the screen (Mbaro, the Android back button, anything that unmounts): save what is unsaved, drop timers and the book
  useEffect(() => () => { ruaj(0, true); ruajSeancen(true); fshiAfatin(); b64Ref.current = null; for (const a of [njoftimiAfati, skajAfati]) if (a.current !== null) clearTimeout(a.current); }, [ruaj, ruajSeancen, fshiAfatin]);
  useEffect(() => {
    const a = AppState.addEventListener('change', (s) => {
      const se = seanca.current, tani = Date.now();
      if (s === 'active') {
        if (!se) return;
        se.ak = plan(se.ak, tani);
        // Back on another local day (read in bed, phone locked, Mbaro next morning): the session saved on going away stays on its own day,
        // and a new one starts from here. Otherwise yesterday's reading would move to today and break the streak (rule 24).
        if (ditaESfondit.current !== null && ditaESfondit.current !== ditaVendore(new Date(tani)) && !seancaMbyllur.current) {
          seanca.current = { id: krijoIdSeance(), filloi: tani, ak: { total: 0, t: tani, aktiv: se.ak.aktiv, nePlan: true } }; seancaERuajtur.current = tani;
          const u = udhetimi.current; const ku = u.deri ?? u.nga; const kuF = u.deriFaqja ?? u.ngaFaqja;
          udhetimi.current = { nga: ku, deri: ku, ngaFaqja: kuF, deriFaqja: kuF };
          ideNeSeance.current = 0;
        }
        ditaESfondit.current = null;
        return;
      }
      ruaj(0, true);
      if (se) { se.ak = sfond(se.ak, tani); ruajSeancen(false); ditaESfondit.current = ditaVendore(new Date(tani)); }
    });
    return () => a.remove();
  }, [ruaj, ruajSeancen]);

  // ---- how long the notice after a capture stays
  const nisAfatinENjoftimit = useCallback(() => {
    if (njoftimiAfati.current !== null) clearTimeout(njoftimiAfati.current);
    njoftimiAfati.current = setTimeout(() => { njoftimiAfati.current = null; setNjoftimi(null); setPilulaPas(null); setGabimiNjoftimit(null); }, meLexuesRef.current ? AFATI_NJOFTIMIT_ME_ZE_MS : AFATI_NJOFTIMIT_MS);
  }, []);
  /** The note sheet went away: the notice it held back runs its time from now, and a second tap on the way out does not reach its buttons. */
  const rinisNjoftimin = useCallback(() => { njoftimiKoha.current = Date.now(); nisAfatinENjoftimit(); }, [nisAfatinENjoftimit]);

  const kartaHapur = karta !== null;
  // The screen stays on only over an open book that is in front; the closing card is not reading.
  useEffect(() => {
    if (faza !== 'gati' || kartaHapur) return undefined;
    if (AppState.currentState !== 'background' && AppState.currentState !== 'inactive') zgjuar.nis();
    const a = AppState.addEventListener('change', (s) => { if (s === 'active') zgjuar.nis(); else zgjuar.ndalo(); });
    return () => { a.remove(); zgjuar.ndalo(); };
  }, [faza, kartaHapur, zgjuar]);

  // ---- Android back (rule 15): one thing at a time: the note sheet, the ideas or contents sheet, the capture bar, the "Aa" panel. Listener only while one is open.
  const shiritiHapur = zgj !== null || (pilulaPas !== null && njoftimi !== null);
  const mbyllPjesen = useCallback((c: PjesaQeMbyllet) => {
    if (c === 'shenimi') { setShenimiId(null); setGabimiShenimit(null); rinisNjoftimin(); }
    else if (c === 'veprimet') { setVeprimet(null); setGabimiIdese(null); }
    else if (c === 'idete') setIdeteHapur(false);
    else if (c === 'permbajtja') setPermbajtjaHapur(false);
    else if (c === 'shiriti') { setZgj(null); setPilulaPas(null); setGabimiKapjes(null); host.current?.dergo({ t: 'pastroZgjedhjen' }); }
    else setPaneliHapur(false);
  }, [rinisNjoftimin]);
  const perpara = kartaHapur || ideteHapur || permbajtjaHapur || shenimiId !== null; // something stands over the whole page
  const ndonjeHapur = shenimiId !== null || ideteHapur || permbajtjaHapur || shiritiHapur || paneliHapur || kartaHapur;
  useEffect(() => {
    if (!ndonjeHapur || Platform.OS === 'web') return undefined; // the web build has no hardware back button
    const a = BackHandler.addEventListener('hardwareBackPress', () => {
      if (kartaRef.current) { onMbyll(); return true; } // the closing card: back closes the reader
      const c = cilaMbyllet({ shenimi: shenimiId !== null, veprimet: veprimet !== null, idete: ideteHapur, permbajtja: permbajtjaHapur, shiriti: shiritiHapur, paneli: paneliHapur });
      if (!c) return false;
      mbyllPjesen(c); return true;
    });
    return () => a.remove();
  }, [ndonjeHapur, shenimiId, veprimet, ideteHapur, permbajtjaHapur, shiritiHapur, paneliHapur, mbyllPjesen, onMbyll]);

  // ---- load: the book, its saved place, the look, the file
  useEffect(() => {
    let gjalle = true;
    const deshtim = (e: unknown, mesazhi?: string) => {
      console.warn('lexuesi:', detajiGabimit(e));
      if (!gjalle) return;
      fshiAfatin(); setFjalekalimi(null); setHostiNdez(false); setGabimi(mesazhi ?? mesazhiGabimit(e)); setFaza('gabim');
    };
    const filloi = Date.now();
    const kercimi = rihapja.current; rihapja.current = null;
    matjaEHapjes.current = null;
    if (seancaPaRuajtur.current) { void shkruajSeancen(seancaPaRuajtur.current); seancaPaRuajtur.current = null; } // trying again starts another session
    (async () => {
      seanca.current = null; seancaMbyllur.current = false; udhetimi.current = UDHETIMI_BOSH; ruajturNeHapje.current = null; ideNeSeance.current = 0; kapjaEPare.current = false; setKarta(null);
      setRripi(keshilla); // empty since the first sentence was caught: the book is laid out anew now, so the strip goes
      gatiRef.current = false; faqjaPergjigjur.current = false; pozRef.current = null; ruajtur.current = null; kaPozicionTeRuajtur.current = false; vendiIFaqes.current = '';
      b64Ref.current = null; setHostiNdez(false); setGabimi(null); setFaza('ngarkim'); setPoz(null); setPaneliHapur(false); setTitulli(''); setLloji(null);
      setZgj(null); setNjoftimi(null); setGabimiKapjes(null); setPilulaPas(null); setGabimiNjoftimit(null); setIdeteHapur(false); setVeprimet(null); setShenimiId(null); kapjaRef.current = false;
      setSkaj(null); setGabimiMbarimit(null); setEtiketat(null); setSkanuar(false); setFjalekalimi(null);
      vendosKthimin(null); setPermbajtjaHapur(false); setKapitujt(null);
      let rreshti, pozRuajtur, cilesimet: CilesimetLeximit, b64: string;
      try {
        rreshti = (await depo.listoLibrat()).find((x) => x.liber.id === liberId);
        if (!gjalle) return;
        if (!rreshti) { setFaza('mungon'); return; }
        setTitulli(rreshti.liber.titulli); setMbaruar(rreshti.liber.mbaruar !== null); falasRef.current = !!rreshti.liber.burimi;
        const pengesa = pengesaPaSkedar(rreshti.liber);
        if (pengesa) return deshtim(pengesa, pengesa);
        pozRuajtur = await depo.merrPozicionin(liberId); // a failure here stops the opening: never open at page 1 and then overwrite the saved place
        cilesimet = await depo.merrCilesimet().catch((e: unknown) => { console.warn('lexuesi: cilësimet:', detajiGabimit(e)); return CILESIMET_BAZE; });
        if (!gjalle) return;
        b64 = await depo.lexoSkedarin(liberId);
      } catch (e) { return deshtim(e, e instanceof GabimDepoje ? e.mesazhi : GABIM_DEPOJA); }
      if (!gjalle) return;
      const madh = kontrolloMadhesine(null, b64.length);
      if (madh) return deshtim(madh, madh);
      const l = llojiNgaBase64(b64); // a plain zip on a shelf (older versions accepted it as an EPUB) is not a book: refuse at once, before the page is loaded
      if (!l) { const m = rreshti.liber.lloji === 'epub' ? gabimiPerLibrin(GABIM_EPUB_I_PAVLEFSHEM, falasRef.current) : GABIM_JO_LIBER; return deshtim(m, m); }
      // The page for the kind the file really is: an EPUB does without pdf.js. A second try with the same kind has it already.
      if (faqjaHtml === null || faqjaPer.current !== l) {
        let html: string;
        try { html = await ngarkoFaqen(l); } catch (e) { return deshtim(e, GABIM_FAQJA); }
        if (!gjalle) return;
        faqjaPer.current = l; setFaqjaHtml(html);
      }
      const cilVlefshme = cilesimetEHapjes(cilesimet, shkallaERef.current);
      setCil(cilVlefshme);
      cilRef.current = cilVlefshme;
      kaPozicionTeRuajtur.current = pozRuajtur !== null;
      ruajturNeHapje.current = pozRuajtur ? { perqind: pozRuajtur.perqind, faqja: pozRuajtur.faqja } : null;
      setLloji(l);
      setPoz(pozicioniFillestar(kercimi?.pz ?? pozRuajtur, l, rreshti.liber.faqeGjithsej));
      const te = teVendiIRuajtur.current ? undefined : teRef.current;
      b64Ref.current = { b64, lloji: l, nga: vendiIHapjes(te, kercimi?.pz ?? pozRuajtur, l) };
      matjaEHapjes.current = { filloi, mb: Math.floor(b64.length * 3 / 4) / 1048576, lloji: l };
      if (kercimi || (te && (te.cfi || te.faqja))) { // opened at an idea: a jump from the saved place (rule 21); or the jump that was on the screen goes on
        vendosKthimin(kercimi ? { ...kercimi.kthimi, tani: '' } : nisKercimin(pozRuajtur));
        pozRef.current = pozRuajtur; ruajtur.current = pozRuajtur ? celesiPozicionit(pozRuajtur) : null;
      }
      kufiriHapjes.current = Date.now() + AFATI_MAKS_MS; setHostiNdez(true); filloAfatin();
    })().catch((e) => deshtim(e));
    return () => { gjalle = false; };
    // faqjaHtml is not a reason to load again: it changes only here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depo, liberId, provo, filloAfatin, fshiAfatin, shkruajSeancen, vendosKthimin]);

  // ---- ideas of this book: the count, the list and the highlights
  const rifreskoIdete = useCallback(async () => {
    const nr = ++seriaIdeve.current;
    try { const l = await depoRef.current.listoIdete({ liberId }); if (nr === seriaIdeve.current && gjalleRef.current) setIdete(l); }
    catch (e) { console.warn('lexuesi: idetë nuk u lexuan:', detajiGabimit(e)); }
  }, [liberId]);
  useEffect(() => { setIdete([]); void rifreskoIdete(); }, [rifreskoIdete, provo]);
  // The book that is open here was asked for again: an open page stays as it is; the closing card and an error give way to the page, at the place
  // where the reading stopped. A card whose reading is not stored yet stays when it still cannot be: opening again would forget it.
  const heraERadhes = useRef(p.hera);
  const rihap = useCallback(() => { teVendiIRuajtur.current = true; setProvo((k) => k + 1); }, []);
  /** From the closing card back to the page, with a session of its own; the reading before it must be stored first. `ku`: at this page, not at
   *  the saved place. */
  const rihapNgaKarta = useCallback((ku: typeof rihapja.current = null) => {
    void Promise.all([ruaj(0, true), ruajSeancen(true)]).then((x) => {
      if (!gjalleRef.current) return;
      if (x.includes(false)) { setPaRuajtur(gabimiLeximit.current); ikur.current = false; } else { rihapja.current = ku; rihap(); }
    });
  }, [rihap, ruaj, ruajSeancen]);
  useEffect(() => {
    if (heraERadhes.current === p.hera) return;
    heraERadhes.current = p.hera;
    if (faza === 'gabim' || faza === 'mungon') rihap();
    else if (karta !== null) rihapNgaKarta();
  }, [p.hera, karta, faza, rihap, rihapNgaKarta]);
  useEffect(() => { if (faza !== 'gati') { setIdeteHapur(false); setVeprimet(null); setPermbajtjaHapur(false); } }, [faza]); // the book went away under the list: none of its rows leads anywhere
  useEffect(() => {
    if (faza === 'gati' && lloji !== null) host.current?.dergo({ t: 'shenjat', lista: (lloji === 'epub' ? shenjatNgaIdete : shenjatPdf)(idete.map((x) => x.ide)) });
  }, [faza, lloji, idete]);

  // ---- messages from the page
  const dergoPamjen = useCallback(() => {
    if (faqjaPergjigjur.current) host.current?.dergo(krijoPamjen(cilRef.current, paAnimRef.current));
  }, []);
  useEffect(dergoPamjen, [cil, paAnimacion, dergoPamjen]);

  /** The line at the end (or the beginning) of the book goes: by itself, or because the page moved on. */
  const fshiSkajin = useCallback(() => {
    if (skajAfati.current !== null) { clearTimeout(skajAfati.current); skajAfati.current = null; }
    setSkaj(null); setGabimiMbarimit(null);
  }, []);
  const nisAfatinESkajit = useCallback((ms: number) => {
    if (skajAfati.current !== null) clearTimeout(skajAfati.current);
    skajAfati.current = setTimeout(fshiSkajin, ms);
  }, [fshiSkajin]);

  const ndryshoRef = useRef<(c: Partial<CilesimetLeximit>) => void>(() => undefined);
  const onMesazh = useCallback((raw: string) => {
    const m = parsoMesazhin(raw);
    if (!m) return;
    if (m.t === 'faqja_gati') {
      const l = b64Ref.current;
      if (!l) return;
      faqjaPergjigjur.current = true;
      dergoPamjen(); // the look first, so the first page is already in the right colours
      filloAfatin(); // now wait for 'gati'
      for (const x of gjeneroMesazhet(l.b64, l.lloji, l.nga)) { host.current?.dergo(x); if (x.t === 'pjese') filloAfatin(); } // one chunk at a time, no full second copy; each chunk restarts the timer
      b64Ref.current = null; // the page has the book now; a retry reads the file again
    } else if (m.t === 'gati') {
      fshiAfatin(); gatiRef.current = true; setFjalekalimi(null); setFaza('gati');
      etiketatRef.current = m.etiketat ?? null; setEtiketat(m.etiketat ?? null); // at once: the first place comes before the next render
      const mh = matjaEHapjes.current;
      if (mh) { matjaEHapjes.current = null; shenoLibrin({ ms: Date.now() - mh.filloi, mb: mh.mb, lloji: mh.lloji }); }
      if (!seanca.current) { const tani = Date.now(); const cs = AppState.currentState; seancaERuajtur.current = tani; seanca.current = { id: krijoIdSeance(), filloi: tani, ak: nisSeancen(tani, cs !== 'background' && cs !== 'inactive') }; }
    } else if (m.t === 'pozicioni') {
      if (!gatiRef.current) return; // never before the book has opened
      setPoz(m);
      if (ngaButoni.current && !m.fillestar) { ngaButoni.current = false; thuaj(vendiPerShirit(m, etiketatRef.current)); } // the finger is on the button: the new place is only seen
      const pz = pozicioniNgaMesazhi(liberId, m);
      if (!m.fillestar) aktivitetiTani(); // a move (also a jump landing) is activity; the opening place is not
      const vendiTani = vendiIKercimit(pz);
      if (!m.fillestar && vendiTani !== vendiIFaqes.current) {
        // another page: the sentence is no longer where the pill points. The pill after a capture goes; a pill still waiting for a place
        // moves to the bottom of the area. The exact EPUB percent arriving later (same place) moves nothing.
        setPilulaPas(null); setZgj((z) => (z && z.kuti ? { teksti: z.teksti, faqja: z.faqja, cfi: z.cfi } : z));
        fshiSkajin();
      }
      vendiIFaqes.current = vendiTani;
      if (m.fillestar && kthimiRef.current === null) {
        // the page marked this as the place the book opened at (also when it fell back to the start): it is not a reading step and must not overwrite a saved place
        pozRef.current = pz;
        udhetimi.current = udhetimiPasPozicionit(udhetimi.current, m, ruajturNeHapje.current, true);
        if (ruajHapjenFillestare(kaPozicionTeRuajtur.current, m)) { kaPozicionTeRuajtur.current = true; ruaj(0, true); } // no saved place yet: the opening place is saved once, so the shelf shows the book as started
        else ruajtur.current = celesiPozicionit(pz);
        return;
      }
      // Until a jump has become reading (rule 117), `pozRef` stays the place the reader left: that is what every save writes, and where the
      // session ended.
      const r = pasVendit(kthimiRef.current, pozRef.current, { pz, fillestar: m.fillestar, kercim: m.kercim, ekrani: m.ekrani });
      vendosKthimin(r.kthimi);
      if (m.kercim) thuaj([vendiPerShirit(m, etiketatRef.current), r.kthimi?.vendi ? `${tekstiIKthimit(r.kthimi.vendi, m.perqind, etiketatRef.current, m.faqeGjithsej === 1)}: butoni poshtë` : ''].filter(Boolean).join('. '));
      udhetimi.current = udhetimiPasPozicionit(udhetimi.current, m, ruajturNeHapje.current, r.lexim);
      if (!r.lexim) return;
      pozRef.current = pz;
      kohaNdryshimit.current = Date.now();
      planifikoRuajtjen();
    } else if (m.t === 'zgjedhja') {
      if (!gatiRef.current) return; // only an open book can capture
      setGabimiKapjes(null); setPaneliHapur(false); setPilulaPas(null); fshiSkajin();
      if (fjaliaKerkuar.current && !m.fjalia) thuaj(FJALIA_U_ZGJODH);
      fjaliaKerkuar.current = false;
      setZgj({ teksti: m.teksti, faqja: m.faqja, cfi: m.cfi, ...(m.kuti ? { kuti: m.kuti } : {}), ...(m.fjalia ? { fjalia: m.fjalia } : {}), ...(m.vazhdon ? { vazhdon: m.vazhdon } : {}), ...(m.prere ? { prere: m.prere } : {}), ...(m.palexueshme ? { palexueshme: m.palexueshme } : {}) });
    } else if (m.t === 'zgjedhja_hiqet') {
      fjaliaKerkuar.current = false;
      setZgj(null); setGabimiKapjes(null); // hides the pill, never the notice
    } else if (m.t === 'rrotulloi') {
      setPilulaPas(null); // the page scrolled: the pill after a capture no longer stands by its sentence
      fshiSkajin(); // nor is the line at the foot of the page wanted over what is being looked for
      aktivitetiTani(); // and someone is there
    } else if (m.t === 'prekje') {
      aktivitetiTani();
    } else if (m.t === 'permbajtja') {
      setKapitujt(rreshtatEPermbajtjes(m.lista, m.tani));
    } else if (m.t === 'skaj') {
      ngaButoni.current = false; // no page that way
      const mbarimi = m.drejt === 'para' && ofrohetMbarimi(pozRef.current, mbaruarRef.current);
      thuaj(bashkoPerZe(tekstiISkajit(m.drejt), mbarimi && `${BUTONI_I_MBARIMIT}: butoni poshtë`));
      if (skajAfati.current === null) skajKoha.current = Date.now();
      setSkaj({ drejt: m.drejt, mbarimi }); setGabimiMbarimit(null);
      nisAfatinESkajit(!mbarimi ? AFATI_I_SKAJIT_MS : meLexuesRef.current ? AFATI_NJOFTIMIT_ME_ZE_MS : AFATI_I_MBARIMIT_MS);
    } else if (m.t === 'ecuria') {
      if (!gatiRef.current && afatiRef.current !== null) filloAfatin(); // the page is still parsing the book
    } else if (m.t === 'fjalekalim') {
      if (gatiRef.current) return;
      fshiAfatin(); matjaEHapjes.current = null; // the time belongs to the reader now
      setFjalekalimi({ gabuar: m.gabuar, zene: false });
    } else if (m.t === 'pa_vend') {
      if (m.kthimi) vendosKthimin(null); // the way back leads nowhere in this file
      thuaj(VENDI_NUK_U_GJET);
      setSkaj({ drejt: null, mbarimi: false }); setGabimiMbarimit(null); nisAfatinESkajit(meLexuesRef.current ? AFATI_NJOFTIMIT_ME_ZE_MS : AFATI_NJOFTIMIT_MS);
    } else if (m.t === 'skanuar') {
      setSkanuar(true); setRripi(true); // also for whoever knows the gesture: once in every opening
      thuaj(bashkoPerZe(LIBER_I_SKANUAR.titulli, LIBER_I_SKANUAR.teksti));
    } else if (m.t === 'zmadhimi') {
      if (cilRef.current.zmadhimiPdf !== m.v) ndryshoRef.current({ zmadhimiPdf: m.v }); // two fingers: kept like the + of "Aa"
    } else if (m.t === 'shenim') {
      console.warn('lexuesi: shënim nga faqja:', m.mesazhi); // late and not fatal: the open book stays
    } else if (m.t === 'gabim') {
      console.warn('lexuesi:', m.mesazhi);
      ruaj(0, true); ruajSeancen(true); fshiAfatin(); gatiRef.current = false; setFjalekalimi(null); setHostiNdez(false); setGabimi(gabimiPerLibrin(mesazhiGabimit(m.mesazhi), falasRef.current)); setFaza('gabim');
    }
  }, [dergoPamjen, filloAfatin, fshiAfatin, fshiSkajin, nisAfatinESkajit, liberId, planifikoRuajtjen, ruaj, aktivitetiTani, ruajSeancen, vendosKthimin]);

  const onGabimHost = useCallback((mbyllur: boolean, detaji: string) => {
    console.warn('lexuesi: host:', detaji);
    ruaj(0, true); ruajSeancen(true); fshiAfatin(); gatiRef.current = false; faqjaPergjigjur.current = false;
    setFjalekalimi(null); setHostiNdez(false); setGabimi(mbyllur ? GABIM_LEXUESI_MBYLLUR : GABIM_FAQJA); setFaza('gabim');
  }, [fshiAfatin, ruaj, ruajSeancen]);

  // ---- capture, undo, note
  const zgjRef = useRef<Zgjedhja | null>(null); zgjRef.current = zgj;
  const njoftimiRef = useRef<Njoftimi | null>(null); njoftimiRef.current = njoftimi;
  const pilulaPasRef = useRef<Zgjedhja | null>(null); pilulaPasRef.current = pilulaPas;
  const ideteRef = useRef<IdeNeThesar[]>([]); ideteRef.current = idete;
  const fshiNjoftimin = useCallback(() => {
    if (njoftimiAfati.current !== null) { clearTimeout(njoftimiAfati.current); njoftimiAfati.current = null; }
    setNjoftimi(null); setPilulaPas(null); setGabimiNjoftimit(null);
  }, []);
  /** The notice (and the pill after a capture) for `ideId` at `vendi`, for AFATI_NJOFTIMIT_MS from now; with a screen reader much longer,
   *  because "Zhbëj" and "Shënim" must first be found. */
  const tregoNjoftimin = useCallback((n: Njoftimi) => {
    if (njoftimiAfati.current !== null) clearTimeout(njoftimiAfati.current);
    njoftimiKoha.current = Date.now();
    setNjoftimi(n); setGabimiNjoftimit(null);
    const t = tekstetENjoftimit(n.vendi, n.nga);
    thuaj(bashkoPerZe(t.titulli, t.nentitulli));
    nisAfatinENjoftimit();
  }, [nisAfatinENjoftimit]);
  const prekjeEHershme = () => Date.now() - njoftimiKoha.current < VONESA_E_NJOFTIMIT_MS;
  const kap = async (vendi: Vendi) => {
    const z = zgjRef.current;
    if (!z || z.palexueshme || kapjaRef.current) return;
    kapjaRef.current = true; // set at once: a second tap before the next render does nothing
    const ekziston = ideteRef.current.find((x) => eshteEKapur(x.ide, z))?.ide;
    if (ekziston) { await kapPerseri(ekziston, z, vendi); return; }
    let ide;
    try {
      ide = await depoRef.current.shtoIde({ liberId, vendi, teksti: z.teksti, faqja: z.faqja, cfi: z.cfi });
    } catch (e) {
      console.warn('lexuesi: fjalia nuk u kap:', detajiGabimit(e));
      if (!gjalleRef.current) return;
      if (!zgjRef.current) setZgj(z); // the selection may have gone meanwhile: bring the bar back, it is where the error shows
      setGabimiKapjes(mesazhiIShkrimit(e, GABIM_KAPJA)); // the bar stays so the user can try again
      kapjaRef.current = false; return;
    }
    if (!gjalleRef.current) return;
    ideNeSeance.current += 1; aktivitetiTani();
    if (duhetDridhur(dridhjetRef.current)) void dridh('kapje'); // only after the store succeeded, never on undo or failure
    zgjRef.current = null; setZgj(null); setGabimiKapjes(null);
    host.current?.dergo({ t: 'pastroZgjedhjen' });
    if (keshilla) kapjaEPare.current = true;
    mesuaKapjen();
    setPilulaPas(z); // the pill stays by the sentence, now showing where the idea went
    tregoNjoftimin({ ideId: ide.id, vendi });
    kapjaRef.current = false;
    await rifreskoIdete();
  };
  /** The same sentence chosen once more: never a second idea. In its own place nothing is written; another place moves it, with its date, note,
   *  reviews and actions (rule 133). Not counted in the session: nothing new was caught. */
  const kapPerseri = async (i: Ide, z: Zgjedhja, vendi: Vendi) => {
    if (i.vendi !== vendi) {
      try { await depoRef.current.ndryshoIden(i.id, { teksti: i.teksti, vendi }); }
      catch (e) {
        console.warn('lexuesi: ideja nuk u zhvendos:', detajiGabimit(e));
        kapjaRef.current = false;
        if (!gjalleRef.current) return;
        if (!zgjRef.current) setZgj(z);
        setGabimiKapjes(mesazhiIShkrimit(e, GABIM_ZHVENDOSJA)); return;
      }
    }
    kapjaRef.current = false;
    if (!gjalleRef.current) return;
    aktivitetiTani();
    if (i.vendi !== vendi && duhetDridhur(dridhjetRef.current)) void dridh('kapje');
    zgjRef.current = null; setZgj(null); setGabimiKapjes(null);
    host.current?.dergo({ t: 'pastroZgjedhjen' });
    setPilulaPas(z);
    tregoNjoftimin({ ideId: i.id, vendi, nga: i.vendi === vendi ? null : i.vendi });
    await rifreskoIdete();
  };
  /** Another place for an idea that is older than its notice: the same idea moves. False when it was not stored. */
  const zhvendosIden = async (id: Id, vendi: Vendi): Promise<boolean> => {
    const i = ideteRef.current.find((x) => x.ide.id === id)?.ide;
    if (!i) return false;
    await depoRef.current.ndryshoIden(id, { teksti: i.teksti, vendi });
    return true;
  };
  // Concept 6: a tap on another place in the pill after a capture moves the idea there. Only seconds old, it has no review and no
  // action yet (rule 27: nothing is written for a review at capture time), so it is caught again at the new place and the first copy
  // is removed; its note comes along. If the removal fails, the new copy is taken back: the idea is never there twice.
  const kalo = async (vendi: Vendi) => {
    const n = njoftimiRef.current, z = pilulaPasRef.current;
    if (!n || !z || n.vendi === vendi || kapjaRef.current || prekjeEHershme()) return;
    kapjaRef.current = true;
    if (n.nga !== undefined) {
      const fillimi = n.nga ?? n.vendi;
      try { if (!await zhvendosIden(n.ideId, vendi)) throw new Error('ideja nuk gjendet'); }
      catch (e) {
        console.warn('lexuesi: ideja nuk u zhvendos:', detajiGabimit(e));
        if (gjalleRef.current) setGabimiKapjes(mesazhiIShkrimit(e, GABIM_ZHVENDOSJA));
        kapjaRef.current = false; return;
      }
      kapjaRef.current = false;
      if (!gjalleRef.current) return;
      aktivitetiTani(); setGabimiKapjes(null);
      if (duhetDridhur(dridhjetRef.current)) void dridh('kapje');
      tregoNjoftimin({ ideId: n.ideId, vendi, nga: vendi === fillimi ? null : fillimi });
      await rifreskoIdete(); return;
    }
    const shenimi = ideteRef.current.find((x) => x.ide.id === n.ideId)?.ide.shenimi ?? null;
    let ere;
    try {
      ere = await depoRef.current.shtoIde({ liberId, vendi, teksti: z.teksti, faqja: z.faqja, cfi: z.cfi });
    } catch (e) {
      console.warn('lexuesi: ideja nuk u zhvendos:', detajiGabimit(e));
      if (gjalleRef.current) setGabimiKapjes(mesazhiIShkrimit(e, GABIM_ZHVENDOSJA));
      kapjaRef.current = false; return;
    }
    try {
      await depoRef.current.fshiIde(n.ideId);
    } catch (e) {
      console.warn('lexuesi: ideja e parë nuk u hoq gjatë zhvendosjes:', detajiGabimit(e));
      try { await depoRef.current.fshiIde(ere.id); } catch (e2) { console.warn('lexuesi: kopja e re nuk u hoq:', detajiGabimit(e2)); }
      if (gjalleRef.current) setGabimiKapjes(mesazhiIShkrimit(e, GABIM_ZHVENDOSJA));
      kapjaRef.current = false; await rifreskoIdete(); return;
    }
    kaloDraftin('shenimi', n.ideId, ere.id);
    if (shenimi) { try { await depoRef.current.ndryshoShenimin(ere.id, shenimi); } catch (e) { console.warn('lexuesi: shënimi nuk erdhi te vendi i ri:', detajiGabimit(e)); } }
    kapjaRef.current = false;
    if (!gjalleRef.current) return;
    aktivitetiTani(); setGabimiKapjes(null);
    if (duhetDridhur(dridhjetRef.current)) void dridh('kapje');
    tregoNjoftimin({ ideId: ere.id, vendi });
    await rifreskoIdete();
  };
  const hiqZgjedhjen = () => mbyllPjesen('shiriti');
  const zhbej = async () => {
    const n = njoftimi;
    if (!n || kapjaRef.current || prekjeEHershme()) return;
    kapjaRef.current = true;
    try {
      if (n.nga) { // an older idea that was only moved goes back to its place: undoing never takes it away
        if (!await zhvendosIden(n.ideId, n.nga)) throw new Error('ideja nuk gjendet');
        thuaj(njoftimIKalimit(n.nga));
      } else {
        await depoRef.current.fshiIde(n.ideId);
        hiqDraftin('shenimi', n.ideId);
        ideNeSeance.current = Math.max(0, ideNeSeance.current - 1);
      }
      fshiNjoftimin();
    } catch (e) {
      console.warn('lexuesi: fjalia nuk u hoq:', detajiGabimit(e));
      setGabimiNjoftimit(mesazhiIShkrimit(e, n.nga ? GABIM_ZHVENDOSJA : GABIM_ZHBERJA));
    }
    kapjaRef.current = false;
    await rifreskoIdete();
  };
  const shenimiIRuajtur = (id: Id) => idete.find((x) => x.ide.id === id)?.ide.shenimi ?? null;
  const hapSheniminE = (id: Id) => {
    const d = merrDraftin('shenimi', id);
    // the notice waits under the sheet, so whoever closes the sheet by mistake still finds "Shënim" there
    if (njoftimiAfati.current !== null) { clearTimeout(njoftimiAfati.current); njoftimiAfati.current = null; }
    setShenimiTeksti(d?.teksti ?? shenimiIRuajtur(id) ?? ''); setDraftKthyer(d !== null); setGabimiShenimit(null); setShenimiId(id);
  };
  const hapShenimin = () => { if (njoftimi && !prekjeEHershme()) hapSheniminE(njoftimi.ideId); };
  const ruajShenimin = async () => {
    if (shenimiId === null || kapjaRef.current) return;
    kapjaRef.current = true;
    try {
      await depoRef.current.ndryshoShenimin(shenimiId, shenimiTeksti);
      hiqDraftin('shenimi', shenimiId);
      mbyllPjesen('shenimi');
    } catch (e) {
      console.warn('lexuesi: shënimi nuk u ruajt:', detajiGabimit(e));
      setGabimiShenimit(mesazhiIShkrimit(e, GABIM_SHENIMI));
    }
    kapjaRef.current = false;
    await rifreskoIdete();
  };
  // ---- one idea of the list: its place, its note, away with it
  const ideaEHapur = veprimet === null ? null : idete.find((x) => x.ide.id === veprimet.id)?.ide ?? null;
  const veproMeIden = async (puna: () => Promise<void>, gabimi: string) => {
    if (kapjaRef.current) return;
    kapjaRef.current = true; setIdeaZene(true); setGabimiIdese(null);
    try { await puna(); }
    catch (e) { console.warn('lexuesi: ideja nuk u ndryshua:', detajiGabimit(e)); if (gjalleRef.current) setGabimiIdese(mesazhiIShkrimit(e, gabimi)); }
    kapjaRef.current = false;
    if (!gjalleRef.current) return;
    await rifreskoIdete(); setIdeaZene(false);
  };
  const zhvendosNgaLista = (i: Ide, vendi: Vendi) => {
    if (i.vendi === vendi) return;
    void veproMeIden(async () => {
      await depoRef.current.ndryshoIden(i.id, { teksti: i.teksti, vendi });
      if (njoftimiRef.current?.ideId === i.id) fshiNjoftimin(); // it speaks of the place it had
      thuaj(njoftimIKalimit(vendi));
    }, GABIM_ZHVENDOSJA);
  };
  const hiqNgaLista = (i: Ide) => {
    void veproMeIden(async () => {
      await depoRef.current.fshiIde(i.id);
      for (const d of ['shenimi', 'veprimi', 'ideja'] as const) hiqDraftin(d, i.id);
      if (njoftimiRef.current?.ideId === i.id) fshiNjoftimin(); // its "Zhbëj" has nothing left to undo
      if (seanca.current && Date.parse(i.kapur) >= seanca.current.filloi) ideNeSeance.current = Math.max(0, ideNeSeance.current - 1);
      setVeprimet(null);
      if (ideteRef.current.length <= 1) setIdeteHapur(false);
      thuaj(FJALIA_U_HOQ);
    }, GABIM_ZHBERJA);
  };
  const shkoTeIdeja = (i: IdeNeThesar) => {
    const m = mesazhiShko(i.ide);
    setIdeteHapur(false);
    if (!m) return;
    ruaj(0, true); // the place the reader was at is saved first; the jump itself is not (rules 21 and 117)
    host.current?.dergo(m.faqja !== undefined ? { ...m, ide: i.ide.id } : m); // a PDF finds the sentence on its page by its words
  };

  // ---- the chapters, and the way back (rule 117)
  const hapPermbajtjen = () => {
    if (faza !== 'gati') return;
    if (shiritiHapur) mbyllPjesen('shiriti');
    setPaneliHapur(false); setKapitujt(null); setPermbajtjaHapur(true);
    host.current?.dergo({ t: 'permbajtja' }); // asked every time: the chapter on the screen is another one now
  };
  useEffect(() => {
    if (!permbajtjaHapur || kapitujt !== null) return undefined;
    const t = setTimeout(() => setKapitujt([]), AFATI_I_PERMBAJTJES_MS);
    return () => clearTimeout(t);
  }, [permbajtjaHapur, kapitujt]);
  const shko = (m: Extract<MesazhPerFaqen, { t: 'shko' }>) => {
    setPermbajtjaHapur(false);
    ruaj(0, true);
    host.current?.dergo(m);
  };
  const kthehu = () => {
    const v = kthimiRef.current?.vendi, m = v ? mesazhiShko(v, 'kthim') : null;
    if (m) host.current?.dergo(m); else vendosKthimin(null);
  };
  /** "Qëndro këtu": the page on the screen is the place now. */
  const qendro = () => {
    const k = kthimiRef.current;
    vendosKthimin(null);
    if (!k || !poz) return;
    const pz = pozicioniNgaMesazhi(liberId, poz);
    pozRef.current = pz; udhetimi.current = udhetimiPasPozicionit(udhetimi.current, poz, ruajturNeHapje.current, true);
    aktivitetiTani(); void ruaj(0, true);
  };
  /** The first caught sentence, or the advice closed by hand: it is not shown again, in any book. */
  const mesuaKapjen = () => {
    if (!keshilla) return;
    setKeshilla(false);
    shenoTeMesuar(depoRef.current);
  };
  /** "E mbarova", at the end of the book and on the closing card: the same mark as in the plan and in Biblioteka, where it is also taken back. */
  const eMbarova = async () => {
    if (poShenohet.current || mbaruarRef.current) return true;
    poShenohet.current = true; setGabimiMbarimit(null);
    let ok = false;
    try {
      await depoRef.current.shenoTeLexuar(liberId, new Date().toISOString());
      ok = true;
      if (gjalleRef.current) { setMbaruar(true); thuaj(tekstiIMbarimit(titulli)); }
    } catch (e) {
      console.warn('lexuesi: libri nuk u shënua si i lexuar:', detajiGabimit(e));
      if (gjalleRef.current) setGabimiMbarimit(mesazhiIShkrimit(e, GABIM_MBARIMI));
    }
    poShenohet.current = false;
    return ok;
  };
  const mbarovaNgaFundi = () => {
    if (Date.now() - skajKoha.current < VONESA_E_NJOFTIMIT_MS) return;
    if (skajAfati.current !== null) clearTimeout(skajAfati.current); // it waits for the answer, then stands long enough to be read
    void eMbarova().then((ok) => { if (gjalleRef.current) nisAfatinESkajit(ok ? AFATI_I_SKAJIT_MS : AFATI_I_MBARIMIT_MS); });
  };

  // ---- actions
  /** What the closing card says about the reading it closes: stored, or not. */
  const perfundimi = (ruajtjet: Promise<boolean>[], perseri = false) => {
    setPaRuajtur(null);
    void Promise.all(ruajtjet).then((x) => {
      if (!gjalleRef.current) return;
      if (x.includes(false)) setPaRuajtur(gabimiLeximit.current);
      else if (perseri) thuaj(LEXIMI_U_RUAJT);
    });
  };
  const mbaro = () => {
    if (kartaRef.current) return;
    const vendiRuajtur = ruaj(0, true);
    const se = seanca.current, tani = Date.now();
    const sekonda = se ? sekondatAktive(se.ak, tani) : 0;
    const pikaEPare = kapjaEPare.current && ideNeSeance.current > 0 && p.onFigura !== undefined; // rule 129
    if (se && (sekonda >= SEANCA_KARTA_MIN_SEKONDA || pikaEPare)) {
      se.ak = sfond(se.ak, tani); // time stops while the card is open
      perfundimi([vendiRuajtur, ruajSeancen(true)]); // saved once, when the card appears; "Mbyll librin" does not save again
      setPaneliHapur(false); setIdeteHapur(false); setVeprimet(null); setPermbajtjaHapur(false); setShenimiId(null); fshiSkajin();
      ikur.current = false;
      setKarta({ ...tekstetESeances({ sekonda, lloji: llojiRef.current, udhetimi: udhetimi.current, ide: ideNeSeance.current, etiketat: etiketatRef.current }), sa: ideNeSeance.current, mbarimi: ofrohetMbarimi(pozRef.current, mbaruar) });
      return;
    }
    void ruajSeancen(true); onMbyll();
  };
  /** Both buttons of the closing card leave the same way: the reading was saved when the card appeared, and leaving saves what still is not. */
  const ik = (nga: () => void) => { if (ikur.current) return; ikur.current = true; nga(); };
  /** The same page comes back, also when it was reached with a jump that is not reading yet (rule 117): the way back comes with it. */
  const vazhdoLeximin = () => { const k = kthimiRef.current; rihapNgaKarta(k && poz ? { kthimi: k, pz: pozicioniNgaMesazhi(liberId, poz) } : null); };
  const gjitheFjalia = () => { fjaliaKerkuar.current = true; host.current?.dergo({ t: 'gjithFjalia' }); };
  const ndrysho = (c: Partial<CilesimetLeximit>) => {
    const re = cilesimetPasNdryshimit(cilRef.current, c);
    if (c.tema === undefined && !('pritAnet' in c)) thuaj(tekstiMadhesise(llojiRef.current ?? 'epub', re));
    cilRef.current = re; setCil(re);
    zinxhiriCil.current = zinxhiriCil.current.then(() => depoRef.current.ruajCilesimet(re)).catch((e: unknown) => console.warn('lexuesi: cilësimet nuk u ruajtën:', detajiGabimit(e)));
  };
  ndryshoRef.current = ndrysho;
  /** The password goes to the page and nowhere else. The opening starts its time over: it was the reader's until now. */
  const hapMeFjalekalim = (v: string) => {
    setFjalekalimi((x) => (x ? { ...x, zene: true } : x));
    kufiriHapjes.current = Date.now() + AFATI_MAKS_MS; filloAfatin();
    host.current?.dergo({ t: 'fjalekalimi', v });
  };
  const kthe = (drejt: 'para' | 'mbrapa') => { setPaneliHapur(false); ngaButoni.current = true; host.current?.dergo({ t: 'faqja', drejt }); };

  // ---- look of the chrome
  // The button of the ideas has its room from the start, up to "99 ide" (3 is a little over its width in letters): if it came with the first
  // caught sentence, the title would break in two and the page would be laid out again under the finger. It has no edge, so less room at its
  // sides is not seen, and the whole place is then about as wide as "1 ide" with the sides of the other buttons: the book loses no line to it.
  const vendiIIdeve = { paddingHorizontal: HAPESIRA.s, minWidth: Math.ceil(2 * HAPESIRA.s + 3 * SHKRONJA.madhesi.m * Math.min(SHKALLA_MAKS, fontScale)) };
  const n = ngjyratETemes(cil.tema);
  const st = useMemo(() => stilet(n, cil.tema), [n, cil.tema]);
  const gati = faza === 'gati';
  const vendi = vendiPerShirit(poz, etiketat);
  const llojiAktual: LlojiSkedarit = lloji ?? 'epub';
  const kuf = kufijteEMadhesise(llojiAktual); // PDF: the zoom bounds; EPUB: the font bounds. The two settings never touch each other.
  const madh = vleraEMadhesise(llojiAktual, cil);
  // concept 6: the pill stands by the selected sentence, or (after a capture) by the sentence just caught
  const pilula = zgj ?? (njoftimi !== null ? pilulaPas : null);
  const vendiPilules = vendiIPilules({ kuti: pilula?.kuti, gjeresia: masa.w, lartesia: masa.h, lartesiaPilules, rezervaPoshte: lartesiaNjoftimit + 2 * HAPESIRA.s });
  const siperKeshilles = gati && zgj !== null && !zgj.palexueshme && keshilla && !paneliHapur ? vendiIKeshilles({ kuti: zgj.kuti, lartesia: masa.h, pilula: vendiPilules, lartesiaPilules, lartesiaKeshilles }) : null;
  const skajiDuket = gati && skaj !== null && zgj === null && njoftimi === null && !paneliHapur ? skaj : null;
  // A page button with no page that way looks spent, but it still answers: the page itself knows its edge, and the line says it aloud.
  const zbehur = (drejt: 'para' | 'mbrapa') => gati && (skaj?.drejt === drejt || (poz?.lloji === 'pdf' && poz.faqja !== null && poz.faqja === (drejt === 'para' ? poz.faqeGjithsej : 1)));
  const mbiListe = veprimet !== null || shenimiId !== null; // the list of ideas waits under another sheet
  const rripiLire = zgj === null && njoftimi === null && skajiDuket === null && !paneliHapur; // nothing else stands at the bottom of the page
  // In a book of pictures the gesture finds nothing, so the strip says why. Closed there, the gesture is still taught in the next book.
  const keshillaERripit = !rripiLire || !(gati || faza === 'ngarkim') ? null : skanuar ? 'skanuar' : keshilla ? 'fjalia' : null;
  const rripiFlet = keshillaERripit !== null;
  // What helps after a failure, before "Kthehu": another try, or this book's sheet in Biblioteka (rules 90 and 206).
  const { onBiblioteka } = p;
  const ndihma = faza !== 'gabim' ? null : mundetProvohet(gabimi ?? '') ? { tekst: 'Provo përsëri', testID: 'btn-provo', onPress: () => setProvo((k) => k + 1) }
    : onBiblioteka && zgjidhetNeBiblioteke(gabimi ?? '') ? { tekst: 'Hap Bibliotekën', testID: 'btn-biblioteka', onPress: () => onBiblioteka(liberId) } : null;
  const kthehet = gati && kthimi?.vendi ? kthimi.vendi : null;
  // The way back shares the row with "Aa" while it stands; on a phone too narrow for both, "Aa" waits.
  const tekstiKthimit = kthehet ? tekstiIKthimit(kthehet, poz?.perqind ?? null, etiketat, poz?.faqeGjithsej === 1) : '';
  const vendiPerAa = hynNeDyRreshta(tekstiKthimit, gjeresia - 2 * HAPESIRA.m - 3 * (PREKJA_MIN + HAPESIRA.s), Math.min(SHKALLA_MAKS, fontScale));

  return (
    <View style={st.rrenja} testID="ekrani-lexuesi">
      {/* Under a sheet or the closing card the book waits: the screen reader finds only what is in front. */}
      <View style={st.faqjaELibrit} collapsable={false} importantForAccessibility={perpara ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={perpara}>
      <View style={st.krye}>
        {/* The title's least room grows with the text: the two buttons go under it, together, before a word of the title breaks. */}
        {/* The whole of it opens the chapters; the line under the title is the button for the eye and for the screen reader. */}
        <Pressable accessible={false} focusable={false} disabled={!gati} onPress={hapPermbajtjen} style={[st.titulliKuti, { flexBasis: 96 * Math.min(SHKALLA_MAKS, Math.max(1, fontScale)) }]}>
          <Text ref={titulliRef} style={st.titulli} maxFontSizeMultiplier={SHKALLA_MAKS} numberOfLines={2} accessibilityRole="header" testID="titulli">{titulli}</Text>
          {gati ? (
            <Pressable accessibilityRole="button" accessibilityLabel={['Përmbajtja', vendi !== '' ? `Vendi: ${vendi}` : ''].filter(Boolean).join('. ')} accessibilityState={{ expanded: permbajtjaHapur }} testID="btn-permbajtja"
              onPress={hapPermbajtjen} style={({ pressed }) => [st.vendiRreshti, pressed && SHTYPUR]}>
              {vendi !== '' && (
                <View style={st.vendiPjesa}>
                  <Text style={st.vendi} maxFontSizeMultiplier={SHKALLA_MAKS} testID="vendi">{vendi}</Text>
                  <Text style={st.vendi} maxFontSizeMultiplier={SHKALLA_MAKS}>·</Text>
                </View>
              )}
              <View style={st.vendiPjesa}>
                <Text style={st.vendi} maxFontSizeMultiplier={SHKALLA_MAKS}>Përmbajtja</Text>
                <Ikona emri="poshte" madhesia={12} ngjyra={n.zbehte} />
              </View>
            </Pressable>
          ) : vendi !== '' && <Text style={st.vendi} maxFontSizeMultiplier={SHKALLA_MAKS} accessibilityLabel={`Vendi: ${vendi}`} testID="vendi">{vendi}</Text>}
        </Pressable>
        <View style={st.butonatEKreut}>
          {gati && idete.length > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Idetë e këtij libri: ${tekstiNumritTeIdeve(idete.length)}`} testID="btn-idete"
              onPress={() => { setPaneliHapur(false); setIdeteHapur(true); }} style={({ pressed }) => [st.butoniQete, vendiIIdeve, pressed && SHTYPUR]}>
              <Text style={st.tekstButoni} maxFontSizeMultiplier={SHKALLA_MAKS}>{tekstiNumritTeIdeve(idete.length)}</Text>
            </Pressable>
          ) : <View style={[st.butoniQete, vendiIIdeve]} testID="vendi-i-ideve" />}
          <Pressable accessibilityRole="button" accessibilityLabel="Mbaro leximin" testID="btn-mbaro" onPress={mbaro} style={({ pressed }) => [st.butoniDytesor, pressed && SHTYPUR]}>
            <Text style={st.tekstButoni} maxFontSizeMultiplier={SHKALLA_MAKS}>Mbaro</Text>
          </Pressable>
        </View>
      </View>

      <View style={st.lexuesi} onLayout={(e) => { const { width: w, height: h } = e.nativeEvent.layout; setMasa((m) => (m.w === w && m.h === h ? m : { w, h })); }}>
        <View style={rripi && !rripiFlet && lartesiaELibrit !== null ? { flexGrow: 1, flexShrink: 1, flexBasis: lartesiaELibrit, minHeight: 0 } : st.lexuesi} testID="zona-librit"
          onLayout={(e) => { if (rripiFlet) setLartesiaELibrit(e.nativeEvent.layout.height); }}>
          {faqjaHtml !== null && hostiNdez && (faza === 'ngarkim' || faza === 'gati') && (
            <Host key={provo} ref={host} html={faqjaHtml} fonu={n.fonu} onMesazh={onMesazh} onGabim={onGabimHost} />
          )}
        </View>
        {rripi && (
          <View style={rripiFlet ? { minHeight: lartesiaRripit } : { flexGrow: 0, flexShrink: 1e5, flexBasis: lartesiaRripit, minHeight: 0 }} testID="rripi"
            importantForAccessibility={gati ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!gati}
            onLayout={(e) => { const h = Math.ceil(e.nativeEvent.layout.height); setLartesiaRripit((x) => Math.max(x, h)); }}>
            {keshillaERripit !== null && <KeshillaEKapjes hapi={keshillaERripit} erret={cil.tema === 'erret'} onMbyll={() => { setRripi(false); if (keshillaERripit === 'fjalia') mesuaKapjen(); }} />}
          </View>
        )}
        {faza === 'ngarkim' && fjalekalimi === null && (
          <View style={[st.mbulese, st.mbulesePerbrenda]} testID="gjendje-ngarkim">
            {/* a still page while the book opens: lines of text to come, no spinner */}
            <View style={st.flete} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              {RRESHTAT_E_PRITJES.map((w, i) => <View key={i} style={[st.vijaEPritjes, { width: w }]} />)}
            </View>
            <Text style={st.mesazhi} accessibilityLiveRegion="polite">Po hapet libri…</Text>
          </View>
        )}
        {faza === 'ngarkim' && fjalekalimi !== null && <PyetjaEFjalekalimit gabuar={fjalekalimi.gabuar} zene={fjalekalimi.zene} ngjyrat={n} onHap={hapMeFjalekalim} onKthehu={onMbyll} />}
        {faza === 'mungon' && (
          <ScrollView style={st.mbulese} contentContainerStyle={st.mbulesePerbrenda} bounces={false} testID="gjendje-mungon">
            <Text style={st.mesazhi}>{GABIM_JO_NE_RAFT}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Kthehu" testID="btn-kthehu" onPress={onMbyll} style={({ pressed }) => [st.butoniKryesor, pressed && SHTYPUR]}>
              <Text style={st.tekstKryesor}>Kthehu</Text>
            </Pressable>
          </ScrollView>
        )}
        {faza === 'gabim' && (
          <ScrollView style={st.mbulese} contentContainerStyle={st.mbulesePerbrenda} bounces={false} testID="gjendje-gabim">
            <Text style={st.mesazhi}>{mundetProvohet(gabimi ?? '') ? paProvoPerseri(gabimi ?? '') : gabimi}</Text>
            <View style={st.rreshtiButonash}>
              {ndihma !== null && (
                <Pressable accessibilityRole="button" accessibilityLabel={ndihma.tekst} testID={ndihma.testID} onPress={ndihma.onPress} style={({ pressed }) => [st.butoniKryesor, pressed && SHTYPUR]}>
                  <Text style={st.tekstKryesor}>{ndihma.tekst}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel="Kthehu" testID="btn-kthehu" onPress={onMbyll} style={({ pressed }) => [ndihma !== null ? st.butoniDytesor : st.butoniKryesor, pressed && SHTYPUR]}>
                <Text style={ndihma !== null ? st.tekstButoni : st.tekstKryesor}>Kthehu</Text>
              </Pressable>
            </View>
          </ScrollView>
        )}

        {gati && zgj === null && njoftimi !== null && !paneliHapur && (
          <NjoftimiIKapjes vendi={njoftimi.vendi} nga={njoftimi.nga} gabimi={gabimiNjoftimit} erret={cil.tema === 'erret'} onZhbej={njoftimi.nga === null ? undefined : () => { void zhbej(); }}
            onLartesia={(h) => setLartesiaNjoftimit(Math.max(NJOFTIMI_LARTESIA_FILLESTARE, Math.ceil(h)))} />
        )}
        {skajiDuket !== null && (
          <NjoftimiIVogel tekst={skajiDuket.mbarimi && mbaruar ? tekstiIMbarimit(titulli) : skajiDuket.drejt === null ? VENDI_NUK_U_GJET : tekstiISkajit(skajiDuket.drejt)} gabimi={gabimiMbarimit} erret={cil.tema === 'erret'}
            onMbarova={skajiDuket.mbarimi && !mbaruar ? mbarovaNgaFundi : undefined} />
        )}
        {siperKeshilles !== null && <KeshillaEKapjes hapi="vendi" shkurter={zgj?.fjalia === true} erret={cil.tema === 'erret'} top={siperKeshilles} onLartesia={(h) => setLartesiaKeshilles(Math.ceil(h))} />}
        {gati && pilula !== null && (
          <PilulaEKapjes vendi={vendiPilules} kapurTe={zgj !== null ? null : (njoftimi?.vendi ?? null)} gabimi={gabimiKapjes} erret={cil.tema === 'erret'}
            onVendi={(v) => { void (zgj !== null ? kap(v) : kalo(v)); }} onMbyll={hiqZgjedhjen} onShenim={hapShenimin}
            onGjitheFjalia={zgj?.fjalia ? gjitheFjalia : undefined} vazhdon={zgj?.vazhdon} prere={zgj?.prere} palexueshme={zgj?.palexueshme}
            onLartesia={(h) => setLartesiaPilules(Math.ceil(h))} />
        )}

        {/* A touch on the page puts the panel away, as beside every sheet, and does not turn the page behind it. */}
        {gati && paneliHapur && <Pressable accessibilityRole="button" accessibilityLabel="Mbyll pamjen e faqes" accessible={false} importantForAccessibility="no" testID="perdja-e-panelit" style={StyleSheet.absoluteFill} onPress={() => setPaneliHapur(false)} />}
        {gati && paneliHapur && (
          <HyrjaPoshte style={st.paneli} testID="paneli-pamjes">
            <ScrollView style={st.lista} contentContainerStyle={st.paneliPerbrenda} bounces={false}>
              <View style={st.temat}>
                {TEMAT.map((t) => (
                  <TemaButon key={t.tema} tema={t.tema} emri={t.emri} aktive={cil.tema === t.tema} onZgjidh={() => ndrysho({ tema: t.tema })} />
                ))}
              </View>
              <View style={st.rreshtiMadhesise}>
                <Text style={st.emriRreshtit}>{llojiAktual === 'pdf' ? 'Zmadhimi' : 'Madhësia'}</Text>
                <View style={st.hapat}>
                  <ButonIkone ikona="minus" etiketa={llojiAktual === 'pdf' ? 'Zvogëlo faqen' : 'Zvogëlo shkronjat'} testID="btn-zvogelo" stili={st.disku}
                    caktivizuar={madh <= kuf.min} onPress={() => ndrysho(ndryshimiMadhesise(llojiAktual, cil, -1))} />
                  <Text style={st.vlera} maxFontSizeMultiplier={SHKALLA_MAKS} testID="vlera-madhesise">{tekstiMadhesise(llojiAktual, cil)}</Text>
                  <ButonIkone ikona="plus" etiketa={llojiAktual === 'pdf' ? 'Zmadho faqen' : 'Zmadho shkronjat'} testID="btn-zmadho" stili={st.disku}
                    caktivizuar={madh >= kuf.max} onPress={() => ndrysho(ndryshimiMadhesise(llojiAktual, cil, 1))} />
                </View>
              </View>
              {llojiAktual === 'pdf' && (
                <View style={st.rreshtiMadhesise}>
                  {/* the name is part of the switch's target: the switch itself is smaller than a finger */}
                  <Pressable accessible={false} focusable={false} testID="rreshti-prit-anet" onPress={() => ndrysho({ pritAnet: cil.pritAnet ? undefined : true })} style={st.emriCelesit}>
                    <Text style={st.emriRreshtit}>Hiq anët e bardha</Text>
                  </Pressable>
                  <View style={st.celesi}>
                    <Celesi etiketa="Hiq anët e bardha" ndezur={cil.pritAnet === true} onNdrysho={(v) => ndrysho({ pritAnet: v ? true : undefined })} />
                  </View>
                </View>
              )}
            </ScrollView>
          </HyrjaPoshte>
        )}
      </View>

      <View style={st.fundi}>
        <Pressable accessibilityRole="button" accessibilityLabel="Mbrapa, faqja e mëparshme" testID="btn-mbrapa" disabled={!gati} accessibilityState={{ disabled: !gati }}
          onPress={() => kthe('mbrapa')} style={({ pressed }) => [st.butoniFaqes, kthehet && st.butoniFaqesNgushte, (!gati || zbehur('mbrapa')) && st.joAktiv, pressed && SHTYPUR]}>
          <Ikona emri="mbrapa" madhesia={18} ngjyra={n.teksti} />
          {!kthehet && <Text style={st.tekstButoni} maxFontSizeMultiplier={shkallaEFaqes}>Mbrapa</Text>}
        </Pressable>
        {(!kthehet || vendiPerAa || paneliHapur) && <Pressable accessibilityRole="button" accessibilityLabel="Pamja e faqes" accessibilityState={{ expanded: paneliHapur, disabled: !gati }} testID="btn-aa"
          disabled={!gati} onPress={() => { if (!paneliHapur && shiritiHapur) mbyllPjesen('shiriti'); setPaneliHapur((v) => !v); }} style={({ pressed }) => [st.butoniAa, paneliHapur && st.aktive, !gati && st.joAktiv, pressed && SHTYPUR]}>
          <Text style={[st.tekstAa, paneliHapur && st.tekstAktive]} maxFontSizeMultiplier={SHKALLA_MAKS}>Aa</Text>
        </Pressable>}
        {kthehet && <ButoniIKthimit tekst={tekstiKthimit} fonu={n.teksti} ngjyra={n.fonu} onKthehu={kthehu} onQendro={qendro} />}
        <Pressable accessibilityRole="button" accessibilityLabel="Para, faqja tjetër" testID="btn-para" disabled={!gati} accessibilityState={{ disabled: !gati }}
          onPress={() => kthe('para')} style={({ pressed }) => [st.butoniFaqes, kthehet && st.butoniFaqesNgushte, (!gati || zbehur('para')) && st.joAktiv, pressed && SHTYPUR]}>
          {!kthehet && <Text style={st.tekstButoni} maxFontSizeMultiplier={shkallaEFaqes}>Para</Text>}
          <Ikona emri="para" madhesia={18} ngjyra={n.teksti} />
        </Pressable>
      </View>
      </View>

      {ideteHapur && (
        <View style={st.mbuleseFletes} testID="fleta-idete" accessibilityViewIsModal={!mbiListe} importantForAccessibility={mbiListe ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={mbiListe} onAccessibilityEscape={() => setIdeteHapur(false)}>
          <Pressable accessibilityRole="button" accessibilityLabel="Mbyll listën e ideve" accessible={false} importantForAccessibility="no" style={st.perde} onPress={() => setIdeteHapur(false)} />
          <HyrjaPoshte style={st.fleta}>
            <View style={st.kreuIFletes}>
              <TitullMeTheks stili={st.titulliFletes} tekst="Idetë e këtij libri" />
              <ButonIkone ikona="mbyll" etiketa="Mbyll listën e ideve" testID="btn-mbyll-idete" onPress={() => setIdeteHapur(false)} pafund />
            </View>
            <ScrollView style={st.lista} contentContainerStyle={st.listaPerbrenda}>
              {idete.map((x, i) => {
                const emri = VENDET.find((v) => v.vendi === x.ide.vendi)?.emri ?? '';
                return (
                  <View key={x.ide.id} style={[st.rreshtiIIdese, i > 0 && st.meVije]}>
                    <Pressable accessibilityRole="button" accessibilityLabel={bashkoPerZe(`Shko te fjalia: ${x.ide.teksti}`, emri, x.ide.shenimi)} testID={`ide-${x.ide.id}`}
                      onPress={() => shkoTeIdeja(x)} style={({ pressed }) => [st.ideja, pressed && SHTYPUR]}>
                      <Text style={faqja.fjalia}>{x.ide.teksti}</Text>
                      <View style={st.vendiIIdese}>
                        <PikaEBojes ngjyra={ngjyraEVendit(x.ide.vendi)} />
                        <Text style={faqja.vogel}>{emri}</Text>
                      </View>
                      {x.ide.shenimi ? <Text style={st.shenimiIIdese}>{x.ide.shenimi}</Text> : null}
                    </Pressable>
                    <ButonIkone ikona="tripika" etiketa={`Më shumë për «${fillimiIFjalise(x.ide.teksti)}»`} testID={`me-shume-${x.ide.id}`} onPress={() => { setGabimiIdese(null); setVeprimet({ id: x.ide.id, pyet: false }); }}
                      pafund ngjyra={NGJYRA.vijeZbehte} stili={st.tripika} />
                  </View>
                );
              })}
            </ScrollView>
          </HyrjaPoshte>
        </View>
      )}

      {veprimet !== null && ideaEHapur !== null && (
        <FletaEIdese ide={ideaEHapur} pyet={veprimet.pyet} zene={ideaZene} gabimi={gabimiIdese} onVendi={(v) => zhvendosNgaLista(ideaEHapur, v)}
          onShenim={() => { mbyllPjesen('veprimet'); hapSheniminE(ideaEHapur.id); }} onHiq={() => { setGabimiIdese(null); setVeprimet({ id: ideaEHapur.id, pyet: true }); }}
          onPoHiqe={() => hiqNgaLista(ideaEHapur)} onMbyll={() => mbyllPjesen('veprimet')} />
      )}

      {permbajtjaHapur && (
        <FletaEPermbajtjes rreshtat={kapitujt} lloji={llojiAktual} faqeGjithsej={poz?.faqeGjithsej ?? null} vendi={vendi} etiketat={etiketat} siper={siper}
          onKapitulli={(nr) => shko({ t: 'shko', si: 'shko', kapitulli: nr })} onNumri={shko} onMbyll={() => setPermbajtjaHapur(false)} />
      )}

      {shenimiId !== null && (
        <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={siper} style={st.mbuleseFletes} testID="fleta-shenimit" accessibilityViewIsModal onAccessibilityEscape={() => mbyllPjesen('shenimi')}>
          <Pressable accessibilityRole="button" accessibilityLabel="Mbyll shënimin" accessible={false} importantForAccessibility="no" style={st.perde} onPress={() => mbyllPjesen('shenimi')} />
          <HyrjaPoshte style={st.fleta}>
            <ScrollView style={st.lista} contentContainerStyle={st.fletaPerbrenda} keyboardShouldPersistTaps="handled" bounces={false}>
              <Text style={st.titulliFletes} accessibilityRole="header">Shënim</Text>
              <TextInput value={shenimiTeksti} onChangeText={(t) => { setShenimiTeksti(t); mbajDraftin('shenimi', shenimiId, { teksti: t }, shenimiIRuajtur(shenimiId)); }} multiline maxLength={GJATESIA_MAKS_SHENIMIT} autoFocus
                accessibilityLabel="Shënimi" placeholder="Shkruaj një shënim" placeholderTextColor={NGJYRA.vijeZbehte} style={[faqja.fusheTeksti, st.fusha]} testID="fusha-shenimit" />
              {draftKthyer && gabimiShenimit === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
              {gabimiShenimit !== null && <View testID="gabim-shenimit"><Lajmerimi tekst={gabimiShenimit} /></View>}
              <Cifti>
                <Butoni tekst="Anulo" testID="btn-anulo-shenimin" onPress={() => { hiqDraftin('shenimi', shenimiId); mbyllPjesen('shenimi'); }} />
                <Butoni tekst="Ruaj" lloji="kryesor" testID="btn-ruaj-shenimin" onPress={() => { void ruajShenimin(); }} />
              </Cifti>
            </ScrollView>
          </HyrjaPoshte>
        </KeyboardAvoidingView>
      )}

      {karta !== null && (
        <View style={st.mbuleseFletes} testID="karta-seances" accessibilityViewIsModal onAccessibilityEscape={onMbyll}>
          <View style={st.perde} />
          <HyrjaPoshte style={st.fleta}>
            <ScrollView style={st.lista} contentContainerStyle={st.fletaPerbrenda} bounces={false}>
              <TitullMeTheks stili={st.titulliSeances} etiketa={`Mbyllja e seancës. Lexove ${karta.koha}`} testID="seanca-koha" tekst={`Lexove ${karta.koha}`} />
              <View>
                <View style={st.rreshtiSeances}>
                  <Text style={faqja.vogel}>Vendi në libër</Text>
                  <Text style={faqja.teksti} testID="seanca-rruga">{karta.rruga}</Text>
                </View>
                {karta.ide !== null && (
                  <View style={[st.rreshtiSeances, st.meVije]}>
                    <Text style={faqja.vogel}>Të kapura</Text>
                    <Text style={faqja.teksti} testID="seanca-ide">{karta.ide}</Text>
                  </View>
                )}
              </View>
              {karta.mbarimi && (mbaruar ? <Text style={faqja.teksti} testID="seanca-mbarimi">{tekstiIMbarimit(titulli)}</Text>
                : <Butoni tekst={BUTONI_I_MBARIMIT} ikona="po" testID="btn-e-mbarova" onPress={() => { void eMbarova(); }} />)}
              {gabimiMbarimit !== null && <Lajmerimi tekst={gabimiMbarimit} />}
              {paRuajtur !== null && <Gabimi tekst={paRuajtur} onProvo={() => perfundimi([ruaj(0, true), ruajSeancen(true)], true)} />}
              <Butoni tekst="Mbyll librin" lloji="kryesor" testID="btn-kthehu-seance" onPress={() => ik(onMbyll)} />
              {p.onFigura && karta.sa > 0 && <Butoni tekst={tekstiShikoPiken(karta.sa)} testID="btn-shiko-piken" onPress={() => ik(p.onFigura!)} />}
              <Butoni tekst="Vazhdo leximin" lloji="qete" testID="btn-vazhdo-leximin" onPress={() => ik(vazhdoLeximin)} />
            </ScrollView>
          </HyrjaPoshte>
        </View>
      )}
    </View>
  );
}

/** A sheet or card that arrives from below (phase 9, rule 52): a short slide and fade, none with reduced motion. */
function HyrjaPoshte(p: { style: StyleProp<ViewStyle>; children: ReactNode; testID?: string }) {
  const hyrja = useHyrja('poshte');
  return <Animated.View style={[p.style, hyrja]} testID={p.testID}>{p.children}</Animated.View>;
}

/** The title of a sheet or card that has just arrived: the screen reader goes to it. */
function TitullMeTheks(p: { tekst: string; etiketa?: string; stili: StyleProp<TextStyle>; testID?: string }) {
  const ref = useTheksi();
  return <Text ref={ref} style={p.stili} accessibilityRole="header" accessibilityLabel={p.etiketa} testID={p.testID}>{p.tekst}</Text>;
}

/** A theme shown as itself: a small leaf of its paper with "Aa" in its ink; the chosen one carries a ring. */
function TemaButon(p: { tema: TemaLeximit; emri: string; aktive: boolean; onZgjidh: () => void }) {
  const n = ngjyratETemes(p.tema);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Tema ${p.emri}`} accessibilityState={{ selected: p.aktive }} testID={`tema-${p.tema}`}
      onPress={p.onZgjidh} style={({ pressed }) => [panel.tema, pressed && SHTYPUR]}>
      <View style={[panel.unaza, p.aktive && panel.unazaZgjedhur]}>
        <View style={[panel.fleta, { backgroundColor: n.fonu }]}>
          <Text style={[panel.aa, { color: n.teksti }]} maxFontSizeMultiplier={SHKALLA_MAKS}>Aa</Text>
        </View>
      </View>
      <Text style={[panel.emri, p.aktive && panel.emriZgjedhur]} maxFontSizeMultiplier={SHKALLA_MAKS}>{p.emri}</Text>
    </Pressable>
  );
}

const panel = StyleSheet.create({
  tema: { flex: 1, minWidth: PREKJA_MIN, minHeight: PREKJA_MIN, alignItems: 'center', gap: HAPESIRA.xs },
  unaza: { alignSelf: 'stretch', padding: 2, borderWidth: 2, borderColor: 'transparent', borderRadius: RREZE.m },
  unazaZgjedhur: { borderColor: NGJYRA.vije },
  fleta: { minHeight: PREKJA_MIN + HAPESIRA.s, alignItems: 'center', justifyContent: 'center', borderRadius: RREZE.s, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  aa: { fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  emri: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, textAlign: 'center' },
  emriZgjedhur: { color: NGJYRA.vije, fontWeight: '600' },
});

/** Widths of the still lines on the loading page. */
const RRESHTAT_E_PRITJES = ['100%', '94%', '98%', '88%', '96%', '56%'] as const;

/** Two families: what belongs to the page (bars, loading, errors) takes the reading theme's colours `n`; what floats over it (the "Aa"
 *  panel, the sheets, the closing card) is night, like the capture pill and the rest of the app. */
function stilet(n: NgjyratTemes, tema: TemaLeximit) {
  const butoni = { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, flexDirection: 'row' as const, borderRadius: RREZE.rreth, alignItems: 'center' as const, justifyContent: 'center' as const, gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.l };
  const butoniDytesor = { ...butoni, borderWidth: 1, borderColor: n.vija };
  // the one filled button of a page state: cream on the night page, ink on the paper ones
  const [kryesorFonu, kryesorTeksti] = tema === 'erret' ? [NGJYRA.krem, NGJYRA.nate] : [n.teksti, n.fonu];
  return StyleSheet.create({
    rrenja: { flex: 1, backgroundColor: n.fonu },
    faqjaELibrit: { flex: 1 },
    krye: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s, gap: HAPESIRA.s, minHeight: PREKJA_MIN + HAPESIRA.s },
    titulliKuti: { flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: PREKJA_MIN, justifyContent: 'center' },
    titulli: { color: n.teksti, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p },
    butonatEKreut: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, marginLeft: 'auto' },
    vendi: { color: n.zbehte, fontSize: SHKRONJA.madhesi.s },
    celesi: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, justifyContent: 'center', alignItems: 'flex-end' },
    emriCelesit: { flexGrow: 1, flexShrink: 1, minHeight: PREKJA_MIN, justifyContent: 'center' },
    vendiRreshti: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignSelf: 'flex-start', columnGap: HAPESIRA.xs },
    vendiPjesa: { flexDirection: 'row', alignItems: 'center', columnGap: HAPESIRA.xs },
    lexuesi: { flex: 1 },
    mbulese: { ...StyleSheet.absoluteFill as object, backgroundColor: n.fonu },
    mbulesePerbrenda: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
    flete: { width: '100%', alignSelf: 'center', maxWidth: PERMBAJTJA_MAKS, gap: HAPESIRA.l },
    vijaEPritjes: { height: 12, borderRadius: RREZE.s, backgroundColor: n.vija },
    mesazhi: { color: n.teksti, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, textAlign: 'center' },
    rreshtiButonash: { flexDirection: 'row', gap: HAPESIRA.m, flexWrap: 'wrap', justifyContent: 'center' },
    butoniQete: butoni,
    butoniDytesor,
    butoniKryesor: { ...butoni, backgroundColor: kryesorFonu },
    tekstKryesor: { color: kryesorTeksti, fontSize: SHKRONJA.madhesi.m, fontWeight: '600', textAlign: 'center' },
    tekstButoni: { color: n.teksti, fontSize: SHKRONJA.madhesi.m, textAlign: 'center', flexShrink: 1 },
    fundi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.m, paddingVertical: HAPESIRA.s, borderTopWidth: 1, borderTopColor: n.vija },
    butoniFaqes: { ...butoni, flex: 1, paddingHorizontal: HAPESIRA.s },
    butoniFaqesNgushte: { flex: 0, width: PREKJA_MIN, paddingHorizontal: 0 },
    butoniAa: { ...butoniDytesor, paddingHorizontal: HAPESIRA.s },
    tekstAa: { color: n.teksti, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.p },
    aktive: { backgroundColor: n.teksti, borderColor: n.teksti },
    tekstAktive: { color: n.fonu },
    joAktiv: { opacity: 0.4 },
    // ---- over the page: night
    paneli: { position: 'absolute', left: HAPESIRA.m, right: HAPESIRA.m, bottom: HAPESIRA.s, maxHeight: '96%', backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle, borderRadius: RREZE.l },
    paneliPerbrenda: { padding: HAPESIRA.l, gap: HAPESIRA.l },
    temat: { flexDirection: 'row', gap: HAPESIRA.m },
    rreshtiMadhesise: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: HAPESIRA.s, borderTopWidth: 1, borderTopColor: NGJYRA.ndarese, paddingTop: HAPESIRA.m },
    emriRreshtit: { flexShrink: 1, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
    hapat: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
    disku: { backgroundColor: NGJYRA.nate },
    vlera: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, minWidth: 56, textAlign: 'center', fontVariant: ['tabular-nums'] },
    mbuleseFletes: { ...StyleSheet.absoluteFill as object, justifyContent: 'flex-end' },
    perde: { ...StyleSheet.absoluteFill as object, backgroundColor: NGJYRA.xham },
    fleta: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', maxHeight: '88%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, borderTopWidth: 1, borderColor: NGJYRA.vijeHolle },
    fletaPerbrenda: { paddingHorizontal: HAPESIRA.xl, paddingTop: HAPESIRA.xl, paddingBottom: HAPESIRA.l, gap: HAPESIRA.m },
    kreuIFletes: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, paddingLeft: HAPESIRA.xl, paddingRight: HAPESIRA.m, paddingTop: HAPESIRA.m },
    titulliFletes: { flexShrink: 1, flexGrow: 1, color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.p, lineHeight: 25 },
    lista: { flexGrow: 0, flexShrink: 1 },
    listaPerbrenda: { paddingHorizontal: HAPESIRA.xl, paddingBottom: HAPESIRA.l },
    rreshtiIIdese: { flexDirection: 'row', alignItems: 'flex-start', gap: HAPESIRA.xs },
    ideja: { flex: 1, minWidth: 0, minHeight: PREKJA_MIN, paddingVertical: HAPESIRA.l, gap: HAPESIRA.s },
    tripika: { marginTop: HAPESIRA.s, marginRight: -HAPESIRA.m },
    meVije: { borderTopWidth: 1, borderTopColor: NGJYRA.ndarese },
    vendiIIdese: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
    shenimiIIdese: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serifPjerret, fontSize: SHKRONJA.madhesi.s },
    fusha: { minHeight: PREKJA_MIN * 2, textAlignVertical: 'top' },
    titulliSeances: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, lineHeight: 32 },
    rreshtiSeances: { minHeight: PREKJA_MIN, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: HAPESIRA.m, paddingVertical: HAPESIRA.s },
  });
}
