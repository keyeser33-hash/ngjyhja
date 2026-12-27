import type { JSX } from 'react';
import { View } from 'react-native';
import type { LiberNeRaft } from '../kontrata/depo';
import { Butoni, Rresht, Shpjegim } from '../kontrata/pamja';
import { MESAZHET_E_PLANIT } from './logjikaEPlanit';

/** The books of the shelf that have no place in the plan, to pick one. When there is none left the sheet is no dead end: a book can come from the
 *  phone to this very place. */
export function LibratPaVend(p: {
  libra: readonly LiberNeRaft[]; /** Nothing on the shelf at all. */ raftiBosh: boolean; zene: boolean;
  /** What a touch does, for the screen reader: "Shto «X»". */ etiketa: (titulli: string) => string;
  onLiber: (l: LiberNeRaft) => void; onTelefoni: () => void;
}): JSX.Element {
  if (p.libra.length === 0) {
    return (
      <>
        <Shpjegim>{p.raftiBosh ? MESAZHET_E_PLANIT.raftiPaLibra : MESAZHET_E_PLANIT.boshRafti}</Shpjegim>
        <Butoni tekst={p.zene ? MESAZHET_E_PLANIT.poShtohet : MESAZHET_E_PLANIT.ngaTelefoni} etiketa={MESAZHET_E_PLANIT.ngaTelefoni} ikona="plus" zene={p.zene} onPress={p.onTelefoni} />
      </>
    );
  }
  return (
    <View>
      {p.libra.map((l) => (
        <Rresht
          key={l.liber.id} serif titulli={l.liber.titulli} nentitulli={l.liber.autori} caktivizuar={p.zene} onPress={() => p.onLiber(l)}
          etiketa={[p.etiketa(l.liber.titulli), l.liber.autori?.trim()].filter(Boolean).join(', ')}
        />
      ))}
    </View>
  );
}
