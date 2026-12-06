import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type Depo, type IdeNeThesar, type LiberNeRaft } from '../kontrata/depo';
import type { Id, Seanca } from '../kontrata/modeli';
import { FUSHAT, type KodiFushes, type VazoNeFushe } from '../kontrata/plani';
import { RAFTI_I_KURUAR, type RaftiFalas } from '../kontrata/rafti';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA } from '../kontrata/tema';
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
    <View style={s.ekrani}>
      <Koka titulli="Plani i zhvillimit" mbrapaTe="Biblioteka" onMbrapa={onMbrapa} />
      {gjendja.lloji === 'ngarkim' && (
        <View style={s.qender} accessibilityLiveRegion="polite">
          <ActivityIndicator color={NGJYRA.vije} size="large" />
          <Text style={s.teksti}>{MESAZHET_E_PLANIT.ngarkim}</Text>
        </View>
      )}
      {gjendja.lloji === 'gabim' && (
        <View style={s.qender}>
          <Text style={s.teksti} accessibilityRole="alert" accessibilityLiveRegion="polite">{MESAZHET_E_PLANIT.gabimNgarkimi}</Text>
          <Pressable onPress={() => void ngarko(true)} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && s.shtypur]}>
            <Text style={s.butonTekst}>Provo përsëri</Text>
          </Pressable>
        </View>
      )}
      {t && numrat && (
        <ScrollView contentContainerStyle={s.lista}>
          {kartat.length > 0 && (
            <>
              <Text accessibilityRole="header" style={s.seksioni}>{MESAZHET_E_PLANIT.perTy}</Text>
              {kartat.map((k) => {
                const v = k.veprimi;
                const g = v?.lloji === 'shkarko' ? shkarkimet[v.liber.celesi] : v?.lloji === 'vendos' ? shkarkimet[`v:${v.liberId}`] : undefined;
                const shkarkim = g?.lloji === 'shkarkim';
                return (
                  <View key={k.celesi} style={s.karta}>
                    <Text style={s.kartaTekst}>{k.tekst}</Text>
                    {k.rreshti2 !== null && <Text style={s.kartaRreshti2}>{k.rreshti2}</Text>}
                    {g?.lloji === 'gabim' && <Text style={s.gabim} accessibilityRole="alert" accessibilityLiveRegion="polite">{g.mesazhi}</Text>}
                    <View style={s.veprimet}>
                      {v !== null && (
                        <Pressable
                          onPress={() => (v.lloji === 'lexo' ? onLexo(v.liberId) : v.lloji === 'vendos' ? void vendosELexo(v) : void shkarko(v))}
                          disabled={shkarkim}
                          accessibilityRole="button"
                          accessibilityLabel={etiketaEKartes(v, g?.lloji === 'gabim')}
                          accessibilityState={{ disabled: shkarkim, busy: shkarkim }}
                          style={({ pressed }) => [s.buton, v.lloji !== 'shkarko' && s.butonLexo, pressed && s.shtypur]}
                        >
                          {shkarkim ? (
                            <View style={s.brenda} accessibilityLiveRegion="polite">
                              <ActivityIndicator color={NGJYRA.vije} />
                              <Text style={s.butonTekst}>{MESAZHET_E_PLANIT.poShkarkohet}</Text>
                            </View>
                          ) : (
                            <Text style={s.butonTekst}>{g?.lloji === 'gabim' ? 'Provo përsëri' : v.etiketa}</Text>
                          )}
                        </Pressable>
                      )}
                      <Pressable
                        onPress={() => onFusha(k.fusha)}
                        accessibilityRole="button"
                        accessibilityLabel={`Hape fushën ${FUSHAT.find((f) => f.kodi === k.fusha)?.emri ?? ''}`}
                        style={({ pressed }) => [s.buton, pressed && s.shtypur]}
                      >
                        <Text style={s.butonTekst}>Hape fushën</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </>
          )}
          <Text accessibilityRole="header" style={s.seksioni}>{MESAZHET_E_PLANIT.fushat}</Text>
          {FUSHAT.map((f) => {
            const n = numrat[f.kodi];
            const hapur = fushaEHapur(f.kodi, numrat);
            return (
              <Pressable
                key={f.kodi}
                onPress={() => onFusha(f.kodi)}
                accessibilityRole="button"
                accessibilityLabel={etiketaEFushes(f.kodi, numrat)}
                style={({ pressed }) => [s.fusha, !hapur && s.fushaNeMjegull, pressed && s.shtypur]}
              >
                <View style={s.fushaTrupi}>
                  <Text style={s.fushaEmri}>{f.emri}</Text>
                  <Text style={s.fushaNumrat}>{hapur ? tekstiINumrave(n) : MESAZHET_E_PLANIT.mjegull}</Text>
                  <View style={s.shiriti} accessible={false}>
                    <View style={[s.shiritiMbushur, !hapur && s.shiritiNeMjegull, { width: `${Math.round(pjesaELexuarEFushes(n) * 100)}%` }]} />
                  </View>
                </View>
                <Text style={s.shigjeta}>›</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  qender: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.m, textAlign: 'center' },
  lista: { paddingHorizontal: HAPESIRA.l, paddingBottom: HAPESIRA.xxl * 2 },
  seksioni: { color: NGJYRA.vijeZbehte, ...SHKRONJA.etikete, paddingTop: HAPESIRA.xl, paddingBottom: HAPESIRA.s },
  karta: { backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.m, padding: HAPESIRA.l, marginBottom: HAPESIRA.m, gap: HAPESIRA.xs },
  kartaTekst: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, lineHeight: 26 },
  kartaRreshti2: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s, marginTop: HAPESIRA.xs },
  gabim: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s, marginTop: HAPESIRA.s },
  veprimet: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s, marginTop: HAPESIRA.m },
  brenda: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nate, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonLexo: { borderColor: NGJYRA.duart },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  shtypur: { opacity: 0.7 },
  fusha: { minHeight: PREKJA_MIN + HAPESIRA.l, flexDirection: 'row', alignItems: 'center', backgroundColor: NGJYRA.nateLart, borderRadius: RREZE.m, paddingVertical: HAPESIRA.m, paddingHorizontal: HAPESIRA.l, marginBottom: HAPESIRA.s, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  // A field in mist is dimmed only where there is no text: a dashed border and a faint bar. The row's opacity is not used, because it
  // would drag the text under 4.5:1 (secondary text on the card is 5.9:1 at full opacity, about 2.7:1 at 0.55).
  fushaNeMjegull: { borderStyle: 'dashed' },
  fushaTrupi: { flex: 1, gap: HAPESIRA.xs },
  fushaEmri: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  fushaNumrat: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s },
  shiriti: { height: 4, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.vijeHolle, overflow: 'hidden', marginTop: HAPESIRA.xs },
  shiritiMbushur: { height: 4, backgroundColor: NGJYRA.duart },
  shiritiNeMjegull: { opacity: 0.45 },
  shigjeta: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.xl, paddingLeft: HAPESIRA.m },
});
