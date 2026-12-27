import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { ActivityIndicator, BackHandler, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Depo, SkedarIZgjedhur } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import { skedariNgaLidhja } from '../kontrata/mberritja';
import type { Id } from '../kontrata/modeli';
import type { LajmiPerFiguren } from '../kontrata/navigimi';
import { Butoni, Cifti, Fleta, Pyetja, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA, NGJYRA, PERMBAJTJA_MAKS, RREZE } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import { GABIM_LEXIMI, arsyejaE, fjaliaEDeshtimeve, fjaliaEShtimit } from './logjikaEBibliotekes';

const PO_HAPET = 'Po hapet libri…';
const GABIM_HAPJE = 'Libri nuk u hap. Provo përsëri.';
/** What still works when the store could not read the file at all; for every other reason (not a book, too large, locked, a full phone) it would
 *  only be a needless walk. */
const RRUGA_TJETER = 'Ruaje skedarin në telefon, pastaj shtoje te Biblioteka.';
/** A small file is in before this; a sign that only flashes is worse than none. */
const PRITJA_MS = 350;

/** The books without a file. Asked before a file goes in: afterwards nothing tells the one that was waiting for it from one that was there already. */
async function qePresinSkedarin(depo: Depo): Promise<ReadonlySet<Id>> {
  try { return new Set((await depo.listoLibrat()).filter((x) => eshtePaSkedar(x.liber)).map((x) => x.liber.id)); }
  catch (e) { console.warn('listoLibrat dështoi', e); return new Set(); }
}

/** A file that another app opens with Ngjyhja (rule 123): it goes on the shelf, or is found there, and opens. It shows itself over any place,
 *  also over an open book, and only while there is something to say. Lives as long as the shell, so an address that arrives before the store is
 *  open waits here. */
export function MberritjaELibrit(p: { depo: Depo | null; /** The shelf did not open. */ gabimiIRaftit: string | null; onProvoRaftin: () => void; onHap: (liberId: Id) => void;
  /** The last file that was dealt with. Kept outside: after a fall of the whole app this is mounted again, and Android still gives the same address. */ nisja?: { marre: string | null };
  /** A book let go with Android's back has reached the shelf, or failed to: it does not open by itself any more, the shell says it (rule 204). */ onLajmi?: (l: LajmiPerFiguren) => void }): JSX.Element | null {
  const { depo, gabimiIRaftit } = p;
  const [skedari, setSkedari] = useState<SkedarIZgjedhur | null>(null);
  const [gabimi, setGabimi] = useState<{ mesazhi: string; ndihme: boolean } | null>(null);
  const [dukshem, setDukshem] = useState(false);
  const onHap = useRef(p.onHap);
  onHap.current = p.onHap;
  const onLajmi = useRef(p.onLajmi);
  onLajmi.current = p.onLajmi;
  const nisja = useRef(p.nisja);
  const { bottom } = useSafeAreaInsets();
  const gjalle = useRef(true);
  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    let gjalle = true, erdhi = false;
    // The same file again, while it still goes in, is one file.
    const merr = (url: string | null | undefined) => { const s = skedariNgaLidhja(url); if (gjalle && s) { erdhi = true; setGabimi(null); setSkedari((x) => (x?.uri === s.uri ? x : s)); } };
    const d = Linking.addEventListener('url', (e) => merr(e.url));
    // The address the app started with. One that arrived meanwhile is newer (and may be this very one).
    Linking.getInitialURL().then((url) => { if (!erdhi && skedariNgaLidhja(url)?.uri !== nisja.current?.marre) merr(url); }, (e: unknown) => console.warn('getInitialURL', e));
    return () => { gjalle = false; d.remove(); };
  }, []);

  /** The file in hand is done with: opened, refused, or let go by the reader. */
  const mbaro = useCallback(() => { if (nisja.current && skedari) nisja.current.marre = skedari.uri ?? null; setSkedari(null); }, [skedari]);

  // Two files in a row: both go on the shelf, the last one opens. One that was let go, or overtaken by the next, does not open by itself any more:
  // the shell says that it is on the shelf, or that it did not come.
  useEffect(() => {
    if (!skedari || !depo) return undefined;
    let iFundit = true;
    const prisnin = qePresinSkedarin(depo);
    depo.pranoSkedarin(skedari).then(
      async ({ liber, iRi }) => {
        if (iFundit) { mbaro(); onHap.current(liber.id); return; }
        const priste = !iRi && (await prisnin).has(liber.id), t = [liber.titulli];
        if (gjalle.current) onLajmi.current?.({ teksti: fjaliaEShtimit({ rinj: iRi ? t : [], lidhur: priste ? t : [], ishin: iRi || priste ? [] : t, deshtuan: [], liber }), gabim: false });
      },
      (e: unknown) => {
        const arsyeja = arsyejaE(e);
        if (!iFundit) { if (gjalle.current) onLajmi.current?.({ teksti: fjaliaEDeshtimeve([{ emri: skedari.emri, arsyeja }]), gabim: true }); return; }
        const mesazhi = arsyeja ?? GABIM_HAPJE;
        mbaro();
        setGabimi({ mesazhi, ndihme: arsyeja === null || arsyeja === GABIM_LEXIMI });
      },
    );
    return () => { iFundit = false; };
  }, [skedari, depo, mbaro]);

  const pret = skedari !== null && gabimiIRaftit === null;
  useEffect(() => {
    if (!pret) { setDukshem(false); return undefined; }
    const k = setTimeout(() => { setDukshem(true); thuaj(PO_HAPET); }, PRITJA_MS);
    return () => clearTimeout(k);
  }, [pret]);

  const raftiNukUHap = skedari !== null && gabimiIRaftit !== null;
  const fleta = gabimi !== null || raftiNukUHap;
  const mbyll = useCallback(() => { setGabimi(null); mbaro(); }, [mbaro]);
  // Android back closes the message, and stops waiting for a book that takes too long (it still goes on the shelf).
  useEffect(() => {
    if ((!fleta && !dukshem) || Platform.OS === 'web') return undefined;
    const ab = BackHandler.addEventListener('hardwareBackPress', () => { mbyll(); return true; });
    return () => ab.remove();
  }, [fleta, dukshem, mbyll]);

  if (fleta) {
    return (
      <Fleta
        onMbyll={mbyll}
        fundi={raftiNukUHap
          ? <Cifti><Butoni tekst="Anulo" onPress={mbyll} /><Butoni tekst="Provo përsëri" lloji="kryesor" onPress={p.onProvoRaftin} /></Cifti>
          : <Butoni tekst="Mbyll" onPress={mbyll} />}
      >
        <Pyetja tekst={gabimi?.mesazhi ?? gabimiIRaftit ?? GABIM_HAPJE} />
        {gabimi?.ndihme && <Shpjegim>{RRUGA_TJETER}</Shpjegim>}
      </Fleta>
    );
  }
  if (!dukshem) return null;
  return (
    <View style={[s.mbulesa, { paddingBottom: HAPESIRA.xxl + bottom }]} accessibilityViewIsModal>
      <View style={s.shenja} accessibilityRole="alert"><ActivityIndicator color={NGJYRA.vije} /><Text style={[faqja.teksti, s.tekst]}>{PO_HAPET}</Text></View>
    </View>
  );
}

const s = StyleSheet.create({
  // Over everything: a touch must not open another place while this one is on its way. Clear of the phone's own bar below, too.
  mbulesa: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', padding: HAPESIRA.l, backgroundColor: NGJYRA.xham },
  shenja: { flexDirection: 'row', alignItems: 'center', gap: HAPESIRA.m, width: '100%', maxWidth: PERMBAJTJA_MAKS, alignSelf: 'center', padding: HAPESIRA.l, borderRadius: RREZE.l, borderWidth: 1, borderColor: NGJYRA.vijeHolle, backgroundColor: NGJYRA.nateLart },
  tekst: { flexShrink: 1 },
});
