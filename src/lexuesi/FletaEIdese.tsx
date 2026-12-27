// One caught sentence of the book that is open: another place, a note, or away with it, without leaving the page (rule 133). It opens from the
// list of this book's ideas. The words themselves are corrected in Thesari.
import type { JSX } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Vendi } from '../kontrata/mesazhet';
import type { Ide } from '../kontrata/modeli';
import { VENDET } from '../kontrata/ndihmese';
import { Butoni, Cifti, Cipa, Fleta, Njoftimi, Pyetja, Rresht, Shpjegim, faqja } from '../kontrata/pamja';
import { HAPESIRA } from '../kontrata/tema';
import { ngjyraEVendit, pyetjaEHeqjes } from './logjika';

export function FletaEIdese(p: {
  ide: Ide; /** The question before it is taken away. */ pyet: boolean; zene: boolean; gabimi: string | null;
  onVendi: (v: Vendi) => void; onShenim: () => void; onHiq: () => void; onPoHiqe: () => void; onMbyll: () => void;
}): JSX.Element {
  const gabimi = p.gabimi !== null && <Njoftimi tekst={p.gabimi} />;
  if (p.pyet) {
    return (
      <Fleta onMbyll={p.onMbyll} hapi="pyetja" fundi={(
        <>
          {gabimi}
          <Cifti>
            <Butoni tekst="Anulo" testID="btn-anulo-heqjen" onPress={p.onMbyll} caktivizuar={p.zene} />
            <Butoni tekst={p.zene ? 'Po hiqet…' : 'Hiqe'} etiketa="Hiqe" lloji="rrezik" testID="btn-po-hiqe" onPress={p.onPoHiqe} zene={p.zene} />
          </Cifti>
        </>
      )}>
        <Pyetja tekst={pyetjaEHeqjes(p.ide)} />
      </Fleta>
    );
  }
  return (
    <Fleta onMbyll={p.onMbyll} titulli={p.ide.teksti} hapi="veprimet" fundi={<>{gabimi}<Butoni tekst="Mbyll" testID="btn-mbyll-idene" onPress={p.onMbyll} /></>}>
      <View style={s.vendi}>
        <Text style={faqja.vogel}>Ku jeton</Text>
        <View style={faqja.cipat} accessibilityRole="radiogroup">
          {VENDET.map((v) => (
            <Cipa key={v.vendi} tekst={v.emri} etiketa={`Vendi: ${v.emri}`} boja={ngjyraEVendit(v.vendi)} zgjedhur={v.vendi === p.ide.vendi} caktivizuar={p.zene} onPress={() => p.onVendi(v.vendi)} />
          ))}
        </View>
      </View>
      <View>
        <Rresht ikona="shenimi" titulli={p.ide.shenimi ? 'Ndrysho shënimin' : 'Shto shënim'} testID="btn-shenimi-i-idese" caktivizuar={p.zene} onPress={p.onShenim} />
        <Rresht ikona="hiq" titulli="Hiqe" etiketa="Hiqe fjalinë" rrezik testID="btn-hiqe-idene" caktivizuar={p.zene} onPress={p.onHiq} />
      </View>
      <Shpjegim>Fjalët e saj ndryshohen te Thesari.</Shpjegim>
    </Fleta>
  );
}

const s = StyleSheet.create({ vendi: { gap: HAPESIRA.s } });
