import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, BackHandler, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GabimDepoje, GJATESIA_MAKS_SHENIMIT, type Depo, type IdeNeThesar } from '../kontrata/depo';
import type { Id, Ide } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { VENDET } from '../kontrata/ndihmese';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { FletaEVeprimit } from './FletaEVeprimit';
import { FletaScroll } from './FletaHyrese';
import { Bosh } from './Bosh';
import { Koka } from './Koka';
import { BOSH_THESARI } from './kopjaBosh';
import {
  KONFIRMIMI_I_IDES, filtroIdete, mbrapaNeThesar, nentituIIdese, numratEFiltrave, tekstiIThesaritBosh, vendiPerHapje,
  type FiltriThesarit, type FletaThesarit,
} from './logjika';

type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; idete: IdeNeThesar[] };

const NGJYRA_E_VENDIT: Record<Vendi, string> = { koka: NGJYRA.koka, zemra: NGJYRA.zemra, barku: NGJYRA.barku, duart: NGJYRA.duart };
const GABIM_NGARKIMI = 'Thesari nuk u hap. Provo përsëri.';
const GABIM_HEQJE = 'Fjalia nuk u hoq. Provo përsëri.';
const GABIM_SHENIMI = 'Shënimi nuk u ruajt. Provo përsëri.';

function tekstiGabimit(e: unknown, rezerva: string): string {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn(rezerva, e);
  return rezerva;
}

const FILTRAT: readonly { f: FiltriThesarit; emri: string }[] = [
  { f: 'te-gjitha', emri: 'Të gjitha' },
  ...VENDET.map((v) => ({ f: v.vendi as FiltriThesarit, emri: v.emri })),
];

export function EkraniThesari(p: { depo: Depo; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onMbrapa: () => void; onBiblioteka: () => void }): JSX.Element {
  // The sheet sits below the top safe-area inset and KeyboardAvoidingView measures its place through its parent, so it needs that inset as
  // `keyboardVerticalOffset` or the keyboard covers the bottom of the sheet on an iPhone with a notch (lesson 48).
  const { top } = useSafeAreaInsets();
  const { depo, onHapTe, onMbrapa, onBiblioteka } = p;
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [filtri, setFiltri] = useState<FiltriThesarit>('te-gjitha');
  const [fleta, setFleta] = useState<FletaThesarit | null>(null);
  const [shenimi, setShenimi] = useState('');
  const [zene, setZene] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  const [veprimIde, setVeprimIde] = useState<Ide | null>(null);
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  /** Set synchronously (lesson 18): a second tap before the next render does nothing. */
  const zeneRef = useRef(false);
  const fletaRef = useRef<FletaThesarit | null>(null);
  fletaRef.current = fleta;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    try {
      const idete = await depo.listoIdete();
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gati', idete });
    } catch (e) {
      console.warn('listoIdete dështoi', e);
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gabim' });
    }
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);

  const mbyllFleten = useCallback(() => {
    if (zeneRef.current) return;
    setFleta(null);
    setGabimiIFletes(null);
  }, []);

  // Android back closes the open sheet first (rule 15), only while a sheet is open.
  const fletaHapur = fleta !== null || veprimIde !== null;
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const r = mbrapaNeThesar(fletaRef.current, zeneRef.current);
      if (r.mbyll) mbyllFleten();
      return r.konsumo;
    });
    return () => ab.remove();
  }, [fletaHapur, mbyllFleten]);

  const ruajShenimin = useCallback(async (id: Id, tekst: string) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.ndryshoShenimin(id, tekst.trim() === '' ? null : tekst);
      if (gjalle.current) { setFleta(null); setMesazhi(null); await ngarko(false); }
    } catch (e) {
      if (gjalle.current) setGabimiIFletes(tekstiGabimit(e, GABIM_SHENIMI));
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const hiq = useCallback(async (id: Id) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.fshiIde(id);
      if (gjalle.current) { setFleta(null); setMesazhi(null); await ngarko(false); }
    } catch (e) {
      if (gjalle.current) { setFleta(null); setMesazhi(tekstiGabimit(e, GABIM_HEQJE)); }
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const idete = gjendja.lloji === 'gati' ? gjendja.idete : null;
  const numrat = useMemo(() => numratEFiltrave(idete ?? []), [idete]);
  const listaESiperfaqes = useMemo(() => filtroIdete(idete ?? [], filtri), [idete, filtri]);

  const hapVeprimet = useCallback((i: IdeNeThesar) => { setMesazhi(null); setGabimiIFletes(null); setFleta({ lloji: 'veprime', ide: i.ide }); }, []);
  const ideEFletes = fleta ? idete?.find((i) => i.ide.id === fleta.ide.id) ?? null : null;

  return (
    <View style={s.ekrani}>
      <View
        style={s.pjesaKryesore}
        importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={fletaHapur}
      >
        <Koka titulli={idete ? `Thesari · ${numrat['te-gjitha']}` : 'Thesari'} onMbrapa={onMbrapa} />
        {gjendja.lloji === 'ngarkim' && (
          <View style={s.qender} accessibilityLiveRegion="polite">
            <ActivityIndicator color={NGJYRA.vije} size="large" />
            <Text style={s.teksti}>Po hapet Thesari…</Text>
          </View>
        )}
        {gjendja.lloji === 'gabim' && (
          <View style={s.qender}>
            <Text style={s.teksti} accessibilityRole="alert">{GABIM_NGARKIMI}</Text>
            <Pressable onPress={() => void ngarko(true)} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Provo përsëri</Text>
            </Pressable>
          </View>
        )}
        {gjendja.lloji === 'gati' && (
          <>
            {gjendja.idete.length > 0 && (
              <View style={s.filtrat} accessibilityRole="tablist">
                {FILTRAT.map(({ f, emri }) => {
                  const zgjedhur = f === filtri;
                  return (
                    <Pressable
                      key={f}
                      onPress={() => setFiltri(f)}
                      accessibilityRole="tab"
                      accessibilityLabel={`Filtri ${emri}, ${numrat[f]}`}
                      accessibilityState={{ selected: zgjedhur }}
                      style={({ pressed }) => [s.cipa, zgjedhur && s.cipaZgjedhur, pressed && SHTYPUR]}
                    >
                      <Text style={[s.cipaTekst, zgjedhur && s.cipaTekstZgjedhur]}>{emri} · {numrat[f]}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            {mesazhi !== null && (
              <View style={s.mesazh} accessibilityRole="alert" accessibilityLiveRegion="polite">
                <Text style={s.mesazhTekst}>{mesazhi}</Text>
              </View>
            )}
            {gjendja.idete.length === 0 ? (
              <Bosh titulli={BOSH_THESARI.titulli} teksti={BOSH_THESARI.teksti} veprimi={{ etiketa: BOSH_THESARI.veprimi, onPress: onBiblioteka }} />
            ) : listaESiperfaqes.length === 0 ? (
              <View style={s.qender}>
                <Text style={s.teksti}>{tekstiIThesaritBosh(filtri)}</Text>
              </View>
            ) : (
              <FlatList
                data={listaESiperfaqes}
                keyExtractor={(i) => i.ide.id}
                contentContainerStyle={s.lista}
                initialNumToRender={8}
                windowSize={7}
                renderItem={({ item }) => <Karta i={item} onVeprime={hapVeprimet} />}
              />
            )}
          </>
        )}
      </View>
      {fleta !== null && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={top} style={s.mbulesa}>
          <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={mbyllFleten} accessibilityRole="button" accessibilityLabel="Mbyll" />
          <FletaScroll style={s.flete} contentContainerStyle={s.fletaPermbajtja} keyboardShouldPersistTaps="handled" accessibilityViewIsModal>
            {fleta.lloji === 'veprime' && (
              <>
                <Text accessibilityRole="header" style={s.fleteTitulli} numberOfLines={3}>{fleta.ide.teksti}</Text>
                {ideEFletes !== null && vendiPerHapje(ideEFletes) !== null && (
                  <Pressable
                    onPress={() => { const te = vendiPerHapje(ideEFletes); if (te) onHapTe(fleta.ide.liberId, te); }}
                    accessibilityRole="button" accessibilityLabel="Hap te libri" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}
                  >
                    <Text style={s.veprimiTekst}>Hap te libri</Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => { setVeprimIde(fleta.ide); setFleta(null); }}
                  accessibilityRole="button" accessibilityLabel="Ktheje në veprim" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}
                >
                  <Text style={s.veprimiTekst}>Ktheje në veprim</Text>
                </Pressable>
                <Pressable
                  onPress={() => { setShenimi(fleta.ide.shenimi ?? ''); setGabimiIFletes(null); setFleta({ lloji: 'shenim', ide: fleta.ide }); }}
                  accessibilityRole="button" accessibilityLabel={fleta.ide.shenimi ? 'Ndrysho shënimin' : 'Shto shënim'} style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}
                >
                  <Text style={s.veprimiTekst}>Shënim</Text>
                </Pressable>
                <Pressable onPress={() => setFleta({ lloji: 'konfirmo', ide: fleta.ide })} accessibilityRole="button" accessibilityLabel="Hiqe fjalinë" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}>
                  <Text style={s.veprimiRrezik}>Hiqe</Text>
                </Pressable>
                <Pressable onPress={mbyllFleten} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}>
                  <Text style={s.veprimiZbehte}>Anulo</Text>
                </Pressable>
              </>
            )}
            {fleta.lloji === 'shenim' && (
              <>
                <Text accessibilityRole="header" style={s.fleteTitulli} numberOfLines={2}>{fleta.ide.teksti}</Text>
                <TextInput
                  value={shenimi}
                  onChangeText={setShenimi}
                  multiline
                  maxLength={GJATESIA_MAKS_SHENIMIT}
                  placeholder="Shënimi yt…"
                  placeholderTextColor={NGJYRA.vijeZbehte}
                  accessibilityLabel="Shënimi për fjalinë"
                  editable={!zene}
                  autoFocus
                  style={s.fushe}
                />
                {gabimiIFletes !== null && <Text style={s.mesazhTekst} accessibilityRole="alert">{gabimiIFletes}</Text>}
                <View style={s.rresht}>
                  <Pressable onPress={mbyllFleten} disabled={zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, s.gjysme, pressed && SHTYPUR]}>
                    <Text style={s.butonTekst}>Anulo</Text>
                  </Pressable>
                  <Pressable onPress={() => void ruajShenimin(fleta.ide.id, shenimi)} disabled={zene} accessibilityRole="button" accessibilityLabel="Ruaj" accessibilityState={{ busy: zene }} style={({ pressed }) => [s.buton, s.gjysme, s.ruaj, pressed && SHTYPUR]}>
                    <Text style={s.ruajTekst}>{zene ? 'Po ruhet…' : 'Ruaj'}</Text>
                  </Pressable>
                </View>
              </>
            )}
            {fleta.lloji === 'konfirmo' && (
              <>
                <Text style={s.fleteTeksti} accessibilityRole="alert">{KONFIRMIMI_I_IDES}</Text>
                <View style={s.rresht}>
                  <Pressable onPress={mbyllFleten} disabled={zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, s.gjysme, pressed && SHTYPUR]}>
                    <Text style={s.butonTekst}>Anulo</Text>
                  </Pressable>
                  <Pressable onPress={() => void hiq(fleta.ide.id)} disabled={zene} accessibilityRole="button" accessibilityLabel="Hiqe" accessibilityState={{ busy: zene }} style={({ pressed }) => [s.buton, s.gjysme, s.rrezik, pressed && SHTYPUR]}>
                    <Text style={s.veprimiRrezik}>{zene ? 'Po hiqet…' : 'Hiqe'}</Text>
                  </Pressable>
                </View>
              </>
            )}
          </FletaScroll>
        </KeyboardAvoidingView>
      )}
      {veprimIde !== null && (
        <FletaEVeprimit depo={depo} ide={veprimIde} onMbyll={() => setVeprimIde(null)} />
      )}
    </View>
  );
}

function Karta(p: { i: IdeNeThesar; onVeprime: (i: IdeNeThesar) => void }): JSX.Element {
  const { i } = p;
  const nentitulli = nentituIIdese(i);
  return (
    <View style={s.karta}>
      <View style={[s.buzaMajtas, { backgroundColor: NGJYRA_E_VENDIT[i.ide.vendi] }]} />
      <Pressable
        onLongPress={() => p.onVeprime(i)}
        // no onPress, so not announced as a button (a double tap would do nothing): the actions are a screen-reader action and the "…" button
        accessibilityActions={[{ name: 'longpress', label: 'Veprime për fjalinë' }]}
        onAccessibilityAction={(e) => { if (e.nativeEvent.actionName === 'longpress') p.onVeprime(i); }}
        accessibilityLabel={`${i.ide.teksti}. ${nentitulli}${i.ide.shenimi ? `. Shënimi: ${i.ide.shenimi}` : ''}`}
        accessibilityHint="Mbaje shtypur për veprime"
        style={({ pressed }) => [s.kartaPermbajtja, pressed && SHTYPUR]}
      >
        <Text style={s.fjalia}>{i.ide.teksti}</Text>
        <Text style={s.nentitulli}>{nentitulli}</Text>
        {!!i.ide.shenimi && <Text style={s.shenimi}>{i.ide.shenimi}</Text>}
      </Pressable>
      <Pressable onPress={() => p.onVeprime(i)} accessibilityRole="button" accessibilityLabel="Veprime për fjalinë" style={({ pressed }) => [s.tripika, pressed && SHTYPUR]}>
        <Text style={s.tripikaTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>…</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  pjesaKryesore: { flex: 1 },
  qender: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, textAlign: 'center', lineHeight: 24 },
  filtrat: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s, paddingHorizontal: HAPESIRA.l, paddingVertical: HAPESIRA.s },
  cipa: { minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  cipaZgjedhur: { backgroundColor: NGJYRA.vije },
  cipaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  cipaTekstZgjedhur: { color: NGJYRA.nate, fontWeight: '600' },
  lista: { paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.s, paddingBottom: HAPESIRA.xxl * 2, gap: HAPESIRA.m },
  karta: { flexDirection: 'row', backgroundColor: NGJYRA.xham, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, overflow: 'hidden' },
  buzaMajtas: { width: HAPESIRA.xs + 2 },
  kartaPermbajtja: { flex: 1, padding: HAPESIRA.l, paddingRight: PREKJA_MIN, gap: HAPESIRA.s },
  fjalia: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, lineHeight: 28 },
  nentitulli: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs + 1 },
  shenimi: { color: NGJYRA.vije, fontStyle: 'italic', fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  tripika: { position: 'absolute', top: 0, right: 0, width: PREKJA_MIN, height: PREKJA_MIN, alignItems: 'center', justifyContent: 'center' },
  tripikaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.l, lineHeight: 32, width: 32, height: 32, textAlign: 'center' },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  mesazh: { borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.gabim, padding: HAPESIRA.m, marginHorizontal: HAPESIRA.l, marginBottom: HAPESIRA.s },
  mesazhTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { flexGrow: 0, maxHeight: '90%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l },
  fletaPermbajtja: { padding: HAPESIRA.xl, gap: HAPESIRA.m },
  fleteTitulli: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.m },
  fleteTeksti: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  veprimi: { minHeight: PREKJA_MIN, justifyContent: 'center' },
  veprimiTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  veprimiZbehte: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m },
  veprimiRrezik: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.m },
  fushe: { minHeight: PREKJA_MIN * 2, maxHeight: 200, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, backgroundColor: NGJYRA.nate, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, padding: HAPESIRA.m, textAlignVertical: 'top' },
  rresht: { flexDirection: 'row', gap: HAPESIRA.m },
  gjysme: { flex: 1 },
  ruaj: { backgroundColor: NGJYRA.vije },
  ruajTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  rrezik: { borderColor: NGJYRA.gabim },
});
