import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { QELLIMET_DITORE, QELLIMI_BAZE, type Depo, type LiberNeRaft, type RikujtimetESotme } from '../kontrata/depo';
import type { Id, Ide, Seanca } from '../kontrata/modeli';
import type { VendiNeLiber } from '../kontrata/navigimi';
import { pasRikujtimit } from '../kontrata/ndihmese';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { FletaEVeprimit } from './FletaEVeprimit';
import { FletaView } from './FletaHyrese';
import { Koka } from './Koka';
import {
  GABIM_IDEJE, GABIM_LEXIMI, GABIM_QELLIMI, GABIM_RIKUJTIMI, LIBER_I_HEQUR, diteRresht, etiketaEShtylles, ideaESotme, lartesiaEShtylles,
  maksimumiIJaves, mbrapaNeQellim, minutatESotme, ngaPerSeancat, pasRikujtimitLista, perqindjaPerKarten, pjesaEQellimit, shtyllatEJaves,
  tekstiBoshIIdeve, tekstiDiteveRresht, tekstiQellimit, vendiPerRikujtim,
} from './logjika';
import { rreshtiIGurit } from './logjikaECilesimeve';

type Leximi = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; seancat: Seanca[]; qellimi: number; tani: Date };
type Idete = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; r: RikujtimetESotme };

const NGJYRAT_E_VENDEVE = { koka: NGJYRA.koka, zemra: NGJYRA.zemra, barku: NGJYRA.barku, duart: NGJYRA.duart } as const;
const SHTYLLA_MAKS = 72;

export function EkraniSot(p: { depo: Depo; vazhdo: LiberNeRaft | null; onVazhdo: (liberId: Id) => void; onHapTe: (liberId: Id, te: VendiNeLiber) => void; onHistoria: () => void; onMbrapa: () => void;
  /** Phase 8: the stone the scene has shown (its own words), or null when it has not shown one yet. */
  guri: { emri: string; pershkrimi: string } | null }): JSX.Element {
  const { depo, vazhdo, onVazhdo, onHapTe, onHistoria, onMbrapa } = p;
  const guri = rreshtiIGurit(p.guri);
  const [leximi, setLeximi] = useState<Leximi>({ lloji: 'ngarkim' });
  const [idete, setIdete] = useState<Idete>({ lloji: 'ngarkim' });
  const [fleta, setFleta] = useState(false);
  const [zene, setZene] = useState(false);
  const [gabimiIFletes, setGabimiIFletes] = useState<string | null>(null);
  const [gabimiIRikujtimit, setGabimiIRikujtimit] = useState<string | null>(null);
  const [zeneIdete, setZeneIdete] = useState(false);
  const [veprimIde, setVeprimIde] = useState<Ide | null>(null);
  const gjalle = useRef(true);
  const nrLeximi = useRef(0);
  const nrIdete = useRef(0);
  const zeneRef = useRef(false);
  const rikujtimiRef = useRef(false);
  const fletaRef = useRef(false);
  fletaRef.current = fleta;

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const ngarkoLeximin = useCallback(async () => {
    const nr = ++nrLeximi.current;
    setLeximi({ lloji: 'ngarkim' });
    try {
      const tani = new Date();
      const [seancat, qellimi] = await Promise.all([depo.listoSeancat(ngaPerSeancat(tani)), depo.merrQellimin()]);
      if (gjalle.current && nr === nrLeximi.current) setLeximi({ lloji: 'gati', seancat, qellimi, tani });
    } catch (e) {
      console.warn('Leximi i sotëm dështoi', e);
      if (gjalle.current && nr === nrLeximi.current) setLeximi({ lloji: 'gabim' });
    }
  }, [depo]);

  const ngarkoIdete = useCallback(async () => {
    const nr = ++nrIdete.current;
    setIdete({ lloji: 'ngarkim' });
    try {
      const r = await depo.rikujtimet(new Date().toISOString());
      if (gjalle.current && nr === nrIdete.current) setIdete({ lloji: 'gati', r });
    } catch (e) {
      console.warn('Idetë e sotme dështuan', e);
      if (gjalle.current && nr === nrIdete.current) setIdete({ lloji: 'gabim' });
    }
  }, [depo]);

  // The screen mounts on each visit, so this reloads every time it is shown.
  useEffect(() => { void ngarkoLeximin(); void ngarkoIdete(); }, [ngarkoLeximin, ngarkoIdete]);

  const mbyllFleten = useCallback(() => {
    if (zeneRef.current) return;
    setFleta(false);
    setGabimiIFletes(null);
  }, []);

  // Android back closes the goal sheet first (rule 15), only while it is open.
  useEffect(() => {
    if (!fleta || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const r = mbrapaNeQellim(fletaRef.current, zeneRef.current);
      if (r.mbyll) mbyllFleten();
      return r.konsumo;
    });
    return () => ab.remove();
  }, [fleta, mbyllFleten]);

  const zgjidhQellimin = useCallback(async (minuta: number) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiIFletes(null);
    try {
      await depo.ruajQellimin(minuta);
      if (gjalle.current) {
        setLeximi((l) => (l.lloji === 'gati' ? { ...l, qellimi: minuta } : l));
        setFleta(false);
      }
    } catch (e) {
      console.warn('ruajQellimin dështoi', e);
      if (gjalle.current) setGabimiIFletes(GABIM_QELLIMI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo]);

  const rikujto = useCallback(async (eMbajMend: boolean) => {
    if (rikujtimiRef.current || idete.lloji !== 'gati') return;
    const aktuale = ideaESotme(idete.r);
    if (aktuale === null) return;
    rikujtimiRef.current = true;
    setZeneIdete(true);
    setGabimiIRikujtimit(null);
    try {
      await depo.ruajRikujtimin(pasRikujtimit(aktuale.ide.rikujtim, eMbajMend, new Date()));
      if (!gjalle.current) return;
      const mbetur = pasRikujtimitLista(idete.r, aktuale.ide.ide.id);
      if (mbetur.sot.length > 0) setIdete({ lloji: 'gati', r: mbetur });
      else await ngarkoIdete(); // the next date may have changed
    } catch (e) {
      console.warn('ruajRikujtimin dështoi', e);
      if (gjalle.current) setGabimiIRikujtimit(GABIM_RIKUJTIMI);
    } finally {
      rikujtimiRef.current = false;
      if (gjalle.current) setZeneIdete(false);
    }
  }, [depo, idete, ngarkoIdete]);

  return (
    <View style={s.ekrani}>
      <View style={s.pjesaKryesore} importantForAccessibility={fleta || veprimIde !== null ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fleta || veprimIde !== null}>
        <Koka titulli="Sot" onMbrapa={onMbrapa} />
        <ScrollView contentContainerStyle={s.permbajtja}>
          <PjesaELeximit l={leximi} onQellimi={() => { setGabimiIFletes(null); setFleta(true); }} onProvo={() => void ngarkoLeximin()} />

          <Pressable onPress={onHistoria} accessibilityRole="button" accessibilityLabel="Historia e leximit" style={({ pressed }) => [s.rreshtHistoria, pressed && SHTYPUR]}>
            <Text style={s.rreshtHistoriaTekst}>Historia e leximit</Text>
            <Text style={s.rreshtHistoriaShigjeta}>›</Text>
          </Pressable>

          {vazhdo !== null && (
            <Pressable
              onPress={() => onVazhdo(vazhdo.liber.id)}
              accessibilityRole="button"
              accessibilityLabel={`Vazhdo leximin e «${vazhdo.liber.titulli}», ${perqindjaPerKarten(vazhdo.pozicioni)}`}
              style={({ pressed }) => [s.karta, pressed && SHTYPUR]}
            >
              <Text style={s.etikete}>Vazhdo</Text>
              <Text style={s.kartaTitulli} numberOfLines={2}>{vazhdo.liber.titulli}</Text>
              <Text style={s.kartaPerqindja}>{perqindjaPerKarten(vazhdo.pozicioni)}</Text>
            </Pressable>
          )}

          {guri !== null && (
            <View style={s.bllok} accessible accessibilityLabel={guri.etiketa}>
              <Text accessibilityRole="header" style={s.etikete}>Guri yt</Text>
              <Text style={s.guriEmri}>{guri.emri}</Text>
              {guri.pershkrimi !== '' && <Text style={s.teksti}>{guri.pershkrimi}</Text>}
            </View>
          )}

          <PjesaEIdese i={idete} zene={zeneIdete} gabimi={gabimiIRikujtimit} onRikujto={(b) => void rikujto(b)} onHapTe={onHapTe} onVeprim={setVeprimIde} onProvo={() => void ngarkoIdete()} />

          {leximi.lloji === 'gati' && <Java seancat={leximi.seancat} tani={leximi.tani} />}
        </ScrollView>
      </View>

      {veprimIde !== null && <FletaEVeprimit depo={depo} ide={veprimIde} onMbyll={() => setVeprimIde(null)} />}
      {fleta && (
        <View style={s.mbulesa}>
          <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={mbyllFleten} accessibilityRole="button" accessibilityLabel="Mbyll" />
          <FletaView style={s.flete} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={s.fleteTitulli}>Qëllimi ditor</Text>
            <View style={s.qellimet}>
              {QELLIMET_DITORE.map((m) => {
                const zgjedhur = leximi.lloji === 'gati' ? leximi.qellimi === m : m === QELLIMI_BAZE;
                return (
                  <Pressable
                    key={m}
                    onPress={() => void zgjidhQellimin(m)}
                    disabled={zene}
                    accessibilityRole="button"
                    accessibilityLabel={`${m} minuta në ditë`}
                    accessibilityState={{ selected: zgjedhur, busy: zene }}
                    style={({ pressed }) => [s.cipa, zgjedhur && s.cipaZgjedhur, pressed && SHTYPUR]}
                  >
                    <Text style={[s.cipaTekst, zgjedhur && s.cipaTekstZgjedhur]}>{m} min</Text>
                  </Pressable>
                );
              })}
            </View>
            {gabimiIFletes !== null && <Text style={s.gabimTekst} accessibilityRole="alert">{gabimiIFletes}</Text>}
            <Pressable onPress={mbyllFleten} disabled={zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Anulo</Text>
            </Pressable>
          </FletaView>
        </View>
      )}
    </View>
  );
}

function PjesaEGabimit(p: { tekst: string; onProvo: () => void }): JSX.Element {
  return (
    <View style={s.bllok}>
      <Text style={s.teksti} accessibilityRole="alert">{p.tekst}</Text>
      <Pressable onPress={p.onProvo} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
        <Text style={s.butonTekst}>Provo përsëri</Text>
      </Pressable>
    </View>
  );
}

function Po(p: { tekst: string }): JSX.Element {
  return (
    <View style={s.bllokRresht} accessibilityLiveRegion="polite">
      <ActivityIndicator color={NGJYRA.vije} />
      <Text style={s.teksti}>{p.tekst}</Text>
    </View>
  );
}

function PjesaELeximit(p: { l: Leximi; onQellimi: () => void; onProvo: () => void }): JSX.Element {
  const { l } = p;
  if (l.lloji === 'ngarkim') return <Po tekst="Po hapet leximi i sotëm…" />;
  if (l.lloji === 'gabim') return <PjesaEGabimit tekst={GABIM_LEXIMI} onProvo={p.onProvo} />;
  const minuta = minutatESotme(l.seancat, l.tani);
  const pjesa = pjesaEQellimit(minuta, l.qellimi);
  const rresht = tekstiDiteveRresht(diteRresht(l.seancat, l.tani));
  const tekst = tekstiQellimit(minuta, l.qellimi);
  return (
    <View style={s.bllok}>
      <Text accessibilityRole="header" style={s.etikete}>Leximi i sotëm</Text>
      <View style={s.rreshtSpace}>
        <Text style={s.madhe} accessibilityLabel={`Sot ${tekst}`}>{tekst}</Text>
        <Pressable onPress={p.onQellimi} accessibilityRole="button" accessibilityLabel={`Qëllimi, ${l.qellimi} minuta. Ndryshoje`} style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
          <Text style={s.butonTekst}>Qëllimi</Text>
        </Pressable>
      </View>
      <View
        style={s.shiriti}
        accessibilityRole="progressbar"
        accessibilityLabel="Leximi i sotëm"
        accessibilityValue={{ min: 0, max: l.qellimi, now: Math.min(minuta, l.qellimi) }}
      >
        <View style={[s.shiritiPlote, { width: `${Math.round(pjesa * 100)}%` }]} />
      </View>
      {rresht !== null && <Text style={s.vogel}>{rresht}</Text>}
    </View>
  );
}

function PjesaEIdese(p: {
  i: Idete; zene: boolean; gabimi: string | null; onRikujto: (eMbajMend: boolean) => void;
  onHapTe: (liberId: Id, te: VendiNeLiber) => void; onVeprim: (ide: Ide) => void; onProvo: () => void;
}): JSX.Element {
  const { i } = p;
  if (i.lloji === 'ngarkim') return <Po tekst="Po hapen idetë…" />;
  if (i.lloji === 'gabim') return <PjesaEGabimit tekst={GABIM_IDEJE} onProvo={p.onProvo} />;
  const a = ideaESotme(i.r);
  if (a === null) {
    return (
      <View style={s.bllok}>
        <Text accessibilityRole="header" style={s.etikete}>Ideja e ditës</Text>
        <Text style={s.teksti}>{tekstiBoshIIdeve(i.r)}</Text>
      </View>
    );
  }
  const te = vendiPerRikujtim(a.ide);
  const titulli = a.ide.titulliLibrit === null ? LIBER_I_HEQUR : (a.ide.titulliLibrit.trim() || 'Pa titull');
  return (
    <View style={s.bllok}>
      <View style={s.rreshtSpace}>
        <Text accessibilityRole="header" style={s.etikete}>Ideja e ditës</Text>
        {a.numri !== null && <Text style={s.vogel}>{a.numri}</Text>}
      </View>
      <View style={s.ideja}>
        <View style={[s.buza, { backgroundColor: NGJYRAT_E_VENDEVE[a.ide.ide.vendi] }]} />
        <View style={s.idejaPermbajtja}>
          <Text style={s.fjalia}>{a.ide.ide.teksti}</Text>
          <Text style={s.vogel}>{titulli}</Text>
        </View>
      </View>
      {p.gabimi !== null && <Text style={s.gabimTekst} accessibilityRole="alert">{p.gabimi}</Text>}
      <View style={s.rresht}>
        <Pressable onPress={() => p.onRikujto(true)} disabled={p.zene} accessibilityRole="button" accessibilityLabel="E mbaj mend" accessibilityState={{ busy: p.zene }} style={({ pressed }) => [s.buton, s.gjysme, s.ruaj, pressed && SHTYPUR]}>
          <Text style={s.ruajTekst}>E mbaj mend</Text>
        </Pressable>
        <Pressable onPress={() => p.onRikujto(false)} disabled={p.zene} accessibilityRole="button" accessibilityLabel="Përsërite" accessibilityState={{ busy: p.zene }} style={({ pressed }) => [s.buton, s.gjysme, pressed && SHTYPUR]}>
          <Text style={s.butonTekst}>Përsërite</Text>
        </Pressable>
      </View>
      <Pressable onPress={() => p.onVeprim(a.ide.ide)} accessibilityRole="button" accessibilityLabel="Ktheje në veprim" style={({ pressed }) => [s.lidhja, pressed && SHTYPUR]}>
        <Text style={s.lidhjaTekst}>Ktheje në veprim</Text>
      </Pressable>
      {te !== null && (
        <Pressable onPress={() => p.onHapTe(a.ide.ide.liberId, te)} accessibilityRole="button" accessibilityLabel="Hap te libri" style={({ pressed }) => [s.lidhja, pressed && SHTYPUR]}>
          <Text style={s.lidhjaTekst}>Hap te libri</Text>
        </Pressable>
      )}
    </View>
  );
}

function Java(p: { seancat: Seanca[]; tani: Date }): JSX.Element {
  const sh = shtyllatEJaves(p.seancat, p.tani);
  const maks = maksimumiIJaves(sh);
  return (
    <View style={s.bllok}>
      <Text accessibilityRole="header" style={s.etikete}>Java</Text>
      <View style={s.java}>
        {sh.map((x, k) => (
          <View key={x.dita} style={s.dita} accessible accessibilityLabel={etiketaEShtylles(x, k)}>
            <View style={s.shtyllaVend}>
              <View style={[s.shtylla, x.sot && s.shtyllaSot, { height: Math.max(3, Math.round(lartesiaEShtylles(x.minuta, maks) * SHTYLLA_MAKS)) }]} />
            </View>
            <Text style={[s.diteEtiketa, x.sot && s.diteEtiketaSot]}>{x.etiketa}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  pjesaKryesore: { flex: 1 },
  permbajtja: { padding: HAPESIRA.l, gap: HAPESIRA.xl, paddingBottom: HAPESIRA.xxl * 2 },
  bllok: { gap: HAPESIRA.m },
  bllokRresht: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, minHeight: PREKJA_MIN },
  rresht: { flexDirection: 'row', gap: HAPESIRA.m },
  rreshtSpace: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: HAPESIRA.m },
  gjysme: { flex: 1 },
  etikete: { ...SHKRONJA.etikete, color: NGJYRA.horizont },
  madhe: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.xl, flexShrink: 1 },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, lineHeight: 24, flexShrink: 1 },
  guriEmri: { color: NGJYRA.vije, fontFamily: SHKRONJA.serifTitull, fontSize: SHKRONJA.madhesi.l },
  vogel: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  shiriti: { height: 8, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, overflow: 'hidden' },
  shiritiPlote: { height: 8, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.horizont },
  rreshtHistoria: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.m, backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  rreshtHistoriaTekst: { flex: 1, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  rreshtHistoriaShigjeta: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xl },
  karta: { minHeight: PREKJA_MIN, backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.l, borderWidth: 1, borderColor: NGJYRA.vijeHolle, padding: HAPESIRA.l, gap: HAPESIRA.xs },
  kartaTitulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  kartaPerqindja: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  ideja: { flexDirection: 'row', backgroundColor: NGJYRA.xham, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, overflow: 'hidden' },
  buza: { width: HAPESIRA.xs + 2 },
  idejaPermbajtja: { flex: 1, padding: HAPESIRA.l, gap: HAPESIRA.s },
  fjalia: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, lineHeight: 28 },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  ruaj: { backgroundColor: NGJYRA.vije },
  ruajTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  lidhja: { minHeight: PREKJA_MIN, justifyContent: 'center', alignSelf: 'flex-start' },
  lidhjaTekst: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.m },
  gabimTekst: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  java: { flexDirection: 'row', justifyContent: 'space-between', gap: HAPESIRA.s },
  dita: { flex: 1, alignItems: 'center', gap: HAPESIRA.xs },
  shtyllaVend: { height: SHTYLLA_MAKS, justifyContent: 'flex-end' },
  shtylla: { width: 14, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vijeHolle },
  shtyllaSot: { backgroundColor: NGJYRA.horizont },
  diteEtiketa: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.xs },
  diteEtiketaSot: { color: NGJYRA.horizont, fontWeight: '600' },
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, padding: HAPESIRA.xl, gap: HAPESIRA.m },
  fleteTitulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  qellimet: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  cipa: { minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nate, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  cipaZgjedhur: { backgroundColor: NGJYRA.vije },
  cipaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  cipaTekstZgjedhur: { color: NGJYRA.nate, fontWeight: '600' },
});
