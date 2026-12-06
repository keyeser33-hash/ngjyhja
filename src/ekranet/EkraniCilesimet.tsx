import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { AccessibilityInfo, ActivityIndicator, BackHandler, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { VERSIONI_I_APLIKACIONIT, type KujtesaDitore } from '../kontrata/aplikacioni';
import { merrMatjet, rreshtatEMatjeve } from '../kontrata/matjet';
import { GabimDepoje, type Depo } from '../kontrata/depo';
import type { PermbledhjaERikthimit } from '../kontrata/kopja';
import type { Kur } from '../kontrata/modeli';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import { ChipetEQellimit } from './ChipetEQellimit';
import { FletaView } from './FletaHyrese';
import { Koka } from './Koka';
import { ndajKopjen, zgjidhKopjen } from './kopja';
import {
  TITULLI_I_FIGURES, rreshtatEFigures,
  PA_LEJE_BUTONI, PA_LEJE_TITULLI, PYETJA_E_KOPJES, fjaliaEKujteses, kopjaDuhetPyetur, rreshtatERikthimit, shfaqjaEKujteses, tekstiIKopjesSeFundit,
} from './logjikaECilesimeve';
import { perdorCilesimet } from './perdorCilesimet';
import { RreshtiIKujteses } from './RreshtiIKujteses';

const SHPJEGIMI_I_KOPJES = 'Kopja mban librat, idetë, veprimet, planin dhe historinë. Skedarët e librave nuk futen: i shton përsëri, ose i shkarkon përsëri kur janë falas.';
const KONFIRMIMI_I_RIKTHIMIT = 'Rikthimi shton vetëm çfarë mungon. Asgjë që ke tani nuk ndryshohet dhe nuk fshihet.';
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

export function EkraniCilesimet(p: { depo: Depo; kujtesa: KujtesaDitore; onKujtesa: () => void; onHapatEPare: () => void; onMbrapa: () => void }): JSX.Element {
  const { depo, kujtesa, onKujtesa, onHapatEPare, onMbrapa } = p;
  const c = perdorCilesimet(depo, kujtesa, onKujtesa);
  const [kopja, setKopja] = useState<Kopja>({ lloji: 'bosh' });
  const [kopjaEFundit, setKopjaEFundit] = useState<Kur | null | undefined>(undefined);
  const [konfirmim, setKonfirmim] = useState(false);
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

  // Android back: during a restore it does nothing (leaving would hide the result of a write that is still running); else it closes the confirmation.
  const rikthen = kopja.lloji === 'rikthen';
  useEffect(() => {
    if ((!konfirmim && !rikthen) || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { if (!rikthen) setKonfirmim(false); return true; });
    return () => ab.remove();
  }, [konfirmim, rikthen]);

  const ruaj = useCallback(async () => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    setKopja({ lloji: 'ruan' });
    try {
      const tani = new Date().toISOString();
      await ndajKopjen(await depo.eksporto(tani));
      if (!gjalle.current) return;
      if (kopjaDuhetPyetur(Platform.OS)) {
        // The sheet resolves the same way when the file was sent and when it was dismissed: only the person knows.
        setKopja({ lloji: 'pyet', kur: tani });
        AccessibilityInfo.announceForAccessibility(PYETJA_E_KOPJES);
      } else {
        // The browser download has been made.
        await depo.ndryshoPreferencat({ kopjaEFundit: tani });
        if (!gjalle.current) return;
        setKopjaEFundit(tani);
        setKopja({ lloji: 'ruajtur' });
        AccessibilityInfo.announceForAccessibility('Kopja u përgatit.');
      }
    } catch (e) {
      if (!gjalle.current) return;
      const m = mesazhiNga(e, GABIMI_I_KOPJES);
      setKopja({ lloji: 'gabim', mesazhi: m });
      AccessibilityInfo.announceForAccessibility(m);
    } finally {
      kopjaRef.current = false;
    }
  }, [depo]);

  const konfirmoRuajtjen = useCallback(async (kur: Kur) => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    try {
      await depo.ndryshoPreferencat({ kopjaEFundit: kur });
      if (!gjalle.current) return;
      setKopjaEFundit(kur);
      setKopja({ lloji: 'ruajtur' });
      AccessibilityInfo.announceForAccessibility('Kopja e fundit u shënua.');
    } catch (e) {
      if (!gjalle.current) return;
      const m = mesazhiNga(e, GABIMI_I_KOPJES);
      setKopja({ lloji: 'gabim', mesazhi: m });
      AccessibilityInfo.announceForAccessibility(m);
    } finally {
      kopjaRef.current = false;
    }
  }, [depo]);

  const rikthe = useCallback(async () => {
    if (kopjaRef.current) return;
    kopjaRef.current = true;
    setKonfirmim(false);
    setKopja({ lloji: 'rikthen' });
    try {
      const vlera = await zgjidhKopjen();
      if (vlera === null) { if (gjalle.current) setKopja({ lloji: 'bosh' }); return; }
      const permbledhja = await depo.rikthe(vlera);
      // Restored ideas, finished books and returns are old news: the figure takes the present as seen and plays nothing for them.
      await depo.ndryshoPreferencat({ figura: null }).catch((e: unknown) => console.warn('figura pas rikthimit', e));
      // Restored sessions can change whether today's goal is reached: the shell is told even when this screen is gone.
      onKujtesa();
      if (!gjalle.current) return;
      setKopja({ lloji: 'rikthyer', permbledhja });
      AccessibilityInfo.announceForAccessibility(rreshtatERikthimit(permbledhja).join(' '));
    } catch (e) {
      if (!gjalle.current) return;
      const m = mesazhiNga(e, GABIMI_I_RIKTHIMIT);
      setKopja({ lloji: 'gabim', mesazhi: m });
      AccessibilityInfo.announceForAccessibility(m);
    } finally {
      kopjaRef.current = false;
    }
  }, [depo, onKujtesa]);

  const g = c.gjendja;
  const shfaqja = shfaqjaEKujteses(c.leja);

  return (
    <View style={s.ekrani}>
      <View style={s.pjesa} importantForAccessibility={konfirmim ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={konfirmim}>
        <Koka titulli="Cilësimet" onMbrapa={onMbrapa} />
        {g.lloji === 'ngarkim' && (
          <View style={s.qender} accessibilityLiveRegion="polite">
            <ActivityIndicator color={NGJYRA.vije} size="large" />
            <Text style={s.teksti}>Po hapen cilësimet…</Text>
          </View>
        )}
        {g.lloji === 'gabim' && (
          <View style={s.qender}>
            <Text style={s.teksti} accessibilityRole="alert">Cilësimet nuk u hapën. Provo përsëri.</Text>
            <Pressable onPress={c.riprovo} accessibilityRole="button" accessibilityLabel="Provo përsëri" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
              <Text style={s.butonTekst}>Provo përsëri</Text>
            </Pressable>
          </View>
        )}
        {g.lloji === 'gati' && (
          <ScrollView contentContainerStyle={s.lista} keyboardShouldPersistTaps="handled">
            <Seksion titulli="Qëllimi ditor">
              <Text style={s.teksti}>Sa minuta lexim në ditë.</Text>
              <ChipetEQellimit qellimi={g.qellimi} zene={c.zene || rikthen} onZgjidh={c.zgjidhQellimin} />
            </Seksion>

            <Seksion titulli="Kujtesa ditore">
              {shfaqja.rreshti && (
                <>
                  <RreshtiIKujteses ndezur={c.ndezur} ora={g.prefs.kujtesa.ora} zene={c.zene || rikthen} onNdez={c.ndezKujtesen} onOra={c.levizOra} />
                  {c.ndezur && <Text style={s.teksti}>{fjaliaEKujteses(g.prefs.kujtesa.ora)}</Text>}
                </>
              )}
              {shfaqja.mesazhi !== null && <Text style={s.teksti} accessibilityRole={shfaqja.rreshti ? 'alert' : undefined}>{shfaqja.mesazhi}</Text>}
              {shfaqja.kutiaPaLeje && (
                <View style={s.kuti}>
                  <Text style={s.teksti} accessibilityRole="alert">{PA_LEJE_TITULLI}</Text>
                  <Pressable onPress={() => { Linking.openSettings().catch((e: unknown) => console.warn('openSettings dështoi', e)); }} accessibilityRole="button" accessibilityLabel={PA_LEJE_BUTONI} style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
                    <Text style={s.butonTekst}>{PA_LEJE_BUTONI}</Text>
                  </Pressable>
                </View>
              )}
              {c.mesazhi !== null && c.mesazhi !== shfaqja.mesazhi && <Text style={s.mesazhi} accessibilityRole="alert" accessibilityLiveRegion="polite">{c.mesazhi}</Text>}
            </Seksion>

            <Seksion titulli={TITULLI_I_FIGURES}>
              {rreshtatEFigures(g.prefs).map((r) => (
                <View key={r.fusha}>
                  <View style={s.rreshtSwitch}>
                    <Text style={s.etiketaSwitch} accessible={false}>{r.etiketa}</Text>
                    <Switch
                      value={r.ndezur}
                      disabled={c.zene || rikthen}
                      onValueChange={(v) => c.ndryshoFiguren(r.fusha, v)}
                      accessibilityLabel={r.etiketa}
                      accessibilityState={{ checked: r.ndezur, disabled: c.zene || rikthen, busy: c.zene }}
                      trackColor={{ false: NGJYRA.vijeHolle, true: NGJYRA.koka }}
                      thumbColor={NGJYRA.vije}
                    />
                  </View>
                  <Text style={s.teksti}>{r.shpjegimi}</Text>
                </View>
              ))}
            </Seksion>

            <Seksion titulli="Kopja rezervë">
              <Pressable onPress={() => void ruaj()} disabled={zene} accessibilityRole="button" accessibilityLabel="Ruaj një kopje" accessibilityState={{ disabled: zene, busy: kopja.lloji === 'ruan' }} style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
                <Text style={s.butonTekst}>{kopja.lloji === 'ruan' ? 'Po përgatitet…' : 'Ruaj një kopje'}</Text>
              </Pressable>
              <Text style={s.teksti}>{tekstiIKopjesSeFundit(kopjaEFundit === undefined ? g.prefs.kopjaEFundit : kopjaEFundit)}</Text>
              <Text style={s.teksti}>{SHPJEGIMI_I_KOPJES}</Text>
              <Pressable onPress={() => setKonfirmim(true)} disabled={zene} accessibilityRole="button" accessibilityLabel="Rikthe nga një kopje" accessibilityState={{ disabled: zene, busy: kopja.lloji === 'rikthen' }} style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
                <Text style={s.butonTekst}>{kopja.lloji === 'rikthen' ? 'Po rikthehet…' : 'Rikthe nga një kopje'}</Text>
              </Pressable>
              {kopja.lloji === 'pyet' && (
                <View style={s.kuti} accessibilityLiveRegion="polite">
                  <Text style={s.rezultati}>{PYETJA_E_KOPJES}</Text>
                  <View style={s.fleteRresht}>
                    <Pressable onPress={() => void konfirmoRuajtjen(kopja.kur)} accessibilityRole="button" accessibilityLabel="Po, kopja u ruajt" style={({ pressed }) => [s.buton, s.fleteButon, s.kryesor, pressed && SHTYPUR]}>
                      <Text style={s.kryesorTekst}>Po, u ruajt</Text>
                    </Pressable>
                    <Pressable onPress={() => setKopja({ lloji: 'bosh' })} accessibilityRole="button" accessibilityLabel="Jo, kopja nuk u ruajt" style={({ pressed }) => [s.buton, s.fleteButon, pressed && SHTYPUR]}>
                      <Text style={s.butonTekst}>Jo</Text>
                    </Pressable>
                  </View>
                </View>
              )}
              {kopja.lloji === 'rikthyer' && (
                <View style={s.kuti} accessibilityRole="alert" accessibilityLiveRegion="polite">
                  {rreshtatERikthimit(kopja.permbledhja).map((r) => <Text key={r} style={s.rezultati}>{r}</Text>)}
                </View>
              )}
              {kopja.lloji === 'gabim' && <Text style={s.gabimi} accessibilityRole="alert" accessibilityLiveRegion="polite">{kopja.mesazhi}</Text>}
            </Seksion>

            <Seksion titulli="Rreth">
              <Text style={s.emriIAplikacionit}>Ngjyhja {VERSIONI_I_APLIKACIONIT}</Text>
              <Text style={s.teksti}>{PRIVATESIA}</Text>
              <View accessible accessibilityLabel={`Matjet. ${matjet.join(' ')}`} testID="matjet">
                <Text style={s.etiketaMatjeve}>Matjet</Text>
                {matjet.map((r) => <Text key={r} style={s.teksti}>{r}</Text>)}
              </View>
              <Pressable onPress={onHapatEPare} accessibilityRole="button" accessibilityLabel="Hapat e parë" style={({ pressed }) => [s.buton, pressed && SHTYPUR]}>
                <Text style={s.butonTekst}>Hapat e parë</Text>
              </Pressable>
            </Seksion>
          </ScrollView>
        )}
      </View>

      {konfirmim && (
        <View style={s.mbulesa}>
          <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={() => setKonfirmim(false)} accessibilityRole="button" accessibilityLabel="Mbyll" />
          <FletaView style={s.flete} accessibilityViewIsModal>
            <Text style={s.fleteTeksti} accessibilityRole="alert">{KONFIRMIMI_I_RIKTHIMIT}</Text>
            <View style={s.fleteRresht}>
              <Pressable onPress={() => setKonfirmim(false)} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, s.fleteButon, pressed && SHTYPUR]}>
                <Text style={s.butonTekst}>Anulo</Text>
              </Pressable>
              <Pressable onPress={() => void rikthe()} accessibilityRole="button" accessibilityLabel="Zgjidh skedarin" style={({ pressed }) => [s.buton, s.fleteButon, s.kryesor, pressed && SHTYPUR]}>
                <Text style={s.kryesorTekst}>Zgjidh skedarin</Text>
              </Pressable>
            </View>
          </FletaView>
        </View>
      )}
    </View>
  );
}

function Seksion(p: { titulli: string; children: React.ReactNode }): JSX.Element {
  return (
    <View style={s.seksion}>
      <Text style={s.seksionTitulli} accessibilityRole="header">{p.titulli}</Text>
      {p.children}
    </View>
  );
}

const s = StyleSheet.create({
  ekrani: { flex: 1, backgroundColor: NGJYRA.nate },
  pjesa: { flex: 1 },
  qender: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: HAPESIRA.l, padding: HAPESIRA.xl },
  lista: { paddingHorizontal: HAPESIRA.l, paddingTop: HAPESIRA.m, paddingBottom: HAPESIRA.xxl * 2, gap: HAPESIRA.xl },
  seksion: { gap: HAPESIRA.m },
  seksionTitulli: { ...SHKRONJA.etikete, color: NGJYRA.horizont },
  rreshtSwitch: { minHeight: PREKJA_MIN, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: HAPESIRA.m },
  etiketaSwitch: { flex: 1, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  teksti: { color: NGJYRA.vijeZbehte, fontSize: SHKRONJA.madhesi.s + 1, lineHeight: 22 },
  etiketaMatjeve: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s, marginTop: HAPESIRA.s },
  emriIAplikacionit: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l },
  kuti: { gap: HAPESIRA.s, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, backgroundColor: NGJYRA.nateLart, padding: HAPESIRA.m },
  rezultati: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s + 1, lineHeight: 22 },
  mesazhi: { color: NGJYRA.horizont, fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  gabimi: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s, lineHeight: 20 },
  buton: { minHeight: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, alignItems: 'center', justifyContent: 'center', backgroundColor: NGJYRA.nateLart, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  kryesor: { backgroundColor: NGJYRA.vije, borderColor: NGJYRA.vije },
  kryesorTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l, padding: HAPESIRA.xl, gap: HAPESIRA.l },
  fleteTeksti: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, lineHeight: 24 },
  fleteRresht: { flexDirection: 'row', gap: HAPESIRA.m },
  fleteButon: { flex: 1 },
});
