// The downloads as a screen shows them (rule 204). The list belongs to the shell and goes on when the screen is left; here is only what the screen
// draws: which books are on the way, which did not come, and a word at every end, also of a download that another place started.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Depo } from '../kontrata/depo';
import type { KodiFushes } from '../kontrata/plani';
import type { LiberFalas, RaftiFalas } from '../kontrata/rafti';
import type { FundiIShkarkimit, Shkarkimet } from '../kontrata/shkarkimet';
import { MESAZHET_E_RAFTIT, mesazhiIGabimit, type ShkarkimiIKartes } from './logjikaERaftit';

type Vend = { fusha: KodiFushes; nendarja: string };

/** Without the shell's list (a screen drawn by itself, in a test): one of its own, which nobody else hears. */
function perVete(rafti: Pick<RaftiFalas, 'shkarko'>, depo: Pick<Depo, 'shtoVazo'>): Shkarkimet {
  const ecin = new Map<string, { k: AbortController; fundi: Promise<FundiIShkarkimit> }>();
  const degjuesit = new Set<(f: FundiIShkarkimit | null) => void>();
  const thuaju = (f: FundiIShkarkimit | null): void => { for (const d of [...degjuesit]) d(f); };
  const bej = async (l: LiberFalas, k: AbortController, vendi?: Vend): Promise<FundiIShkarkimit> => {
    const { celesi, titulli } = l;
    try {
      const liber = await rafti.shkarko(l, k.signal);
      const vendosur = vendi !== undefined && await depo.shtoVazo({ ...vendi, liberId: liber.id }).then(() => true, () => false);
      return { lloji: 'gati', celesi, liber, vendi, vendosur };
    } catch (e) {
      return k.signal.aborted ? { lloji: 'ndalur', celesi } : { lloji: 'gabim', celesi, titulli, mesazhi: mesazhiIGabimit(e, MESAZHET_E_RAFTIT.gabimShkarkimi) };
    }
  };
  return {
    nis(l, vendi) {
      const para = ecin.get(l.celesi);
      if (para) return para.fundi;
      const k = new AbortController();
      const fundi = bej(l, k, vendi).then((f) => { ecin.delete(l.celesi); thuaju(f); return f; });
      ecin.set(l.celesi, { k, fundi });
      thuaju(null);
      return fundi;
    },
    ndalo(celesi) { ecin.get(celesi)?.k.abort(); },
    neVazhdim: (celesi) => ecin.has(celesi),
    degjo(f) { degjuesit.add(f); return () => { degjuesit.delete(f); }; },
  };
}

function pa(g: Readonly<Record<string, string>>, celesi: string): Readonly<Record<string, string>> {
  if (!(celesi in g)) return g;
  const te = { ...g };
  delete te[celesi];
  return te;
}

export interface ShkarkimetNeEkran {
  /** What the book with this key is doing: on the way, did not come (here, since the screen opened), or nothing. A new function after every
   *  change, so a list drawn from it is drawn again. */
  gjendja: (celesi: string) => ShkarkimiIKartes | undefined;
  nis: (l: LiberFalas, vendi?: Vend) => void;
  ndalo: (celesi: string) => void;
}

export function perdorShkarkimet(p: { shkarkimet?: Shkarkimet; rafti: RaftiFalas; depo: Depo }, onFundi: (f: FundiIShkarkimit) => void): ShkarkimetNeEkran {
  const { shkarkimet, rafti, depo } = p;
  const lista = useMemo(() => shkarkimet ?? perVete(rafti, depo), [shkarkimet, rafti, depo]);
  const [gabimet, setGabimet] = useState<Readonly<Record<string, string>>>({});
  const [ndryshimi, setNdryshimi] = useState(0);
  const fundiRef = useRef(onFundi);
  fundiRef.current = onFundi;

  useEffect(() => {
    const hiq = lista.degjo((f) => {
      setNdryshimi((n) => n + 1);
      if (f === null) return;
      setGabimet((g) => (f.lloji === 'gabim' ? { ...g, [f.celesi]: f.mesazhi } : pa(g, f.celesi)));
      fundiRef.current(f);
    });
    setNdryshimi((n) => n + 1); // one may have ended between the first drawing and now
    return hiq;
  }, [lista]);

  const gjendja = useCallback((celesi: string): ShkarkimiIKartes | undefined => {
    if (lista.neVazhdim(celesi)) return { lloji: 'shkarkim' };
    const mesazhi = gabimet[celesi];
    return mesazhi === undefined ? undefined : { lloji: 'gabim', mesazhi };
    // `ndryshimi` stands for what `neVazhdim` answers.
  }, [lista, gabimet, ndryshimi]);

  const nis = useCallback((l: LiberFalas, vendi?: Vend) => {
    setGabimet((g) => pa(g, l.celesi));
    void lista.nis(l, vendi);
  }, [lista]);
  const ndalo = useCallback((celesi: string) => lista.ndalo(celesi), [lista]);

  return useMemo(() => ({ gjendja, nis, ndalo }), [gjendja, nis, ndalo]);
}
