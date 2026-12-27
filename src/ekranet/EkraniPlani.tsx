import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type JSX } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { type Depo, type IdeNeThesar, type LiberNeRaft } from '../kontrata/depo';
import type { Id, Seanca } from '../kontrata/modeli';
import { FUSHAT, type KodiFushes, type VazoNeFushe } from '../kontrata/plani';
import { RAFTI_I_KURUAR, type RaftiFalas } from '../kontrata/rafti';
import type { Shkarkimet } from '../kontrata/shkarkimet';
import { Butoni, Gabimi, Grupi, Njoftimi, Pritja, Rresht, Seksion, VijaEEcurise, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { Koka } from './Koka';
import { Lajmi, useLajmiRreshqet, useNgaKreu } from './Lajmi';
import { NDALO } from './logjikaEShkarkimit';
import { MESAZHET_E_RAFTIT, meShkarkim, mundetPerseri, type ShkarkimiIKartes } from './logjikaERaftit';
import {
  MESAZHET_E_PLANIT, etiketaEFushes, etiketaEVendit, fushaEHapur, hartaELibrave, lajmiIFundit, mesazhiIGabimit, ngaPerSeancat, njoftimIShenimit, numratPerFushe,
  pjesaELexuarEFushes, rekomandimet, tekstiINumrave, type LajmiNeEkran, type VeprimiIKartes,
} from './logjikaEPlanit';
import { perdorShkarkimet } from './perdorShkarkimet';
import { useRojaENderrimit } from './rojaENderrimit';

/** One label per card action, saying the verb once: "Vazhdo «X»", "Lexo «X»", "Shkarko «X»", "E mbarova «X»". After a failure it says that this is
 *  another try, as the button shows. */
function etiketaEKartes(v: VeprimiIKartes, gabim: boolean): string {
  if (v.lloji === 'lexo' || v.lloji === 'mbaro') return `${gabim ? 'Provo përsëri: ' : ''}${v.etiketa} «${v.titulli}»`;
  if (v.lloji === 'vendos') return `${gabim ? 'Provo përsëri: vendose' : 'Vendose'} te ${etiketaEVendit(v.shtoNe.fusha, v.shtoNe.nendarja).split(' · ').join(', ')} dhe lexo «${v.titulli}»`;
  return gabim ? `Provo ta shkarkosh përsëri «${v.liber.titulli}»` : `Shkarko «${v.liber.titulli}»`;
}

interface TeDhenat { vazot: VazoNeFushe[]; libra: LiberNeRaft[]; idete: IdeNeThesar[]; seancat: Seanca[]; tani: Date; }
type Gjendja = { lloji: 'ngarkim' } | { lloji: 'gabim' } | { lloji: 'gati'; t: TeDhenat };
type Shkarkimi = Extract<VeprimiIKartes, { lloji: 'shkarko' }>;
type Vendosja = Extract<VeprimiIKartes, { lloji: 'vendos' }>;
type Mbarimi = Extract<VeprimiIKartes, { lloji: 'mbaro' }>;
/** The card's own write (a place, the read mark), apart from the downloads. */
const celesiIShkrimit = (v: Vendosja | Mbarimi): string => `${v.lloji}:${v.liberId}`;

export function EkraniPlani(p: { depo: Depo; rafti: RaftiFalas; /** Downloads outlive the screen (rule 204). */ shkarkimet?: Shkarkimet; onFusha: (f: KodiFushes) => void; onLexo: (liberId: Id) => void; onMbrapa: () => void }): JSX.Element {
  const { depo, rafti, onFusha, onLexo, onMbrapa } = p;
  const [gjendja, setGjendja] = useState<Gjendja>({ lloji: 'ngarkim' });
  const [shkrimet, setShkrimet] = useState<Record<string, ShkarkimiIKartes | undefined>>({});
  /** What just ended, with "Lexo" for a new book: its card is often gone by then. */
  const [lajmi, setLajmi] = useState<LajmiNeEkran | null>(null);
  const gjalle = useRef(true);
  const ngarkimi = useRef(0);
  const shkruhen = useRef(new Set<string>()); // set at once, so a second tap before the next render does nothing (lesson 18)

  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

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

  /** One write of a card: busy lock, the failure in the card, then what follows. */
  const shkruaj = useCallback(async (v: Vendosja | Mbarimi, bej: () => Promise<unknown>, pas: () => void) => {
    const celesi = celesiIShkrimit(v);
    if (shkruhen.current.has(celesi)) return;
    shkruhen.current.add(celesi);
    setLajmi(null);
    setShkrimet((r) => meShkarkim(r, celesi, { lloji: 'shkarkim' }));
    try {
      await bej();
      if (!gjalle.current) return;
      setShkrimet((r) => meShkarkim(r, celesi, null));
      pas();
    } catch (e) {
      console.warn('karta nuk u ruajt', e);
      if (!gjalle.current) return;
      setShkrimet((r) => meShkarkim(r, celesi, { lloji: 'gabim', mesazhi: mesazhiIGabimit(e, MESAZHET_E_PLANIT.gabimRuajtjes) }));
    } finally {
      shkruhen.current.delete(celesi);
    }
  }, []);

  /** A card for a shelf book that stands in no pot: put it in its place first, then open it. A failed write opens nothing. */
  const vendosELexo = (v: Vendosja) => void shkruaj(v, () => depo.shtoVazo({ fusha: v.shtoNe.fusha, nendarja: v.shtoNe.nendarja, liberId: v.liberId }), () => onLexo(v.liberId));
  const mbaro = (v: Mbarimi) => void shkruaj(v, () => depo.shenoTeLexuar(v.liberId, new Date().toISOString()), () => {
    const teksti = njoftimIShenimit(v.titulli, true);
    setLajmi({ teksti });
    thuaj(teksti);
    void ngarko(false);
  });

  const kartatRef = useRef<readonly VeprimiIKartes[]>([]);
  const shkarkimet = perdorShkarkimet({ shkarkimet: p.shkarkimet, rafti, depo }, (f) => {
    if (f.lloji === 'ndalur') { thuaj(MESAZHET_E_RAFTIT.uNdal); return; }
    if (f.lloji === 'gabim' && kartatRef.current.some((v) => v.lloji === 'shkarko' && v.liber.celesi === f.celesi)) return; // its card says it
    const l = lajmiIFundit(f);
    setLajmi(l);
    if (l !== null && !l.gabim) thuaj(l.teksti); // a failure says itself
    if (f.lloji === 'gati') void ngarko(false);
  });
  const shkarko = (v: Shkarkimi) => { setLajmi(null); shkarkimet.nis(v.liber, v.shtoNe ?? undefined); };

  const t = gjendja.lloji === 'gati' ? gjendja.t : null;
  const harta = useMemo(() => (t ? hartaELibrave(t.libra) : null), [t]);
  const numrat = useMemo(() => (t && harta ? numratPerFushe(t.vazot, harta) : null), [t, harta]);
  const kartat = useMemo(
    () => (t ? rekomandimet({ vazot: t.vazot, libra: t.libra, idete: t.idete, seancat: t.seancat, kuruar: RAFTI_I_KURUAR.map((x) => ({ titulli: x.titulli, librat: [...x.librat] })), tani: t.tani }) : []),
    [t],
  );
  kartatRef.current = kartat.flatMap((k) => (k.veprimi ? [k.veprimi] : []));
  /** What each card is doing, and the word on its button. */
  const teKartave = kartat.map((k) => {
    const v = k.veprimi;
    const g = v === null || v.lloji === 'lexo' ? undefined : v.lloji === 'shkarko' ? shkarkimet.gjendja(v.liber.celesi) : shkrimet[celesiIShkrimit(v)];
    const gabim = g?.lloji === 'gabim' ? g.mesazhi : null;
    const perseri = gabim !== null && mundetPerseri(gabim);
    const zene = g?.lloji === 'shkarkim';
    return { k, v, gabim, perseri, zene, fjala: v === null ? '' : zene ? (v.lloji === 'shkarko' ? NDALO : MESAZHET_E_PLANIT.poRuhet) : perseri ? 'Provo përsëri' : v.etiketa };
  });
  // One watch for the whole page: a card that goes brings the next one, or a field, under the same finger.
  const meRoje = useRojaENderrimit(teKartave.length === 0 ? null : teKartave.map((x) => `${x.k.celesi} ${x.fjala}`).join('|'));

  const rreshqet = useLajmiRreshqet();
  const faqjaRef = useRef<ComponentRef<typeof ScrollView>>(null);
  useNgaKreu(rreshqet ? lajmi : null, () => faqjaRef.current?.scrollTo({ y: 0, animated: false }));

  return (
    <View style={faqja.ekrani}>
      <Koka titulli="Plani i zhvillimit" mbrapaTe="Biblioteka" onMbrapa={onMbrapa} />
      {!(rreshqet && t) && <Lajmi lajmi={lajmi} onLexo={onLexo} />}
      {gjendja.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa={MESAZHET_E_PLANIT.ngarkim} sa={6} /></View>}
      {gjendja.lloji === 'gabim' && <Gabimi tekst={MESAZHET_E_PLANIT.gabimNgarkimi} onProvo={() => void ngarko(true)} neQender />}
      {t && numrat && (
        <ScrollView ref={faqjaRef} contentContainerStyle={faqja.permbajtja}>
          {rreshqet && <Lajmi lajmi={lajmi} onLexo={onLexo} brenda />}
          {teKartave.length > 0 && (
            <Seksion titulli={MESAZHET_E_PLANIT.perTy}>
              <Grupi>
                {teKartave.map(({ k, v, gabim, perseri, zene, fjala }, j) => {
                  const poShkarkohet = v?.lloji === 'shkarko' && zene;
                  return (
                    <View key={k.celesi} style={s.keshilla}>
                      <Text style={s.keshillaTekst}>{k.tekst}</Text>
                      {k.rreshti2 !== null && <Text style={faqja.vogel}>{k.rreshti2}</Text>}
                      {gabim !== null && <Njoftimi tekst={gabim} />}
                      {poShkarkohet && (
                        <View style={s.duke} accessible accessibilityLabel={`Po shkarkohet «${v.liber.titulli}»`} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
                          <ActivityIndicator size="small" color={NGJYRA.vije} />
                          <Text style={faqja.vogel}>{MESAZHET_E_PLANIT.poShkarkohet}</Text>
                        </View>
                      )}
                      <View style={s.veprimet}>
                        {poShkarkohet ? <Butoni tekst={fjala} etiketa={`Ndalo shkarkimin e «${v.liber.titulli}»`} onPress={meRoje(() => shkarkimet.ndalo(v.liber.celesi))} /> : v !== null && (
                          <Butoni
                            // One cream button on the page: the first suggestion's.
                            lloji={j === 0 ? 'kryesor' : 'dytesor'}
                            tekst={fjala}
                            etiketa={etiketaEKartes(v, perseri)}
                            zene={zene}
                            onPress={meRoje(() => { if (v.lloji === 'lexo') onLexo(v.liberId); else if (v.lloji === 'vendos') vendosELexo(v); else if (v.lloji === 'mbaro') mbaro(v); else shkarko(v); })}
                          />
                        )}
                        <Butoni lloji="qete" tekst="Hape fushën" etiketa={`Hape fushën ${FUSHAT.find((f) => f.kodi === k.fusha)?.emri ?? ''}`} onPress={meRoje(() => onFusha(k.fusha))} />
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
                    onPress={meRoje(() => onFusha(f.kodi))}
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
  duke: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, marginTop: HAPESIRA.s },
  shiriti: { width: 44 },
});
