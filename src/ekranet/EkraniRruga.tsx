import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActivityIndicator, AppState, BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GabimDepoje, GJATESIA_MAKS_SHENIMIT, type Depo, type PlanNeRruge } from '../kontrata/depo';
import type { Id, Plan } from '../kontrata/modeli';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { FletaEVeprimit } from './FletaEVeprimit';
import { FletaScroll } from './FletaHyrese';
import { Bosh } from './Bosh';
import { Koka } from './Koka';
import { BOSH_RRUGA_E_RE } from './kopjaBosh';
import {
  FJALIA_U_HOQ, GABIM_RRUGA, KONFIRMIMI_I_VEPRIMIT, guraEVeprimeve, mbrapaNeRruge, mbushjaEGurit, permbledhjaERruges,
  tekstiIAfatit, tekstiIGurit, vendiPerVeprim, type FletaERruges, type Guri,
} from './logjika';

type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; lista: PlanNeRruge[] };

const GURI = 56;
const GABIM_VEPRIMI = 'Ndryshimi nuk u ruajt. Provo përsëri.';
const GABIM_RIFRESKIMI = 'U ruajt, por lista nuk u rifreskua. Hape Rrugën përsëri.';

export function EkraniRruga(p: { depo: Depo; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onMbrapa: () => void; onThesari: () => void }): JSX.Element {
  // The sheet sits below the top safe-area inset and KeyboardAvoidingView measures its place through its parent, so it needs that inset as
  // `keyboardVerticalOffset` or the keyboard covers the bottom of the sheet on an iPhone with a notch (lesson 48).
  const { top } = useSafeAreaInsets();
  const { depo, onHapTe, onMbrapa, onThesari } = p;
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [hapur, setHapur] = useState<string | null>(null);
  const [fleta, setFleta] = useState<FletaERruges | null>(null);
  const [siShkoi, setSiShkoi] = useState('');
  const [zene, setZene] = useState(false);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const [tani, setTani] = useState(() => new Date());
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  const zeneRef = useRef(false); // set synchronously (lesson 18)
  const fletaRef = useRef<FletaERruges | null>(null);
  fletaRef.current = fleta;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  // "Now" for the deadline texts: renew when the app comes back to the foreground (so "deri sot" does not outlive midnight).
  useEffect(() => {
    const ab = AppState.addEventListener('change', (st) => { if (st === 'active') setTani(new Date()); });
    return () => ab.remove();
  }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    try {
      const lista = await depo.listoPlanet();
      if (gjalle.current && nr === ngarkimi.current) { setGjendja({ lloji: 'gati', lista }); setTani(new Date()); }
    } catch (e) {
      console.warn('listoPlanet dështoi', e);
      if (gjalle.current && nr === ngarkimi.current) {
        // A silent refresh keeps the list on screen; only a visible (first or retried) load shows the error screen.
        if (dukshem) setGjendja({ lloji: 'gabim' });
        else { setGjendja((g) => (g.lloji === 'gati' ? g : { lloji: 'gabim' })); setMesazhi(GABIM_RIFRESKIMI); }
      }
    }
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);

  const mbyllFleten = useCallback(() => {
    if (zeneRef.current) return;
    setFleta(null);
    setGabimiIFletes(null);
  }, []);

  const fletaHapur = fleta !== null;
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const r = mbrapaNeRruge(fletaRef.current, zeneRef.current);
      if (r.mbyll) mbyllFleten();
      return r.konsumo;
    });
    return () => ab.remove();
  }, [fletaHapur, mbyllFleten]);

  const shenoKryer = useCallback(async (pl: Plan) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setMesazhi(null);
    const taniKryer = pl.kryer === null;
    try {
      await depo.shenoKryer(pl.id, taniKryer ? new Date().toISOString() : null);
      if (!gjalle.current) return;
      await ngarko(false);
      // Open "Si shkoi?" only if the user has not opened another sheet while the write was slow.
      if (gjalle.current && taniKryer && fletaRef.current === null) { setSiShkoi(pl.siShkoi ?? ''); setGabimiIFletes(null); setFleta({ lloji: 'sishkoi', plan: pl }); }
    } catch (e) {
      console.warn('shenoKryer dështoi', e);
      if (gjalle.current) setMesazhi(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : GABIM_VEPRIMI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const ruajSiShkoi = useCallback(async (id: Id, tekst: string) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.ruajSiShkoi(id, tekst.trim() === '' ? null : tekst);
      if (gjalle.current) { setFleta(null); await ngarko(false); }
    } catch (e) {
      console.warn('ruajSiShkoi dështoi', e);
      if (gjalle.current) setGabimiIFletes(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : 'Nuk u ruajt. Provo përsëri.');
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const hiq = useCallback(async (id: Id) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    try {
      await depo.fshiPlan(id);
      if (gjalle.current) { setFleta(null); setMesazhi(null); await ngarko(false); }
    } catch (e) {
      console.warn('fshiPlan dështoi', e);
      if (gjalle.current) { setFleta(null); setMesazhi('Veprimi nuk u hoq. Provo përsëri.'); }
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  const lista = gjendja.lloji === 'gati' ? gjendja.lista : null;
  const gurat = useMemo(() => guraEVeprimeve(lista ?? []), [lista]);
  const mbyllEdit = useCallback(() => setFleta(null), []);
  const rifresko = useCallback(() => { void ngarko(false); }, [ngarko]);

  return (
    <View style={s.ekrani}>
      <View style={s.pjesaKryesore} importantForAccessibility={fletaHapur ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fletaHapur}>
        <Koka titulli="Rruga" onMbrapa={onMbrapa} />
        {gjendja.lloji === 'ngarkim' && (
          <View style={s.qender} accessibilityLiveRegion="polite">
            <ActivityIndicator color={NGJYRA.vije} size="large" />
            <Text style={s.teksti}>Po hapet Rruga…</Text>
          </View>
        )}
        {gjendja.lloji === 'gabim' && (
          <View style={s.qender}>
            <Text style={s.teksti} accessibilityRole="alert">{GABIM_RRUGA}</Text>
            <Pressable onPress={() => void ngarko(true)} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Provo përsëri</Text>
            </Pressable>
          </View>
        )}
        {gjendja.lloji === 'gati' && mesazhi !== null && (
          <View style={[s.mesazh, s.mesazhSiper]} accessibilityRole="alert"><Text style={s.mesazhTekst}>{mesazhi}</Text></View>
        )}
        {gjendja.lloji === 'gati' && gjendja.lista.length === 0 && (
          <Bosh titulli={BOSH_RRUGA_E_RE.titulli} teksti={BOSH_RRUGA_E_RE.teksti} veprimi={{ etiketa: BOSH_RRUGA_E_RE.veprimi, onPress: onThesari }} />
        )}
        {gjendja.lloji === 'gati' && gjendja.lista.length > 0 && (
          <ScrollView contentContainerStyle={s.permbajtja}>
            <Text style={s.permbledhja} accessibilityLiveRegion="polite">{permbledhjaERruges(gjendja.lista)}</Text>
            {gurat.map((g, k) => (
              <GuriNeShteg
                key={g.celesi}
                g={g}
                fundi={k === gurat.length - 1}
                hapur={hapur === g.celesi}
                tani={tani}
                zene={zene}
                onPrek={() => setHapur((h) => (h === g.celesi ? null : g.celesi))}
                onKryer={(pl) => void shenoKryer(pl)}
                onVeprime={(pn) => { setMesazhi(null); setFleta({ lloji: 'veprime', p: pn }); }}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {fleta !== null && fleta.lloji !== 'ndrysho' && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={top} style={s.mbulesa}>
          <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={mbyllFleten} accessibilityRole="button" accessibilityLabel="Mbyll" />
          <FletaScroll style={s.flete} contentContainerStyle={s.fletaPermbajtja} keyboardShouldPersistTaps="handled" accessibilityViewIsModal>
            {fleta.lloji === 'veprime' && (() => {
              const pn = fleta.p;
              const te = vendiPerVeprim(pn);
              return (
                <>
                  <Text accessibilityRole="header" style={s.fleteTitulli} numberOfLines={3}>{pn.plan.veprimi}</Text>
                  {pn.plan.kryer !== null && (
                    <Pressable onPress={() => { setSiShkoi(pn.plan.siShkoi ?? ''); setGabimiIFletes(null); setFleta({ lloji: 'sishkoi', plan: pn.plan }); }} accessibilityRole="button" accessibilityLabel="Si shkoi?" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}>
                      <Text style={s.veprimiTekst}>Si shkoi?</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => setFleta({ lloji: 'ndrysho', p: pn })} accessibilityRole="button" accessibilityLabel="Ndrysho veprimin" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}>
                    <Text style={s.veprimiTekst}>Ndrysho</Text>
                  </Pressable>
                  {te !== null && pn.liberId !== null && (
                    <Pressable onPress={() => onHapTe(pn.liberId as Id, te)} accessibilityRole="button" accessibilityLabel="Hap te libri" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}>
                      <Text style={s.veprimiTekst}>Hap te libri</Text>
                    </Pressable>
                  )}
                  <Pressable onPress={() => setFleta({ lloji: 'konfirmo', p: pn })} accessibilityRole="button" accessibilityLabel="Hiqe veprimin" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}>
                    <Text style={s.veprimiRrezik}>Hiqe</Text>
                  </Pressable>
                  <Pressable onPress={mbyllFleten} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.veprimi, pressed && SHTYPUR]}>
                    <Text style={s.veprimiZbehte}>Anulo</Text>
                  </Pressable>
                </>
              );
            })()}
            {fleta.lloji === 'konfirmo' && (
              <>
                <Text style={s.fleteTeksti} accessibilityRole="alert">{KONFIRMIMI_I_VEPRIMIT}</Text>
                <View style={s.rresht}>
                  <Pressable onPress={mbyllFleten} disabled={zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, s.gjysme, pressed && SHTYPUR]}>
                    <Text style={s.butonTekst}>Anulo</Text>
                  </Pressable>
                  <Pressable onPress={() => void hiq(fleta.p.plan.id)} disabled={zene} accessibilityRole="button" accessibilityLabel="Hiqe" accessibilityState={{ busy: zene }} style={({ pressed }) => [s.buton, s.gjysme, s.rrezik, pressed && SHTYPUR]}>
                    <Text style={s.veprimiRrezik}>{zene ? 'Po hiqet…' : 'Hiqe'}</Text>
                  </Pressable>
                </View>
              </>
            )}
            {fleta.lloji === 'sishkoi' && (
              <>
                <Text accessibilityRole="header" style={s.fleteTitulli}>Si shkoi?</Text>
                <Text style={s.fleteTeksti} numberOfLines={2}>{fleta.plan.veprimi}</Text>
                <TextInput
                  value={siShkoi}
                  onChangeText={setSiShkoi}
                  multiline
                  maxLength={GJATESIA_MAKS_SHENIMIT}
                  placeholder="Një fjalë a dy, nëse do…"
                  placeholderTextColor={NGJYRA.vijeZbehte}
                  accessibilityLabel="Si shkoi?"
                  editable={!zene}
                  autoFocus
                  style={s.fushe}
                />
                {gabimiIFletes !== null && <Text style={s.mesazhTekst} accessibilityRole="alert">{gabimiIFletes}</Text>}
                <View style={s.rresht}>
                  <Pressable onPress={mbyllFleten} disabled={zene} accessibilityRole="button" accessibilityLabel="Më vonë" style={({ pressed }) => [s.buton, s.gjysme, pressed && SHTYPUR]}>
                    <Text style={s.butonTekst}>Më vonë</Text>
                  </Pressable>
                  <Pressable onPress={() => void ruajSiShkoi(fleta.plan.id, siShkoi)} disabled={zene} accessibilityRole="button" accessibilityLabel="Ruaj" accessibilityState={{ busy: zene }} style={({ pressed }) => [s.buton, s.gjysme, s.ruaj, pressed && SHTYPUR]}>
                    <Text style={s.ruajTekst}>{zene ? 'Po ruhet…' : 'Ruaj'}</Text>
                  </Pressable>
                </View>
              </>
            )}
          </FletaScroll>
        </KeyboardAvoidingView>
      )}
      {fleta !== null && fleta.lloji === 'ndrysho' && (
        <FletaEVeprimit
          depo={depo}
          ide={{ id: fleta.p.plan.ideId, teksti: fleta.p.ide?.teksti ?? FJALIA_U_HOQ, vendi: fleta.p.ide?.vendi ?? 'duart' }}
          plan={fleta.p.plan}
          onMbyll={mbyllEdit}
          onRuajtur={rifresko}
        />
      )}
    </View>
  );
}

function GuriNeShteg(p: {
  g: Guri; fundi: boolean; hapur: boolean; tani: Date; zene: boolean;
  onPrek: () => void; onKryer: (pl: Plan) => void; onVeprime: (pn: PlanNeRruge) => void;
}): JSX.Element {
  const { g } = p;
  const tekstGurit = tekstiIGurit(g);
  return (
    <View style={s.guriRresht}>
      <View style={s.shtegu}>
        <View style={s.gurLarte}>
          <View style={s.guri}>
            <View style={[s.mbushja, { height: mbushjaEGurit(g.pjesa, GURI) }]} />
          </View>
        </View>
        {!p.fundi && <View style={s.vija} />}
      </View>
      <View style={s.guriPermbajtja}>
        <Pressable
          onPress={p.onPrek}
          accessibilityRole="button"
          accessibilityLabel={`Guri i librit ${g.titulli}, ${tekstGurit}`}
          accessibilityState={{ expanded: p.hapur }}
          style={({ pressed }) => [s.guriTitulli, pressed && SHTYPUR]}
        >
          <Text style={s.titulli} numberOfLines={2}>{g.titulli}</Text>
          <Text style={s.nentitulli}>{tekstGurit}</Text>
        </Pressable>
        {p.hapur && (
          <View style={s.veprimet}>
            {g.veprimet.map((pn) => <Veprimi key={pn.plan.id} pn={pn} tani={p.tani} zene={p.zene} onKryer={p.onKryer} onVeprime={p.onVeprime} />)}
          </View>
        )}
      </View>
    </View>
  );
}

function Veprimi(p: { pn: PlanNeRruge; tani: Date; zene: boolean; onKryer: (pl: Plan) => void; onVeprime: (pn: PlanNeRruge) => void }): JSX.Element {
  const { pn } = p;
  const kryer = pn.plan.kryer !== null;
  const afati = tekstiIAfatit(pn.plan.afati, kryer, p.tani);
  return (
    <View style={s.veprimiKarta}>
      <Pressable
        onPress={() => p.onKryer(pn.plan)}
        disabled={p.zene}
        accessibilityRole="checkbox"
        accessibilityLabel={kryer ? 'Shëno si të pabërë' : 'Shëno si të bërë'}
        accessibilityState={{ checked: kryer, busy: p.zene }}
        style={({ pressed }) => [s.rrethZona, pressed && SHTYPUR]}
      >
        <View style={[s.rreth, kryer && s.rrethBere]}>{kryer && <Text style={s.shenja}>✓</Text>}</View>
      </Pressable>
      <View style={s.veprimiTeksti}>
        <Text style={[s.veprimiEmri, kryer && s.veprimiBere]}>{pn.plan.veprimi}</Text>
        <Text style={s.burimi} numberOfLines={1}>{pn.ide === null ? FJALIA_U_HOQ : pn.ide.teksti}</Text>
        {afati !== '' && <Text style={s.afati}>{afati}</Text>}
        {kryer && !!pn.plan.siShkoi && <Text style={s.siShkoi}>{pn.plan.siShkoi}</Text>}
      </View>
      <Pressable onPress={() => p.onVeprime(pn)} accessibilityRole="button" accessibilityLabel="Veprime për veprimin" style={({ pressed }) => [s.tripika, pressed && SHTYPUR]}>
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
  permbajtja: { padding: HAPESIRA.l, paddingBottom: HAPESIRA.xxl * 2 },
  permbledhja: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, marginBottom: HAPESIRA.l },
  guriRresht: { flexDirection: 'row', gap: HAPESIRA.l },
  shtegu: { width: GURI, alignItems: 'center' },
  gurLarte: { width: GURI, height: GURI },
  guri: { width: GURI, height: GURI, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle, overflow: 'hidden', justifyContent: 'flex-end' },
  mbushja: { width: GURI, backgroundColor: NGJYRA.duart },
  vija: { flex: 1, width: 2, minHeight: HAPESIRA.xl, backgroundColor: NGJYRA.vijeHolle },
  guriPermbajtja: { flex: 1, paddingBottom: HAPESIRA.xl },
  guriTitulli: { minHeight: GURI, justifyContent: 'center', gap: HAPESIRA.xs },
  titulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  nentitulli: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  veprimet: { gap: HAPESIRA.s, marginTop: HAPESIRA.s },
  veprimiKarta: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: NGJYRA.xham, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  rrethZona: { width: PREKJA_MIN, minHeight: PREKJA_MIN, alignItems: 'center', justifyContent: 'center' },
  rreth: { width: 28, height: 28, borderRadius: RREZE.rreth, borderWidth: 2, borderColor: NGJYRA.vijeZbehte, alignItems: 'center', justifyContent: 'center' },
  rrethBere: { backgroundColor: NGJYRA.duart, borderColor: NGJYRA.duart },
  shenja: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.s, fontWeight: '700' },
  veprimiTeksti: { flex: 1, paddingVertical: HAPESIRA.m, gap: HAPESIRA.xs },
  veprimiEmri: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, lineHeight: 22 },
  veprimiBere: { color: NGJYRA.vijeZbehte },
  burimi: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.s },
  afati: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.s },
  siShkoi: { color: NGJYRA.vije, fontStyle: 'italic', fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  tripika: { width: PREKJA_MIN, minHeight: PREKJA_MIN, alignItems: 'center', justifyContent: 'center' },
  tripikaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.l, lineHeight: 32, width: 32, height: 32, textAlign: 'center' },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  mesazh: { borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.gabim, padding: HAPESIRA.m, marginBottom: HAPESIRA.m },
  mesazhSiper: { marginHorizontal: HAPESIRA.l, marginTop: HAPESIRA.m, marginBottom: 0 },
  mesazhTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { flexGrow: 0, maxHeight: '90%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l },
  fletaPermbajtja: { padding: HAPESIRA.xl, gap: HAPESIRA.m },
  fleteTitulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  fleteTeksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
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
