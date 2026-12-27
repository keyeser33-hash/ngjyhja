import { useEffect, useRef, useState, type JSX } from 'react';
import { BackHandler, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { GabimDepoje, GJATESIA_MAKS_IDES, type Depo } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Vendi } from '../kontrata/mesazhet';
import type { Ide } from '../kontrata/modeli';
import { VENDET } from '../kontrata/ndihmese';
import { Butoni, Cipa, Fleta, Njoftimi, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT } from '../kontrata/tema';

export const TITULLI_I_NDRYSHIMIT = 'Ndrysho fjalinë';
export const GABIM_NDRYSHIMI = 'Fjalia nuk u ruajt. Provo përsëri.';
export const FJALIA_BOSH = 'Shkruaj fjalinë.';

/** The two buttons of a sheet, under what scrolls (rule 209), with what went wrong right above them. Both at every text size: "Anulo" alone in sight
 *  would be the only way on, and it throws the words away. Their own words are short, so they stay side by side where `Cifti` would put one over the
 *  other and take the room the field has above the keyboard. */
export function KembetEFletes(p: { onAnulo: () => void; /** What the second one says now: the work itself while it runs. */ tekst: string; etiketa: string; lloji: 'kryesor' | 'rrezik'; onPress: () => void; zene: boolean; gabimi?: string | null }): JSX.Element {
  return (
    <>
      {!!p.gabimi && <Njoftimi tekst={p.gabimi} />}
      <View style={s.kembet}>
        <Butoni tekst="Anulo" onPress={p.onAnulo} caktivizuar={p.zene} stili={s.gjysma} />
        <Butoni tekst={p.tekst} etiketa={p.etiketa} lloji={p.lloji} onPress={p.onPress} zene={p.zene} stili={s.gjysma} />
      </View>
    </>
  );
}

/** Corrects a caught sentence: its words and the place it lives in (rule 133). It draws its own backdrop, keeps its own draft and handles
 *  Android back itself (rule 15). `onRuajtur` gets the sentence as it is stored now; it is not called when nothing was changed. */
export function FletaENdryshimit(p: { depo: Depo; ide: Ide; onMbyll: () => void; onRuajtur: (e: Ide) => void }): JSX.Element {
  const { depo, ide, onMbyll } = p;
  const [drafti] = useState(() => merrDraftin('ideja', ide.id));
  const [teksti, setTeksti] = useState(drafti?.teksti ?? ide.teksti);
  const [vendi, setVendi] = useState<Vendi>(drafti?.vendi ?? ide.vendi);
  const [zene, setZene] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const zeneRef = useRef(false); // set synchronously (lesson 18)
  const gjalle = useRef(true);
  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);
  const mbyllRef = useRef(onMbyll);
  mbyllRef.current = onMbyll;
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { if (!zeneRef.current) mbyllRef.current(); return true; });
    return () => ab.remove();
  }, []);

  const mbaj = (t: string, v: Vendi) => {
    setGabimi(null);
    const tjeterVend = v !== ide.vendi;
    // A draft whose words equal the stored ones is dropped; a new place alone is still unsaved work, so then nothing is "the stored one".
    mbajDraftin('ideja', ide.id, { teksti: t.trim() === '' && tjeterVend ? ide.teksti : t, ...(tjeterVend ? { vendi: v } : {}) }, tjeterVend ? null : ide.teksti);
  };
  const ruaj = async () => {
    if (zeneRef.current) return;
    if (teksti.trim() === '') { setGabimi(FJALIA_BOSH); return; }
    if (teksti === ide.teksti && vendi === ide.vendi) { hiqDraftin('ideja', ide.id); onMbyll(); return; }
    zeneRef.current = true;
    setZene(true); setGabimi(null);
    try {
      const e = await depo.ndryshoIden(ide.id, { teksti, vendi });
      hiqDraftin('ideja', ide.id);
      if (gjalle.current) p.onRuajtur(e);
    } catch (e) {
      console.warn('ndryshoIden dështoi', e);
      if (gjalle.current) setGabimi(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : GABIM_NDRYSHIMI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  };

  const anulo = () => { if (zeneRef.current) return; hiqDraftin('ideja', ide.id); onMbyll(); };
  return (
    <Fleta
      onMbyll={() => { if (!zeneRef.current) onMbyll(); }} titulli={TITULLI_I_NDRYSHIMIT} tastiera
      fundi={<KembetEFletes onAnulo={anulo} tekst={zene ? 'Po ruhet…' : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={() => void ruaj()} zene={zene} gabimi={gabimi} />}
    >
      <TextInput
        value={teksti} onChangeText={(t) => { setTeksti(t); mbaj(t, vendi); }} multiline maxLength={GJATESIA_MAKS_IDES} accessibilityLabel="Fjalia" editable={!zene} autoFocus
        style={[faqja.fusheTeksti, s.fushe]}
      />
      <View style={s.vendi}>
        <Text style={faqja.vogel}>Ku jeton</Text>
        <View style={faqja.cipat} accessibilityRole="radiogroup">
          {VENDET.map((v) => (
            <Cipa key={v.vendi} tekst={v.emri} etiketa={`Vendi: ${v.emri}`} boja={NGJYRA_E_VENDIT[v.vendi]} zgjedhur={v.vendi === vendi} caktivizuar={zene} onPress={() => { setVendi(v.vendi); mbaj(teksti, v.vendi); }} />
          ))}
        </View>
      </View>
      {drafti !== null && gabimi === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
    </Fleta>
  );
}

const s = StyleSheet.create({
  kembet: { flexDirection: 'row', gap: HAPESIRA.s + 2 },
  gjysma: { flex: 1, minWidth: 0, paddingHorizontal: HAPESIRA.s },
  fushe: { minHeight: 112, maxHeight: 240, textAlignVertical: 'top', color: NGJYRA.vije },
  vendi: { gap: HAPESIRA.xs + 2 },
});
