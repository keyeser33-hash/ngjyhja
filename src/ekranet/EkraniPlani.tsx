import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type Depo, type IdeNeThesar, type LiberNeRaft } from '../kontrata/depo';
import type { Id, Seanca } from '../kontrata/modeli';
import { FUSHAT, type KodiFushes, type VazoNeFushe } from '../kontrata/plani';
import { RAFTI_I_KURUAR, type RaftiFalas } from '../kontrata/rafti';
import { Butoni, Gabimi, Grupi, Njoftimi, Pritja, Rresht, Seksion, VijaEEcurise, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';
import { Koka } from './Koka';
import { meShkarkim, type ShkarkimiIKartes } from './logjikaERaftit';
import {
  MESAZHET_E_PLANIT, etiketaEFushes, etiketaEVendit, fushaEHapur, hartaELibrave, mesazhiIGabimit, ngaPerSeancat, njoftimIShkarkimit, numratPerFushe,
  pjesaELexuarEFushes, rekomandimet, tekstiINumrave, type VeprimiIKartes,
} from './logjikaEPlanit';

/** One label per card action, saying the verb once: "Vazhdo «X»", "Lexo «X»", "Shkarko «X»". */
function etiketaEKartes(v: VeprimiIKartes, gabim: boolean): string {
  if (v.lloji === 'lexo') return `${v.etiketa} «${v.titulli}»`;
  if (v.lloji === 'vendos') return `${gabim ? 'Provo përsëri: vendose' : 'Vendose'} te ${etiketaEVendit(v.shtoNe.fusha, v.shtoNe.nendarja).split(' · ').join(', ')} dhe lexo «${v.titulli}»`;
  return gabim ? `Provo ta shkarkosh përsëri «${v.liber.titulli}»` : `Shkarko «${v.liber.titulli}»`;
}

/** iPhone has no live regions: every late result is announced (lesson 45). */
function njofto(tekst: string | null): void {
  if (tekst) AccessibilityInfo.announceForAccessibility(tekst);
}

interface TeDhenat { vazot: VazoNeFushe[]; libra: LiberNeRaft[]; idete: IdeNeThesar[]; seancat: Seanca[]; tani: Date; }
type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; t: TeDhenat };
type Shkarkimi = Extract<VeprimiIKartes, { lloji: 'shkarko' }>;
type Vendosja = Extract<VeprimiIKartes, { lloji: 'vendos' }>;

export function EkraniPlani(p: { depo: Depo; rafti: RaftiFalas; onFusha: (f: KodiFushes) => void; onLexo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element {
  const { depo, rafti, onFusha, onLexo, onMbrapa } = p;
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [shkarkimet, setShkarkimet] = useState<Record<string, ShkarkimiIKartes | undefined>>({});
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  const abortet = useRef(new Map<string, AbortController>());

  useEffect(() => {
    gjalle.current = true;
    const m = abortet.current;
    return () => { gjalle.current = false; for (const c of m.values()) c.abort(); m.clear(); };
  }, []);

  const ngarko = useCallback(async (dukshem: boolean) => {
    const nr = ++ngarkimi.current;
    if (dukshem) setGjendja({ lloji: 'ngarkim' });
    const tani = new Date();
    // Pots and books are needed; ideas and sessions only feed the suggestions, so their failure leaves fewer cards, not an error.
    const [vazot, libra, idete, seancat] = await Promise.allSettled([
      depo.listoVazot(), depo.listoLibrat(), depo.listoIdete(), depo.listoSeancat(ngaPerSeancat(tani)),
    ]);
    if (!gjalle.current || nr !== ngarkimi.current) return;
    if (vazot.status === 'rejected' || libra.status === 'rejected') {
      console.warn('plani nuk u hap', vazot.status === 'rejected' ? vazot.reason : libra.status === 'rejected' ? libra.reason : null);
      setGjendja({ lloji: 'gabim' });
      njofto(MESAZHET_E_PLANIT.gabimNgarkimi);
      return;
    }
    if (idete.status === 'rejected') console.warn('idetë nuk u lexuan', idete.reason);
    if (seancat.status === 'rejected') console.warn('seancat nuk u lexuan', seancat.reason);
    setGjendja({
      lloji: 'gati',
      t: {
        vazot: vazot.value, libra: libra.value, tani,
        idete: idete.status === 'fulfilled' ? idete.value : [], seancat: seancat.status === 'fulfilled' ? seancat.value : [],
      },
    });
  }, [depo]);

  useEffect(() => { void ngarko(true); }, [ngarko]);

  /** A card for a shelf book that stands in no pot: put it in its place first, then open it. A failed write opens nothing. */
  const vendosELexo = useCallback(async (v: Vendosja) => {
    const celesi = `v:${v.liberId}`;
    if (abortet.current.has(celesi)) return;
    const ac = new AbortController();
    abortet.current.set(celesi, ac);
    setShkarkimet((r) => meShkarkim(r, celesi, { lloji: 'shkarkim' }));
    try {
      await depo.shtoVazo({ fusha: v.shtoNe.fusha, nendarja: v.shtoNe.nendarja, liberId: v.liberId });
      if (!gjalle.current) return;
      setShkarkimet((r) => meShkarkim(r, celesi, null));
      onLexo(v.liberId);
    } catch (e) {
      console.warn('vazoja nuk u shtua', e);
      if (!gjalle.current) return;
      const mesazhi = mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes);
      setShkarkimet((r) => meShkarkim(r, celesi, { lloji: 'gabim', mesazhi }));
      njofto(mesazhi);
    } finally {
      if (abortet.current.get(celesi) === ac) abortet.current.delete(celesi);
    }
  }, [depo, onLexo]);

  const shkarko = useCallback(async (v: Shkarkimi) => {
    const celesi = v.liber.celesi;
    if (abortet.current.has(celesi)) return;
    const ac = new AbortController();
    abortet.current.set(celesi, ac);
    setShkarkimet((r) => meShkarkim(r, celesi, { lloji: 'shkarkim' }));
    try {
      const liber = await rafti.shkarko(v.liber, ac.signal);
      if (!gjalle.current) return;
      if (v.shtoNe) {
        try {
          await depo.shtoVazo({ fusha: v.shtoNe.fusha, nendarja: v.shtoNe.nendarja, liberId: liber.id });
        } catch (e) {
          if (!gjalle.current) return;
          console.warn('vazoja nuk u shtua', e);
          const mesazhi = `«${v.liber.titulli}» u shtua në raft, por nuk u vendos në fushë. ${mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes)}`;
          setShkarkimet((r) => meShkarkim(r, celesi, { lloji: 'gabim', mesazhi }));
          njofto(mesazhi);
          void ngarko(false);
          return;
        }
      }
      if (!gjalle.current) return;
      setShkarkimet((r) => meShkarkim(r, celesi, null));
      njofto(njoftimIShkarkimit(v.liber.titulli, null, v.shtoNe?.fusha ?? null));
      await ngarko(false);
    } catch (e) {
      if (!gjalle.current || ac.signal.aborted) return;
      console.warn('shkarkimi dështoi', e);
      const mesazhi = mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimShkarkimi);
      setShkarkimet((r) => meShkarkim(r, celesi, { lloji: 'gabim', mesazhi }));
      njofto(njoftimIShkarkimit(v.liber.titulli, mesazhi));
    } finally {
      if (abortet.current.get(celesi) === ac) abortet.current.delete(celesi);
    }
  }, [depo, rafti, ngarko]);

  const t = gjendja.lloji === 'gati' ? gjendja.t : null;
  const harta = useMemo(() => (t ? hartaELibrave(t.libra) : null), [t]);
  const numrat = useMemo(() => (t && harta ? numratPerFushe(t.vazot, harta) : null), [t, harta]);
  const kartat = useMemo(
    () => (t ? rekomandimet({ vazot: t.vazot, libra: t.libra, idete: t.idete, seancat: t.seancat, kuruar: RAFTI_I_KURUAR.map((x) => ({ titulli: x.titulli, librat: [...x.librat] })), tani: t.tani }) : []),
    [t],
  );

  return (
    <View style={faqja.ekrani}>
      <Koka titulli="Plani i zhvillimit" mbrapaTe="Biblioteka" onMbrapa={onMbrapa} />
      {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa={MESAZHET_E_PLANIT.ngarkim} sa={6} /></View>}
      {gjendja.lloji === 'gabim' && <Gabimi tekst={MESAZHET_E_PLANIT.gabimNgarkimi} onProvo={() => void ngarko(true)} neQender />}
      {t && numrat && (
        <ScrollView contentContainerStyle={faqja.permbajtja}>
          {kartat.length > 0 && (
            <Seksion titulli={MESAZHET_E_PLANIT.perTy}>
              <Grupi>
                {kartat.map((k, j) => {
                  const v = k.veprimi;
                  const g = v?.lloji === 'shkarko' ? shkarkimet[v.liber.celesi] : v?.lloji === 'vendos' ? shkarkimet[`v:${v.liberId}`] : undefined;
                  const shkarkim = g?.lloji === 'shkarkim';
                  return (
                    <View key={k.celesi} style={s.keshilla}>
                      <Text style={s.keshillaTekst}>{k.tekst}</Text>
                      {k.rreshti2 !== null && <Text style={faqja.vogel}>{k.rreshti2}</Text>}
                      {g?.lloji === 'gabim' && <Njoftimi tekst={g.mesazhi} />}
                      <View style={s.veprimet}>
                        {v !== null && (
                          <Butoni
                            // One cream button on the page: the first suggestion's.
                            lloji={j === 0 ? 'kryesor' : 'dytesor'}
                            tekst={shkarkim ? MESAZHET_E_PLANIT.poShkarkohet : g?.lloji === 'gabim' ? 'Provo përsëri' : v.etiketa}
                            etiketa={etiketaEKartes(v, g?.lloji === 'gabim')}
                            zene={shkarkim}
                            onPress={() => (v.lloji === 'lexo' ? onLexo(v.liberId) : v.lloji === 'vendos' ? void vendosELexo(v) : void shkarko(v))}
                          />
                        )}
                        {shkarkim && <ActivityIndicator color={NGJYRA.vije} />}
                        <Butoni lloji="qete" tekst="Hape fushën" etiketa={`Hape fushën ${FUSHAT.find((f) => f.kodi === k.fusha)?.emri ?? ''}`} onPress={() => onFusha(k.fusha)} />
                      </View>
                    </View>
                  );
                })}
              </Grupi>
            </Seksion>
          )}
          <Seksion titulli={MESAZHET_E_PLANIT.fushat}>
            <Grupi>
              {FUSHAT.map((f) => {
                const n = numrat[f.kodi];
                const hapur = fushaEHapur(f.kodi, numrat);
                const pjesa = pjesaELexuarEFushes(n);
                return (
                  <Rresht
                    key={f.kodi}
                    titulli={f.emri}
                    nentitulli={hapur ? tekstiINumrave(n) : MESAZHET_E_PLANIT.mjegull}
                    qete={!hapur}
                    pas={hapur && pjesa > 0 ? <View style={s.shiriti}><VijaEEcurise pjesa={pjesa} ngjyra={NGJYRA.duart} /></View> : undefined}
                    shigjete
                    onPress={() => onFusha(f.kodi)}
                    etiketa={etiketaEFushes(f.kodi, numrat)}
                  />
                );
              })}
            </Grupi>
          </Seksion>
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  keshilla: { gap: HAPESIRA.xs, paddingVertical: HAPESIRA.l },
  keshillaTekst: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.p, lineHeight: 26 },
  veprimet: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: HAPESIRA.s, marginTop: HAPESIRA.s },
  shiriti: { width: 44 },
});
