// The free shelf: search and download. Platform differences come in through `Platforma` (see platforma.ts / platforma.web.ts).
import { GabimDepoje, MADHESIA_MAKS_LIBRIT, type Depo } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { Liber } from '../kontrata/modeli';
import { GABIM_SHUME_I_MADH, llojiNgaKoka } from '../kontrata/ndihmese';
import { KERKIMI_MAKS, KOHA_MAKS_KERKIMIT_MS, KOHA_MAKS_SHKARKIMIT_MS, type BurimiFalas, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import {
  DETAJI_NDERPRERE, GABIM_CELESI, GABIM_NDERPRERE, GABIM_RUAJTJA, USER_AGENT,
  GABIM_PA_BURIM, gabimHttp, gabimKoha, gabimJoEpub, gabimLidhja, gabimPergjigja, liberaNgaGutendex, liberaNgaWikisource, skedariNgaCelesi, urlKerkimiGutenberg, urlKerkimiWikisource,
} from './logjika';
import type { SkedarIPergatitur } from './platforma';

export interface Platforma {
  /** true on phones: the User-Agent header is sent. On web no custom header is sent. */
  dergoUserAgent: boolean;
  merrFetch(): typeof fetch;
  pergatitSkedarin(bajtat: Uint8Array, emri: string): Promise<SkedarIPergatitur>;
}
export interface MundesiteRafti { fetch?: typeof fetch; koheKerkimi?: number; koheShkarkimi?: number; }

const nderprere = () => new GabimDepoje(GABIM_NDERPRERE, DETAJI_NDERPRERE);

export function krijoRaftinMe(depo: Depo, platforma: Platforma, o: MundesiteRafti = {}): RaftiFalas {
  const koheKerkimi = o.koheKerkimi ?? KOHA_MAKS_KERKIMIT_MS;
  const koheShkarkimi = o.koheShkarkimi ?? KOHA_MAKS_SHKARKIMIT_MS;

  /** Runs `pune` with its own AbortController: aborted by the time limit or by the caller's signal; both timers and listeners are cleared.
   *  The work is also raced against the abort, so a fetch that ignores its signal still ends. Failures become GabimDepoje. */
  async function meKufi<T>(burimi: BurimiFalas, ms: number, sinjali: AbortSignal | undefined, pune: (r: { fetch: typeof fetch; init: RequestInit }) => Promise<T>): Promise<T> {
    if (sinjali?.aborted) throw nderprere();
    const kontrolli = new AbortController();
    let kohaMbaroi = false;
    const timer = setTimeout(() => { kohaMbaroi = true; kontrolli.abort(); }, ms);
    const nga = () => kontrolli.abort();
    sinjali?.addEventListener('abort', nga);
    let hiqPritjen: () => void = () => undefined;
    const abortimi = new Promise<never>((_, refuzo) => {
      const ndegjo = () => refuzo(new Error('abort'));
      if (kontrolli.signal.aborted) ndegjo();
      kontrolli.signal.addEventListener('abort', ndegjo);
      hiqPritjen = () => kontrolli.signal.removeEventListener('abort', ndegjo);
    });
    abortimi.catch(() => undefined); // never an unhandled rejection when the work wins the race
    try {
      // No cookies: the app sends nothing about the person, only the query or the book it asks for (rule 31).
      const init: RequestInit = { signal: kontrolli.signal, credentials: 'omit' };
      if (platforma.dergoUserAgent) init.headers = { 'User-Agent': USER_AGENT };
      return await Promise.race([pune({ fetch: o.fetch ?? platforma.merrFetch(), init }), abortimi]);
    } catch (e) {
      if (e instanceof GabimDepoje) throw e;
      if (sinjali?.aborted && !kohaMbaroi) throw nderprere();
      if (kohaMbaroi) throw new GabimDepoje(gabimKoha(burimi), 'koha mbaroi');
      throw new GabimDepoje(gabimLidhja(burimi), e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    } finally {
      clearTimeout(timer);
      sinjali?.removeEventListener('abort', nga);
      hiqPritjen();
    }
  }

  async function kerko(burimi: BurimiFalas, pyetja: string, sinjali?: AbortSignal): Promise<LiberFalas[]> {
    const q = typeof pyetja === 'string' ? pyetja.trim() : '';
    if (q === '') return [];
    const url = burimi === 'gutenberg' ? urlKerkimiGutenberg(q) : urlKerkimiWikisource(q);
    const json = await meKufi<unknown>(burimi, koheKerkimi, sinjali, async ({ fetch: f, init }) => {
      const r = await f(url, init);
      if (!r.ok) throw new GabimDepoje(gabimHttp(burimi), `HTTP ${r.status}`);
      try { return await r.json(); } catch (e) { throw new GabimDepoje(gabimPergjigja(burimi), e instanceof Error ? e.message : String(e)); }
    });
    const librat = burimi === 'gutenberg' ? liberaNgaGutendex(json) : liberaNgaWikisource(json);
    if (!librat) throw new GabimDepoje(gabimPergjigja(burimi), 'forma e JSON-it');
    return librat.slice(0, KERKIMI_MAKS);
  }

  async function shkarko(l: LiberFalas, sinjali?: AbortSignal): Promise<Liber> {
    if (sinjali?.aborted) throw nderprere();
    // A shortcut only: when the list cannot be read the download goes on, and shtoLiber still refuses a second copy.
    // A book on the shelf without its file (restored from a backup, phase 7) is not a shortcut: the download goes on and shtoLiber attaches it.
    let nePerdorim: Liber | undefined;
    try { nePerdorim = (await depo.listoLibrat()).find((x) => x.liber.burimi === l.celesi)?.liber; }
    catch (e) { console.warn('listoLibrat para shkarkimit', e); }
    if (nePerdorim && !eshtePaSkedar(nePerdorim)) return nePerdorim;
    const nga = skedariNgaCelesi(l.celesi);
    if (!nga) throw new GabimDepoje(GABIM_CELESI, `celesi=${String(l.celesi)}`);
    const burimi = nga.burimi;

    const bajtat = await meKufi<Uint8Array>(burimi, koheShkarkimi, sinjali, async ({ fetch: f, init }) => {
      const r = await f(nga.url, init);
      if (!r.ok) throw new GabimDepoje(gabimHttp(burimi), `HTTP ${r.status}`);
      const gjatesia = Number(r.headers?.get('content-length'));
      if (Number.isFinite(gjatesia) && gjatesia > MADHESIA_MAKS_LIBRIT) throw new GabimDepoje(GABIM_SHUME_I_MADH, `content-length=${gjatesia}`);
      const b = typeof r.bytes === 'function' ? await r.bytes() : new Uint8Array(await r.arrayBuffer());
      if (b.length > MADHESIA_MAKS_LIBRIT) throw new GabimDepoje(GABIM_SHUME_I_MADH, `bajte=${b.length}`);
      if (llojiNgaKoka(b) !== 'epub') throw new GabimDepoje(gabimJoEpub(burimi), `jo EPUB, ${b.length} bajte`);
      return b;
    });

    if (sinjali?.aborted) throw nderprere();
    let gati: SkedarIPergatitur;
    try { gati = await platforma.pergatitSkedarin(bajtat, `${l.titulli}.epub`); }
    catch (e) { throw new GabimDepoje(GABIM_RUAJTJA, e instanceof Error ? `${e.name}: ${e.message}` : String(e)); }
    try {
      return await depo.shtoLiber(gati.skedari, { titulli: l.titulli, autori: l.autori, burimi: l.celesi });
    } catch (e) {
      if (e instanceof GabimDepoje) throw e;
      throw new GabimDepoje(GABIM_RUAJTJA, e instanceof Error ? `${e.name}: ${e.message}` : String(e));
    } finally {
      gati.pastro(); // the store removes the cache copy too; this makes sure, also when it threw
    }
  }

  async function shkarkoPerseri(liber: Liber, sinjali?: AbortSignal): Promise<Liber> {
    const celesi = typeof liber?.burimi === 'string' ? liber.burimi : '';
    if (celesi === '') throw new GabimDepoje(GABIM_PA_BURIM, 'libri nuk ka burim');
    const nga = skedariNgaCelesi(celesi);
    if (!nga) throw new GabimDepoje(GABIM_CELESI, `celesi=${celesi}`);
    // The title and author are the book's own: shtoLiber attaches the file to the book already on the shelf and changes neither.
    return shkarko({ celesi, burimi: nga.burimi, titulli: liber.titulli, autori: liber.autori, gjuha: null, faqja: '' }, sinjali);
  }

  return { kerko, shkarko, shkarkoPerseri };
}
