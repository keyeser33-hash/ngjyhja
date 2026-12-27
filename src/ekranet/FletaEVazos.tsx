import { useMemo, useState, type JSX } from 'react';
import { View } from 'react-native';
import type { LiberNeRaft } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Id } from '../kontrata/modeli';
import { Butoni, Cifti, Fleta, Njoftimi, Pyetja, Rresht, Shpjegim } from '../kontrata/pamja';
import type { VazoNeFushe } from '../kontrata/plani';
import { thuaj } from '../kontrata/zeri';
import { TITULLI_BOSH } from './FletaEEmrit';
import { FushatEEmrit } from './FushatEEmrit';
import { LibratPaVend } from './LibratPaVend';
import {
  MESAZHET_E_PLANIT, ePerMeVone, gjendjaEVazos, kaLiberNeRaft, konfirmimiIHeqjesSeVazos, libraPaVend, titulliIPastruar, titulliIVazos,
} from './logjikaEPlanit';

export type HapiIVazos = 'veprime' | 'lidh' | 'emri' | 'hiq';

/** The "⋯" sheet of a book in the plan. A title that waits for its book can be given one from the shelf (rule 208) and, while it is only the
 *  reader's own words, written again. The screen does every write and keeps the step, for Android back. */
export function FletaEVazos(p: {
  vf: VazoNeFushe; hapi: HapiIVazos; vazot: readonly VazoNeFushe[]; libra: readonly LiberNeRaft[]; harta: ReadonlyMap<Id, LiberNeRaft>; zene: boolean; gabimi: string | null;
  onHapi: (h: HapiIVazos) => void; onMbyll: () => void; onZhvendos: () => void; onHiq: () => void;
  onMbaro: (lexuar: boolean) => void; onLidh: (l: LiberNeRaft) => void; onTelefoni: () => void; onEmri: (titulli: string, autori: string | null) => void;
}): JSX.Element {
  const { vf, hapi, harta, libra, zene } = p;
  const titulli = titulliIVazos(vf, harta);
  const kaLiber = kaLiberNeRaft(vf, harta);
  const lexuar = gjendjaEVazos(vf, harta).lloji === 'lexuar';
  const paVend = useMemo(() => libraPaVend(libra, p.vazot), [libra, p.vazot]);
  const gabimi = p.gabimi !== null ? <Njoftimi tekst={p.gabimi} /> : null;

  // The words being written stay here, above what each step draws anew, and in the draft for when the sheet goes away (rule 118).
  const { vazo } = vf;
  const autoriTani = vazo.autori ?? '';
  const [drafti] = useState(() => merrDraftin('emri', vazo.id));
  const [draftKthyer, setDraftKthyer] = useState(drafti !== null);
  const [tShkruar, setTShkruar] = useState<string | null>(drafti && !drafti.vetemAutori ? drafti.teksti : null);
  const [aShkruar, setAShkruar] = useState<string | null>(drafti?.autori ?? null);
  const [kerkohet, setKerkohet] = useState(false);
  const shkruaj = (t: string | null, a: string | null): void => {
    setTShkruar(t); setAShkruar(a); setKerkohet(false);
    // An emptied title is no draft, but the author beside it may be.
    const meTitull = t !== null && t.trim() !== '' && t !== vazo.titulli, meAutor = a !== null && a !== autoriTani;
    mbajDraftin('emri', vazo.id, { teksti: meTitull ? t : vazo.titulli, ...(meTitull ? {} : { vetemAutori: true }), ...(meAutor ? { autori: a } : {}) }, meAutor ? null : vazo.titulli);
  };
  const ruaj = (): void => {
    const t0 = titulliIPastruar(tShkruar ?? vazo.titulli), a0 = (aShkruar ?? autoriTani).trim();
    if (t0 === '') { setKerkohet(true); thuaj(TITULLI_BOSH); return; }
    p.onEmri(t0, a0 === '' ? null : a0);
  };
  /** "Mbrapa" gives up what was typed on purpose; Android back and a touch beside the sheet do not come through here. */
  const kthehu = (): void => {
    if (hapi === 'emri') { hiqDraftin('emri', vazo.id); setTShkruar(null); setAShkruar(null); setKerkohet(false); setDraftKthyer(false); }
    p.onHapi('veprime');
  };

  return (
    <Fleta onMbyll={p.onMbyll} titulli={hapi === 'hiq' ? undefined : hapi === 'emri' ? 'Titulli dhe autori' : titulli} rreshtaMaks={5} hapi={hapi} tastiera fundi={hapi === 'hiq' ? (
      <>
        {gabimi}
        <Cifti>
          <Butoni tekst="Anulo" onPress={p.onMbyll} caktivizuar={zene} />
          <Butoni tekst={zene ? 'Po hiqet…' : 'Hiqe'} etiketa="Hiqe nga fusha" lloji="rrezik" zene={zene} onPress={p.onHiq} />
        </Cifti>
      </>
    ) : (
      <>
        {gabimi}
        <Butoni tekst={hapi === 'veprime' ? 'Anulo' : 'Mbrapa'} onPress={hapi === 'veprime' ? p.onMbyll : kthehu} caktivizuar={zene} />
      </>
    )}>
      {hapi === 'veprime' && (
        <View>
          {kaLiber && <Rresht ikona="po" titulli={lexuar ? MESAZHET_E_PLANIT.paMbaruar : MESAZHET_E_PLANIT.mbarove} caktivizuar={zene} onPress={() => p.onMbaro(!lexuar)} />}
          {!kaLiber && <Rresht ikona="biblioteka" titulli={MESAZHET_E_PLANIT.zgjidhLibrin} shigjete caktivizuar={zene} onPress={() => p.onHapi('lidh')} />}
          {ePerMeVone(vf, harta) && <Rresht ikona="ndrysho" titulli="Ndrysho titullin" shigjete caktivizuar={zene} onPress={() => p.onHapi('emri')} />}
          <Rresht ikona="plani" titulli="Zhvendose" caktivizuar={zene} onPress={p.onZhvendos} />
          <Rresht ikona="hiq" titulli="Hiqe nga fusha" rrezik caktivizuar={zene} onPress={() => p.onHapi('hiq')} />
        </View>
      )}
      {hapi === 'lidh' && (
        <>
          {paVend.length > 0 && <Shpjegim>{`${MESAZHET_E_PLANIT.zgjidhLibrin}.`}</Shpjegim>}
          <LibratPaVend libra={paVend} raftiBosh={libra.length === 0} zene={zene} etiketa={(x) => `Zgjidh «${x}»`} onLiber={p.onLidh} onTelefoni={p.onTelefoni} />
        </>
      )}
      {hapi === 'emri' && (
        <>
          <FushatEEmrit emrat titulli={tShkruar ?? vazo.titulli} autori={aShkruar ?? autoriTani} zene={zene} onRuaj={ruaj} onTitulli={(t) => shkruaj(t, aShkruar)} onAutori={(a) => shkruaj(tShkruar, a)} />
          {kerkohet ? <Njoftimi tekst={TITULLI_BOSH} /> : draftKthyer && p.gabimi === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
          <Butoni tekst={zene ? MESAZHET_E_PLANIT.poRuhet : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={ruaj} zene={zene} />
        </>
      )}
      {hapi === 'hiq' && <Pyetja tekst={konfirmimiIHeqjesSeVazos(titulli, kaLiber)} />}
    </Fleta>
  );
}
