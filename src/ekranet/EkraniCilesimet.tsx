import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { BackHandler, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { HostInstance, LayoutChangeEvent, LayoutRectangle, ScrollViewInstance } from 'react-native';
import type { RegjistriIGabimeve } from '../kontrata/gabimet';
import { VERSIONI_I_APLIKACIONIT, type KujtesaDitore } from '../kontrata/aplikacioni';
import { merrMatjet, rreshtatEMatjeve } from '../kontrata/matjet';
import { GabimDepoje, type Depo } from '../kontrata/depo';
import { useLevizjaEReduktuar } from '../kontrata/levizja';
import type { Kur } from '../kontrata/modeli';
import { Butoni, Celesi, Cifti, Fleta, Gabimi, Grupi, Ikona, Njoftimi, Pritja, Rresht, Seksion, Shpjegim, faqja, useFletaEVendit } from '../kontrata/pamja';
import { POLITIKA } from '../kontrata/privatesia';
import { HAPESIRA, NGJYRA, PREKJA_MIN, SHTYPUR } from '../kontrata/tema';
import { KOHA_E_MBERRITJES_MS, perqendro, thuaj } from '../kontrata/zeri';
import { ChipetEQellimit } from './ChipetEQellimit';
import { FletaEOres } from './FletaEOres';
import { FletaEPolitikes } from './FletaEPolitikes';
import { Koka } from './Koka';
import { TITULLI_I_PAMJES } from './logjikaEPamjes';
import { ListaEGabimeve } from './ListaEGabimeve';
import { ndajKopjen, zgjidhKopjen } from './kopja';
import {
  KUJTESA_GABIM, LEJA_E_REFUZUAR_NE_CILESIME, TITULLI_I_FIGURES, rreshtatEFigures,
  PA_LEJE_BUTONI, PA_LEJE_TITULLI, PYETJA_E_KOPJES, dataEKopjes, fjaliaEKujteses, gabimiIDatesSeKopjes, kopjaDuhetPyetur, kopjaEshteBosh, kopjaPasRikthimit, rreshqitjaPer, rreshtatERikthimit, shfaqjaEKujteses, tekstiIKopjesSeFundit,
} from './logjikaECilesimeve';
import { perdorCilesimet, type PlanifikimiIKujteses } from './perdorCilesimet';
import { RojaEPrekjes } from './RojaEPrekjes';
import { RreshtiIKujteses } from './RreshtiIKujteses';

const SHPJEGIMI_I_KOPJES = 'Kopja mban listën e librave, idetë, veprimet, planin dhe historinë. Vetë skedarët nuk hyjnë: i shton përsëri, ose i shkarkon përsëri kur janë falas. As qëllimi i ditës, kujtesa dhe pamja nuk hyjnë: i vendos përsëri.';
const KONFIRMIMI_I_RIKTHIMIT = 'Rikthimi shton vetëm çfarë mungon. Asgjë që ke tani nuk ndryshohet dhe nuk fshihet.';
/** The numbers for a phone test (phase 10): folded away, because they mean nothing to someone who only reads. */
const PER_PROVEN = 'Për provën';
/** The phone's own copy is named too: the policy one touch above says so (rules 70 and 122). */
export const PRIVATESIA = 'Të dhënat e tua ruhen në këtë telefon dhe, nëse e ke ndezur, te kopja që bën vetë telefoni (Google ose iCloud). Aplikacioni lidhet me internetin vetëm kur kërkon ose shkarkon një libër falas.';
const GABIMI_I_KOPJES = 'Kopja nuk u ruajt. Provo përsëri.';
const GABIMI_I_RIKTHIMIT = 'Rikthimi nuk u krye. Asgjë nuk ndryshoi. Provo përsëri.';

type Kopja =
  | { lloji: 'bosh' }
  | { lloji: 'ruan' }
  /** The share sheet closed on a phone: it does not say whether the file was sent, so the person is asked. */
  | { lloji: 'pyet'; kur: Kur }
  | { lloji: 'rikthen' }
  | { lloji: 'rikthyer'; rreshtat: string[] };

/** The copy whose question was not answered yet: kept outside the screen, so closing the settings does not lose it. In memory only: after a
 *  restart a question about an old file would puzzle more than help. */
let paPergjigje: Kur | null = null;
const kopjaNeFillim = (): Kopja => (paPergjigje === null ? { lloji: 'bosh' } : { lloji: 'pyet', kur: paPergjigje });

function mesazhiNga(e: unknown, rezerva: string): string {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn(rezerva, e);
  return rezerva;
}

export function EkraniCilesimet(p: { depo: Depo; kujtesa: KujtesaDitore; onKujtesa: PlanifikimiIKujteses;
  /** The errors the app caught in itself (rule 139). */ gabimet: RegjistriIGabimeve; /** Opened for the copy: it starts there. From the line in Thesari (true, 'thesari') back returns there; from "Kam një kopje" of the first steps
   *  ('hapat') back is the figure. */ teKopja?: boolean | 'thesari' | 'hapat';
  /** The frame line over the figure, for a phone test. */ diag: boolean; onDiag: (v: boolean) => void; onHapatEPare: () => void; /** What is chosen by hand for the figure, in words, and the way to the sheet where it is chosen (rule 144). */ rreshtiIPamjes: string; onPamja: () => void; onMbrapa: () => void }): JSX.Element {
  const { depo, kujtesa, onKujtesa, diag, onDiag, onHapatEPare, onMbrapa } = p;
  const [prova, setProva] = useState(diag);
  const c = perdorCilesimet(depo, kujtesa, onKujtesa);
  const [kopja, setKopja] = useState<Kopja>(kopjaNeFillim);
  /** What did not work with the copy. It stands under the header, in the one place of what failed (rule 90): the newest thing done clears it. */
  const [gabimiIKopjes, setGabiminEKopjes] = useState<string | null>(null);
  const cZene = c.zene;
  useEffect(() => { if (cZene) setGabiminEKopjes(null); }, [cZene]);
  const [kopjaEFundit, setKopjaEFundit] = useState<Kur | null | undefined>(undefined);
  const [konfirmim, setKonfirmim] = useState(false);
  const [politika, setPolitika] = useState(false);
  const [oret, setOret] = useState(false);
  const [matjet, setMatjet] = useState(() => rreshtatEMatjeve(merrMatjet())); // the numbers of this run (phase 10)
  useEffect(() => { // the scene keeps loading behind this screen: read the numbers again each second while it is open
    const k = setInterval(() => { const r = rreshtatEMatjeve(merrMatjet()); setMatjet((v) => (v.join('|') === r.join('|') ? v : r)); }, 1000);
    return () => clearInterval(k);
  }, []);
  const gjalle = useRef(true);
  const kopjaRef = useRef(false);
  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  // The date of the last backup comes from the stored preferences; a backup made here updates it at once.
  const kopjaNgaPrefs = c.gjendja.lloji === 'gati' ? c.gjendja.prefs.kopjaEFundit : undefined;
  useEffect(() => { if (kopjaNgaPrefs !== undefined) setKopjaEFundit((e) => e ?? kopjaNgaPrefs); }, [kopjaNgaPrefs]);

  // Android back: during a restore it does nothing (leaving would hide the result of a write that is still running); else it closes the open sheet.
  const rikthen = kopja.lloji === 'rikthen';
  const fleta = konfirmim || politika || oret;
  useEffect(() => {
    if ((!fleta && !rikthen) || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { setPolitika(false); setOret(false); if (!rikthen) setKonfirmim(false); return true; });
    return () => ab.remove();
  }, [fleta, rikthen]);

  // The same for a touch on the figure and a pull on the sheet: during a restore they do nothing.
  const regjistro = useFletaEVendit()?.regjistro;
  useEffect(() => (rikthen ? regjistro?.(() => undefined) : undefined), [rikthen, regjistro]);

  const { hiqGabimin, riplanifiko } = c;
  /** Writes down the date of a copy that was saved. When that fails the question stays, so "Provo përsëri" has something to press. */
  const shenoDaten = useCallback(async (kur: Kur, thuhet: string) => {
    try {
      const eShenuar = dataEKopjes((await depo.merrPreferencat()).kopjaEFundit, kur, new Date());
      await depo.ndryshoPreferencat({ kopjaEFundit: eShenuar });
      paPergjigje = null;
      if (!gjalle.current) return;
      setKopjaEFundit(eShenuar);
      setKopja({ lloji: 'bosh' });
      thuaj(thuhet);
    } catch (e) {
      console.warn('data e kopjes', e);
      if (!gjalle.current) return;
      setKopja({ lloji: 'pyet', kur });
      setGabiminEKopjes(gabimiIDatesSeKopjes(e));
    }
  }, [depo]);

  const ruaj = useCallback(async () => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    hiqGabimin();
    setGabiminEKopjes(null);
    paPergjigje = null; // a new copy takes the place of the one that was asked about
    setKopja({ lloji: 'ruan' });
    try {
      const tani = new Date().toISOString();
      await ndajKopjen(await depo.eksporto(tani));
      if (kopjaDuhetPyetur(Platform.OS)) {
        // The sheet resolves the same way when the file was sent and when it was dismissed: only the person knows.
        paPergjigje = tani;
        if (!gjalle.current) return;
        setKopja({ lloji: 'pyet', kur: tani });
        thuaj(PYETJA_E_KOPJES);
      } else await shenoDaten(tani, 'Kopja u përgatit.'); // the browser download has been made
    } catch (e) {
      if (!gjalle.current) return;
      setKopja({ lloji: 'bosh' });
      setGabiminEKopjes(mesazhiNga(e, GABIMI_I_KOPJES));
    } finally {
      kopjaRef.current = false;
    }
  }, [depo, hiqGabimin, shenoDaten]);

  const pergjigju = useCallback(async (kur: Kur, uRuajt: boolean) => {
    if (kopjaRef.current) return;
    hiqGabimin();
    setGabiminEKopjes(null);
    if (!uRuajt) { paPergjigje = null; setKopja({ lloji: 'bosh' }); return; }
    kopjaRef.current = true;
    await shenoDaten(kur, 'Kopja e fundit u shënua.');
    kopjaRef.current = false;
  }, [hiqGabimin, shenoDaten]);

  const rikthe = useCallback(async () => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    hiqGabimin();
    setGabiminEKopjes(null);
    setKonfirmim(false);
    setKopja({ lloji: 'rikthen' });
    try {
      const vlera = await zgjidhKopjen();
      if (vlera === null) { if (gjalle.current) setKopja(kopjaNeFillim()); return; }
      const permbledhja = await depo.rikthe(vlera);
      let eSkedarit: Kur | null = null; // the file is a copy too (rule 128)
      try {
        const [idete, prefs] = await Promise.all([depo.listoIdete(), depo.merrPreferencat()]);
        eSkedarit = kopjaPasRikthimit(vlera, idete, prefs.kopjaEFundit, new Date(), permbledhja.teAnashkaluara);
      } catch (e) { console.warn('data e kopjes pas rikthimit', e); }
      // Restored ideas, finished books and returns are old news: the figure takes the present as seen and plays nothing for them.
      const uShenua = await depo.ndryshoPreferencat({ figura: null, ...(eSkedarit === null ? {} : { kopjaEFundit: eSkedarit }) })
        .then(() => true, (e: unknown) => { console.warn('figura pas rikthimit', e); return false; });
      // A copy at least as new as the one asked about is written down now: the question has nothing left to settle.
      if (uShenua && eSkedarit !== null && paPergjigje !== null && eSkedarit >= paPergjigje) paPergjigje = null;
      // Restored sessions can change whether today's goal is reached: the shell is told even when this screen is gone.
      riplanifiko();
      if (!gjalle.current) return;
      if (eSkedarit !== null) setKopjaEFundit(eSkedarit);
      const rreshtat = rreshtatERikthimit(permbledhja, kopjaEshteBosh(vlera));
      setKopja({ lloji: 'rikthyer', rreshtat });
      thuaj(rreshtat.join(' '));
    } catch (e) {
      if (!gjalle.current) return;
      setKopja(kopjaNeFillim());
      setGabiminEKopjes(mesazhiNga(e, GABIMI_I_RIKTHIMIT));
    } finally {
      kopjaRef.current = false;
    }
  }, [depo, riplanifiko, hiqGabimin]);

  // Opened for the copy (rule 128): the page starts there, once, and the screen reader stands on the row it was opened for.
  const rrjedha = useRef<ScrollViewInstance>(null);
  const rreshtiIKopjes = useRef<HostInstance>(null);
  const [kopjaY, setKopjaY] = useState<number | null>(null);
  const shkoi = useRef(false);
  /** Where the part about the copy stands on the page, how much of the page shows, and how far it was scrolled. */
  const vendet = useRef({ kopja: 0, kujtesa: 0, duket: 0, y: 0 });
  const vendosKopjen = (e: LayoutChangeEvent) => {
    vendet.current.kopja = e.nativeEvent.layout.y;
    if (!p.teKopja || shkoi.current) return;
    setKopjaY(e.nativeEvent.layout.y);
  };
  // The question about the copy and what a restore brought come under the row that was pressed, often below what shows of the page: once, as soon
  // as each stands there, the page moves just enough to show it. What was already asked when the page opened does not move it.
  const reduktuar = useLevizjaEReduktuar();
  const uPa = useRef<Kopja>(kopja);
  const pyetja = useRef<LayoutRectangle | null>(null);
  const sill = (y0: number, lartesia: number) => {
    const y = rreshqitjaPer(y0, lartesia, vendet.current.y, vendet.current.duket);
    if (y !== null) rrjedha.current?.scrollTo({ y, animated: !reduktuar });
  };
  const sillKopjen = (e: LayoutChangeEvent) => {
    pyetja.current = kopja.lloji === 'pyet' ? e.nativeEvent.layout : null;
    if (uPa.current === kopja) return;
    uPa.current = kopja;
    sill(vendet.current.kopja + e.nativeEvent.layout.y, e.nativeEvent.layout.height);
  };
  // An answer that could not be written down is told under the header, which pushes the page down: the buttons that "Provo përsëri" speaks of come
  // back into what is left of it.
  const matFaqen = (e: LayoutChangeEvent) => {
    const uNgushtua = e.nativeEvent.layout.height < vendet.current.duket;
    vendet.current.duket = e.nativeEvent.layout.height;
    if (uNgushtua && gabimiIKopjes !== null && kopja.lloji === 'pyet' && pyetja.current !== null) sill(vendet.current.kopja + pyetja.current.y, pyetja.current.height);
  };
  // The same for why the reminder did not turn on: its button to the phone's settings must not wait out of sight. Each touch of the switch counts,
  // also when the box already stood there.
  const kutia = useRef<LayoutRectangle | null>(null);
  const priteKutine = useRef(false);
  const sillKutine = () => {
    if (!priteKutine.current || kutia.current === null) return;
    priteKutine.current = false;
    sill(vendet.current.kujtesa + kutia.current.y, kutia.current.height);
  };
  const g = c.gjendja;
  const shfaqja = shfaqjaEKujteses(c.leja);
  // After a first refusal Android says "may be asked again" as soon as its window closes. The refusal still stands, so its button does too.
  const meKuti = shfaqja.kutiaPaLeje || c.mesazhi === LEJA_E_REFUZUAR_NE_CILESIME;
  useEffect(() => { if (!meKuti) kutia.current = null; }, [meKuti]);
  useEffect(() => { priteKutine.current = c.mesazhi !== null; sillKutine(); }, [c.mesazhi]);
  useEffect(() => {
    if (kopjaY === null || shkoi.current) return undefined;
    rrjedha.current?.scrollTo({ y: kopjaY, animated: false });
    // Later than the header's own move to the title, or that one would take the reader back.
    const t = setTimeout(() => { shkoi.current = true; rrjedha.current?.scrollTo({ y: kopjaY, animated: false }); perqendro(rreshtiIKopjes.current); }, KOHA_E_MBERRITJES_MS + 100);
    return () => clearTimeout(t);
  }, [kopjaY]);

  const gabimi = c.gabimi ?? gabimiIKopjes;

  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={fleta ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fleta}>
        <Koka titulli="Cilësimet" onMbrapa={onMbrapa} zene={rikthen} mbrapaTe={p.teKopja && p.teKopja !== 'hapat' ? 'Thesari' : undefined} />
        {gabimi !== null && <View style={faqja.nenKoke}><Njoftimi tekst={gabimi} /></View>}
        {g.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa="Po hapen cilësimet…" /></View>}
        {g.lloji === 'gabim' && <Gabimi tekst="Cilësimet nuk u hapën. Provo përsëri." onProvo={c.riprovo} neQender />}
        {g.lloji === 'gati' && (
          <ScrollView
            ref={rrjedha} contentContainerStyle={faqja.permbajtja} keyboardShouldPersistTaps="handled" scrollEventThrottle={32}
            onLayout={matFaqen} onScroll={(e) => { vendet.current.y = e.nativeEvent.contentOffset.y; }}
          >
            {!p.teKopja && (
              <Grupi>
                <Rresht titulli={TITULLI_I_PAMJES} nentitulli={p.rreshtiIPamjes} shigjete onPress={p.onPamja} caktivizuar={rikthen} testID="pamja" />
              </Grupi>
            )}

            <Seksion titulli="Sa minuta lexim në ditë">
              <ChipetEQellimit qellimi={g.qellimi} zene={c.zene || rikthen} onZgjidh={c.zgjidhQellimin} />
            </Seksion>

            <View onLayout={(e) => { vendet.current.kujtesa = e.nativeEvent.layout.y; }}>
              <Seksion titulli="Kujtesa ditore">
                {shfaqja.rreshti && (
                  <Grupi>
                    <RreshtiIKujteses ndezur={c.ndezur} ora={g.prefs.kujtesa.ora} zene={c.zene || rikthen} onNdez={c.ndezKujtesen} onOra={c.levizOra} onZgjidhOren={() => setOret(true)} />
                  </Grupi>
                )}
                {shfaqja.rreshti && c.ndezur && !c.paKujtese && <Shpjegim>{fjaliaEKujteses(g.prefs.kujtesa.ora)}</Shpjegim>}
                {shfaqja.mesazhi !== null && (shfaqja.rreshti ? <Njoftimi tekst={shfaqja.mesazhi} lloji="qete" /> : <Shpjegim>{shfaqja.mesazhi}</Shpjegim>)}
                {meKuti && (
                  <View style={s.pyetja} onLayout={(e) => { kutia.current = e.nativeEvent.layout; sillKutine(); }}>
                    <Njoftimi tekst={PA_LEJE_TITULLI} lloji="qete" />
                    <Butoni tekst={PA_LEJE_BUTONI} onPress={() => { Linking.openSettings().catch((e: unknown) => console.warn('openSettings dështoi', e)); }} />
                  </View>
                )}
                {/* the box above says the same, with the button that helps */}
                {c.mesazhi !== null && c.mesazhi !== shfaqja.mesazhi && !meKuti && <Njoftimi tekst={c.mesazhi} lloji="qete" />}
                {c.paKujtese && c.ndezur && shfaqja.mesazhi !== KUJTESA_GABIM && <Njoftimi tekst={KUJTESA_GABIM} lloji="qete" />}
              </Seksion>
            </View>

            <View onLayout={vendosKopjen}>
              <Seksion titulli="Kopja rezervë">
                <Grupi>
                  <Rresht ref={p.teKopja === 'hapat' ? undefined : rreshtiIKopjes} ikona="shkarko" titulli={kopja.lloji === 'ruan' ? 'Po përgatitet…' : 'Ruaj një kopje'} nentitulli={tekstiIKopjesSeFundit(kopjaEFundit === undefined ? g.prefs.kopjaEFundit : kopjaEFundit)} onPress={() => void ruaj()} caktivizuar={rikthen} zene={kopja.lloji === 'ruan'} />
                  <Rresht ref={p.teKopja === 'hapat' ? rreshtiIKopjes : undefined} ikona="ora" titulli={rikthen ? 'Po rikthehet…' : 'Rikthe nga një kopje'} etiketa="Rikthe nga një kopje" onPress={() => setKonfirmim(true)} caktivizuar={kopja.lloji === 'ruan'} zene={rikthen} />
                </Grupi>
                {kopja.lloji === 'pyet' && (
                  <View style={s.pyetja} onLayout={sillKopjen}>
                    <Text style={faqja.teksti}>{PYETJA_E_KOPJES}</Text>
                    <Cifti>
                      <Butoni tekst="Jo" etiketa="Jo, kopja nuk u ruajt" onPress={() => void pergjigju(kopja.kur, false)} />
                      <Butoni tekst="Po, u ruajt" etiketa="Po, kopja u ruajt" lloji="kryesor" onPress={() => void pergjigju(kopja.kur, true)} />
                    </Cifti>
                  </View>
                )}
                {kopja.lloji === 'rikthyer' && <View onLayout={sillKopjen}><Njoftimi tekst={kopja.rreshtat.join('\n')} lloji="qete" /></View>}
                <Shpjegim>{SHPJEGIMI_I_KOPJES}</Shpjegim>
              </Seksion>
            </View>

            <Seksion titulli={TITULLI_I_FIGURES}>
              <Grupi>
                {rreshtatEFigures(g.prefs).map((r) => (
                  <Rresht
                    key={r.fusha}
                    emriTeKontrolli
                    titulli={r.etiketa}
                    nentitulli={r.shpjegimi}
                    pas={<Celesi etiketa={r.etiketa} ndezur={r.ndezur} caktivizuar={rikthen} zene={c.zene} onNdrysho={(v) => c.ndryshoFiguren(r.fusha, v)} />}
                  />
                ))}
              </Grupi>
            </Seksion>

            <Seksion titulli="Rreth aplikacionit">
              <Grupi>
                <Rresht titulli="Ngjyhja" vlera={VERSIONI_I_APLIKACIONIT} />
                <Rresht titulli="Hapat e parë" nentitulli="Shihi përsëri" shigjete onPress={onHapatEPare} />
                <Rresht titulli={POLITIKA.titulli} shigjete onPress={() => setPolitika(true)} testID="politika" />
              </Grupi>
              <Shpjegim>{PRIVATESIA}</Shpjegim>
            </Seksion>

            <View style={s.prova}>
              <Pressable onPress={() => setProva((v) => !v)} accessibilityRole="button" accessibilityLabel={PER_PROVEN} accessibilityState={{ expanded: prova }} style={({ pressed }) => [s.provaKreu, pressed && SHTYPUR]}>
                <Text style={faqja.vogel}>{PER_PROVEN}</Text>
                <Ikona emri={prova ? 'poshte' : 'para'} madhesia={14} ngjyra={NGJYRA.vijeZbehte} />
              </Pressable>
              {prova && (
                <>
                  <View accessible accessibilityLabel={`Matjet. ${matjet.join(' ')}`} testID="matjet">
                    {matjet.map((r) => <Text key={r} style={faqja.vogel}>{r}</Text>)}
                  </View>
                  <Grupi>
                    <Rresht emriTeKontrolli titulli="Trego matjet mbi figurë" nentitulli="Një rresht i vogël me shpejtësinë e skenës, derisa ta mbyllësh aplikacionin." pas={<Celesi etiketa="Trego matjet mbi figurë" ndezur={diag} onNdrysho={onDiag} />} />
                  </Grupi>
                  <ListaEGabimeve gabimet={p.gabimet} />
                </>
              )}
            </View>
          </ScrollView>
        )}
      </View>

      {oret && g.lloji === 'gati' && <FletaEOres ora={g.prefs.kujtesa.ora} onMbyll={() => setOret(false)} onZgjidh={(o) => { setOret(false); c.zgjidhOren(o); }} />}

      {politika && <FletaEPolitikes onMbyll={() => setPolitika(false)} />}

      {konfirmim && (
        <Fleta
          onMbyll={() => setKonfirmim(false)} titulli="Rikthe nga një kopje"
          fundi={(
            <Cifti>
              <Butoni tekst="Anulo" onPress={() => setKonfirmim(false)} />
              <Butoni tekst="Zgjidh skedarin" lloji="kryesor" onPress={() => void rikthe()} />
            </Cifti>
          )}
        >
          <Text style={faqja.teksti}>{KONFIRMIMI_I_RIKTHIMIT}</Text>
        </Fleta>
      )}
      <RojaEPrekjes perpara={oret ? 'oret' : politika ? 'politika' : konfirmim ? 'konfirmim' : ''} />
    </View>
  );
}

const s = StyleSheet.create({
  /** One thing asked or said together with its buttons. */
  pyetja: { gap: HAPESIRA.m },
  prova: { gap: HAPESIRA.m },
  provaKreu: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, alignSelf: 'flex-start' },
});
