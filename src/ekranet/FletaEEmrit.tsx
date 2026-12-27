import { useEffect, useRef, useState, type JSX } from 'react';
import { BackHandler, Platform, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import type { TextInputInstance } from 'react-native';
import { GJATESIA_MAKS_AUTORIT, GJATESIA_MAKS_TITULLIT, GabimDepoje, type Depo } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Liber } from '../kontrata/modeli';
import { Butoni, Cifti, Fleta, Njoftimi, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';

export const GABIM_EMRI = 'Titulli nuk u ruajt. Provo përsëri.';
export const TITULLI_BOSH = 'Shkruaj titullin e librit.';

/** Lower than this, counted at the normal text size, the phone has no room for the keyboard, a field and two buttons that stand still: there the
 *  buttons scroll under the fields, so the reader sees what is being typed. */
const LARTESIA_PER_FUNDIN = 360;

/** The name of a book in the reader's own words (rule 125): two fields, the title and the author. The screen closes it on Android back
 *  (while it saves, back does nothing) and hides the page behind it. `onRuajtur` gets the book as it is stored now. */
export function FletaEEmrit(p: { depo: Depo; liber: Liber; onMbyll: () => void; onRuajtur: (l: Liber) => void }): JSX.Element {
  const { depo, liber } = p;
  const autoriTani = liber.autori ?? '';
  const [drafti] = useState(() => merrDraftin('emri', liber.id));
  // Only what was typed is kept here; a field nobody touched says what the shelf says now (the real title may arrive while the sheet is open).
  const [tShkruar, setTShkruar] = useState<string | null>(drafti && !drafti.vetemAutori ? drafti.teksti : null);
  const [aShkruar, setAShkruar] = useState<string | null>(drafti?.autori ?? null);
  const titulli = tShkruar ?? liber.titulli, autori = aShkruar ?? autoriTani;
  const [zene, setZene] = useState(false);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const { height, fontScale } = useWindowDimensions();
  const qendrojne = height / fontScale >= LARTESIA_PER_FUNDIN;
  const zeneRef = useRef(false); // set synchronously (lesson 18)
  const gjalle = useRef(true);
  const ipari = useRef<TextInputInstance>(null), tjetri = useRef<TextInputInstance>(null);
  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);
  // Asked before the screen's own listener, which would close the sheet: a failed save must still find it open.
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => zeneRef.current);
    return () => ab.remove();
  }, []);

  const mbaj = (t: string | null, a: string | null) => {
    setGabimi(null);
    // An emptied title is no draft, but the author beside it may be; a field nobody typed in is never part of one.
    const meTitull = t !== null && t.trim() !== '' && t !== liber.titulli, meAutor = a !== null && a !== autoriTani;
    mbajDraftin('emri', liber.id, { teksti: meTitull ? t : liber.titulli, ...(meTitull ? {} : { vetemAutori: true }), ...(meAutor ? { autori: a } : {}) }, meAutor ? null : liber.titulli);
  };
  const ruaj = async () => {
    if (zeneRef.current) return;
    if (titulli.trim() === '') {
      setGabimi(TITULLI_BOSH);
      if (qendrojne) { thuaj(TITULLI_BOSH); ipari.current?.focus(); } // it may have been scrolled away; `Njoftimi` over the buttons says itself
      return;
    }
    zeneRef.current = true;
    setZene(true); setGabimi(null);
    try {
      const re = await depo.ndryshoLibrin(liber.id, { titulli, autori });
      hiqDraftin('emri', liber.id);
      p.onRuajtur(re);
    } catch (e) {
      console.warn('ndryshoLibrin dështoi', e);
      if (gjalle.current) setGabimi(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : GABIM_EMRI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  };

  // Beside buttons that stand still, what is missing is said in the place of the name of its field, so it takes no room from the field itself.
  const teFusha = qendrojne && gabimi === TITULLI_BOSH;
  const butonat = (
    <>
      {gabimi !== null && !teFusha && <Njoftimi tekst={gabimi} />}
      <Cifti>
        <Butoni tekst="Anulo" onPress={() => { if (zeneRef.current) return; hiqDraftin('emri', liber.id); p.onMbyll(); }} caktivizuar={zene} />
        <Butoni tekst={zene ? 'Po ruhet…' : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={() => void ruaj()} zene={zene} />
      </Cifti>
    </>
  );
  return (
    <Fleta
      onMbyll={() => { if (!zeneRef.current) p.onMbyll(); }}
      titulli="Titulli dhe autori"
      tastiera
      fundi={qendrojne ? butonat : undefined}
    >
      <View style={s.fusha}>
        {teFusha ? <Text style={[faqja.vogel, s.gabim]} accessibilityRole="alert">{gabimi}</Text> : <Text style={faqja.vogel}>Titulli</Text>}
        <TextInput
          ref={ipari} value={titulli} onChangeText={(t) => { setTShkruar(t); mbaj(t, aShkruar); }} maxLength={GJATESIA_MAKS_TITULLIT} accessibilityLabel="Titulli i librit"
          editable={!zene} autoFocus selectTextOnFocus={drafti === null} autoCorrect={false} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => tjetri.current?.focus()} style={faqja.fusheTeksti}
        />
      </View>
      <View style={s.fusha}>
        <Text style={faqja.vogel}>Autori</Text>
        <TextInput
          ref={tjetri} value={autori} onChangeText={(a) => { setAShkruar(a); mbaj(tShkruar, a); }} maxLength={GJATESIA_MAKS_AUTORIT} accessibilityLabel="Autori i librit" placeholder="Nëse e di" placeholderTextColor={NGJYRA.vijeZbehte}
          editable={!zene} autoCorrect={false} autoCapitalize="words" returnKeyType="done" onSubmitEditing={() => void ruaj()} style={faqja.fusheTeksti}
        />
      </View>
      {drafti !== null && gabimi === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
      {!qendrojne && butonat}
    </Fleta>
  );
}

const s = StyleSheet.create({ fusha: { gap: HAPESIRA.xs + 2 }, gabim: { color: NGJYRA.gabim } });
