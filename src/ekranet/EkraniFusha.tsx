import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type JSX } from 'react';
import { BackHandler, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GJATESIA_MAKS_TITULLIT, type Depo, type LiberNeRaft } from '../kontrata/depo';
import type { Id } from '../kontrata/modeli';
import { fushaMeKod, type KodiFushes, type VazoNeFushe } from '../kontrata/plani';
import { RAFTI_I_KURUAR, emriIGjuhes, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import type { Shkarkimet } from '../kontrata/shkarkimet';
import { ButonIkone, Butoni, Cifti, Fleta, Gabimi, Grupi, Njoftimi, Pritja, Pyetja, Rresht, Seksion, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { FletaEFushes } from './FletaEFushes';
import { Koka } from './Koka';
import { RreshtiILibrit } from './RreshtiILibrit';
import { meShkarkim, rreshtiAutorGjuhe, type ShkarkimiIKartes } from './logjikaERaftit';
import {
  MESAZHET_E_PLANIT, autoriIVazos, falasPerFushe, gjendjaEVazos, gjendjaPaSkedar, hartaELibrave, kaKuruarPerFushe, kaLiberNeRaft, konfirmimiIHeqjesSeVazos, libraPaVend,
  mesazhiIGabimit, njoftimIHeqjes, njoftimIShenimit, tekstiBoshFalas,
  njoftimIShkarkimit, njoftimIShtimit, njoftimIVendosjes, sugjeroMbarimin, tekstiIGjendjes, titulliIPastruar, titulliIVazos, veprimiIVazos,
  vazotENendarjes,
} from './logjikaEPlanit';

interface TeDhenat { vazot: VazoNeFushe[]; libra: LiberNeRaft[]; }
type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; t: TeDhenat };
type Fleta =
  | { lloji: 'vazo'; id: Id }
  | { lloji: 'hiq'; id: Id }
  | { lloji: 'zhvendos'; id: Id }
  /** `sesioni` names this opening of the sheet: a download that ends later closes only the sheet it came from. */
  | { lloji: 'shto'; nendarja: string; hapi: 'zgjedh' | 'raft' | 'vone' | 'falas'; sesioni: number };

const KURUAR = RAFTI_I_KURUAR.map((x) => ({ titulli: x.titulli, librat: [...x.librat] }));

export function EkraniFusha(p: { depo: Depo; rafti: RaftiFalas; /** Downloads outlive the screen (rule 204). */ shkarkimet?: Shkarkimet; fusha: KodiFushes; onLexo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element {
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
  const fletaRef = useRef<Fleta | null>(null); // what is open now, for a download that ends later
  fletaRef.current = fleta;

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
      thuaj(njoftimi);
      await ngarko(false);
    } catch (e) {
      console.warn('veprimi dështoi', e);
      if (!gjalle.current) return;
      const m = mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes);
      if (mbyllFleten) setGabimiFletes(m); else setMesazhi(m);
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
    // The book's own row shows a failure. When that row is gone (the sheet was closed while it ran), the page says it.
    const deshtoi = (mesazhi: string) => {
      setShkarkimet((r) => meShkarkim(r, l.celesi, { lloji: 'gabim', mesazhi }));
      thuaj(mesazhi);
      const f = fletaRef.current;
      if (shtoNe !== null && !(f?.lloji === 'shto' && f.sesioni === sesioni && f.hapi === 'falas')) setMesazhi(mesazhi);
    };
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
          deshtoi(m);
          void ngarko(false);
          return;
        }
        // Only the sheet this download came from: the user may have closed it and opened another one while it ran.
        if (!gjalle.current) return;
        setFleta((x) => (x?.lloji === 'shto' && x.sesioni === sesioni ? null : x));
      }
      if (!gjalle.current) return;
      setShkarkimet((r) => meShkarkim(r, l.celesi, null));
      thuaj(njoftimIShkarkimit(l.titulli, null, shtoNe !== null ? fusha : null));
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current || ac.signal.aborted) return;
      console.warn('shkarkimi dështoi', e);
      deshtoi(mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimShkarkimi));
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
      setGabimiFletes(null); // it belongs to the step it was tried in
      if (hapiShtimit !== null && hapiShtimit !== 'zgjedh') setFleta((x) => (x?.lloji === 'shto' ? { ...x, hapi: 'zgjedh' } : x));
      else setFleta(null);
      return true;
    });
    return () => ab.remove();
  }, [fletaHapur, hapiShtimit]);

  const vazoEFletes = t && fleta && (fleta.lloji === 'vazo' || fleta.lloji === 'hiq' || fleta.lloji === 'zhvendos') ? t.vazot.find((v) => v.vazo.id === fleta.id) : undefined;

  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={fleta !== null ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fleta !== null}>
        <Koka titulli={f?.emri ?? 'Fusha'} mbrapaTe="Plani" onMbrapa={onMbrapa} />
        {mesazhi !== null && <View style={faqja.nenKoke}><Njoftimi tekst={mesazhi} /></View>}
        {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa={MESAZHET_E_PLANIT.ngarkim} /></View>}
        {gjendja.lloji === 'gabim' && <Gabimi tekst={MESAZHET_E_PLANIT.gabimFushes} onProvo={() => void ngarko(true)} neQender />}
        {t && harta && f && (
          <ScrollView contentContainerStyle={faqja.permbajtja}>
            {f.nendarjet.map((n) => {
              const vazot = vazotENendarjes(t.vazot, fusha, n.kodi);
              return (
                <Seksion
                  key={n.kodi}
                  titulli={n.emri}
                  djathtas={<Butoni tekst="Shto" ikona="plus" etiketa={`Shto një libër te ${n.emri}`} onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'shto', nendarja: n.kodi, hapi: 'zgjedh', sesioni: ++sesioniFletes.current }); }} />}
                >
                  {vazot.length === 0 ? <Shpjegim>{MESAZHET_E_PLANIT.boshNendarja}</Shpjegim> : (
                    <Grupi>
                      {vazot.map((v) => {
                        const g = gjendjaEVazos(v, harta);
                        const veprimi = veprimiIVazos(v, harta, KURUAR);
                        const titulli = titulliIVazos(v, harta);
                        const sh = veprimi?.lloji === 'shkarko' ? shkarkimet[veprimi.liber.celesi] : undefined;
                        const gabim = sh?.lloji === 'gabim';
                        return (
                          <RreshtiILibrit
                            key={v.vazo.id}
                            titulli={titulli}
                            rreshta={[autoriIVazos(v, harta), gjendjaPaSkedar(v, harta) ?? tekstiIGjendjes(g)]}
                            veprimi={veprimi === null ? null : veprimi.lloji === 'lexo'
                              ? { tekst: 'Lexo', etiketa: `Lexo «${titulli}»`, onPress: () => onLexo(veprimi.liberId) }
                              : { tekst: gabim ? 'Provo përsëri' : 'Shkarko', etiketa: gabim ? `Provo ta shkarkosh përsëri «${titulli}»` : `Shkarko «${titulli}»`, onPress: () => void shkarko(veprimi.liber, null) }}
                            poShkarkohet={sh?.lloji === 'shkarkim' ? { tekst: MESAZHET_E_PLANIT.poShkarkohet, etiketa: `Po shkarkohet «${titulli}»` } : null}
                            gabimi={sh?.lloji === 'gabim' ? sh.mesazhi : null}
                            pas={<ButonIkone ikona="tripika" etiketa={`Veprime për «${titulli}»`} onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'vazo', id: v.vazo.id }); }} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.tripika} />}
                            poshte={sugjeroMbarimin(g) && v.liberId !== null ? (
                              <View style={s.mbarove}>
                                <Butoni
                                  tekst={MESAZHET_E_PLANIT.mbarove}
                                  ikona="po"
                                  etiketa={`Mbarove «${titulli}»? Shëno si të lexuar`}
                                  caktivizuar={zene}
                                  onPress={() => void veprim(() => depo.shenoTeLexuar(v.liberId as Id, new Date().toISOString()), njoftimIShenimit(titulli, true), false)}
                                />
                              </View>
                            ) : null}
                          />
                        );
                      })}
                    </Grupi>
                  )}
                </Seksion>
              );
            })}
          </ScrollView>
        )}
      </View>

      {t && harta && fleta?.lloji === 'vazo' && vazoEFletes && (() => {
        const v = vazoEFletes;
        const titulli = titulliIVazos(v, harta);
        const lexuar = gjendjaEVazos(v, harta).lloji === 'lexuar';
        const kaLiber = v.liberId !== null && harta.has(v.liberId);
        return (
          <Fleta onMbyll={mbyllFleten} titulli={titulli} rreshtaMaks={5}>
            <View>
              {kaLiber && (
                <Rresht
                  ikona="po"
                  titulli={lexuar ? 'Shëno si të palexuar' : 'Shëno si të lexuar'}
                  caktivizuar={zene}
                  onPress={() => void veprim(() => depo.shenoTeLexuar(v.liberId as Id, lexuar ? null : new Date().toISOString()), njoftimIShenimit(titulli, !lexuar), true)}
                />
              )}
              <Rresht ikona="plani" titulli="Zhvendose" caktivizuar={zene} onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'zhvendos', id: v.vazo.id }); }} />
              <Rresht ikona="hiq" titulli="Hiqe nga fusha" rrezik caktivizuar={zene} onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'hiq', id: v.vazo.id }); }} />
            </View>
            {gabimiFletes !== null && <Njoftimi tekst={gabimiFletes} />}
            <Butoni tekst="Anulo" onPress={mbyllFleten} />
          </Fleta>
        );
      })()}

      {t && harta && fleta?.lloji === 'hiq' && vazoEFletes && (
        <Fleta onMbyll={mbyllFleten}>
          <Pyetja tekst={konfirmimiIHeqjesSeVazos(titulliIVazos(vazoEFletes, harta), kaLiberNeRaft(vazoEFletes, harta))} />
          {gabimiFletes !== null && <Njoftimi tekst={gabimiFletes} />}
          <Cifti>
            <Butoni tekst="Anulo" onPress={mbyllFleten} caktivizuar={zene} />
            <Butoni
              tekst={zene ? 'Po hiqet…' : 'Hiqe'}
              etiketa="Hiqe nga fusha"
              lloji="rrezik"
              zene={zene}
              onPress={() => void veprim(() => depo.fshiVazo(vazoEFletes.vazo.id), njoftimIHeqjes(titulliIVazos(vazoEFletes, harta), kaLiberNeRaft(vazoEFletes, harta)), true)}
            />
          </Cifti>
        </Fleta>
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
          onHapi={(hapi) => { setGabimiFletes(null); setFleta({ ...fleta, hapi }); }}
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
    if (t0 === '') { setKerkohet(true); thuaj('Shkruaj titullin e librit.'); return; }
    p.onVone(t0, autori.trim() === '' ? null : autori.trim());
  };

  return (
    <Fleta onMbyll={p.onMbyll} titulli={`Shto te ${emriINendarjes}`} tastiera fundi={(
      <>
        {p.gabimi !== null && <Njoftimi tekst={p.gabimi} />}
        <Butoni tekst={mbrapa ? 'Mbrapa' : 'Anulo'} onPress={mbrapa ? () => p.onHapi('zgjedh') : p.onMbyll} caktivizuar={zene} />
      </>
    )}>
      {hapi === 'zgjedh' && (
        <View>
          <Rresht ikona="biblioteka" titulli="Nga rafti" shigjete onPress={() => p.onHapi('raft')} />
          <Rresht ikona="ora" titulli="Libër për më vonë" shigjete onPress={() => p.onHapi('vone')} />
          {kaKuruar && <Rresht ikona="shkarko" titulli="Libra falas për këtë fushë" shigjete onPress={() => p.onHapi('falas')} />}
        </View>
      )}
      {hapi === 'raft' && (raft.length === 0 ? <Shpjegim>{t.libra.length === 0 ? MESAZHET_E_PLANIT.raftiPaLibra : MESAZHET_E_PLANIT.boshRafti}</Shpjegim> : (
        <View>
          {raft.map((l) => <Rresht key={l.liber.id} serif titulli={l.liber.titulli} nentitulli={l.liber.autori} etiketa={[`Shto «${l.liber.titulli}»`, l.liber.autori?.trim()].filter(Boolean).join(', ')} caktivizuar={zene} onPress={() => p.onRaft(l)} />)}
        </View>
      ))}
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
            style={faqja.fusheTeksti}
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
            style={faqja.fusheTeksti}
          />
          {kerkohet && <Njoftimi tekst="Shkruaj titullin e librit." />}
          <Butoni tekst={zene ? MESAZHET_E_PLANIT.poRuhet : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={ruaj} zene={zene} />
        </>
      )}
      {hapi === 'falas' && (falas.length === 0 ? <Shpjegim>{tekstiBoshFalas(kaKuruar)}</Shpjegim> : (
        <View>
          {falas.map((l) => {
            const sh = p.shkarkimet[l.celesi];
            const etiketa = `Shkarko dhe shto «${l.titulli}»`;
            return (
              <RreshtiILibrit
                key={l.celesi}
                titulli={l.titulli}
                rreshta={[rreshtiAutorGjuhe(l.autori, emriIGjuhes(l.gjuha)), l.pershkrimi]}
                veprimi={{ tekst: sh?.lloji === 'gabim' ? 'Provo përsëri' : 'Shkarko', etiketa, onPress: () => p.onShkarko(l) }}
                poShkarkohet={sh?.lloji === 'shkarkim' ? { tekst: MESAZHET_E_PLANIT.poShkarkohet, etiketa: `Po shkarkohet «${l.titulli}»` } : null}
                gabimi={sh?.lloji === 'gabim' ? sh.mesazhi : null}
              />
            );
          })}
        </View>
      ))}
    </Fleta>
  );
}

const s = StyleSheet.create({
  tripika: { marginHorizontal: -HAPESIRA.m },
  mbarove: { alignSelf: 'flex-start' },
});
