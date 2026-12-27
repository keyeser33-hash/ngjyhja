// The downloads the reader started (rule 204): one list for the whole app, so walking away from a screen stops nothing.
import { GabimDepoje, type Depo } from '../kontrata/depo';
import type { KodiFushes } from '../kontrata/plani';
import type { LiberFalas, RaftiFalas } from '../kontrata/rafti';
import type { FundiIShkarkimit, Shkarkimet } from '../kontrata/shkarkimet';

const GABIM = 'Libri nuk u shkarkua. Provo përsëri.';
type Vend = { fusha: KodiFushes; nendarja: string };
interface NeVazhdim { kontrolli: AbortController; vendi?: Vend; fundi: Promise<FundiIShkarkimit> }

export function krijoShkarkimet(rafti: Pick<RaftiFalas, 'shkarko'>, depo: Pick<Depo, 'shtoVazo'>): Shkarkimet {
  const ecin = new Map<string, NeVazhdim>();
  const degjuesit = new Set<(f: FundiIShkarkimit | null) => void>();
  const thuaju = (f: FundiIShkarkimit | null) => {
    for (const d of [...degjuesit]) { try { d(f); } catch (e) { console.warn('shkarkimet', e); } } // one screen that fails must not silence the others
  };

  async function bej(l: LiberFalas, x: Pick<NeVazhdim, 'kontrolli' | 'vendi'>): Promise<FundiIShkarkimit> {
    const { celesi } = l;
    try {
      const liber = await rafti.shkarko(l, x.kontrolli.signal);
      const vendi = x.vendi; // read after the wait: a second touch may have asked for a place meanwhile
      if (!vendi) return { lloji: 'gati', celesi, liber, vendosur: false };
      let vendosur = true;
      try { await depo.shtoVazo({ ...vendi, liberId: liber.id }); } catch (e) { console.warn('shtoVazo pas shkarkimit', e); vendosur = false; }
      return { lloji: 'gati', celesi, liber, vendi, vendosur };
    } catch (e) {
      if (x.kontrolli.signal.aborted) return { lloji: 'ndalur', celesi };
      return { lloji: 'gabim', celesi, titulli: l.titulli, mesazhi: e instanceof GabimDepoje ? e.mesazhi : GABIM };
    }
  }

  return {
    nis(l, vendi) {
      const para = ecin.get(l.celesi);
      if (para) { if (vendi) para.vendi = vendi; return para.fundi; }
      const x: Omit<NeVazhdim, 'fundi'> = { kontrolli: new AbortController(), vendi };
      const fundi = bej(l, x).then((f) => { ecin.delete(l.celesi); thuaju(f); return f; });
      ecin.set(l.celesi, Object.assign(x, { fundi }));
      thuaju(null);
      return fundi;
    },
    ndalo(celesi) { ecin.get(celesi)?.kontrolli.abort(); },
    neVazhdim: (celesi) => ecin.has(celesi),
    degjo(f) { degjuesit.add(f); return () => { degjuesit.delete(f); }; },
  };
}
