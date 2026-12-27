import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type JSX } from 'react';
import { BackHandler, Platform, ScrollView, StyleSheet, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import type { Depo, LiberNeRaft } from '../kontrata/depo';
import { hiqDraftin } from '../kontrata/draftet';
import type { Id, Liber } from '../kontrata/modeli';
import type { LajmiPerFiguren } from '../kontrata/navigimi';
import { fushaMeKod, type KodiFushes, type VazoNeFushe } from '../kontrata/plani';
import { RAFTI_I_KURUAR, emriIGjuhes, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import type { FundiIShkarkimit, Shkarkimet } from '../kontrata/shkarkimet';
import { ButonIkone, Butoni, Gabimi, Grupi, Pritja, Seksion, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { FletaEFushes } from './FletaEFushes';
import { FletaEShtimit, celesiIDraftitVone, type HapiIShtimit } from './FletaEShtimit';
import { FletaEVazos, type HapiIVazos } from './FletaEVazos';
import { Koka } from './Koka';
import { Lajmi, useLajmiRreshqet, useNgaKreu } from './Lajmi';
import { RreshtiILibrit } from './RreshtiILibrit';
import { NDALO } from './logjikaEShkarkimit';
import { MESAZHET_E_RAFTIT, mundetPerseri, rreshtiAutorGjuhe } from './logjikaERaftit';
import {
  MESAZHET_E_PLANIT, autoriIVazos, falasPerFushe, gjendjaEVazos, gjendjaPaSkedar, hartaELibrave, kaLiberNeRaft, lajmiIFundit, mesazhiIGabimit, njoftimIHeqjes,
  njoftimILidhjes, njoftimINgaTelefoni, njoftimIShenimit, njoftimIShtimit, njoftimITitullit, njoftimIVendosjes, njoftimIVenditTeZene, sugjeroMbarimin, tekstiIGjendjes, titulliIVazos, vazoELibrit,
  vazotENendarjes, veprimiIVazos, type LajmiNeEkran,
} from './logjikaEPlanit';
import { perdorShkarkimet } from './perdorShkarkimet';
import { pergatitSkedarin } from './skedari';

interface TeDhenat { vazot: VazoNeFushe[]; libra: LiberNeRaft[]; }
type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; t: TeDhenat };
type Fleta =
  | { lloji: 'vazo'; id: Id; hapi: HapiIVazos }
  | { lloji: 'zhvendos'; id: Id }
  /** `sesioni` names this opening of the sheet: a download that ends later closes only the sheet it came from. */
  | { lloji: 'shto'; nendarja: string; hapi: HapiIShtimit; sesioni: number };

const KURUAR = RAFTI_I_KURUAR.map((x) => ({ titulli: x.titulli, librat: [...x.librat] }));

export function EkraniFusha(p: { depo: Depo; rafti: RaftiFalas; /** Downloads outlive the screen (rule 204). */ shkarkimet?: Shkarkimet; fusha: KodiFushes; onLexo: (liberId: Id) => void; onMbrapa: () => void;
  /** A file of the phone reached the shelf, or did not, after the place was closed: the shell says it at the figure (rule 204). */ onLajmi?: (l: LajmiPerFiguren) => void }): JSX.Element {
  const { depo, rafti, fusha, onLexo, onMbrapa } = p;
  const f = fushaMeKod(fusha);
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [fleta, setFleta] = useState<Fleta | null>(null);
  const [zene, setZene] = useState(false);
  const [gabimiFletes, setGabimiFletes] = useState<string | null>(null);
  /** What just happened and the list does not show by itself, or what did not go through and has no row. */
  const [lajmi, setLajmi] = useState<LajmiNeEkran | null>(null);
  const gjalle = useRef(true);
  const onLajmi = useRef(p.onLajmi);
  onLajmi.current = p.onLajmi;
  const ngarkimi = useRef(0);
  const zeneRef = useRef(false); // set at once, so a second tap before the next render does nothing (lesson 18)
  const zgjidhet = useRef(false); // the phone's list of files is open
  const sesioniFletes = useRef(0);
  const sesionet = useRef(new Map<string, number>()); // which opening of the sheet asked for which download

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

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

  /** One write from a sheet (`neFlete`) or a row: busy lock, a failure where the touch was, the word, reload. `shfaq`: the page says it too, because
   *  what changed may be out of sight. */
  const veprim = useCallback(async (shkruaj: () => Promise<unknown>, njoftimi: string, si: { neFlete: boolean; shfaq?: boolean }) => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true);
    setGabimiFletes(null);
    setLajmi(null);
    try {
      await shkruaj();
      if (!gjalle.current) return;
      if (si.neFlete) setFleta(null);
      if (si.shfaq) setLajmi({ teksti: njoftimi });
      thuaj(njoftimi);
      await ngarko(false);
    } catch (e) {
      console.warn('veprimi dështoi', e);
      if (!gjalle.current) return;
      const m = mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes);
      if (si.neFlete) setGabimiFletes(m); else setLajmi({ teksti: m, gabim: true });
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [ngarko]);

  /** A file of the phone, straight to the place the sheet stands for: first on the shelf, then there (`vendos` says how it is told, or why it
   *  cannot stand there). The file was chosen, so both writes go on even if the place is left meanwhile, and then the figure says how they ended. */
  const ngaTelefoni = useCallback(async (vendos: (liber: Liber) => Promise<string | { jo: string }>) => {
    if (zeneRef.current || zgjidhet.current) return;
    zgjidhet.current = true; // apart from the busy mark: a list of files that never answers must not lock the sheet
    setGabimiFletes(null);
    setLajmi(null);
    let r: DocumentPicker.DocumentPickerResult;
    try {
      // '*/*': some Android providers report another type for an EPUB; the store checks the real type from the first bytes.
      r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false, base64: false });
    } catch (e) {
      console.warn('lista e skedarëve nuk u hap', e);
      if (gjalle.current) setGabimiFletes(mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimShtimi));
      return;
    } finally {
      zgjidhet.current = false;
    }
    if (r.canceled || !r.assets || r.assets.length === 0 || zeneRef.current) return;
    zeneRef.current = true;
    if (gjalle.current) { setZene(true); thuaj(MESAZHET_E_PLANIT.poShtohet); }
    const deshtoi = (teksti: string): void => { if (gjalle.current) setGabimiFletes(teksti); else onLajmi.current?.({ teksti, gabim: true }); };
    try {
      const { liber } = await depo.pranoSkedarin(await pergatitSkedarin(r.assets[0]));
      try {
        const teksti = await vendos(liber);
        if (typeof teksti !== 'string') deshtoi(teksti.jo);
        else if (!gjalle.current) { onLajmi.current?.({ teksti, gabim: false }); return; }
        else {
          setFleta(null);
          setLajmi({ teksti, liber: { id: liber.id, titulli: liber.titulli } });
          thuaj(teksti);
        }
      } catch (e) {
        console.warn('libri nuk u vendos', e);
        deshtoi(`«${liber.titulli}» është në raft, por nuk u vendos në plan. ${mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes)}`);
      }
      if (gjalle.current) await ngarko(false);
    } catch (e) {
      console.warn('skedari nuk u shtua', e);
      deshtoi(mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimShtimi));
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ngarko]);

  /** Whether the book has a row that tells its failure: in the open sheet, or in the field. */
  const kaRresht = (celesi: string): boolean => {
    if (!t || !harta) return false;
    if (fleta?.lloji === 'shto' && fleta.hapi === 'falas' && eKesajFushe(celesi)) return true;
    return t.vazot.some((v) => { const x = v.vazo.fusha === fusha ? veprimiIVazos(v, harta, KURUAR) : null; return x?.lloji === 'shkarko' && x.liber.celesi === celesi; });
  };
  /** One of our own books that belong here and are not in the plan yet. */
  const eKesajFushe = (celesi: string): boolean => t !== null && harta !== null && falasPerFushe(KURUAR, fusha, t.vazot, harta).some((l) => l.celesi === celesi);
  const uMbyll = (fu: FundiIShkarkimit): void => {
    const sesioni = sesionet.current.get(fu.celesi);
    sesionet.current.delete(fu.celesi);
    if (fu.lloji === 'ndalur') { thuaj(MESAZHET_E_RAFTIT.uNdal); return; }
    if (fu.lloji === 'gabim' && kaRresht(fu.celesi)) { thuaj(fu.mesazhi); return; }
    // Only the sheet this download came from, and only where it was asked: the reader may have opened another one while it ran, or be writing a title.
    if (fu.lloji === 'gati') setFleta((x) => (x?.lloji === 'shto' && x.sesioni === sesioni && x.hapi === 'falas' ? null : x));
    const l = lajmiIFundit(fu, eKesajFushe(fu.celesi));
    setLajmi(l);
    if (l !== null && !l.gabim) thuaj(l.teksti); // a failure says itself
    if (fu.lloji === 'gati') void ngarko(false);
  };
  const { gjendja: shkarkimi, nis, ndalo } = perdorShkarkimet({ shkarkimet: p.shkarkimet, rafti, depo }, uMbyll);
  const shkarko = (l: LiberFalas, vendi: { nendarja: string; sesioni: number } | null): void => {
    setLajmi(null);
    if (vendi !== null) sesionet.current.set(l.celesi, vendi.sesioni);
    nis(l, vendi === null ? undefined : { fusha, nendarja: vendi.nendarja });
  };

  const mbyllFleten = useCallback(() => { if (!zeneRef.current) { setFleta(null); setGabimiFletes(null); } }, []);

  // Android back: a step goes back to the first one, the question and the first step close the sheet. The field sheet handles its own back.
  const fletaHapur = fleta !== null && fleta.lloji !== 'zhvendos';
  const meHap = (fleta?.lloji === 'shto' && fleta.hapi !== 'zgjedh') || (fleta?.lloji === 'vazo' && (fleta.hapi === 'lidh' || fleta.hapi === 'emri'));
  useEffect(() => {
    if (!fletaHapur || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      if (zeneRef.current) return true;
      setGabimiFletes(null); // it belongs to the step it was tried in
      if (meHap) setFleta((x) => (x?.lloji === 'shto' ? { ...x, hapi: 'zgjedh' } : x?.lloji === 'vazo' ? { ...x, hapi: 'veprime' } : x));
      else setFleta(null);
      return true;
    });
    return () => ab.remove();
  }, [fletaHapur, meHap]);

  const vazoEFletes = t && fleta && fleta.lloji !== 'shto' ? t.vazot.find((v) => v.vazo.id === fleta.id) : undefined;

  // Asked for here or from the plan and still coming: without this the field would say "Ende pa libra." about it.
  const neArdhje = t && harta ? falasPerFushe(KURUAR, fusha, t.vazot, harta).filter((l) => shkarkimi(l.celesi)?.lloji === 'shkarkim') : [];
  const poShkarkohet = (l: { celesi: string; titulli: string }) => ({
    tekst: MESAZHET_E_PLANIT.poShkarkohet, etiketa: `Po shkarkohet «${l.titulli}»`, ndalo: NDALO, onNdalo: () => ndalo(l.celesi),
  });

  const rreshqet = useLajmiRreshqet();
  const faqjaRef = useRef<ComponentRef<typeof ScrollView>>(null);
  useNgaKreu(rreshqet ? lajmi : null, () => faqjaRef.current?.scrollTo({ y: 0, animated: false }));

  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={fleta !== null ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fleta !== null}>
        <Koka titulli={f?.emri ?? 'Fusha'} mbrapaTe="Plani" onMbrapa={onMbrapa} />
        {!(rreshqet && t && f) && <Lajmi lajmi={lajmi} onLexo={onLexo} />}
        {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa={MESAZHET_E_PLANIT.ngarkim} /></View>}
        {gjendja.lloji === 'gabim' && <Gabimi tekst={MESAZHET_E_PLANIT.gabimFushes} onProvo={() => void ngarko(true)} neQender />}
        {t && harta && f && (
          <ScrollView ref={faqjaRef} contentContainerStyle={faqja.permbajtja}>
            {rreshqet && <Lajmi lajmi={lajmi} onLexo={onLexo} brenda />}
            {neArdhje.length > 0 && (
              <Grupi>
                {neArdhje.map((l) => <RreshtiILibrit key={l.celesi} titulli={l.titulli} rreshta={[rreshtiAutorGjuhe(l.autori, emriIGjuhes(l.gjuha))]} poShkarkohet={poShkarkohet(l)} />)}
              </Grupi>
            )}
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
                        const sh = veprimi?.lloji === 'shkarko' ? shkarkimi(veprimi.liber.celesi) : undefined;
                        const perseri = sh?.lloji === 'gabim' && mundetPerseri(sh.mesazhi);
                        return (
                          <RreshtiILibrit
                            key={v.vazo.id}
                            titulli={titulli}
                            rreshta={[autoriIVazos(v, harta), gjendjaPaSkedar(v, harta) ?? tekstiIGjendjes(g)]}
                            veprimi={veprimi === null ? null : veprimi.lloji === 'lexo'
                              ? { tekst: 'Lexo', etiketa: `Lexo «${titulli}»`, onPress: () => onLexo(veprimi.liberId) }
                              : { tekst: perseri ? 'Provo përsëri' : 'Shkarko', etiketa: perseri ? `Provo ta shkarkosh përsëri «${titulli}»` : `Shkarko «${titulli}»`, onPress: () => shkarko(veprimi.liber, null) }}
                            poShkarkohet={veprimi?.lloji === 'shkarko' && sh?.lloji === 'shkarkim' ? poShkarkohet({ celesi: veprimi.liber.celesi, titulli }) : null}
                            gabimi={sh?.lloji === 'gabim' ? sh.mesazhi : null}
                            pas={<ButonIkone ikona="tripika" etiketa={`Më shumë për «${titulli}»`} onPress={() => { setGabimiFletes(null); setFleta({ lloji: 'vazo', id: v.vazo.id, hapi: 'veprime' }); }} pafund ngjyra={NGJYRA.vijeZbehte} stili={s.tripika} />}
                            poshte={sugjeroMbarimin(g) && v.liberId !== null ? (
                              <View style={s.mbarove}>
                                <Butoni
                                  tekst={MESAZHET_E_PLANIT.mbarove}
                                  ikona="po"
                                  etiketa={`${MESAZHET_E_PLANIT.mbarove} «${titulli}»`}
                                  caktivizuar={zene}
                                  onPress={() => void veprim(() => depo.shenoTeLexuar(v.liberId as Id, new Date().toISOString()), njoftimIShenimit(titulli, true), { neFlete: false })}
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
        const { vazo, liberId } = vazoEFletes;
        const titulli = titulliIVazos(vazoEFletes, harta);
        const kaLiber = kaLiberNeRaft(vazoEFletes, harta);
        return (
          <FletaEVazos
            key={vazo.id}
            vf={vazoEFletes}
            hapi={fleta.hapi}
            vazot={t.vazot}
            libra={t.libra}
            harta={harta}
            zene={zene}
            gabimi={gabimiFletes}
            onHapi={(hapi) => { setGabimiFletes(null); setFleta({ ...fleta, hapi }); }}
            onMbyll={mbyllFleten}
            onZhvendos={() => { setGabimiFletes(null); setFleta({ lloji: 'zhvendos', id: vazo.id }); }}
            onMbaro={(lexuar) => { if (liberId !== null) void veprim(() => depo.shenoTeLexuar(liberId, lexuar ? new Date().toISOString() : null), njoftimIShenimit(titulli, lexuar), { neFlete: true }); }}
            onHiq={() => void veprim(() => depo.fshiVazo(vazo.id).then(() => hiqDraftin('emri', vazo.id)), njoftimIHeqjes(titulli, kaLiber), { neFlete: true, shfaq: true })}
            onLidh={(l) => void veprim(() => depo.lidhVazon(vazo.id, l.liber.id), njoftimILidhjes(titulli, l.liber.titulli), { neFlete: true, shfaq: true })}
            onTelefoni={() => void ngaTelefoni(async (liber) => {
              const vendi = vazoELibrit(await depo.listoVazot(), liber.id)?.vazo;
              if (vendi) return { jo: njoftimIVenditTeZene(liber.titulli, vendi) };
              await depo.lidhVazon(vazo.id, liber.id);
              return njoftimILidhjes(titulli, liber.titulli);
            })}
            onEmri={(ri, autori) => void veprim(() => depo.ndryshoVazon(vazo.id, { titulli: ri, autori }).then(() => hiqDraftin('emri', vazo.id)), njoftimITitullit(ri), { neFlete: true })}
          />
        );
      })()}

      {t && fleta?.lloji === 'zhvendos' && vazoEFletes && harta && (
        <FletaEFushes
          titulli={titulliIVazos(vazoEFletes, harta)}
          aktuale={{ fusha: vazoEFletes.vazo.fusha, nendarja: vazoEFletes.vazo.nendarja }}
          zene={zene}
          gabimi={gabimiFletes}
          onMbyll={mbyllFleten}
          onZgjidh={(fu, ne) => void veprim(
            () => depo.zhvendosVazon(vazoEFletes.vazo.id, fu, ne), njoftimIVendosjes(titulliIVazos(vazoEFletes, harta), fu, ne), { neFlete: true, shfaq: true },
          )}
        />
      )}

      {t && harta && fleta?.lloji === 'shto' && (
        <FletaEShtimit
          key={fleta.sesioni}
          fusha={fusha}
          nendarja={fleta.nendarja}
          hapi={fleta.hapi}
          vazot={t.vazot}
          libra={t.libra}
          harta={harta}
          kuruar={KURUAR}
          zene={zene}
          gabimi={gabimiFletes}
          shkarkimi={shkarkimi}
          onHapi={(hapi) => { setGabimiFletes(null); setFleta({ ...fleta, hapi }); }}
          onMbyll={mbyllFleten}
          onRaft={(l) => void veprim(() => depo.shtoVazo({ fusha, nendarja: fleta.nendarja, liberId: l.liber.id }), njoftimIShtimit(l.liber.titulli, fleta.nendarja, fusha), { neFlete: true })}
          onTelefoni={() => {
            const vendi = { fusha, nendarja: fleta.nendarja };
            void ngaTelefoni(async (liber) => {
              // The file may be a book that already has a place: it moves here, and the reader is told from where (rule 36).
              const para = vazoELibrit(await depo.listoVazot(), liber.id);
              await depo.shtoVazo({ ...vendi, liberId: liber.id });
              return njoftimINgaTelefoni(liber.titulli, vendi, para ? { fusha: para.vazo.fusha, nendarja: para.vazo.nendarja } : null);
            });
          }}
          onVone={(titulli, autori) => void veprim(
            () => depo.shtoVazo({ fusha, nendarja: fleta.nendarja, liberId: null, titulli, autori }).then(() => hiqDraftin('vone', celesiIDraftitVone(fusha, fleta.nendarja))),
            njoftimIShtimit(titulli, fleta.nendarja, fusha), { neFlete: true },
          )}
          onShkarko={(l) => shkarko(l, { nendarja: fleta.nendarja, sesioni: fleta.sesioni })}
          onNdalo={ndalo}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  tripika: { marginHorizontal: -HAPESIRA.m },
  mbarove: { alignSelf: 'flex-start' },
});
