import { useCallback, useEffect, useRef, useState, type JSX } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';
import { VERSIONI_I_APLIKACIONIT } from '../kontrata/aplikacioni';
import type { GabimIShenuar, RegjistriIGabimeve } from '../kontrata/gabimet';
import { Butoni, Cifti, Gabimi, Njoftimi, faqja } from '../kontrata/pamja';
import { HAPESIRA } from '../kontrata/tema';
import { thuaj } from '../kontrata/zeri';
import {
  DERGO_LISTEN, FSHI_LISTEN, GABIME_NE_EKRAN, GABIM_FSHIRJA, GABIM_LISTA, LISTA_U_FSHI, PA_GABIME, rreshtiIGabimit, tekstiPerTuDerguar, titulliIGabimeve,
} from './logjikaEGabimeve';

const GABIM_DERGIMI = Platform.OS === 'web' ? 'Lista dërgohet vetëm nga telefoni.' : 'Lista nuk u dërgua. Provo përsëri.';

/** The errors the app wrote down, under "Për provën": they leave the phone only when "Dërgo listën" is touched (rule 139). */
export function ListaEGabimeve(p: { gabimet: RegjistriIGabimeve }): JSX.Element | null {
  const { gabimet } = p;
  const [lista, setLista] = useState<GabimIShenuar[] | 'gabim' | null>(null);
  const [mesazhi, setMesazhi] = useState<string | null>(null);
  const [zene, setZene] = useState(false);
  const zeneRef = useRef(false);
  const gjalle = useRef(true);
  useEffect(() => { gjalle.current = true; return () => { gjalle.current = false; }; }, []);

  const lexo = useCallback(async () => {
    try {
      const l = await gabimet.lista();
      if (gjalle.current) setLista(l);
    } catch (e) {
      console.warn('lista e gabimeve', e);
      if (gjalle.current) setLista('gabim');
    }
  }, [gabimet]);
  useEffect(() => { void lexo(); }, [lexo]);

  if (lista === null) return null; // a local read of a moment
  if (lista === 'gabim') return <Gabimi tekst={GABIM_LISTA} onProvo={() => void lexo()} />;
  if (lista.length === 0) return <Text style={faqja.vogel}>{PA_GABIME}</Text>;

  const dergo = () => {
    setMesazhi(null);
    Share.share({ message: tekstiPerTuDerguar(lista, VERSIONI_I_APLIKACIONIT, `${Platform.OS} ${Platform.Version ?? ''}`.trim()) }).catch((e: unknown) => {
      if (e instanceof Error && e.name === 'AbortError') return; // a browser says so when the list is closed
      console.warn('Share dështoi', e);
      if (gjalle.current) setMesazhi(GABIM_DERGIMI);
    });
  };
  const fshi = async () => {
    if (zeneRef.current) return;
    zeneRef.current = true;
    setZene(true); setMesazhi(null);
    try {
      await gabimet.pastro();
      if (!gjalle.current) return;
      thuaj(LISTA_U_FSHI);
      await lexo();
    } catch (e) {
      console.warn('lista nuk u fshi', e);
      if (gjalle.current) setMesazhi(GABIM_FSHIRJA);
    } finally {
      zeneRef.current = false;
      if (gjalle.current) setZene(false);
    }
  };

  return (
    <View style={s.lista}>
      <Text style={faqja.teksti}>{titulliIGabimeve(lista.length)}</Text>
      {lista.slice(0, GABIME_NE_EKRAN).map((g, j) => <Text key={`${g.kur}-${j}`} style={faqja.vogel}>{rreshtiIGabimit(g)}</Text>)}
      {mesazhi !== null && <Njoftimi tekst={mesazhi} />}
      <Cifti>
        <Butoni tekst={DERGO_LISTEN} onPress={dergo} caktivizuar={zene} />
        <Butoni tekst={FSHI_LISTEN} onPress={() => void fshi()} zene={zene} />
      </Cifti>
    </View>
  );
}

const s = StyleSheet.create({ lista: { gap: HAPESIRA.s } });
