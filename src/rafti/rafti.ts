// The free shelf: search and download. Platform differences come in through `Platforma` (see platforma.ts / platforma.web.ts).
import { GabimDepoje, MADHESIA_MAKS_LIBRIT, type Depo } from '../kontrata/depo';
import { eshtePaSkedar } from '../kontrata/kopja';
import type { Liber } from '../kontrata/modeli';
import { GABIM_SHUME_I_MADH, llojiNgaKoka } from '../kontrata/ndihmese';
import { eshtePaVend, mesazhiPaVend } from '../kontrata/gabimet';
import { KERKIMI_MAKS, KOHA_MAKS_KERKIMIT_MS, KOHA_MAKS_SHKARKIMIT_MS, KOHA_PA_BAJT_MS, type BurimiFalas, type LiberFalas, type RaftiFalas } from '../kontrata/rafti';
import {
  DETAJI_NDERPRERE, GABIM_CELESI, GABIM_NDERPRERE, GABIM_RUAJTJA, USER_AGENT,
  GABIM_PA_BURIM, gabimHttp, gabimKoha, gabimJoEpub, gabimLidhja, gabimNukGjendet, gabimPergjigja, liberaNgaGutendex, liberaNgaWikisource, skedariNgaCelesi, urlKerkimiGutenberg, urlKerkimiWikisource,
} from './logjika';
import type { SkedarIPergatitur } from './platforma';

export interface Platforma {
  /** true on phones: the User-Agent header is sent. On web no custom header is sent. */
  dergoUserAgent: boolean;
  merrFetch(): typeof fetch;
  pergatitSkedarin(bajtat: Uint8Array, emri: string): Promise<SkedarIPergatitur>;
}
export interface MundesiteRafti { fetch?: typeof fetch; koheKerkimi?: number; koheShkarkimi?: number; kohePaBajt?: number; }

/** A clock this late means that the phone had put the app to sleep. */
const GJUMI_I_TELEFONIT_MS = 10_000;

const nderprere = () => new GabimDepoje(GABIM_NDERPRERE, DETAJI_NDERPRERE);
const shumeIMadh = (detaji: string) => new GabimDepoje(GABIM_SHUME_I_MADH, detaji);

/** The file, part by part when the answer can be read so. `erdhi` is called at every part; a file over the limit is given up where it passes it. */
async function lexoTrupin(r: Response, erdhi: () => void): Promise<Uint8Array> {
  if (typeof r.body?.getReader !== 'function') {
    const b = typeof r.bytes === 'function' ? await r.bytes() : new Uint8Array(await r.arrayBuffer());
    if (b.length > MADHESIA_MAKS_LIBRIT) throw shumeIMadh(`bajte=${b.length}`);
    return b;
  }
  const lexuesi = r.body.getReader();
  const pjeset: Uint8Array[] = [];
  let gjatesia = 0;
  for (;;) {
    const { done, value } = await lexuesi.read();
    if (done) break;
    erdhi();
    gjatesia += value.length;
    if (gjatesia > MADHESIA_MAKS_LIBRIT) throw shumeIMadh(`bajte>${MADHESIA_MAKS_LIBRIT}`);
    pjeset.push(value);
  }
  const b = new Uint8Array(gjatesia);
  let vendi = 0;
  for (const x of pjeset) { b.set(x, vendi); vendi += x.length; }
  return b;
}

export function krijoRaftinMe(depo: Depo, platforma: Platforma, o: MundesiteRafti = {}): RaftiFalas {
  const koheKerkimi = o.koheKerkimi ?? KOHA_MAKS_KERKIMIT_MS;
  const koheShkarkimi = o.koheShkarkimi ?? KOHA_MAKS_SHKARKIMIT_MS;
  const kohePaBajt = o.kohePaBajt ?? KOHA_PA_BAJT_MS;

  /** Runs `pune` with its own AbortController: aborted by the time limit or by the caller's signal; both timers and listeners are cleared.
   *  The work is also raced against the abort, so a fetch that ignores its signal still ends. Failures become GabimDepoje. `afati` starts the
   *  limit again from now: a big book on a slow line is not cut while it is coming (rule 32). */
  async function meKufi<T>(burimi: BurimiFalas, ms: number, sinjali: AbortSignal | undefined, pune: (r: { fetch: typeof fetch; init: RequestInit; afati: (ms: number) => void }) => Promise<T>): Promise<T> {
    if (sinjali?.aborted) throw nderprere();
    const kontrolli = new AbortController();
    let kohaMbaroi = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const afati = (x: number) => {
      clearTimeout(timer);
      const nisi = Date.now();
      timer = setTimeout(() => {
        // Far later than asked: the phone slept, and nothing could arrive meanwhile. That time is not the source's.
        if (Date.now() - nisi > x + GJUMI_I_TELEFONIT_MS) { afati(x); return; }
        kohaMbaroi = true;
        kontrolli.abort();
      }, x);
    };
    afati(ms);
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
      return await Promise.race([pune({ fetch: o.fetch ?? platforma.merrFetch(), init, afati }), abortimi]);
    } catch (e) {
      kontrolli.abort(); // a refused answer (too big, not an EPUB) must not go on coming in the background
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

    const bajtat = await meKufi<Uint8Array>(burimi, koheShkarkimi, sinjali, async ({ fetch: f, init, afati }) => {
      const r = await f(nga.url, init);
      if (!r.ok) throw new GabimDepoje((r.status === 404 || r.status === 410 ? gabimNukGjendet : gabimHttp)(burimi), `HTTP ${r.status}`);
      const gjatesia = Number(r.headers?.get('content-length'));
      if (Number.isFinite(gjatesia) && gjatesia > MADHESIA_MAKS_LIBRIT) throw shumeIMadh(`content-length=${gjatesia}`);
      const b = await lexoTrupin(r, () => afati(kohePaBajt));
      if (llojiNgaKoka(b) !== 'epub') throw new GabimDepoje(gabimJoEpub(burimi), `jo EPUB, ${b.length} bajte`);
      return b;
    });

    if (sinjali?.aborted) throw nderprere();
    let gati: SkedarIPergatitur;
    try { gati = await platforma.pergatitSkedarin(bajtat, `${l.titulli}.epub`); }
    // A full phone says how much to free, as everywhere (rule 142): the copy here and the book on the shelf both need the room.
    catch (e) { throw new GabimDepoje(eshtePaVend(e, 0, null) ? mesazhiPaVend(2 * bajtat.length, 0) : GABIM_RUAJTJA, e instanceof Error ? `${e.name}: ${e.message}` : String(e)); }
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
