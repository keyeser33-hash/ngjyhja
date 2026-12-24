import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ActivityIndicator, BackHandler, FlatList, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { GabimDepoje, type Depo, type LiberNeRaft } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { RaftiFalas } from '../kontrata/rafti';
import type { KodiFushes, VazoNeFushe } from '../kontrata/plani';
import type { Id } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import { shkallaPerFjalen } from '../kontrata/ndihmese';
import { ButonIkone, Butoni, Cifti, Fleta, Gabimi, Grupi, Ikona, Njoftimi, PikaEBojes, Pritja, Pyetja, Rresht, Seksion, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { Bosh } from './Bosh';
import { FletaEEmrit } from './FletaEEmrit';
import { FletaEFushes } from './FletaEFushes';
import { Koka } from './Koka';
import { BOSH_BIBLIOTEKA } from './kopjaBosh';
import { etiketaEVeprimitTeFusha, njoftimIShkarkimit, njoftimIVendosjes, vazoELibrit } from './logjikaEPlanit';
import { Shishja } from './Shishja';
import { pergatitSkedarin } from './skedari';
import { etiketaNeRaft, fjaliaEBojes, gjendjaNeRaft, libriNeDore, mundetTeShkarkohetPerseri, njoftimIEmrit, njoftimIHeqjesNgaRafti, njoftimIShkarkimitPerseri, njoftimIZgjedhjesSeSkedarit, prekjaELibrit, sasiaELibrave, type VendiILibrit } from './logjikaEBibliotekes';
import { useLevizjaEReduktuar } from '../kontrata/levizja';
import { MESAZHET, konfirmimiIHeqjes, gjeresiaECelules, kolonatERafit, ndajNeRreshta, ngjyraEShishes, permasatEShishes, pjesaELexuar } from './logjika';

type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; libra: LiberNeRaft[] };
type Veprimi = { liber: LiberNeRaft; hapi: 'veprime' | 'konfirmo' | 'fusha' | 'emri' };
/** A book on the shelf, with the place that colours its ink. */
type NeRaft = { l: LiberNeRaft; vendi: VendiILibrit };

const RAFTI_LARTESIA = 12;
/** How far the bottle sinks into the ledge, so it stands on it. */
const NGULJA = 4;
const ANESORE = HAPESIRA.l;
const HENDEKU = HAPESIRA.s;
const SHISHJA_NE_DORE = 78;

function tekstiGabimit(e: unknown, rezerva: string): string {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn(rezerva, e);
  return rezerva;
}

export function EkraniBiblioteka(p: { depo: Depo; rafti: RaftiFalas; onHap: (liberId: Id) => void; onMbrapa: () => void; onRaftiFalas: () => void; onPlani: () => void; /** A new number: the shelf is read again, without a sign. */ zgjimi?: number }): JSX.Element {
  const { depo, rafti, onHap, onMbrapa, onRaftiFalas, onPlani, zgjimi } = p;
  const { width: gjeresiaEEkranit, fontScale } = useWindowDimensions();
  const width = Math.min(gjeresiaEEkranit, PERMBAJTJA_MAKS);
  const levizjaEReduktuar = useLevizjaEReduktuar();
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [shtimi, setShtimi] = useState(false);
  const [dukeHequr, setDukeHequr] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  /** What went well and would not be seen otherwise: the new bottle stands at the end of the shelf, below what is on the screen. */
  const [lajmi, setLajmi] = useState<string | null>(null);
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
  const hiqjaRef = useRef(false);
  const vendosjaRef = useRef(false);

  useEffect(() => {
    gjalle.current = true;
    return () => { gjalle.current = false; shkarkimiAbort.current?.abort(); };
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

  const shto = useCallback(async () => {
    if (shtimiRef.current) return;
    shtimiRef.current = true;
    setMesazhi(null); setLajmi(null);
    try {
      let rezultati: DocumentPicker.DocumentPickerResult;
      try {
        // '*/*': some Android providers report another type for an EPUB; the store checks the real type from the first bytes.
        rezultati = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false, base64: false });
      } catch (e) {
        if (gjalle.current) setMesazhi(tekstiGabimit(e, MESAZHET.gabimShtimi));
        return;
      }
      if (rezultati.canceled || !rezultati.assets || rezultati.assets.length === 0) return;
      if (gjalle.current) { setShtimi(true); thuaj(MESAZHET.shtimiNeRrjedhe); }
      try {
        const skedari = await pergatitSkedarin(rezultati.assets[0]);
        const liber = await depo.shtoLiber(skedari);
        if (gjalle.current) { const u = njoftimIShkarkimit(liber.titulli, null); setLajmi(u); thuaj(u); await ngarko(false); }
      } catch (e) {
        if (gjalle.current) setMesazhi(tekstiGabimit(e, MESAZHET.gabimShtimi));
      } finally {
        if (gjalle.current) setShtimi(false);
      }
    } finally {
      shtimiRef.current = false;
    }
  }, [depo, ngarko]);

  const hiq = useCallback(async (l: LiberNeRaft) => {
    if (hiqjaRef.current) return;
    hiqjaRef.current = true;
    setDukeHequr(true);
    setMesazhi(null); setLajmi(null);
    try {
      await depo.fshiLiber(l.liber.id);
      if (gjalle.current) { setVeprimi(null); thuaj(njoftimIHeqjesNgaRafti(l.liber.titulli)); await ngarko(false); }
    } catch (e) {
      if (gjalle.current) { setVeprimi(null); setMesazhi(tekstiGabimit(e, MESAZHET.gabimHeqjeje)); }
    } finally {
      hiqjaRef.current = false;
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
      setVeprimi(null);
      thuaj(njoftimIVendosjes(l.liber.titulli, fusha, nendarja));
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current) return;
      setGabimiFushes(tekstiGabimit(e, 'Nuk u ruajt. Provo përsëri.'));
    } finally {
      vendosjaRef.current = false;
      if (gjalle.current) setDukeVendosur(false);
    }
  }, [depo, ngarko]);

  const zgjidhSkedarin = useCallback(async (l: LiberNeRaft) => {
    if (skedariRef.current) return;
    skedariRef.current = true;
    setGabimiSkedarit(null);
    try {
      let rezultati: DocumentPicker.DocumentPickerResult;
      try {
        rezultati = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false, base64: false });
      } catch (e) {
        if (gjalle.current) setGabimiSkedarit(tekstiGabimit(e, MESAZHET.gabimShtimi));
        return;
      }
      if (rezultati.canceled || !rezultati.assets || rezultati.assets.length === 0) return;
      if (gjalle.current) setSkedariZene('zgjidh');
      try {
        const skedari = await pergatitSkedarin(rezultati.assets[0]);
        await depo.vendosSkedarin(l.liber.id, skedari);
        if (!gjalle.current) return;
        setVeprimi(null);
        thuaj(njoftimIZgjedhjesSeSkedarit(l.liber.titulli));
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
      setVeprimi(null);
      thuaj(njoftimIShkarkimitPerseri(l.liber.titulli));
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

  /** Closing the sheet during a download stops the download; while the file is being copied it waits. */
  const mbyllFleten = useCallback(() => {
    if (hiqjaRef.current) return;
    if (shkarkimiAbort.current) shkarkimiAbort.current.abort();
    else if (skedariRef.current) return;
    setGabimiSkedarit(null);
    setVeprimi(null);
  }, []);

  // Android back closes the open sheet or confirmation instead of leaving the Library.
  const fletaHapur = veprimi !== null;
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
  const vendiI = useCallback((l: LiberNeRaft): VendiILibrit => (vendet === null ? undefined : vendet.get(l.liber.id) ?? null), [vendet]);
  const rreshtat = useMemo(() => {
    const neRaft = (libra ?? []).filter((_, i) => i !== neDore).map((l): NeRaft => ({ l, vendi: vendiI(l) }));
    return ndajNeRreshta(neRaft, kolonat);
  }, [libra, neDore, kolonat, vendiI]);
  const hapVeprimet = useCallback((l: LiberNeRaft) => { setGabimiSkedarit(null); setVeprimi({ liber: l, hapi: 'veprime' }); }, []);
  /** The book of the open sheet, as the shelf has it now (its name may have changed meanwhile). */
  const iHapur = veprimi === null ? null : libra?.find((x) => x.liber.id === veprimi.liber.liber.id) ?? veprimi.liber;

  const tePlani = <Rresht ikona="plani" titulli="Plani i zhvillimit" vlera="7 fusha" shigjete onPress={onPlani} etiketa="Plani i zhvillimit. 7 fusha." />;
  const teLibraFalas = <Rresht ikona="libri" titulli="Libra falas" nentitulli="Gutenberg dhe Wikisource" shigjete onPress={onRaftiFalas} etiketa="Libra falas. Gutenberg dhe Wikisource." />;
  const rruget = (
    <Grupi>
      {teLibraFalas}
      {tePlani}
      <Rresht ikona="skedari" titulli="Shto nga telefoni" nentitulli="PDF ose EPUB; skedari mbetet në telefon" onPress={() => void shto()} zene={shtimi} etiketa="Shto një libër nga telefoni. PDF ose EPUB, skedari mbetet në telefon." />
    </Grupi>
  );
  const kreu = libra !== null && (
    <View style={s.kreu}>
      {neDore !== null && <NeDore x={{ l: libra[neDore], vendi: vendiI(libra[neDore]) }} gjeresia={width} levizjaEReduktuar={levizjaEReduktuar} onHap={onHap} onVeprime={hapVeprimet} />}
      {rreshtat.length > 0 && <Seksion titulli="Rafti" djathtas={sasiaELibrave(libra.length - (neDore === null ? 0 : 1))} />}
    </View>
  );

  return (
    <View style={faqja.ekrani}>
      <View
        style={faqja.pjesaKryesore}
        importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={fletaHapur}
      >
        <Koka titulli="Biblioteka" onMbrapa={onMbrapa} djathtas={<ButonIkone ikona="plus" etiketa="Shto një libër" ndihme="PDF ose EPUB nga telefoni, skedari mbetet në telefon" onPress={() => void shto()} caktivizuar={shtimi || gjendja.lloji !== 'gati'} />} />
        {mesazhi !== null && <View style={faqja.nenKoke}><Njoftimi tekst={mesazhi} /></View>}
        {lajmi !== null && mesazhi === null && !shtimi && <View style={faqja.nenKoke}><Njoftimi tekst={lajmi} lloji="qete" /></View>}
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
              <Rafti librat={item} gjeresia={gjeresiaCelules} rreshtaTitulli={fontScale > 1.3 ? 5 : 3} levizjaEReduktuar={levizjaEReduktuar} onHap={onHap} onVeprime={hapVeprimet} />
            )}
          />
        )}
        {shtimi && (
          <View style={s.shtimi} accessibilityRole="alert">
            <ActivityIndicator color={NGJYRA.vije} />
            <Text style={faqja.teksti}>{MESAZHET.shtimiNeRrjedhe}</Text>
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
          mundShkarkim={mundetTeShkarkohetPerseri(iHapur.liber)}
          skedariZene={skedariZene}
          gabimiSkedarit={gabimiSkedarit}
          onZgjidhSkedarin={() => void zgjidhSkedarin(iHapur)}
          onShkarkoPerseri={() => void shkarkoPerseri(iHapur)}
          onMbyll={mbyllFleten}
          onFusha={() => { setGabimiFushes(null); setVeprimi({ liber: iHapur, hapi: 'fusha' }); }}
          onEmri={() => setVeprimi({ liber: iHapur, hapi: 'emri' })}
          onKonfirmo={() => setVeprimi({ liber: iHapur, hapi: 'konfirmo' })}
          onMbrapaNgaKonfirmimi={() => setVeprimi({ liber: iHapur, hapi: 'veprime' })}
          onHiq={() => void hiq(iHapur)}
        />
      )}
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

/** The book in hand: the one read last and not finished. The first thing on the page, with the one thing to do. */
function NeDore(p: { x: NeRaft; /** Of the page, for the size of the name. */ gjeresia: number; levizjaEReduktuar: boolean; onHap: (id: Id) => void; onVeprime: (l: LiberNeRaft) => void }): JSX.Element {
  const { l, vendi } = p.x;
  const nen = [l.liber.autori?.trim(), gjendjaNeRaft(l).tekst].filter(Boolean).join(' · ');
  const vendiIEmrit = p.gjeresia - 2 * ANESORE - 3 * (HAPESIRA.l + 2) - SHISHJA_NE_DORE - HAPESIRA.xl;
  return (
    <View>
      <Pressable
        onPress={() => p.onHap(l.liber.id)}
        onLongPress={() => p.onVeprime(l)}
        accessibilityRole="button"
        accessibilityLabel={etiketaNeRaft(l, vendi)}
        style={({ pressed }) => [s.neDore, pressed && SHTYPUR]}
      >
        <Shishja pjesa={pjesaELexuar(l.pozicioni)} ngjyra={ngjyraEShishes(vendi)} gjeresia={SHISHJA_NE_DORE} levizjaEReduktuar={p.levizjaEReduktuar} />
        <View style={s.neDoreTekst}>
          <Text style={s.neDoreTitull} numberOfLines={3} maxFontSizeMultiplier={shkallaPerFjalen(l.liber.titulli, SHKRONJA.madhesi.l, vendiIEmrit)}>{l.liber.titulli}</Text>
          <Text style={faqja.vogel}>{nen}</Text>
          <View style={s.lexo}><Text style={s.lexoTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>Lexo</Text></View>
        </View>
      </Pressable>
      <ButonIkone ikona="tripika" etiketa={`Veprime për «${l.liber.titulli}»`} onPress={() => p.onVeprime(l)} pafund stili={s.tripikaNeDore} />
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
              <ButonIkone ikona="tripika" etiketa={`Veprime për «${l.liber.titulli}»`} onPress={() => p.onVeprime(l)} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.tripika} />
            </View>
          );
        })}
      </View>
    </View>
  );
}

function FletaELibrit(p: { veprimi: Veprimi; vendi: VendiILibrit; zene: boolean; paSkedar: boolean; mundShkarkim: boolean; skedariZene: 'zgjidh' | 'shkarko' | null; gabimiSkedarit: string | null; onZgjidhSkedarin: () => void; onShkarkoPerseri: () => void; etiketaEFushes: string; etiketaPerLexues: string; kaVend: boolean; onMbyll: () => void; onMbrapaNgaKonfirmimi: () => void; onFusha: () => void; onEmri: () => void; onKonfirmo: () => void; onHiq: () => void }): JSX.Element {
  const titulli = p.veprimi.liber.liber.titulli;
  const ndalur = p.skedariZene !== null;
  const boja = fjaliaEBojes(p.vendi);
  if (p.veprimi.hapi === 'konfirmo') {
    return (
      <Fleta onMbyll={p.onMbyll}>
        <Pyetja tekst={konfirmimiIHeqjes(titulli, p.kaVend)} />
        <Cifti>
          <Butoni tekst="Anulo" onPress={p.onMbrapaNgaKonfirmimi} caktivizuar={p.zene} />
          <Butoni tekst={p.zene ? 'Po hiqet…' : 'Hiqe'} etiketa="Hiqe" lloji="rrezik" onPress={p.onHiq} zene={p.zene} />
        </Cifti>
      </Fleta>
    );
  }
  return (
    <Fleta onMbyll={p.onMbyll} titulli={titulli} rreshtaMaks={5}>
      {!!p.veprimi.liber.liber.autori?.trim() && <Text style={faqja.vogel}>{p.veprimi.liber.liber.autori.trim()}</Text>}
      {boja !== null && <View style={s.boja}><PikaEBojes ngjyra={ngjyraEShishes(p.vendi)} /><Text style={[faqja.vogel, s.bojaTekst]}>{boja}</Text></View>}
      {p.paSkedar && <Shpjegim>Ky libër nuk ka skedar në këtë telefon.</Shpjegim>}
      {p.gabimiSkedarit !== null && <Njoftimi tekst={p.gabimiSkedarit} />}
      <View>
        {p.paSkedar && <Rresht ikona="skedari" titulli={p.skedariZene === 'zgjidh' ? 'Po shtohet skedari…' : 'Zgjidh skedarin'} etiketa="Zgjidh skedarin" onPress={p.onZgjidhSkedarin} caktivizuar={p.skedariZene === 'shkarko'} zene={p.skedariZene === 'zgjidh'} />}
        {p.paSkedar && p.mundShkarkim && <Rresht ikona="shkarko" titulli={p.skedariZene === 'shkarko' ? 'Po shkarkohet…' : 'Shkarko përsëri'} etiketa="Shkarko përsëri" onPress={p.onShkarkoPerseri} caktivizuar={p.skedariZene === 'zgjidh'} zene={p.skedariZene === 'shkarko'} pas={p.skedariZene === 'shkarko' ? <ActivityIndicator color={NGJYRA.vije} /> : undefined} />}
        <Rresht ikona="ndrysho" titulli="Ndrysho titullin" etiketa={`Ndrysho titullin ose autorin e librit «${titulli}»`} onPress={p.onEmri} caktivizuar={ndalur} />
        <Rresht ikona="plani" titulli={p.etiketaEFushes} etiketa={p.etiketaPerLexues} onPress={p.onFusha} caktivizuar={ndalur} />
        <Rresht ikona="hiq" titulli="Hiqe nga rafti" etiketa={`Hiqe «${titulli}» nga rafti`} rrezik onPress={p.onKonfirmo} caktivizuar={ndalur} />
      </View>
      <Butoni tekst="Anulo" onPress={p.onMbyll} />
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
  plot: { flex: 1 },
  boja: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  bojaTekst: { flexShrink: 1 },
  lista: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: ANESORE, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.xxl * 2 },
  kreu: { gap: HAPESIRA.xl, paddingBottom: HAPESIRA.l },
  fundi: { width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', paddingHorizontal: ANESORE, paddingBottom: HAPESIRA.l },
  neDore: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.l + 2, padding: HAPESIRA.l + 2, borderRadius: RREZE.l, backgroundColor: NGJYRA.nateLart },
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
  shtimi: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.l, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, borderWidth: 1, borderColor: NGJYRA.vijeHolle, padding: HAPESIRA.l, minHeight: PREKJA_MIN },
});
