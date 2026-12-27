import { useMemo, useState, type JSX } from 'react';
import { View } from 'react-native';
import type { LiberNeRaft } from '../kontrata/depo';
import { DRAFTI_U_KTHYE, hiqDraftin, mbajDraftin, merrDraftin } from '../kontrata/draftet';
import type { Id } from '../kontrata/modeli';
import { Butoni, Fleta, Njoftimi, Rresht, Shpjegim } from '../kontrata/pamja';
import { fushaMeKod, type KodiFushes, type VazoNeFushe } from '../kontrata/plani';
import { emriIGjuhes, type LiberFalas, type SeksionIRaftit } from '../kontrata/rafti';
import { thuaj } from '../kontrata/zeri';
import { TITULLI_BOSH } from './FletaEEmrit';
import { FushatEEmrit } from './FushatEEmrit';
import { LibratPaVend } from './LibratPaVend';
import { RreshtiILibrit } from './RreshtiILibrit';
import { NDALO } from './logjikaEShkarkimit';
import { mundetPerseri, rreshtiAutorGjuhe, type ShkarkimiIKartes } from './logjikaERaftit';
import { MESAZHET_E_PLANIT, falasPerFushe, hartaEBurimeve, kaKuruarPerFushe, libraPaVend, tekstiBoshFalas, titulliIPastruar } from './logjikaEPlanit';

export type HapiIShtimit = 'zgjedh' | 'raft' | 'vone' | 'falas';
/** Under what the unfinished title of a place waits (rule 118). */
export const celesiIDraftitVone = (fusha: KodiFushes, nendarja: string): Id => `${fusha}|${nendarja}`;

/** "+ Shto" in a subdivision: three ways to put a book there. The screen does every write and keeps the step, for Android back; what was typed
 *  stays here, above what each step draws anew, and in the draft for when the sheet goes away. */
export function FletaEShtimit(p: {
  fusha: KodiFushes; nendarja: string; hapi: HapiIShtimit; vazot: readonly VazoNeFushe[]; libra: readonly LiberNeRaft[]; harta: ReadonlyMap<Id, LiberNeRaft>;
  kuruar: readonly SeksionIRaftit[]; zene: boolean; gabimi: string | null; shkarkimi: (celesi: string) => ShkarkimiIKartes | undefined;
  onHapi: (h: HapiIShtimit) => void; onMbyll: () => void;
  onRaft: (l: LiberNeRaft) => void; onTelefoni: () => void; onVone: (titulli: string, autori: string | null) => void;
  onShkarko: (l: LiberFalas) => void; onNdalo: (celesi: string) => void;
}): JSX.Element {
  const { fusha, nendarja, hapi, vazot, libra, harta, kuruar, zene } = p;
  const celesi = celesiIDraftitVone(fusha, nendarja);
  const [drafti] = useState(() => merrDraftin('vone', celesi));
  const [draftKthyer, setDraftKthyer] = useState(drafti !== null);
  const [titulli, setTitulli] = useState(drafti === null || drafti.vetemAutori ? '' : drafti.teksti);
  const [autori, setAutori] = useState(drafti?.autori ?? '');
  const [kerkohet, setKerkohet] = useState(false);
  const emriINendarjes = fushaMeKod(fusha)?.nendarjet.find((x) => x.kodi === nendarja)?.emri ?? '';
  const paVend = useMemo(() => libraPaVend(libra, vazot), [libra, vazot]);
  const falas = useMemo(() => falasPerFushe(kuruar, fusha, vazot, harta, nendarja), [kuruar, fusha, vazot, harta, nendarja]);
  const neRaft = useMemo(() => hartaEBurimeve(libra), [libra]);
  const kaKuruar = useMemo(() => kaKuruarPerFushe(kuruar, fusha), [kuruar, fusha]);
  const mbrapa = hapi !== 'zgjedh';

  const shkruaj = (t: string, a: string): void => {
    setTitulli(t); setAutori(a); setKerkohet(false);
    // An author alone is a draft too; a draft with no text of its own would be let go, so it repeats the author there.
    const vetemAutori = t.trim() === '';
    mbajDraftin('vone', celesi, { teksti: vetemAutori ? a : t, ...(vetemAutori ? { vetemAutori: true } : {}), ...(a !== '' ? { autori: a } : {}) }, null);
  };
  /** The one save path, for the button and for the keyboard: an empty title is said out loud both ways. */
  const ruaj = (): void => {
    const t0 = titulliIPastruar(titulli);
    if (t0 === '') { setKerkohet(true); thuaj(TITULLI_BOSH); return; }
    p.onVone(t0, autori.trim() === '' ? null : autori.trim());
  };
  /** "Mbrapa" gives up what was typed on purpose; Android back and a touch beside the sheet do not come through here. */
  const kthehu = (): void => {
    if (hapi === 'vone') { hiqDraftin('vone', celesi); setTitulli(''); setAutori(''); setKerkohet(false); setDraftKthyer(false); }
    p.onHapi('zgjedh');
  };

  return (
    <Fleta onMbyll={p.onMbyll} titulli={`Shto te ${emriINendarjes}`} tastiera hapi={hapi} fundi={(
      <>
        {p.gabimi !== null && <Njoftimi tekst={p.gabimi} />}
        <Butoni tekst={mbrapa ? 'Mbrapa' : 'Anulo'} onPress={mbrapa ? kthehu : p.onMbyll} caktivizuar={zene} />
      </>
    )}>
      {hapi === 'zgjedh' && (
        <View>
          <Rresht ikona="biblioteka" titulli="Nga rafti" shigjete onPress={() => p.onHapi('raft')} />
          <Rresht ikona="ora" titulli="Libër për më vonë" shigjete onPress={() => p.onHapi('vone')} />
          {kaKuruar && <Rresht ikona="shkarko" titulli="Libra falas për këtë fushë" shigjete onPress={() => p.onHapi('falas')} />}
        </View>
      )}
      {hapi === 'raft' && <LibratPaVend libra={paVend} raftiBosh={libra.length === 0} zene={zene} etiketa={(x) => `Shto «${x}»`} onLiber={p.onRaft} onTelefoni={p.onTelefoni} />}
      {hapi === 'vone' && (
        <>
          <FushatEEmrit titulli={titulli} autori={autori} zene={zene} onRuaj={ruaj} onTitulli={(t) => shkruaj(t, autori)} onAutori={(a) => shkruaj(titulli, a)} />
          {kerkohet ? <Njoftimi tekst={TITULLI_BOSH} /> : draftKthyer && p.gabimi === null && <Shpjegim>{DRAFTI_U_KTHYE}</Shpjegim>}
          <Butoni tekst={zene ? MESAZHET_E_PLANIT.poRuhet : 'Ruaj'} etiketa="Ruaj" lloji="kryesor" onPress={ruaj} zene={zene} />
        </>
      )}
      {hapi === 'falas' && (falas.length === 0 ? <Shpjegim>{tekstiBoshFalas(kaKuruar)}</Shpjegim> : (
        <View>
          {falas.map((l) => {
            const sh = p.shkarkimi(l.celesi);
            const id = neRaft.get(l.celesi);
            const liber = id === undefined ? undefined : harta.get(id);
            const perseri = sh?.lloji === 'gabim' && mundetPerseri(sh.mesazhi);
            return (
              <RreshtiILibrit
                key={l.celesi}
                titulli={l.titulli}
                rreshta={[rreshtiAutorGjuhe(l.autori, emriIGjuhes(l.gjuha)), l.pershkrimi]}
                veprimi={liber !== undefined
                  ? { tekst: 'Vendose këtu', etiketa: `Vendose këtu «${l.titulli}»`, onPress: () => p.onRaft(liber), caktivizuar: zene }
                  : { tekst: perseri ? 'Provo përsëri' : 'Shkarko', etiketa: perseri ? `Provo ta shkarkosh përsëri «${l.titulli}»` : `Shkarko dhe shto «${l.titulli}»`, onPress: () => p.onShkarko(l) }}
                poShkarkohet={sh?.lloji === 'shkarkim' ? { tekst: MESAZHET_E_PLANIT.poShkarkohet, etiketa: `Po shkarkohet «${l.titulli}»`, ndalo: NDALO, onNdalo: () => p.onNdalo(l.celesi) } : null}
                gabimi={sh?.lloji === 'gabim' ? sh.mesazhi : null}
              />
            );
          })}
        </View>
      ))}
    </Fleta>
  );
}
