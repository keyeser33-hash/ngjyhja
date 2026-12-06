import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, FlatList, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { GabimDepoje, type Depo, type LiberNeRaft } from '../kontrata/depo';
import type { KodiFushes, VazoNeFushe } from '../kontrata/plani';
import type { Id } from '../kontrata/modeli';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';
import { FletaEFushes } from './FletaEFushes';
import { Koka } from './Koka';
import { etiketaEVeprimitTeFusha, njoftimIVendosjes, vazoELibrit } from './logjikaEPlanit';
import { Shishja } from './Shishja';
import { pergatitSkedarin } from './skedari';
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

export function EkraniBiblioteka(p: { depo: Depo; onHap: (liberId: Id) => void; onMbrapa: () => void; onRaftiFalas: () => void; onPlani: () => void }): JSX.Element {
  const { depo, onHap, onMbrapa, onRaftiFalas, onPlani } = p;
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
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  /** Set synchronously, so a second tap before the next render does nothing. */
  const shtimiRef = useRef(false);
  const hiqjaRef = useRef(false);
  const vendosjaRef = useRef(false);

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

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

  // Android back closes the open sheet or confirmation instead of leaving the Library.
  const fletaHapur = veprimi !== null;
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!hiqjaRef.current && !vendosjaRef.current) setVeprimi(null);
      return true;
    });
    return () => ab.remove();
  }, [fletaHapur]);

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
          style={({ pressed }) => [s.falas, pressed && s.shtypur]}
        >
          <Text style={s.falasTekst}>Libra falas · Gutenberg dhe Wikisource</Text>
          <Text style={s.falasShigjeta}>›</Text>
        </Pressable>
        <Pressable
          onPress={onPlani}
          accessibilityRole="button"
          accessibilityLabel="Plani i zhvillimit. 7 fusha."
          style={({ pressed }) => [s.falas, pressed && s.shtypur]}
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
            <Pressable onPress={() => void ngarko(true)} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={s.buton}>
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
                onVeprime={(l) => setVeprimi({ liber: l, hapi: 'veprime' })}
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
          onMbyll={() => { if (!hiqjaRef.current) setVeprimi(null); }}
          onFusha={() => { setGabimiFushes(null); setVeprimi({ liber: veprimi.liber, hapi: 'fusha' }); }}
          onKonfirmo={() => setVeprimi({ liber: veprimi.liber, hapi: 'konfirmo' })}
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
                  style={({ pressed }) => [s.qeliza, pressed && s.shtypur]}
                >
                  <View style={[s.zona, { height: zonaL }]}>
                    <Shishja pjesa={0} ngjyra={NGJYRA.vije} gjeresia={sh.gjeresia} bosh levizjaEReduktuar={p.levizjaEReduktuar} />
                  </View>
                  <Text style={s.titulliLibrit} numberOfLines={1}>Shto një libër</Text>
                  <Text style={s.nentitulli} numberOfLines={3}>PDF ose EPUB nga telefoni · skedari mbetet në telefon</Text>
                </Pressable>
              </View>
            );
          }
          const tekstiPerqindjes = perqindjaTekst(q.l.pozicioni);
          return (
            <View key={q.l.liber.id} style={{ width: gj }}>
              <Pressable
                onPress={() => p.onHap(q.l.liber.id)}
                onLongPress={() => p.onVeprime(q.l)}
                accessibilityRole="button"
                accessibilityLabel={`Hap «${q.l.liber.titulli}», ${tekstiPerqindjes}`}
                accessibilityHint="Mbaje shtypur për të hequr nga rafti"
                style={({ pressed }) => [s.qeliza, pressed && s.shtypur]}
              >
                <View style={[s.zona, { height: zonaL }]}>
                  <Shishja pjesa={pjesaELexuar(q.l.pozicioni)} ngjyra={ngjyraEShishes(q.indeksi)} gjeresia={sh.gjeresia} levizjaEReduktuar={p.levizjaEReduktuar} />
                </View>
                <Text style={s.titulliLibrit} numberOfLines={2}>{q.l.liber.titulli}</Text>
                <Text style={s.nentitulli}>{tekstiPerqindjes}</Text>
              </Pressable>
              <Pressable
                onPress={() => p.onVeprime(q.l)}
                accessibilityRole="button"
                accessibilityLabel={`Veprime për «${q.l.liber.titulli}»`}
                style={({ pressed }) => [s.tripika, pressed && s.shtypur]}
              >
                <Text style={s.tripikaTekst}>…</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Fleta(p: { veprimi: Veprimi; zene: boolean; etiketaEFushes: string; etiketaPerLexues: string; kaVend: boolean; onMbyll: () => void; onFusha: () => void; onKonfirmo: () => void; onHiq: () => void }): JSX.Element {
  const titulli = p.veprimi.liber.liber.titulli;
  return (
    <View style={s.mbulesa}>
      <Pressable style={s.perdele} onPress={p.onMbyll} accessibilityRole="button" accessibilityLabel="Mbyll" />
      <View style={s.flete} accessibilityViewIsModal>
        {p.veprimi.hapi === 'veprime' ? (
          <>
            <Text style={s.fleteTitulli} numberOfLines={2}>{titulli}</Text>
            <Pressable onPress={p.onFusha} accessibilityRole="button" accessibilityLabel={p.etiketaPerLexues} style={s.fleteVeprimi}>
              <Text style={s.butonTekst}>{p.etiketaEFushes}</Text>
            </Pressable>
            <Pressable onPress={p.onKonfirmo} accessibilityRole="button" accessibilityLabel={`Hiqe «${titulli}» nga rafti`} style={s.fleteVeprimi}>
              <Text style={s.fleteVeprimiTekst}>Hiqe nga rafti</Text>
            </Pressable>
            <Pressable onPress={p.onMbyll} accessibilityRole="button" accessibilityLabel="Anulo" style={s.fleteVeprimi}>
              <Text style={s.butonTekstVije}>Anulo</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={s.fleteTeksti} accessibilityRole="alert">{konfirmimiIHeqjes(titulli, p.kaVend)}</Text>
            <View style={s.fleteRresht}>
              <Pressable onPress={p.onMbyll} disabled={p.zene} accessibilityRole="button" accessibilityLabel="Anulo" style={[s.buton, s.fleteButon]}>
                <Text style={s.butonTekst}>Anulo</Text>
              </Pressable>
              <Pressable onPress={p.onHiq} disabled={p.zene} accessibilityRole="button" accessibilityLabel="Hiqe" accessibilityState={{ busy: p.zene }} style={[s.buton, s.fleteButon, s.rrezik]}>
                <Text style={s.rrezikTekst}>{p.zene ? 'Po hiqet…' : 'Hiqe'}</Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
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
  shtypur: { opacity: 0.7 },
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
  fleteVeprimiTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.m },
  fleteRresht: { flexDirection: 'row', gap: HAPESIRA.m },
  fleteButon: { flex: 1 },
  rrezik: { borderColor: NGJYRA.gabim },
  rrezikTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.m },
});
