import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { BackHandler, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { GabimDepoje, GJATESIA_MAKS_VEPRIMIT, type Depo } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Id, Kur, Plan } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import type { ZgjedhjaEAfatit } from '../kontrata/ndihmese';
import { Butoni, Cipa, Fleta, Njoftimi, PikaEBojes, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, NGJYRA_E_VENDIT, PREKJA_MIN, SHKRONJA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import {
  AFATET, GABIM_VEPRIMI, U_SHTUA_TE_RRUGA, afatiPerRuajtje, dataEAfatit, mbrapaNeFleteVeprimi, zgjedhjaFillestare,
} from './logjika';
import { renditjaMbiTastiere, tekstiIVeprimeveTeTjera } from './logjikaERruges';
import { emriIVendit } from './logjikaEVendeve';
import { CiftiMbiTastiere, useVendiMbiTastiere } from './mbiTastiere';

const KOHA_E_KONFIRMIMIT_MS = 900;

const afatiIDraftit = (a: string | undefined): ZgjedhjaEAfatit | 'mbaj' | null => (a === 'mbaj' ? a : AFATET.find((x) => x.z === a)?.z ?? null);

/** The shared "Ktheje në veprim" sheet. New action: pass `ide`. Edit: pass `plan` too (text and deadline start from it; saving calls ndryshoPlanin).
 *  `vendi` is null when
 *  the sentence is no longer in Thesari. It draws its own backdrop and handles Android back itself (rule 15). `onRuajtur` fires right after a save; `onMbyll` when the sheet should go away. */
export function FletaEVeprimit(p: {
  depo: Depo; ide: { id: Id; teksti: string; vendi: Vendi | null }; plan?: Plan; onMbyll: () => void; onRuajtur?: () => void;
}): JSX.Element {
  const { depo, ide, plan, onMbyll, onRuajtur } = p;
  // What was being written when the sheet last went away, with the deadline chosen for it.
  const llojiIDraftit = plan ? 'plani' : 'veprimi', idEDraftit = plan ? plan.id : ide.id;
  const [drafti] = useState(() => merrDraftin(llojiIDraftit, idEDraftit));
  const [teksti, setTeksti] = useState(drafti?.teksti ?? plan?.veprimi ?? '');
  const [tani] = useState(() => new Date()); // for the chip that stands chosen; a chosen one is counted from the moment of "Ruaj"
  const [zgjedhja, setZgjedhja] = useState<ZgjedhjaEAfatit | 'mbaj'>(() => afatiIDraftit(drafti?.afati) ?? (plan ? zgjedhjaFillestare(plan.afati, tani) : 'javen'));
  const [prekur, setPrekur] = useState(afatiIDraftit(drafti?.afati) !== null);
  const afatiPaChip = plan !== undefined && plan.afati !== null && zgjedhjaFillestare(plan.afati, tani) === 'mbaj' ? dataEAfatit(plan.afati, tani) : '';
  const vendiIFletes = useVendiMbiTastiere();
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

  /** The actions this sentence already has, said once beside a new one. It comes before the first letter or not at all: later it would push the
   *  field away from under the writing. A failed read says nothing. */
  const [teTjerat, setTeTjerat] = useState<string | null>(null);
  const shkruar = useRef(false);
  const iRi = plan === undefined;
  useEffect(() => {
    if (!iRi) return undefined;
    let vlen = true;
    (async () => {
      const t = tekstiIVeprimeveTeTjera(await depo.listoPlanet(), ide.id);
      if (vlen && !shkruar.current) setTeTjerat(t);
    })().catch((e: unknown) => console.warn('veprimet e fjalisë', e));
    return () => { vlen = false; };
  }, [depo, ide.id, iRi]);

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

  const ndryshoTekstin = (t: string) => { shkruar.current = true; setTeksti(t); mbajDraftin(llojiIDraftit, idEDraftit, { teksti: t, ...(prekur ? { afati: zgjedhja } : {}) }, plan?.veprimi ?? null); };
  const ndryshoAfatin = (z: ZgjedhjaEAfatit | 'mbaj') => { setZgjedhja(z); setPrekur(true); mbajDraftin(llojiIDraftit, idEDraftit, { teksti, afati: z }, plan?.veprimi ?? null); };
  const anulo = () => { if (zeneRef.current) return; hiqDraftin(llojiIDraftit, idEDraftit); onMbyll(); };

  const ruaj = useCallback(async () => {
    if (zeneRef.current) return;
    if (teksti.trim() === '') { setGabimi('Shkruaj çfarë do të bësh.'); return; }
    zeneRef.current = true;
    setZene(true);
    setGabimi(null);
    try {
      const afati: Kur | null = afatiPerRuajtje(zgjedhja, prekur || !plan, plan?.afati ?? null, new Date()); // "Sot" is the day of this touch, also when the sheet stood open overnight
      if (plan) await depo.ndryshoPlanin(plan.id, { veprimi: teksti, afati });
      else await depo.shtoPlan({ ideId: ide.id, veprimi: teksti, afati });
      hiqDraftin(llojiIDraftit, idEDraftit);
      if (!gjalle.current) return;
      onRuajtur?.();
      if (plan) { onMbyll(); return; }
      setRuajtur(true);
      thuaj(U_SHTUA_TE_RRUGA);
      kohez.current = setTimeout(() => { if (gjalle.current) onMbyll(); }, KOHA_E_KONFIRMIMIT_MS);
    } catch (e) {
      console.warn('Veprimi nuk u ruajt', e);
      if (gjalle.current) setGabimi(e instanceof GabimDepoje && e.mesazhi ? e.mesazhi : GABIM_VEPRIMI);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  }, [depo, ide.id, plan, teksti, zgjedhja, prekur, onMbyll, onRuajtur, llojiIDraftit, idEDraftit]);

  if (ruajtur) {
    return <Fleta onMbyll={mbyll} tastiera><Text style={s.konfirmim} accessibilityRole="alert">{U_SHTUA_TE_RRUGA}</Text></Fleta>;
  }
  // With the keyboard up the field stays in sight: when the room is short, the place and the line about the other actions go under the choices.
  const emriVendit = ide.vendi === null ? null : emriIVendit(ide.vendi);
  const r = renditjaMbiTastiere(vendiIFletes, { fusha: { rreshta: 1, min: PREKJA_MIN }, titulli: { min: 2, maks: teTjerat !== null ? 3 : 4 }, sqarimet: [emriVendit, teTjerat].filter((t) => t !== null), gabimi });
  const sqarimet = (
    <>
      {ide.vendi !== null && <View style={s.vendi}><PikaEBojes ngjyra={NGJYRA_E_VENDIT[ide.vendi]} /><Text style={faqja.vogel}>{emriVendit}</Text></View>}
      {teTjerat !== null && <Shpjegim>{teTjerat}</Shpjegim>}
    </>
  );
  return (
    <Fleta
      onMbyll={mbyll}
      titulli={ide.teksti}
      rreshtaMaks={r.rreshta}
      tastiera
      fundi={(
        <>
          {gabimi !== null && <Njoftimi tekst={gabimi} />}
          <CiftiMbiTastiere krah={r.krah}>
            <Butoni tekst="Anulo" onPress={anulo} caktivizuar={zene} />
            <Butoni tekst={zene ? 'Po ruhet…' : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={() => void ruaj()} zene={zene} />
          </CiftiMbiTastiere>
        </>
      )}
    >
      {r.siper && sqarimet}
      <TextInput
        value={teksti}
        onChangeText={ndryshoTekstin}
        maxLength={GJATESIA_MAKS_VEPRIMIT}
        placeholder="Çfarë do të bësh?"
        placeholderTextColor={NGJYRA.vijeZbehte}
        accessibilityLabel="Çfarë do të bësh?"
        editable={!zene}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void ruaj()}
        style={faqja.fusheTeksti}
      />
      <View style={faqja.cipat} accessibilityRole="radiogroup">
        {afatiPaChip !== '' ? (
          <Cipa tekst={`Deri më ${afatiPaChip}`} etiketa={`Afati aktual, ${afatiPaChip}`} zgjedhur={zgjedhja === 'mbaj'} caktivizuar={zene} onPress={() => ndryshoAfatin('mbaj')} />
        ) : null}
        {AFATET.map(({ z, emri }) => (
          <Cipa key={z} tekst={emri} etiketa={`Afati: ${emri}`} zgjedhur={z === zgjedhja} caktivizuar={zene} onPress={() => ndryshoAfatin(z)} />
        ))}
      </View>
      {!r.siper && sqarimet}
      {drafti !== null && gabimi === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
    </Fleta>
  );
}

const s = StyleSheet.create({
  vendi: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.s },
  konfirmim: { color: NGJYRA.vije, fontFamily: SHKRONJA.serif, fontSize: SHKRONJA.madhesi.l, lineHeight: 28, textAlign: 'center', paddingVertical: HAPESIRA.xl },
});
