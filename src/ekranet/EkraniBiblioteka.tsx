import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, FlatList, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { GabimDepoje, type Depo, type LiberNeRaft } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { RaftiFalas } from '../kontrata/rafti';
import type { KodiFushes, VazoNeFushe } from '../kontrata/plani';
import type { Id } from '../kontrata/modeli';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { FletaEFushes } from './FletaEFushes';
import { FletaView } from './FletaHyrese';
import { Koka } from './Koka';
import { etiketaEVeprimitTeFusha, njoftimIVendosjes, vazoELibrit } from './logjikaEPlanit';
import { Shishja } from './Shishja';
import { pergatitSkedarin } from './skedari';
import { PA_SKEDAR, etiketaEPaSkedar, mundetTeShkarkohetPerseri, njoftimIShkarkimitPerseri, njoftimIZgjedhjesSeSkedarit, prekjaELibrit } from './logjikaEBibliotekes';
import { useLevizjaEReduktuar } from '../kontrata/levizja';
import { MESAZHET, konfirmimiIHeqjes, gjeresiaECelules, kolonatERafit, ndajNeRreshta, ngjyraEShishes, perqindjaTekst, permasatEShishes, pjesaELexuar } from './logjika';

type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; libra: LiberNeRaft[] };
type Veprimi = { liber: LiberNeRaft; hapi: 'veprime' | 'konfirmo' | 'fusha' };
/** One cell of the shelf: the "add" bottle first, then the books, then (for an odd count) an empty filler. */
type Qeliza = { lloji: 'shto' } | { lloji: 'liber'; l: LiberNeRaft; indeksi: number } | { lloji: 'bosh' };

const RAFTI_LARTESIA = 18;
/** How far the bottle sinks into the ledge, so it stands on it. */
const NGULJA = 6;

const ANESORE = HAPESIRA.l;
const HENDEKU = HAPESIRA.m;

function tekstiGabimit(e: unknown, rezerva: string): string {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn(rezerva, e);
  return rezerva;
}

export function EkraniBiblioteka(p: { depo: Depo; rafti: RaftiFalas; onHap: (liberId: Id) => void; onMbrapa: () => void; onRaftiFalas: () => void; onPlani: () => void }): JSX.Element {
  const { depo, rafti, onHap, onMbrapa, onRaftiFalas, onPlani } = p;
  const { width } = useWindowDimensions();
  const levizjaEReduktuar = useLevizjaEReduktuar();
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [shtimi, setShtimi] = useState(false);
  const [dukeHequr, setDukeHequr] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const [veprimi, setVeprimi] = useState<Veprimi | null>(null);
  /** Pots, to show "Fusha: ..." in the book sheet; a failed read only means every book says "Vendose në një fushë". */
  const [vazot, setVazot] = useState<VazoNeFushe[]>([]);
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
      const vazotELexuara = await depo.listoVazot().catch((e: unknown) => { console.warn('listoVazot dështoi', e); return null; });
      if (gjalle.current && nr === ngarkimi.current) {
        if (vazotELexuara !== null) setVazot(vazotELexuara);
        setGjendja({ lloji: 'gati', libra });
      }
    } catch (e) {
      console.warn('listoLibrat dështoi', e);
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gabim' });
    }
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);

  const shto = useCallback(async () => {
    if (shtimiRef.current) return;
    shtimiRef.current = true;
    setMesazhi(null);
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
      if (gjalle.current) setShtimi(true);
      try {
        const skedari = await pergatitSkedarin(rezultati.assets[0]);
        await depo.shtoLiber(skedari);
        if (gjalle.current) await ngarko(false);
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
    setMesazhi(null);
    try {
      await depo.fshiLiber(l.liber.id);
      if (gjalle.current) { setVeprimi(null); await ngarko(false); }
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
      AccessibilityInfo.announceForAccessibility(njoftimIVendosjes(l.liber.titulli, fusha, nendarja));
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current) return;
      const m = tekstiGabimit(e, 'Nuk u ruajt. Provo përsëri.');
      setGabimiFushes(m);
      AccessibilityInfo.announceForAccessibility(m);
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
        AccessibilityInfo.announceForAccessibility(njoftimIZgjedhjesSeSkedarit(l.liber.titulli, null));
        await ngarko(false);
      } catch (e) {
        if (!gjalle.current) return;
        const m = tekstiGabimit(e, MESAZHET.gabimShtimi);
        setGabimiSkedarit(m);
        AccessibilityInfo.announceForAccessibility(njoftimIZgjedhjesSeSkedarit(l.liber.titulli, m));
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
      // accessibilityLiveRegion works on Android only; VoiceOver is told in words (lesson 45).
      AccessibilityInfo.announceForAccessibility(njoftimIShkarkimitPerseri(l.liber.titulli, null));
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current) return;
      if (ac.signal.aborted) { await ngarko(false); return; }
      const m = tekstiGabimit(e, 'Libri nuk u shkarkua. Provo përsëri.');
      setGabimiSkedarit(m);
      AccessibilityInfo.announceForAccessibility(njoftimIShkarkimitPerseri(l.liber.titulli, m));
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

  const kolonat = kolonatERafit(width);
  const gjeresiaCelules = gjeresiaECelules(width, kolonat, ANESORE, HENDEKU);
  const libra = gjendja.lloji === 'gati' ? gjendja.libra : null;
  const rreshtat = useMemo(() => {
    if (libra === null) return [];
    const qelizat: Qeliza[] = [{ lloji: 'shto' }, ...libra.map((l, indeksi): Qeliza => ({ lloji: 'liber', l, indeksi }))];
    while (qelizat.length % kolonat !== 0) qelizat.push({ lloji: 'bosh' });
    return ndajNeRreshta(qelizat, kolonat);
  }, [libra, kolonat]);

  const kreu = mesazhi !== null ? (
    <View style={s.mesazh} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Text style={s.mesazhTekst}>{mesazhi}</Text>
    </View>
  ) : null;

  return (
    <View style={s.ekrani}>
      <View
        style={s.pjesaKryesore}
        importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={fletaHapur}
      >
        <Koka titulli="Biblioteka" onMbrapa={onMbrapa} />
        <Pressable
          onPress={onRaftiFalas}
          accessibilityRole="button"
          accessibilityLabel="Libra falas. Gutenberg dhe Wikisource."
          style={({ pressed }) => [s.falas, pressed && SHTYPUR]}
        >
          <Text style={s.falasTekst}>Libra falas · Gutenberg dhe Wikisource</Text>
          <Text style={s.falasShigjeta}>›</Text>
        </Pressable>
        <Pressable
          onPress={onPlani}
          accessibilityRole="button"
          accessibilityLabel="Plani i zhvillimit. 7 fusha."
          style={({ pressed }) => [s.falas, pressed && SHTYPUR]}
        >
          <Text style={s.falasTekst}>Plani i zhvillimit · 7 fusha</Text>
          <Text style={s.falasShigjeta}>›</Text>
        </Pressable>
        {gjendja.lloji === 'ngarkim' && (
          <View style={s.qender} accessibilityLiveRegion="polite">
            <ActivityIndicator color={NGJYRA.vije} size="large" />
            <Text style={s.teksti}>Po hapet rafti…</Text>
          </View>
        )}
        {gjendja.lloji === 'gabim' && (
          <View style={s.qender}>
            <Text style={s.teksti} accessibilityRole="alert">{MESAZHET.gabimNgarkimi}</Text>
            <Pressable onPress={() => void ngarko(true)} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Provo përsëri</Text>
            </Pressable>
          </View>
        )}
        {gjendja.lloji === 'gati' && (
          <FlatList
            key={`kolonat-${kolonat}`}
            data={rreshtat}
            keyExtractor={(r) => r.map((q) => (q.lloji === 'liber' ? q.l.liber.id : q.lloji)).join('|')}
            ListHeaderComponent={kreu ?? undefined}
            ListFooterComponent={gjendja.libra.length === 0 ? <Text style={[s.teksti, s.bosh]}>Rafti është bosh. Shto librin e parë ose merr një libër falas.</Text> : undefined}
            contentContainerStyle={s.lista}
            initialNumToRender={6}
            windowSize={7}
            removeClippedSubviews
            renderItem={({ item }) => (
              <Rafti
                qelizat={item}
                gjeresia={gjeresiaCelules}
                zene={shtimi}
                levizjaEReduktuar={levizjaEReduktuar}
                onShto={() => void shto()}
                onHap={onHap}
                onVeprime={(l) => { setGabimiSkedarit(null); setVeprimi({ liber: l, hapi: 'veprime' }); }}
              />
            )}
          />
        )}
        {shtimi && (
          <View style={s.shtimi} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <ActivityIndicator color={NGJYRA.vije} />
            <Text style={s.shtimiTekst}>{MESAZHET.shtimiNeRrjedhe}</Text>
          </View>
        )}
      </View>
      {veprimi !== null && veprimi.hapi !== 'fusha' && (
        <Fleta
          veprimi={veprimi}
          zene={dukeHequr}
          etiketaEFushes={etiketaEVeprimitTeFusha(vazoELibrit(vazot, veprimi.liber.liber.id))}
          etiketaPerLexues={etiketaEVeprimitTeFusha(vazoELibrit(vazot, veprimi.liber.liber.id), true)}
          kaVend={vazoELibrit(vazot, veprimi.liber.liber.id) !== undefined}
          paSkedar={eshtePaSkedar(veprimi.liber.liber)}
          mundShkarkim={mundetTeShkarkohetPerseri(veprimi.liber.liber)}
          skedariZene={skedariZene}
          gabimiSkedarit={gabimiSkedarit}
          onZgjidhSkedarin={() => void zgjidhSkedarin(veprimi.liber)}
          onShkarkoPerseri={() => void shkarkoPerseri(veprimi.liber)}
          onMbyll={mbyllFleten}
          onFusha={() => { setGabimiFushes(null); setVeprimi({ liber: veprimi.liber, hapi: 'fusha' }); }}
          onKonfirmo={() => setVeprimi({ liber: veprimi.liber, hapi: 'konfirmo' })}
          onMbrapaNgaKonfirmimi={() => setVeprimi({ liber: veprimi.liber, hapi: 'veprime' })}
          onHiq={() => void hiq(veprimi.liber)}
        />
      )}
      {veprimi !== null && veprimi.hapi === 'fusha' && (
        <FletaEFushes
          titulli={veprimi.liber.liber.titulli}
          aktuale={(() => { const v = vazoELibrit(vazot, veprimi.liber.liber.id); return v ? { fusha: v.vazo.fusha, nendarja: v.vazo.nendarja } : null; })()}
          zene={dukeVendosur}
          gabimi={gabimiFushes}
          onMbyll={() => { if (!vendosjaRef.current) setVeprimi(null); }}
          onZgjidh={(fusha, nendarja) => void vendos(veprimi.liber, fusha, nendarja)}
        />
      )}
    </View>
  );
}

/** One row of the shelf: the cells side by side, and one continuous stone ledge under the bottles. */
function Rafti(p: { qelizat: Qeliza[]; gjeresia: number; zene: boolean; levizjaEReduktuar: boolean; onShto: () => void; onHap: (id: Id) => void; onVeprime: (l: LiberNeRaft) => void }): JSX.Element {
  const { gjeresia: gj } = p;
  const sh = permasatEShishes(gj);
  const zonaL = sh.lartesia + NGULJA;
  return (
    <View style={s.rafti}>
      <View style={[s.guri, { top: sh.lartesia - NGULJA, height: RAFTI_LARTESIA }]} />
      <View style={s.rreshti}>
        {p.qelizat.map((q, i) => {
          if (q.lloji === 'bosh') return <View key={`b${i}`} style={{ width: gj }} />;
          if (q.lloji === 'shto') {
            return (
              <View key="shto" style={{ width: gj }}>
                <Pressable
                  onPress={p.onShto}
                  disabled={p.zene}
                  accessibilityRole="button"
                  accessibilityLabel="Shto një libër. PDF ose EPUB nga telefoni, skedari mbetet në telefon."
                  accessibilityState={{ disabled: p.zene, busy: p.zene }}
                  style={({ pressed }) => [s.qeliza, pressed && SHTYPUR]}
                >
                  <View style={[s.zona, { height: zonaL }]}>
                    <Shishja pjesa={0} ngjyra={NGJYRA.vije} gjeresia={sh.gjeresia} bosh levizjaEReduktuar={p.levizjaEReduktuar} />
                  </View>
                  <Text style={s.titulliLibrit}>Shto një libër</Text>
                  <Text style={s.nentitulli}>PDF ose EPUB nga telefoni · skedari mbetet në telefon</Text>
                </Pressable>
              </View>
            );
          }
          const tekstiPerqindjes = perqindjaTekst(q.l.pozicioni);
          const paSkedar = eshtePaSkedar(q.l.liber);
          return (
            <View key={q.l.liber.id} style={{ width: gj }}>
              <Pressable
                onPress={() => (prekjaELibrit(q.l.liber) === 'lexo' ? p.onHap(q.l.liber.id) : p.onVeprime(q.l))}
                onLongPress={() => p.onVeprime(q.l)}
                accessibilityRole="button"
                accessibilityLabel={paSkedar ? etiketaEPaSkedar(q.l.liber.titulli) : `Hap «${q.l.liber.titulli}», ${tekstiPerqindjes}`}
                accessibilityHint={paSkedar ? undefined : 'Mbaje shtypur për të hequr nga rafti'}
                style={({ pressed }) => [s.qeliza, pressed && SHTYPUR]}
              >
                <View style={[s.zona, { height: zonaL }, paSkedar && s.zbehur]}>
                  <Shishja pjesa={pjesaELexuar(q.l.pozicioni)} ngjyra={ngjyraEShishes(q.indeksi)} gjeresia={sh.gjeresia} levizjaEReduktuar={p.levizjaEReduktuar} />
                </View>
                <Text style={s.titulliLibrit} numberOfLines={2}>{q.l.liber.titulli}</Text>
                <Text style={s.nentitulli}>{paSkedar ? PA_SKEDAR : tekstiPerqindjes}</Text>
              </Pressable>
              <Pressable
                onPress={() => p.onVeprime(q.l)}
                accessibilityRole="button"
                accessibilityLabel={`Veprime për «${q.l.liber.titulli}»`}
                style={({ pressed }) => [s.tripika, pressed && SHTYPUR]}
              >
                <Text style={s.tripikaTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>…</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Fleta(p: { veprimi: Veprimi; zene: boolean; paSkedar: boolean; mundShkarkim: boolean; skedariZene: 'zgjidh' | 'shkarko' | null; gabimiSkedarit: string | null; onZgjidhSkedarin: () => void; onShkarkoPerseri: () => void; etiketaEFushes: string; etiketaPerLexues: string; kaVend: boolean; onMbyll: () => void; onMbrapaNgaKonfirmimi: () => void; onFusha: () => void; onKonfirmo: () => void; onHiq: () => void }): JSX.Element {
  const titulli = p.veprimi.liber.liber.titulli;
  return (
    <View style={s.mbulesa}>
      <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={p.onMbyll} accessibilityRole="button" accessibilityLabel="Mbyll" />
      <FletaView style={s.flete} accessibilityViewIsModal>
        {p.veprimi.hapi === 'veprime' ? (
          <>
            <Text accessibilityRole="header" style={s.fleteTitulli} numberOfLines={2}>{titulli}</Text>
            {p.paSkedar && (
              <>
                <Text style={s.fleteTeksti}>Ky libër nuk ka skedar në këtë telefon.</Text>
                <Pressable onPress={p.onZgjidhSkedarin} disabled={p.skedariZene !== null} accessibilityRole="button" accessibilityLabel="Zgjidh skedarin" accessibilityState={{ disabled: p.skedariZene !== null, busy: p.skedariZene === 'zgjidh' }} style={({ pressed }) => [s.fleteVeprimi, pressed && SHTYPUR]}>
                  <Text style={s.butonTekst}>{p.skedariZene === 'zgjidh' ? 'Po shtohet skedari…' : 'Zgjidh skedarin'}</Text>
                </Pressable>
                {p.mundShkarkim && (
                  <Pressable onPress={p.onShkarkoPerseri} disabled={p.skedariZene !== null} accessibilityRole="button" accessibilityLabel="Shkarko përsëri" accessibilityState={{ disabled: p.skedariZene !== null, busy: p.skedariZene === 'shkarko' }} style={({ pressed }) => [s.fleteVeprimi, pressed && SHTYPUR]}>
                    <Text style={s.butonTekst}>{p.skedariZene === 'shkarko' ? 'Po shkarkohet…' : 'Shkarko përsëri'}</Text>
                  </Pressable>
                )}
                {p.skedariZene === 'shkarko' && <ActivityIndicator color={NGJYRA.vije} />}
                {p.gabimiSkedarit !== null && <Text style={s.fleteGabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{p.gabimiSkedarit}</Text>}
              </>
            )}
            <Pressable onPress={p.onFusha} disabled={p.skedariZene !== null} accessibilityRole="button" accessibilityLabel={p.etiketaPerLexues} accessibilityState={{ disabled: p.skedariZene !== null }} style={({ pressed }) => [s.fleteVeprimi, p.skedariZene !== null && s.zbehur, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>{p.etiketaEFushes}</Text>
            </Pressable>
            <Pressable onPress={p.onKonfirmo} disabled={p.skedariZene !== null} accessibilityRole="button" accessibilityLabel={`Hiqe «${titulli}» nga rafti`} accessibilityState={{ disabled: p.skedariZene !== null }} style={({ pressed }) => [s.fleteVeprimi, p.skedariZene !== null && s.zbehur, pressed && SHTYPUR]}>
              <Text style={s.fleteVeprimiTekst}>Hiqe nga rafti</Text>
            </Pressable>
            <Pressable onPress={p.onMbyll} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.fleteVeprimi, pressed && SHTYPUR]}>
              <Text style={s.butonTekstVije}>Anulo</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={s.fleteTeksti} accessibilityRole="alert">{konfirmimiIHeqjes(titulli, p.kaVend)}</Text>
            <View style={s.fleteRresht}>
              <Pressable onPress={p.onMbrapaNgaKonfirmimi} disabled={p.zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, s.fleteButon, pressed && SHTYPUR]}>
                <Text style={s.butonTekst}>Anulo</Text>
              </Pressable>
              <Pressable onPress={p.onHiq} disabled={p.zene} accessibilityRole="button" accessibilityLabel="Hiqe" accessibilityState={{ busy: p.zene }} style={({ pressed }) => [s.buton, s.fleteButon, s.rrezik, pressed && SHTYPUR]}>
                <Text style={s.rrezikTekst}>{p.zene ? 'Po hiqet…' : 'Hiqe'}</Text>
              </Pressable>
            </View>
          </>
        )}
      </FletaView>
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  pjesaKryesore: { flex: 1 },
  qender: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, textAlign: 'center' },
  bosh: { paddingTop: HAPESIRA.xl, paddingHorizontal: HAPESIRA.l },
  lista: { paddingHorizontal: ANESORE, paddingTop: HAPESIRA.m, paddingBottom: HAPESIRA.xxl * 2 },
  rafti: { marginBottom: HAPESIRA.xl },
  rreshti: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  guri: {
    position: 'absolute', left: -ANESORE / 2, right: -ANESORE / 2,
    borderRadius: RREZE.s, backgroundColor: NGJYRA.nateLart,
    borderTopWidth: 1, borderTopColor: NGJYRA.vijeHolle,
    borderBottomWidth: 4, borderBottomColor: NGJYRA.nateThelle,
  },
  // Only the bottle is dimmed, never the text (lesson 49).
  zbehur: { opacity: 0.4 },
  falas: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: ANESORE, marginTop: HAPESIRA.xs, paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.m, backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  falasTekst: { flex: 1, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  falasShigjeta: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xl },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  butonTekstVije: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m },
  mesazh: { borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.gabim, padding: HAPESIRA.m, marginBottom: HAPESIRA.m },
  mesazhTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  qeliza: { alignItems: 'center', minHeight: PREKJA_MIN },
  zona: { alignItems: 'center', justifyContent: 'flex-start', alignSelf: 'stretch' },
  titulliLibrit: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.m, textAlign: 'center', marginTop: HAPESIRA.m, paddingHorizontal: HAPESIRA.xs },
  nentitulli: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs + 1, textAlign: 'center', marginTop: HAPESIRA.xs, paddingHorizontal: HAPESIRA.xs },
  tripika: { position: 'absolute', top: 0, right: 0, width: PREKJA_MIN, height: PREKJA_MIN, alignItems: 'center', justifyContent: 'center' },
  tripikaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.l, lineHeight: 32, backgroundColor: NGJYRA.xham, borderRadius: RREZE.rreth, width: 32, height: 32, textAlign: 'center', overflow: 'hidden' },
  shtimi: { position: 'absolute', left: HAPESIRA.l, right: HAPESIRA.l, bottom: HAPESIRA.l, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, padding: HAPESIRA.l, minHeight: PREKJA_MIN },
  shtimiTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, padding: HAPESIRA.xl, gap: HAPESIRA.m },
  fleteTitulli: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.m },
  fleteTeksti: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  fleteVeprimi: { minHeight: PREKJA_MIN, justifyContent: 'center' },
  fleteGabim: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  fleteVeprimiTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.m },
  fleteRresht: { flexDirection: 'row', gap: HAPESIRA.m },
  fleteButon: { flex: 1 },
  rrezik: { borderColor: NGJYRA.gabim },
  rrezikTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.m },
});
