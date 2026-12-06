import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type JSX, type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AccessibilityInfo, ActivityIndicator, BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { GJATESIA_MAKS_TITULLIT, type Depo, type LiberNeRaft } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import { fushaMeKod, type KodiFushes, type VazoNeFushe } from '../kontrata/plani';
import { RAFTI_I_KURUAR, emriIGjuhes, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKALLA_MAKS, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { FletaEFushes } from './FletaEFushes';
import { FletaScroll } from './FletaHyrese';
import { Koka } from './Koka';
import { meShkarkim, rreshtiAutorGjuhe, type ShkarkimiIKartes } from './logjikaERaftit';
import {
  MESAZHET_E_PLANIT, autoriIVazos, falasPerFushe, gjendjaEVazos, gjendjaPaSkedar, hartaELibrave, kaKuruarPerFushe, kaLiberNeRaft, konfirmimiIHeqjesSeVazos, libraPaVend,
  mesazhiIGabimit, njoftimIHeqjes, njoftimIShenimit, tekstiBoshFalas,
  njoftimIShkarkimit, njoftimIShtimit, njoftimIVendosjes, sugjeroMbarimin, tekstiIGjendjes, titulliIPastruar, titulliIVazos, veprimiIVazos,
  vazotENendarjes,
} from './logjikaEPlanit';

function njofto(tekst: string | null): void {
  if (tekst) AccessibilityInfo.announceForAccessibility(tekst);
}

interface TeDhenat { vazot: VazoNeFushe[]; libra: LiberNeRaft[]; }
type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; t: TeDhenat };
type Fleta =
  | { lloji: 'vazo'; id: Id }
  | { lloji: 'hiq'; id: Id }
  | { lloji: 'zhvendos'; id: Id }
  /** `sesioni` names this opening of the sheet: a download that ends later closes only the sheet it came from. */
  | { lloji: 'shto'; nendarja: string; hapi: 'zgjedh' | 'raft' | 'vone' | 'falas'; sesioni: number };

const KURUAR = RAFTI_I_KURUAR.map((x) => ({ titulli: x.titulli, librat: [...x.librat] }));

export function EkraniFusha(p: { depo: Depo; rafti: RaftiFalas; fusha: KodiFushes; onLexo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element {
  const { depo, rafti, fusha, onLexo, onMbrapa } = p;
  const f = fushaMeKod(fusha);
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [fleta, setFleta] = useState<Fleta | null>(null);
  const [zene, setZene] = useState(false);
  const [gabimiFletes, setGabimiFletes] = useState<string | null>(null);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const [shkarkimet, setShkarkimet] = useState<Record<string, ShkarkimiIKartes | undefined>>({});
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  const zeneRef = useRef(false); // set at once, so a second tap before the next render does nothing (lesson 18)
  const abortet = useRef(new Map<string, AbortController>());
  const sesioniFletes = useRef(0);

  useEffect(() => {
    gjalle.current = true;
    const m = abortet.current;
    return () => { gjalle.current = false; for (const c of m.values()) c.abort(); m.clear(); };
  }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    try {
      const [vazot, libra] = await Promise.all([depo.listoVazot(), depo.listoLibrat()]);
      if (gjalle.current && nr === ngarkimi.current) setGjendja({ lloji: 'gati', t: { vazot, libra } });
    } catch (e) {
      console.warn('fusha nuk u hap', e);
      if (!gjalle.current || nr !== ngarkimi.current) return;
      setGjendja({ lloji: 'gabim' });
      njofto(MESAZHET_E_PLANIT.gabimFushes);
    }
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);

  const t = gjendja.lloji === 'gati' ? gjendja.t : null;
  const harta = useMemo(() => (t ? hartaELibrave(t.libra) : null), [t]);

  /** One write from a sheet or a row: busy lock, error under the sheet, announcement, reload. */
  const veprim = useCallback(async (shkruaj: () => Promise<void>, njoftimi: string, mbyllFleten: boolean) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiFletes(null);
    setMesazhi(null);
    try {
      await shkruaj();
      if (!gjalle.current) return;
      if (mbyllFleten) setFleta(null);
      njofto(njoftimi);
      await ngarko(false);
    } catch (e) {
      console.warn('veprimi dështoi', e);
      if (!gjalle.current) return;
      const m = mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes);
      if (mbyllFleten) setGabimiFletes(m); else setMesazhi(m);
      njofto(m);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [ngarko]);

  const shkarko = useCallback(async (l: LiberFalas, shtoNe: string | null, sesioni: number | null = null) => {
    if (abortet.current.has(l.celesi)) return;
    const ac = new AbortController();
    abortet.current.set(l.celesi, ac);
    setShkarkimet((r) => meShkarkim(r, l.celesi, { lloji: 'shkarkim' }));
    setMesazhi(null);
    try {
      const liber = await rafti.shkarko(l, ac.signal);
      if (!gjalle.current) return;
      if (shtoNe !== null) {
        try {
          await depo.shtoVazo({ fusha, nendarja: shtoNe, liberId: liber.id });
        } catch (e) {
          if (!gjalle.current) return;
          console.warn('vazoja nuk u shtua', e);
          const m = `«${l.titulli}» u shtua në raft, por nuk u vendos në fushë. ${mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes)}`;
          setShkarkimet((r) => meShkarkim(r, l.celesi, { lloji: 'gabim', mesazhi: m }));
          njofto(m);
          void ngarko(false);
          return;
        }
        // Only the sheet this download came from: the user may have closed it and opened another one while it ran.
        if (!gjalle.current) return;
        setFleta((x) => (x?.lloji === 'shto' && x.sesioni === sesioni ? null : x));
      }
      if (!gjalle.current) return;
      setShkarkimet((r) => meShkarkim(r, l.celesi, null));
      njofto(njoftimIShkarkimit(l.titulli, null, shtoNe !== null ? fusha : null));
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current || ac.signal.aborted) return;
      console.warn('shkarkimi dështoi', e);
      const m = mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimShkarkimi);
      setShkarkimet((r) => meShkarkim(r, l.celesi, { lloji: 'gabim', mesazhi: m }));
      njofto(njoftimIShkarkimit(l.titulli, m));
    } finally {
      if (abortet.current.get(l.celesi) === ac) abortet.current.delete(l.celesi);
    }
  }, [depo, rafti, fusha, ngarko]);

  const mbyllFleten = useCallback(() => { if (!zeneRef.current) { setFleta(null); setGabimiFletes(null); } }, []);

  // Android back: a "+ Shto" way goes back to the three ways, otherwise the sheet closes. The field sheet handles its own back.
  const fletaHapur = fleta !== null && fleta.lloji !== 'zhvendos';
  const hapiShtimit = fleta?.lloji === 'shto' ? fleta.hapi : null;
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      if (zeneRef.current) return true;
      if (hapiShtimit !== null && hapiShtimit !== 'zgjedh') setFleta((x) => (x?.lloji === 'shto' ? { ...x, hapi: 'zgjedh' } : x));
      else { setFleta(null); setGabimiFletes(null); }
      return true;
    });
    return () => ab.remove();
  }, [fletaHapur, hapiShtimit]);

  const vazoEFletes = t && fleta && (fleta.lloji === 'vazo' || fleta.lloji === 'hiq' || fleta.lloji === 'zhvendos') ? t.vazot.find((v) => v.vazo.id === fleta.id) : undefined;

  return (
    <View style={s.ekrani}>
      <View style={s.pjesa} importantForAccessibility={fleta !== null ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fleta !== null}>
        <Koka titulli={f?.emri ?? 'Fusha'} mbrapaTe="Plani" onMbrapa={onMbrapa} />
        {gjendja.lloji === 'ngarkim' && (
          <View style={s.qender} accessibilityLiveRegion="polite">
            <ActivityIndicator color={NGJYRA.vije} size="large" />
            <Text style={s.teksti}>{MESAZHET_E_PLANIT.ngarkim}</Text>
          </View>
        )}
        {gjendja.lloji === 'gabim' && (
          <View style={s.qender}>
            <Text style={s.teksti} accessibilityRole="alert" accessibilityLiveRegion="polite">{MESAZHET_E_PLANIT.gabimFushes}</Text>
            <Pressable onPress={() => void ngarko(true)} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Provo përsëri</Text>
            </Pressable>
          </View>
        )}
        {t && harta && f && (
          <ScrollView contentContainerStyle={s.lista}>
            {mesazhi !== null && (
              <View style={s.mesazh} accessibilityRole="alert" accessibilityLiveRegion="polite"><Text style={s.mesazhTekst}>{mesazhi}</Text></View>
            )}
            {f.nendarjet.map((n) => {
              const vazot = vazotENendarjes(t.vazot, fusha, n.kodi);
              return (
                <View key={n.kodi} style={s.seksioni}>
                  <View style={s.seksioniKreu}>
                    <Text accessibilityRole="header" style={s.seksioniTitulli}>{n.emri}</Text>
                    <Pressable
                      onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'shto', nendarja: n.kodi, hapi: 'zgjedh', sesioni: ++sesioniFletes.current }); }}
                      accessibilityRole="button"
                      accessibilityLabel={`Shto një libër te ${n.emri}`}
                      style={({ pressed }) => [s.shto, pressed && SHTYPUR]}
                    >
                      <Text style={s.shtoTekst}>+ Shto</Text>
                    </Pressable>
                  </View>
                  {vazot.length === 0 && <Text style={s.bosh}>{MESAZHET_E_PLANIT.boshNendarja}</Text>}
                  {vazot.map((v) => {
                    const g = gjendjaEVazos(v, harta);
                    const veprimi = veprimiIVazos(v, harta, KURUAR);
                    const titulli = titulliIVazos(v, harta);
                    const autori = autoriIVazos(v, harta);
                    const sh = veprimi?.lloji === 'shkarko' ? shkarkimet[veprimi.liber.celesi] : undefined;
                    const shkarkim = sh?.lloji === 'shkarkim';
                    return (
                      <View key={v.vazo.id} style={s.vazo}>
                        <View style={s.vazoKreu}>
                          <View style={s.vazoTrupi}>
                            <Text style={s.vazoTitulli}>{titulli}</Text>
                            {autori !== null && autori !== '' && <Text style={s.vazoAutori}>{autori}</Text>}
                            <Text style={s.vazoGjendja}>{gjendjaPaSkedar(v, harta) ?? tekstiIGjendjes(g)}</Text>
                          </View>
                          <Pressable
                            onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'vazo', id: v.vazo.id }); }}
                            accessibilityRole="button"
                            accessibilityLabel={`Veprime për «${titulli}»`}
                            style={({ pressed }) => [s.tripika, pressed && SHTYPUR]}
                          >
                            <Text style={s.tripikaTekst} maxFontSizeMultiplier={SHKALLA_MAKS}>…</Text>
                          </Pressable>
                        </View>
                        {sh?.lloji === 'gabim' && <Text style={s.gabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{sh.mesazhi}</Text>}
                        <View style={s.veprimet}>
                          {veprimi !== null && (
                            <Pressable
                              onPress={() => (veprimi.lloji === 'lexo' ? onLexo(veprimi.liberId) : void shkarko(veprimi.liber, null))}
                              disabled={shkarkim}
                              accessibilityRole="button"
                              accessibilityLabel={veprimi.lloji === 'lexo' ? `Lexo «${titulli}»` : sh?.lloji === 'gabim' ? `Provo ta shkarkosh përsëri «${titulli}»` : `Shkarko «${titulli}»`}
                              accessibilityState={{ disabled: shkarkim, busy: shkarkim }}
                              style={({ pressed }) => [s.buton, veprimi.lloji === 'lexo' && s.butonLexo, pressed && SHTYPUR]}
                            >
                              {shkarkim ? (
                                <View style={s.brenda} accessibilityLiveRegion="polite">
                                  <ActivityIndicator color={NGJYRA.vije} />
                                  <Text style={s.butonTekst}>{MESAZHET_E_PLANIT.poShkarkohet}</Text>
                                </View>
                              ) : (
                                <Text style={s.butonTekst}>{veprimi.lloji === 'lexo' ? 'Lexo' : sh?.lloji === 'gabim' ? 'Provo përsëri' : 'Shkarko'}</Text>
                              )}
                            </Pressable>
                          )}
                          {sugjeroMbarimin(g) && v.liberId !== null && (
                            <Pressable
                              onPress={() => void veprim(() => depo.shenoTeLexuar(v.liberId as Id, new Date().toISOString()), njoftimIShenimit(titulli, true), false)}
                              disabled={zene}
                              accessibilityRole="button"
                              accessibilityLabel={`Mbarove «${titulli}»? Shëno si të lexuar`}
                              accessibilityState={{ disabled: zene }}
                              style={({ pressed }) => [s.buton, pressed && SHTYPUR]}
                            >
                              <Text style={s.butonTekst}>{MESAZHET_E_PLANIT.mbarove}</Text>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>

      {t && harta && fleta?.lloji === 'vazo' && vazoEFletes && (
        <FleteBaze onMbyll={mbyllFleten}>
          {(() => {
            const v = vazoEFletes;
            const titulli = titulliIVazos(v, harta);
            const g = gjendjaEVazos(v, harta);
            const kaLiber = v.liberId !== null && harta.has(v.liberId);
            return (
              <>
                <Text accessibilityRole="header" style={s.fleteTitulli} numberOfLines={2}>{titulli}</Text>
                {kaLiber && (
                  <Rreshti
                    tekst={g.lloji === 'lexuar' ? 'Shëno si të palexuar' : 'Shëno si të lexuar'}
                    disabled={zene}
                    onPress={() => void veprim(
                      () => depo.shenoTeLexuar(v.liberId as Id, g.lloji === 'lexuar' ? null : new Date().toISOString()),
                      njoftimIShenimit(titulli, g.lloji !== 'lexuar'), true,
                    )}
                  />
                )}
                <Rreshti tekst="Zhvendose" disabled={zene} onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'zhvendos', id: v.vazo.id }); }} />
                <Rreshti tekst="Hiqe nga fusha" rrezik disabled={zene} onPress={() => setFleta({ lloji: 'hiq', id: v.vazo.id })} />
                <Rreshti tekst="Anulo" zbehte onPress={mbyllFleten} />
                {gabimiFletes !== null && <Text style={s.gabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{gabimiFletes}</Text>}
              </>
            );
          })()}
        </FleteBaze>
      )}

      {t && harta && fleta?.lloji === 'hiq' && vazoEFletes && (
        <FleteBaze onMbyll={mbyllFleten}>
          <Text style={s.fleteTeksti} accessibilityRole="alert">{konfirmimiIHeqjesSeVazos(titulliIVazos(vazoEFletes, harta), kaLiberNeRaft(vazoEFletes, harta))}</Text>
          {gabimiFletes !== null && <Text style={s.gabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{gabimiFletes}</Text>}
          <View style={s.fleteRresht}>
            <Pressable onPress={mbyllFleten} disabled={zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, s.gjysme, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Anulo</Text>
            </Pressable>
            <Pressable
              onPress={() => void veprim(() => depo.fshiVazo(vazoEFletes.vazo.id), njoftimIHeqjes(titulliIVazos(vazoEFletes, harta), kaLiberNeRaft(vazoEFletes, harta)), true)}
              disabled={zene}
              accessibilityRole="button"
              accessibilityLabel="Hiqe nga fusha"
              accessibilityState={{ busy: zene }}
              style={({ pressed }) => [s.buton, s.gjysme, s.rrezik, pressed && SHTYPUR]}
            >
              <Text style={s.rrezikTekst}>{zene ? 'Po hiqet…' : 'Hiqe'}</Text>
            </Pressable>
          </View>
        </FleteBaze>
      )}

      {t && fleta?.lloji === 'zhvendos' && vazoEFletes && harta && (
        <FletaEFushes
          titulli={titulliIVazos(vazoEFletes, harta)}
          aktuale={{ fusha: vazoEFletes.vazo.fusha, nendarja: vazoEFletes.vazo.nendarja }}
          zene={zene}
          gabimi={gabimiFletes}
          onMbyll={mbyllFleten}
          onZgjidh={(fu, ne) => void veprim(
            () => depo.zhvendosVazon(vazoEFletes.vazo.id, fu, ne), njoftimIVendosjes(titulliIVazos(vazoEFletes, harta), fu, ne), true,
          )}
        />
      )}

      {t && harta && fleta?.lloji === 'shto' && (
        <FleteShtimi
          depo={depo}
          fusha={fusha}
          nendarja={fleta.nendarja}
          hapi={fleta.hapi}
          t={t}
          harta={harta}
          zene={zene}
          gabimi={gabimiFletes}
          shkarkimet={shkarkimet}
          onHapi={(hapi) => setFleta({ ...fleta, hapi })}
          onMbyll={mbyllFleten}
          onRaft={(l) => void veprim(
            () => depo.shtoVazo({ fusha, nendarja: fleta.nendarja, liberId: l.liber.id }).then(() => undefined),
            njoftimIShtimit(l.liber.titulli, fleta.nendarja, fusha), true,
          )}
          onVone={(titulli, autori) => void veprim(
            () => depo.shtoVazo({ fusha, nendarja: fleta.nendarja, liberId: null, titulli, autori }).then(() => undefined),
            njoftimIShtimit(titulli, fleta.nendarja, fusha), true,
          )}
          onShkarko={(l) => void shkarko(l, fleta.nendarja, fleta.sesioni)}
        />
      )}
    </View>
  );
}

/** The bottom sheet frame: backdrop, rounded panel, keyboard avoiding and scrolling for text fields (lesson 43).
 *  `keyboardVerticalOffset` is the top safe-area inset: the sheet sits below it, and KeyboardAvoidingView measures its distance from
 *  the screen's top through its parent, so without the offset it pads too little on an iPhone with a notch (lesson 48). */
function FleteBaze(p: { onMbyll: () => void; children: ReactNode }): JSX.Element {
  const { top } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={top} style={s.mbulesa}>
      <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={p.onMbyll} accessibilityRole="button" accessibilityLabel="Mbyll" />
      <FletaScroll style={s.flete} contentContainerStyle={s.fletePermbajtja} keyboardShouldPersistTaps="handled" accessibilityViewIsModal>
        {p.children}
      </FletaScroll>
    </KeyboardAvoidingView>
  );
}

function Rreshti(p: { tekst: string; onPress: () => void; rrezik?: boolean; zbehte?: boolean; disabled?: boolean }): JSX.Element {
  return (
    <Pressable
      onPress={p.onPress}
      disabled={p.disabled}
      accessibilityRole="button"
      accessibilityLabel={p.tekst}
      accessibilityState={{ disabled: !!p.disabled }}
      style={({ pressed }) => [s.fleteVeprimi, pressed && SHTYPUR]}
    >
      <Text style={p.rrezik ? s.fleteVeprimiRrezik : p.zbehte ? s.butonTekstZbehte : s.fleteVeprimiTekst}>{p.tekst}</Text>
    </Pressable>
  );
}

function FleteShtimi(p: {
  depo: Depo; fusha: KodiFushes; nendarja: string; hapi: 'zgjedh' | 'raft' | 'vone' | 'falas'; t: TeDhenat; harta: ReadonlyMap<Id, LiberNeRaft>;
  zene: boolean; gabimi: string | null; shkarkimet: Record<string, ShkarkimiIKartes | undefined>;
  onHapi: (h: 'zgjedh' | 'raft' | 'vone' | 'falas') => void; onMbyll: () => void;
  onRaft: (l: LiberNeRaft) => void; onVone: (titulli: string, autori: string | null) => void; onShkarko: (l: LiberFalas) => void;
}): JSX.Element {
  const { fusha, nendarja, hapi, t, harta, zene } = p;
  const [titulli, setTitulli] = useState('');
  const [autori, setAutori] = useState('');
  const [kerkohet, setKerkohet] = useState(false);
  const autoriRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emriINendarjes = fushaMeKod(fusha)?.nendarjet.find((x) => x.kodi === nendarja)?.emri ?? '';
  const raft = useMemo(() => libraPaVend(t.libra, t.vazot), [t]);
  const falas = useMemo(() => falasPerFushe(KURUAR, fusha, t.vazot, harta, nendarja), [fusha, t, harta, nendarja]);
  const kaKuruar = useMemo(() => kaKuruarPerFushe(KURUAR, fusha), [fusha]);
  const mbrapa = hapi !== 'zgjedh';
  /** The one save path, for the button and for the keyboard: an empty title is said out loud both ways. */
  const ruaj = (): void => {
    const t0 = titulliIPastruar(titulli);
    if (t0 === '') { setKerkohet(true); AccessibilityInfo.announceForAccessibility('Shkruaj titullin e librit.'); return; }
    p.onVone(t0, autori.trim() === '' ? null : autori.trim());
  };

  return (
    <FleteBaze onMbyll={p.onMbyll}>
      <Text accessibilityRole="header" style={s.fleteTitulli}>{`Shto te ${emriINendarjes}`}</Text>
      {hapi === 'zgjedh' && (
        <>
          <Rreshti tekst="Nga rafti" onPress={() => p.onHapi('raft')} />
          <Rreshti tekst="Libër për më vonë" onPress={() => p.onHapi('vone')} />
          {kaKuruar && <Rreshti tekst="Libra falas për këtë fushë" onPress={() => p.onHapi('falas')} />}
        </>
      )}
      {hapi === 'raft' && (
        <>
          {raft.length === 0 && <Text style={s.fleteTeksti}>{MESAZHET_E_PLANIT.boshRafti}</Text>}
          {raft.map((l) => (
            <Pressable
              key={l.liber.id}
              onPress={() => p.onRaft(l)}
              disabled={zene}
              accessibilityRole="button"
              accessibilityLabel={`Shto «${l.liber.titulli}»`}
              accessibilityState={{ disabled: zene }}
              style={({ pressed }) => [s.zgjedhje, pressed && SHTYPUR]}
            >
              <Text style={s.vazoTitulli}>{l.liber.titulli}</Text>
              {l.liber.autori ? <Text style={s.vazoAutori}>{l.liber.autori}</Text> : null}
            </Pressable>
          ))}
        </>
      )}
      {hapi === 'vone' && (
        <>
          <TextInput
            value={titulli}
            onChangeText={(x) => { setTitulli(x); setKerkohet(false); }}
            maxLength={GJATESIA_MAKS_TITULLIT}
            placeholder="Titulli"
            placeholderTextColor={NGJYRA.vijeZbehte}
            accessibilityLabel="Titulli i librit"
            editable={!zene}
            autoFocus
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => autoriRef.current?.focus()}
            style={s.fushe}
          />
          <TextInput
            ref={autoriRef}
            value={autori}
            onChangeText={setAutori}
            maxLength={GJATESIA_MAKS_TITULLIT}
            placeholder="Autori (nuk është i detyrueshëm)"
            placeholderTextColor={NGJYRA.vijeZbehte}
            accessibilityLabel="Autori, nuk është i detyrueshëm"
            editable={!zene}
            returnKeyType="done"
            onSubmitEditing={ruaj}
            style={s.fushe}
          />
          {kerkohet && <Text style={s.gabim} accessibilityRole="alert">Shkruaj titullin e librit.</Text>}
          <Pressable
            onPress={ruaj}
            disabled={zene}
            accessibilityRole="button"
            accessibilityLabel="Ruaj"
            accessibilityState={{ busy: zene, disabled: zene }}
            style={({ pressed }) => [s.buton, s.ruaj, pressed && SHTYPUR]}
          >
            <Text style={s.ruajTekst}>{zene ? MESAZHET_E_PLANIT.poRuhet : 'Ruaj'}</Text>
          </Pressable>
        </>
      )}
      {hapi === 'falas' && (
        <>
          {falas.length === 0 && <Text style={s.fleteTeksti}>{tekstiBoshFalas(kaKuruar)}</Text>}
          {falas.map((l) => {
            const sh = p.shkarkimet[l.celesi];
            const shkarkim = sh?.lloji === 'shkarkim';
            const rreshti = rreshtiAutorGjuhe(l.autori, emriIGjuhes(l.gjuha));
            return (
              <View key={l.celesi} style={s.zgjedhje}>
                <Text style={s.vazoTitulli}>{l.titulli}</Text>
                {rreshti !== null && <Text style={s.vazoAutori}>{rreshti}</Text>}
                {l.pershkrimi ? <Text style={s.vazoAutori}>{l.pershkrimi}</Text> : null}
                {sh?.lloji === 'gabim' && <Text style={s.gabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{sh.mesazhi}</Text>}
                <Pressable
                  onPress={() => p.onShkarko(l)}
                  disabled={shkarkim}
                  accessibilityRole="button"
                  accessibilityLabel={`Shkarko dhe shto «${l.titulli}»`}
                  accessibilityState={{ disabled: shkarkim, busy: shkarkim }}
                  style={({ pressed }) => [s.buton, s.rreshtiButon, pressed && SHTYPUR]}
                >
                  {shkarkim ? (
                    <View style={s.brenda} accessibilityLiveRegion="polite">
                      <ActivityIndicator color={NGJYRA.vije} />
                      <Text style={s.butonTekst}>{MESAZHET_E_PLANIT.poShkarkohet}</Text>
                    </View>
                  ) : (
                    <Text style={s.butonTekst}>{sh?.lloji === 'gabim' ? 'Provo përsëri' : 'Shkarko dhe shto'}</Text>
                  )}
                </Pressable>
              </View>
            );
          })}
        </>
      )}
      {p.gabimi !== null && <Text style={s.gabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{p.gabimi}</Text>}
      <Rreshti tekst={mbrapa ? 'Mbrapa' : 'Anulo'} zbehte onPress={mbrapa ? () => p.onHapi('zgjedh') : p.onMbyll} disabled={zene} />
    </FleteBaze>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  pjesa: { flex: 1 },
  qender: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, textAlign: 'center' },
  lista: { paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.xxl * 2 },
  mesazh: { borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.gabim, padding: HAPESIRA.m, marginTop: HAPESIRA.s },
  mesazhTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  seksioni: { marginTop: HAPESIRA.xl, gap: HAPESIRA.s },
  seksioniKreu: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: HAPESIRA.m },
  seksioniTitulli: { flex: 1, color: NGJYRA.vijeZbehte, ...SHKRONJA.etikete },
  shto: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, borderWidth: 1, borderColor: NGJYRA.vijeHolle, alignItems: 'center', justifyContent: 'center' },
  shtoTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  bosh: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, paddingVertical: HAPESIRA.s },
  vazo: { backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.m, padding: HAPESIRA.l, gap: HAPESIRA.xs },
  vazoKreu: { flexDirection: 'row', alignItems: 'flex-start', gap: HAPESIRA.s },
  vazoTrupi: { flex: 1, gap: HAPESIRA.xs },
  vazoTitulli: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  vazoAutori: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  vazoGjendja: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, marginTop: HAPESIRA.xs },
  tripika: { width: PREKJA_MIN, height: PREKJA_MIN, alignItems: 'center', justifyContent: 'center', marginTop: -HAPESIRA.s, marginRight: -HAPESIRA.s },
  tripikaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.l, lineHeight: 32, backgroundColor: NGJYRA.nate, borderRadius: RREZE.rreth, width: 32, height: 32, textAlign: 'center', overflow: 'hidden' },
  veprimet: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s, marginTop: HAPESIRA.s },
  brenda: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nate, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonLexo: { borderColor: NGJYRA.duart },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  butonTekstZbehte: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m },
  gabim: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { flexGrow: 0, maxHeight: '88%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l },
  fletePermbajtja: { padding: HAPESIRA.xl, gap: HAPESIRA.m },
  fleteTitulli: { color: NGJYRA.vijeZbehte, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.m },
  fleteTeksti: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  fleteVeprimi: { minHeight: PREKJA_MIN, justifyContent: 'center' },
  fleteVeprimiTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  fleteVeprimiRrezik: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.m },
  fleteRresht: { flexDirection: 'row', gap: HAPESIRA.m },
  gjysme: { flex: 1 },
  rrezik: { borderColor: NGJYRA.gabim },
  rrezikTekst: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.m },
  zgjedhje: { minHeight: PREKJA_MIN, backgroundColor: NGJYRA.nate, borderRadius: RREZE.m, padding: HAPESIRA.m, gap: HAPESIRA.xs },
  rreshtiButon: { alignSelf: 'flex-start', marginTop: HAPESIRA.s },
  fushe: { minHeight: PREKJA_MIN, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, backgroundColor: NGJYRA.nate, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingHorizontal: HAPESIRA.m },
  ruaj: { backgroundColor: NGJYRA.vije },
  ruajTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
});
