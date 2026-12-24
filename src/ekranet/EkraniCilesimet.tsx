import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { BackHandler, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { HostInstance, LayoutChangeEvent, ScrollViewInstance } from 'react-native';
import type { RegjistriIGabimeve } from '../kontrata/gabimet';
import { VERSIONI_I_APLIKACIONIT, type KujtesaDitore } from '../kontrata/aplikacioni';
import { merrMatjet, rreshtatEMatjeve } from '../kontrata/matjet';
import { GabimDepoje, type Depo } from '../kontrata/depo';
import type { PermbledhjaERikthimit } from '../kontrata/kopja';
import type { Kur } from '../kontrata/modeli';
import { Butoni, Celesi, Cifti, Fleta, Gabimi, Grupi, Ikona, Njoftimi, Pritja, Rresht, Seksion, Shpjegim, faqja, useFletaEVendit } from '../kontrata/pamja';
import { POLITIKA } from '../kontrata/privatesia';
import { HAPESIRA, NGJYRA, PREKJA_MIN, SHTYPUR } from '../kontrata/tema';
import { KOHA_E_MBERRITJES_MS, perqendro, thuaj } from '../kontrata/zeri';
import { ChipetEQellimit } from './ChipetEQellimit';
import { FletaEPolitikes } from './FletaEPolitikes';
import { Koka } from './Koka';
import { TITULLI_I_PAMJES } from './logjikaEPamjes';
import { ListaEGabimeve } from './ListaEGabimeve';
import { ndajKopjen, zgjidhKopjen } from './kopja';
import {
  KUJTESA_GABIM, TITULLI_I_FIGURES, rreshtatEFigures,
  PA_LEJE_BUTONI, PA_LEJE_TITULLI, PYETJA_E_KOPJES, fjaliaEKujteses, kopjaDuhetPyetur, kopjaPasRikthimit, rreshtatERikthimit, shfaqjaEKujteses, tekstiIKopjesSeFundit,
} from './logjikaECilesimeve';
import { perdorCilesimet, type PlanifikimiIKujteses } from './perdorCilesimet';
import { RreshtiIKujteses } from './RreshtiIKujteses';

const SHPJEGIMI_I_KOPJES = 'Kopja mban librat, idetë, veprimet, planin dhe historinë. Skedarët e librave nuk futen: i shton përsëri, ose i shkarkon përsëri kur janë falas.';
const KONFIRMIMI_I_RIKTHIMIT = 'Rikthimi shton vetëm çfarë mungon. Asgjë që ke tani nuk ndryshohet dhe nuk fshihet.';
/** The numbers for a phone test (phase 10): folded away, because they mean nothing to someone who only reads. */
const PER_PROVEN = 'Për provën';
const PRIVATESIA = 'Të dhënat e tua mbeten në këtë telefon. Aplikacioni lidhet me internetin vetëm kur kërkon ose shkarkon një libër falas.';
const GABIMI_I_KOPJES = 'Kopja nuk u ruajt. Provo përsëri.';
const GABIMI_I_RIKTHIMIT = 'Rikthimi nuk u krye. Asgjë nuk ndryshoi. Provo përsëri.';

type Kopja =
  | { lloji: 'bosh' }
  | { lloji: 'ruan' }
  /** The share sheet closed on a phone: it does not say whether the file was sent, so the person is asked. */
  | { lloji: 'pyet'; kur: Kur }
  | { lloji: 'ruajtur' }
  | { lloji: 'rikthen' }
  | { lloji: 'rikthyer'; permbledhja: PermbledhjaERikthimit }
  | { lloji: 'gabim'; mesazhi: string };

function mesazhiNga(e: unknown, rezerva: string): string {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn(rezerva, e);
  return rezerva;
}

export function EkraniCilesimet(p: { depo: Depo; kujtesa: KujtesaDitore; onKujtesa: PlanifikimiIKujteses;
  /** The errors the app caught in itself (rule 139). */ gabimet: RegjistriIGabimeve; /** Opened by the line about a copy in Thesari: it starts at the copy, and back returns there. */ teKopja?: boolean;
  /** The frame line over the figure, for a phone test. */ diag: boolean; onDiag: (v: boolean) => void; onHapatEPare: () => void; /** What is chosen by hand for the figure, in words, and the way to the sheet where it is chosen (rule 144). */ rreshtiIPamjes: string; onPamja: () => void; onMbrapa: () => void }): JSX.Element {
  const { depo, kujtesa, onKujtesa, diag, onDiag, onHapatEPare, onMbrapa } = p;
  const [prova, setProva] = useState(diag);
  const c = perdorCilesimet(depo, kujtesa, onKujtesa);
  const [kopja, setKopja] = useState<Kopja>({ lloji: 'bosh' });
  const [kopjaEFundit, setKopjaEFundit] = useState<Kur | null | undefined>(undefined);
  const [konfirmim, setKonfirmim] = useState(false);
  const [politika, setPolitika] = useState(false);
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

  const zene = kopja.lloji === 'ruan' || kopja.lloji === 'rikthen';

  // Android back: during a restore it does nothing (leaving would hide the result of a write that is still running); else it closes the open sheet.
  const rikthen = kopja.lloji === 'rikthen';
  const fleta = konfirmim || politika;
  useEffect(() => {
    if ((!fleta && !rikthen) || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { setPolitika(false); if (!rikthen) setKonfirmim(false); return true; });
    return () => ab.remove();
  }, [fleta, rikthen]);

  // The same for a touch on the figure and a pull on the sheet: during a restore they do nothing.
  const regjistro = useFletaEVendit()?.regjistro;
  useEffect(() => (rikthen ? regjistro?.(() => undefined) : undefined), [rikthen, regjistro]);

  const { hiqGabimin, riplanifiko } = c;
  const ruaj = useCallback(async () => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    hiqGabimin();
    setKopja({ lloji: 'ruan' });
    try {
      const tani = new Date().toISOString();
      await ndajKopjen(await depo.eksporto(tani));
      if (!gjalle.current) return;
      if (kopjaDuhetPyetur(Platform.OS)) {
        // The sheet resolves the same way when the file was sent and when it was dismissed: only the person knows.
        setKopja({ lloji: 'pyet', kur: tani });
        thuaj(PYETJA_E_KOPJES);
      } else {
        // The browser download has been made.
        await depo.ndryshoPreferencat({ kopjaEFundit: tani });
        if (!gjalle.current) return;
        setKopjaEFundit(tani);
        setKopja({ lloji: 'ruajtur' });
        thuaj('Kopja u përgatit.');
      }
    } catch (e) {
      if (!gjalle.current) return;
      setKopja({ lloji: 'gabim', mesazhi: mesazhiNga(e, GABIMI_I_KOPJES) });
    } finally {
      kopjaRef.current = false;
    }
  }, [depo, hiqGabimin]);

  const konfirmoRuajtjen = useCallback(async (kur: Kur) => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    hiqGabimin();
    try {
      await depo.ndryshoPreferencat({ kopjaEFundit: kur });
      if (!gjalle.current) return;
      setKopjaEFundit(kur);
      setKopja({ lloji: 'ruajtur' });
      thuaj('Kopja e fundit u shënua.');
    } catch (e) {
      if (!gjalle.current) return;
      setKopja({ lloji: 'gabim', mesazhi: mesazhiNga(e, GABIMI_I_KOPJES) });
    } finally {
      kopjaRef.current = false;
    }
  }, [depo, hiqGabimin]);

  const rikthe = useCallback(async () => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    hiqGabimin();
    setKonfirmim(false);
    setKopja({ lloji: 'rikthen' });
    try {
      const vlera = await zgjidhKopjen();
      if (vlera === null) { if (gjalle.current) setKopja({ lloji: 'bosh' }); return; }
      const permbledhja = await depo.rikthe(vlera);
      let eSkedarit: Kur | null = null; // the file is a copy too (rule 128)
      try {
        const [idete, prefs] = await Promise.all([depo.listoIdete(), depo.merrPreferencat()]);
        eSkedarit = kopjaPasRikthimit(vlera, idete, prefs.kopjaEFundit, new Date());
      } catch (e) { console.warn('data e kopjes pas rikthimit', e); }
      // Restored ideas, finished books and returns are old news: the figure takes the present as seen and plays nothing for them.
      await depo.ndryshoPreferencat({ figura: null, ...(eSkedarit === null ? {} : { kopjaEFundit: eSkedarit }) }).catch((e: unknown) => console.warn('figura pas rikthimit', e));
      // Restored sessions can change whether today's goal is reached: the shell is told even when this screen is gone.
      riplanifiko();
      if (!gjalle.current) return;
      if (eSkedarit !== null) setKopjaEFundit(eSkedarit);
      setKopja({ lloji: 'rikthyer', permbledhja });
      thuaj(rreshtatERikthimit(permbledhja).join(' '));
    } catch (e) {
      if (!gjalle.current) return;
      setKopja({ lloji: 'gabim', mesazhi: mesazhiNga(e, GABIMI_I_RIKTHIMIT) });
    } finally {
      kopjaRef.current = false;
    }
  }, [depo, riplanifiko, hiqGabimin]);

  // Opened for the copy (rule 128): the page starts there, once, and the screen reader stands on its first row.
  const rrjedha = useRef<ScrollViewInstance>(null);
  const rreshtiIKopjes = useRef<HostInstance>(null);
  const [kopjaY, setKopjaY] = useState<number | null>(null);
  const shkoi = useRef(false);
  const vendosKopjen = (e: LayoutChangeEvent) => {
    if (!p.teKopja || shkoi.current) return;
    setKopjaY(e.nativeEvent.layout.y);
  };
  useEffect(() => {
    if (kopjaY === null || shkoi.current) return undefined;
    rrjedha.current?.scrollTo({ y: kopjaY, animated: false });
    // Later than the header's own move to the title, or that one would take the reader back.
    const t = setTimeout(() => { shkoi.current = true; rrjedha.current?.scrollTo({ y: kopjaY, animated: false }); perqendro(rreshtiIKopjes.current); }, KOHA_E_MBERRITJES_MS + 100);
    return () => clearTimeout(t);
  }, [kopjaY]);

  const g = c.gjendja;
  const shfaqja = shfaqjaEKujteses(c.leja);

  return (
    <View style={faqja.ekrani}>
      <View style={faqja.pjesaKryesore} importantForAccessibility={fleta ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={fleta}>
        <Koka titulli="Cilësimet" onMbrapa={onMbrapa} zene={rikthen} mbrapaTe={p.teKopja ? 'Thesari' : undefined} />
        {c.gabimi !== null && <View style={faqja.nenKoke}><Njoftimi tekst={c.gabimi} /></View>}
        {g.lloji === 'ngarkim' && <View style={faqja.permbajtja}><Pritja etiketa="Po hapen cilësimet…" /></View>}
        {g.lloji === 'gabim' && <Gabimi tekst="Cilësimet nuk u hapën. Provo përsëri." onProvo={c.riprovo} neQender />}
        {g.lloji === 'gati' && (
          <ScrollView ref={rrjedha} contentContainerStyle={faqja.permbajtja} keyboardShouldPersistTaps="handled">
            {!p.teKopja && (
              <Grupi>
                <Rresht titulli={TITULLI_I_PAMJES} nentitulli={p.rreshtiIPamjes} shigjete onPress={p.onPamja} caktivizuar={rikthen} testID="pamja" />
              </Grupi>
            )}

            <Seksion titulli="Sa minuta lexim në ditë">
              <ChipetEQellimit qellimi={g.qellimi} zene={c.zene || rikthen} onZgjidh={c.zgjidhQellimin} />
            </Seksion>

            <Seksion titulli="Kujtesa ditore">
              {shfaqja.rreshti && (
                <Grupi>
                  <RreshtiIKujteses ndezur={c.ndezur} ora={g.prefs.kujtesa.ora} zene={c.zene || rikthen} onNdez={c.ndezKujtesen} onOra={c.levizOra} />
                </Grupi>
              )}
              {shfaqja.rreshti && c.ndezur && !c.paKujtese && <Shpjegim>{fjaliaEKujteses(g.prefs.kujtesa.ora)}</Shpjegim>}
              {shfaqja.mesazhi !== null && (shfaqja.rreshti ? <Njoftimi tekst={shfaqja.mesazhi} lloji="qete" /> : <Shpjegim>{shfaqja.mesazhi}</Shpjegim>)}
              {shfaqja.kutiaPaLeje && (
                <>
                  <Njoftimi tekst={PA_LEJE_TITULLI} lloji="qete" />
                  <Butoni tekst={PA_LEJE_BUTONI} onPress={() => { Linking.openSettings().catch((e: unknown) => console.warn('openSettings dështoi', e)); }} />
                </>
              )}
              {c.mesazhi !== null && c.mesazhi !== shfaqja.mesazhi && <Njoftimi tekst={c.mesazhi} lloji="qete" />}
              {c.paKujtese && c.ndezur && shfaqja.mesazhi !== KUJTESA_GABIM && <Njoftimi tekst={KUJTESA_GABIM} lloji="qete" />}
            </Seksion>

            <View onLayout={vendosKopjen}>
              <Seksion titulli="Kopja rezervë">
                <Grupi>
                  <Rresht ref={rreshtiIKopjes} ikona="shkarko" titulli={kopja.lloji === 'ruan' ? 'Po përgatitet…' : 'Ruaj një kopje'} nentitulli={tekstiIKopjesSeFundit(kopjaEFundit === undefined ? g.prefs.kopjaEFundit : kopjaEFundit)} onPress={() => void ruaj()} caktivizuar={rikthen} zene={kopja.lloji === 'ruan'} />
                  <Rresht ikona="ora" titulli={rikthen ? 'Po rikthehet…' : 'Rikthe nga një kopje'} etiketa="Rikthe nga një kopje" onPress={() => setKonfirmim(true)} caktivizuar={kopja.lloji === 'ruan'} zene={rikthen} />
                </Grupi>
                {kopja.lloji === 'pyet' && (
                  <View style={s.pyetja}>
                    <Text style={faqja.teksti}>{PYETJA_E_KOPJES}</Text>
                    <Cifti>
                      <Butoni tekst="Jo" etiketa="Jo, kopja nuk u ruajt" onPress={() => setKopja({ lloji: 'bosh' })} />
                      <Butoni tekst="Po, u ruajt" etiketa="Po, kopja u ruajt" lloji="kryesor" onPress={() => void konfirmoRuajtjen(kopja.kur)} />
                    </Cifti>
                  </View>
                )}
                {kopja.lloji === 'rikthyer' && <Njoftimi tekst={rreshtatERikthimit(kopja.permbledhja).join('\n')} lloji="qete" />}
                {kopja.lloji === 'gabim' && <Njoftimi tekst={kopja.mesazhi} />}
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

      {politika && <FletaEPolitikes onMbyll={() => setPolitika(false)} />}

      {konfirmim && (
        <Fleta onMbyll={() => setKonfirmim(false)} titulli="Rikthe nga një kopje">
          <Text style={faqja.teksti}>{KONFIRMIMI_I_RIKTHIMIT}</Text>
          <Cifti>
            <Butoni tekst="Anulo" onPress={() => setKonfirmim(false)} />
            <Butoni tekst="Zgjidh skedarin" lloji="kryesor" onPress={() => void rikthe()} />
          </Cifti>
        </Fleta>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  pyetja: { gap: HAPESIRA.m },
  prova: { gap: HAPESIRA.m },
  provaKreu: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s, alignSelf: 'flex-start' },
});
