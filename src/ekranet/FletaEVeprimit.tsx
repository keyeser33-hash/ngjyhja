import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GabimDepoje, GJATESIA_MAKS_VEPRIMIT, type Depo } from '../kontrata/depo';
import type { Id, Kur, Plan } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import type { ZgjedhjaEAfatit } from '../kontrata/ndihmese';
import { FletaScroll } from './FletaHyrese';
import { HAPESIRA, NGJYRA, PREKJA_MIN, RREZE, SHKRONJA, SHTYPUR } from '../kontrata/tema';
import {
  AFATET, GABIM_VEPRIMI, U_SHTUA_TE_RRUGA, afatiPerRuajtje, dataShkurter, mbrapaNeFleteVeprimi, zgjedhjaFillestare,
} from './logjika';

const NGJYRA_E_VENDIT: Record<Vendi, string> = { koka: NGJYRA.koka, zemra: NGJYRA.zemra, barku: NGJYRA.barku, duart: NGJYRA.duart };
const KOHA_E_KONFIRMIMIT_MS = 900;

/** The shared "Ktheje në veprim" sheet. New action: pass `ide`. Edit: pass `plan` too (text and deadline start from it; saving calls ndryshoPlanin).
 *  It draws its own backdrop and handles Android back itself (rule 15). `onRuajtur` fires right after a save; `onMbyll` when the sheet should go away. */
export function FletaEVeprimit(p: {
  depo: Depo; ide: { id: Id; teksti: string; vendi: Vendi }; plan?: Plan; onMbyll: () => void; onRuajtur?: () => void;
}): JSX.Element {
  const { depo, ide, plan, onMbyll, onRuajtur } = p;
  // The sheet sits below the top safe-area inset and KeyboardAvoidingView measures its place through its parent, so it needs that inset as
  // `keyboardVerticalOffset` or the keyboard covers the bottom of the sheet on an iPhone with a notch (lesson 48).
  const { top } = useSafeAreaInsets();
  const [teksti, setTeksti] = useState(plan?.veprimi ?? '');
  const [tani] = useState(() => new Date()); // one "now" for preselecting and saving
  const [zgjedhja, setZgjedhja] = useState<ZgjedhjaEAfatit | 'mbaj'>(() => (plan ? zgjedhjaFillestare(plan.afati, tani) : 'javen'));
  const [prekur, setPrekur] = useState(false);
  const afatiPaChip = plan !== undefined && plan.afati !== null && zgjedhjaFillestare(plan.afati, tani) === 'mbaj';
  const [zene, setZene] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [ruajtur, setRuajtur] = useState(false);
  const gjalle = useRef(true);
  const zeneRef = useRef(false); // set synchronously (lesson 18)
  const kohez = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    gjalle.current = true;
    return () => { gjalle.current = false; if (kohez.current) clearTimeout(kohez.current); };
  }, []);

  const mbyll = useCallback(() => { if (!zeneRef.current) onMbyll(); }, [onMbyll]);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => {
      const r = mbrapaNeFleteVeprimi(zeneRef.current);
      if (r.mbyll) onMbyll();
      return r.konsumo;
    });
    return () => ab.remove();
  }, [onMbyll]);

  const ruaj = useCallback(async () => {
    if (zeneRef.current) return;
    if (teksti.trim() === '') { setGabimi('Shkruaj çfarë do të bësh.'); return; }
    zeneRef.current = true;
    setZene(true);
    setGabimi(null);
    try {
      const afati: Kur | null = afatiPerRuajtje(zgjedhja, prekur || !plan, plan?.afati ?? null, tani);
      if (plan) await depo.ndryshoPlanin(plan.id, { veprimi: teksti, afati });
      else await depo.shtoPlan({ ideId: ide.id, veprimi: teksti, afati });
      if (!gjalle.current) return;
      onRuajtur?.();
      if (plan) { onMbyll(); return; }
      setRuajtur(true);
      kohez.current = setTimeout(() => { if (gjalle.current) onMbyll(); }, KOHA_E_KONFIRMIMIT_MS);
    } catch (e) {
      console.warn('Veprimi nuk u ruajt', e);
      if (gjalle.current) setGabimi(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : GABIM_VEPRIMI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ide.id, plan, teksti, zgjedhja, prekur, tani, onMbyll, onRuajtur]);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={top} style={s.mbulesa}>
      <Pressable style={({ pressed }) => [s.perdele, pressed && SHTYPUR]} onPress={mbyll} accessibilityRole="button" accessibilityLabel="Mbyll" />
      <FletaScroll style={s.flete} contentContainerStyle={s.permbajtja} keyboardShouldPersistTaps="handled" accessibilityViewIsModal>
        {ruajtur ? (
          <Text style={s.konfirmim} accessibilityRole="alert" accessibilityLiveRegion="polite">{U_SHTUA_TE_RRUGA}</Text>
        ) : (
          <>
            <View style={s.ideja}>
              <View style={[s.buza, { backgroundColor: NGJYRA_E_VENDIT[ide.vendi] }]} />
              <Text style={s.fjalia} numberOfLines={4}>{ide.teksti}</Text>
            </View>
            <TextInput
              value={teksti}
              onChangeText={setTeksti}
              maxLength={GJATESIA_MAKS_VEPRIMIT}
              placeholder="Çfarë do të bësh?"
              placeholderTextColor={NGJYRA.vijeZbehte}
              accessibilityLabel="Çfarë do të bësh?"
              editable={!zene}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={() => void ruaj()}
              style={s.fushe}
            />
            <View style={s.cipat} accessibilityRole="radiogroup">
              {afatiPaChip && plan?.afati ? (
                <Pressable
                  onPress={() => { setZgjedhja('mbaj'); setPrekur(true); }}
                  disabled={zene}
                  accessibilityRole="radio"
                  accessibilityLabel={`Afati aktual, ${dataShkurter(plan.afati)}`}
                  accessibilityState={{ selected: zgjedhja === 'mbaj' }}
                  style={({ pressed }) => [s.cipa, zgjedhja === 'mbaj' && s.cipaZgjedhur, pressed && SHTYPUR]}
                >
                  <Text style={[s.cipaTekst, zgjedhja === 'mbaj' && s.cipaTekstZgjedhur]}>Deri më {dataShkurter(plan.afati)}</Text>
                </Pressable>
              ) : null}
              {AFATET.map(({ z, emri }) => {
                const zgjedhur = z === zgjedhja;
                return (
                  <Pressable
                    key={z}
                    onPress={() => { setZgjedhja(z); setPrekur(true); }}
                    disabled={zene}
                    accessibilityRole="radio"
                    accessibilityLabel={`Afati: ${emri}`}
                    accessibilityState={{ selected: zgjedhur }}
                    style={({ pressed }) => [s.cipa, zgjedhur && s.cipaZgjedhur, pressed && SHTYPUR]}
                  >
                    <Text style={[s.cipaTekst, zgjedhur && s.cipaTekstZgjedhur]}>{emri}</Text>
                  </Pressable>
                );
              })}
            </View>
            {gabimi !== null && <Text style={s.gabim} accessibilityRole="alert">{gabimi}</Text>}
            <View style={s.rresht}>
              <Pressable onPress={mbyll} disabled={zene} accessibilityRole="button" accessibilityLabel="Anulo" style={({ pressed }) => [s.buton, s.gjysme, pressed && SHTYPUR]}>
                <Text style={s.butonTekst}>Anulo</Text>
              </Pressable>
              <Pressable onPress={() => void ruaj()} disabled={zene} accessibilityRole="button" accessibilityLabel="Ruaj" accessibilityState={{ busy: zene }} style={({ pressed }) => [s.buton, s.gjysme, s.ruaj, pressed && SHTYPUR]}>
                <Text style={s.ruajTekst}>{zene ? 'Po ruhet…' : 'Ruaj'}</Text>
              </Pressable>
            </View>
          </>
        )}
      </FletaScroll>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end' },
  perdele: { ...StyleSheet.absoluteFill, backgroundColor: NGJYRA.xham },
  flete: { flexGrow: 0, maxHeight: '90%', backgroundColor: NGJYRA.nateLart, borderTopLeftRadius: RREZE.l, borderTopRightRadius: RREZE.l },
  permbajtja: { padding: HAPESIRA.xl, gap: HAPESIRA.m },
  ideja: { flexDirection: 'row', gap: HAPESIRA.m },
  buza: { width: HAPESIRA.xs, borderRadius: RREZE.rreth },
  fjalia: { flex: 1, color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, lineHeight: 28 },
  fushe: { minHeight: PREKJA_MIN, color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m, backgroundColor: NGJYRA.nate, borderRadius: RREZE.m, borderWidth: 1, borderColor: NGJYRA.vijeHolle, paddingHorizontal: HAPESIRA.m },
  cipat: { flexDirection: 'row', flexWrap: 'wrap', gap: HAPESIRA.s },
  cipa: { minHeight: PREKJA_MIN, justifyContent: 'center', paddingHorizontal: HAPESIRA.l, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nate, borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  cipaZgjedhur: { backgroundColor: NGJYRA.vije },
  cipaTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.s },
  cipaTekstZgjedhur: { color: NGJYRA.nate, fontWeight: '600' },
  gabim: { color: NGJYRA.gabim, fontSize: SHKRONJA.madhesi.s },
  konfirmim: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, textAlign: 'center', paddingVertical: HAPESIRA.xl },
  rresht: { flexDirection: 'row', gap: HAPESIRA.m },
  gjysme: { flex: 1 },
  buton: { minHeight: PREKJA_MIN, minWidth: PREKJA_MIN, paddingHorizontal: HAPESIRA.xl, borderRadius: RREZE.rreth, backgroundColor: NGJYRA.nateLart, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: NGJYRA.vijeHolle },
  butonTekst: { color: NGJYRA.vije, fontSize: SHKRONJA.madhesi.m },
  ruaj: { backgroundColor: NGJYRA.vije },
  ruajTekst: { color: NGJYRA.nate, fontSize: SHKRONJA.madhesi.m, fontWeight: '600' },
});
