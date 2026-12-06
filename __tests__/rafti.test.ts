// The free shelf (phase 5): parsing, filters, author rule, URLs, already-on-shelf, size and HTML refusals, timeout, abort, platform differences.
// Runs under ios, android, web and node: the platform pieces are taken by full file name (platforma.ts / platforma.web.ts) and exercised in all four.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import { GabimDepoje, MADHESIA_MAKS_LIBRIT, type Depo, type LiberNeRaft, type PrejardhjaELibrit, type SkedarIZgjedhur } from '../src/kontrata/depo';
import type { Liber } from '../src/kontrata/modeli';
import { GABIM_SHUME_I_MADH } from '../src/kontrata/ndihmese';
import { KERKIMI_MAKS, KOHA_MAKS_KERKIMIT_MS, KOHA_MAKS_SHKARKIMIT_MS, RAFTI_I_KURUAR, type LiberFalas } from '../src/kontrata/rafti';
import * as L from '../src/rafti/logjika';
import { krijoRaftinMe, type Platforma } from '../src/rafti/rafti';
import { krijoRaftinFalas } from '../src/rafti/index';
// Full file names so every jest project gets both twins (a plain import would pick one by platform).
/* eslint-disable @typescript-eslint/no-require-imports */
const PlatformaNative = require('../src/rafti/platforma.ts') as typeof import('../src/rafti/platforma');
const PlatformaWeb = require('../src/rafti/platforma.web.ts') as typeof import('../src/rafti/platforma.web');
/* eslint-enable @typescript-eslint/no-require-imports */

const EPUB = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')));

// ---- in-memory expo-file-system for platforma.ts
const mockSkedaret = new Map<string, Uint8Array>();
let mockShkruajFalle = false;
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(a: { uri: string }, b: string) { this.uri = `${a.uri}${b}`; }
    get exists() { return mockSkedaret.has(this.uri); }
    create() { mockSkedaret.set(this.uri, new Uint8Array(0)); }
    async write(b: Uint8Array) { if (mockShkruajFalle) throw new Error('disku plot'); mockSkedaret.set(this.uri, b); }
    delete() { mockSkedaret.delete(this.uri); }
  }
  return { File, Paths: { cache: { uri: 'file:///cache/' } } };
}, { virtual: true });

// ---- fakes
type Pergjigje = { ok?: boolean; status?: number; json?: unknown; jsonGabim?: boolean; bytes?: Uint8Array; kokat?: Record<string, string> };
function pergjigje(p: Pergjigje) {
  const kokat = Object.fromEntries(Object.entries(p.kokat ?? {}).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    ok: p.ok ?? true, status: p.status ?? 200,
    headers: { get: (k: string) => kokat[k.toLowerCase()] ?? null },
    json: async () => { if (p.jsonGabim) throw new SyntaxError('Unexpected token <'); return p.json; },
    bytes: jest.fn(async () => p.bytes ?? new Uint8Array(0)),
  };
}
function fetchFals(drejt: (url: string, init: RequestInit | undefined) => Pergjigje | Promise<unknown> | Error) {
  const thirrjet: { url: string; init: RequestInit | undefined }[] = [];
  const f = jest.fn(async (url: unknown, init?: RequestInit) => {
    thirrjet.push({ url: String(url), init });
    const r = await drejt(String(url), init);
    if (r instanceof Error) throw r;
    return pergjigje(r as Pergjigje);
  });
  return { f: f as unknown as typeof fetch, thirrjet };
}
function liber(id: string, burimi: string | null): Liber {
  return { id, titulli: id, autori: null, lloji: 'epub', skedari: `librat/${id}.bin`, faqeGjithsej: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, burimi };
}
function depoFals(libra: Liber[] = []) {
  const thirrjet: { s: SkedarIZgjedhur; p?: PrejardhjaELibrit }[] = [];
  const gjendja = { gabim: null as unknown };
  const depo = {
    listoLibrat: jest.fn(async (): Promise<LiberNeRaft[]> => libra.map((l) => ({ liber: l, pozicioni: null }))),
    shtoLiber: jest.fn(async (s: SkedarIZgjedhur, p?: PrejardhjaELibrit) => {
      thirrjet.push({ s, p });
      if (gjendja.gabim) throw gjendja.gabim;
      return { ...liber('i-ri', p?.burimi ?? null), titulli: p?.titulli ?? s.emri, autori: p?.autori ?? null };
    }),
  };
  return { depo: depo as unknown as Depo, thirrjet, gjendja, mock: depo };
}
const gutenberg = (id: number, p: Record<string, unknown> = {}) => ({
  id, title: `Libri ${id}`, authors: [{ name: 'Allen, James', birth_year: 1864, death_year: 1912 }], languages: ['en'], copyright: false,
  formats: { 'application/epub+zip': `https://www.gutenberg.org/ebooks/${id}.epub3.images`, 'text/html': 'x' }, download_count: 10, ...p,
});
const nativ: Platforma = { dergoUserAgent: PlatformaNative.DERGO_USER_AGENT, merrFetch: PlatformaNative.merrFetch, pergatitSkedarin: PlatformaNative.pergatitSkedarin };
const uebi: Platforma = { dergoUserAgent: PlatformaWeb.DERGO_USER_AGENT, merrFetch: PlatformaWeb.merrFetch, pergatitSkedarin: PlatformaWeb.pergatitSkedarin };
async function gabimi(p: Promise<unknown>): Promise<GabimDepoje> {
  try { await p; } catch (e) { expect(e).toBeInstanceOf(GabimDepoje); return e as GabimDepoje; }
  throw new Error('pritej gabim');
}
beforeEach(() => { mockSkedaret.clear(); mockShkruajFalle = false; });

describe('rafti: URL-të', () => {
  test('Gutendex and Wikisource search encode Albanian letters and reserved characters', () => {
    expect(L.urlKerkimiGutenberg('Naim Frashëri & çaji')).toBe('https://gutendex.com/books?search=Naim%20Frash%C3%ABri%20%26%20%C3%A7aji');
    expect(L.urlKerkimiWikisource('Bagëti e Bujqësija')).toBe(
      'https://wikisource.org/w/api.php?action=query&list=search&srsearch=Bagëti'.replace('Bagëti', 'Bag%C3%ABti%20e%20Bujq%C3%ABsija') + '&srnamespace=0&srlimit=50&srprop=&format=json&formatversion=2&origin=*');
  });
  test('file URLs are built from the id or the title', () => {
    expect(L.urlSkedariGutenberg(2680)).toBe('https://www.gutenberg.org/ebooks/2680.epub3.images');
    expect(L.urlSkedariWikisource('Fjalët e Qiririt')).toBe('https://ws-export.wmcloud.org/?format=epub-3&lang=mul&page=Fjal%C3%ABt%20e%20Qiririt');
    expect(L.urlSkedariWikisource('A&format=pdf')).toBe('https://ws-export.wmcloud.org/?format=epub-3&lang=mul&page=A%26format%3Dpdf');
  });
  test('the page links agree with the curated list in rafti.ts', () => {
    for (const s of RAFTI_I_KURUAR) for (const l of s.librat) {
      if (l.burimi === 'wikisource') expect(L.faqjaWikisource(l.titulli)).toBe(l.faqja);
      else expect(L.faqjaGutenberg(l.celesi.split(':')[1])).toBe(l.faqja);
    }
  });
  test('skedariNgaCelesi accepts only keys this app makes', () => {
    expect(L.skedariNgaCelesi('gutenberg:2680')).toEqual({ burimi: 'gutenberg', url: 'https://www.gutenberg.org/ebooks/2680.epub3.images' });
    expect(L.skedariNgaCelesi('wikisource:mul:Fjalët e Qiririt')?.burimi).toBe('wikisource');
    for (const k of ['gutenberg:', 'gutenberg:0', 'gutenberg:12/../x', 'gutenberg:1.5', 'gutenberg:https://evil', 'wikisource:mul:', 'wikisource:mul:A/B', 'wikisource:sq:X', 'x']) expect(L.skedariNgaCelesi(k)).toBeNull();
  });
});

describe('rafti: emri i autorit', () => {
  test.each([
    ['Allen, James', 'James Allen'],
    ['Marcus Aurelius, Emperor of Rome', 'Marcus Aurelius'],
    ['Sunzi, active 6th century B.C.', 'Sunzi'],
    ['Epictetus', 'Epictetus'],
    ['Doyle, Arthur Conan, Sir', 'Arthur Conan Doyle'],
    ['Machiavelli, Niccolò', 'Niccolò Machiavelli'],
    ['  Hesse,   Hermann ', 'Hermann Hesse'],
    ['Dumas, Alexandre, 1802-1870', 'Alexandre Dumas'],
    ['Tolstoy, graf', 'Tolstoy'],
    ['Tolstoy, Leo, graf', 'Leo Tolstoy'],
    ['Montaigne, Michel de', 'Michel de Montaigne'],
    ['Goethe, Johann Wolfgang von', 'Johann Wolfgang von Goethe'],
    ['Balzac, Honoré de', 'Honoré de Balzac'],
    ['', null], ['   ', null], [null, null], [5, null],
  ])('%p -> %p', (hyrja, pritet) => { expect(L.emriIAutorit(hyrja)).toBe(pritet); });
  test('the first usable author is used; no authors is null', () => {
    expect(L.autoriNgaGutendex([{ name: '' }, { name: 'Franklin, Benjamin' }])).toBe('Benjamin Franklin');
    expect(L.autoriNgaGutendex([])).toBeNull();
    expect(L.autoriNgaGutendex(undefined)).toBeNull();
  });
});

describe('rafti: Gutendex JSON', () => {
  test('maps a book; keeps only copyright false with an epub format', () => {
    const r = L.liberaNgaGutendex({ count: 6, results: [
      gutenberg(1),
      gutenberg(2, { copyright: true }),
      gutenberg(3, { copyright: null }),
      gutenberg(4, { formats: { 'text/html': 'x', 'application/x-mobipocket-ebook': 'y' } }),
      gutenberg(5, { formats: { 'application/epub+zip; charset=utf-8': 'z' }, languages: [], authors: [] }),
      gutenberg(6, { copyright: undefined }),
    ] });
    expect(r).toEqual([
      { celesi: 'gutenberg:1', burimi: 'gutenberg', titulli: 'Libri 1', autori: 'James Allen', gjuha: 'en', faqja: 'https://www.gutenberg.org/ebooks/1' },
      { celesi: 'gutenberg:5', burimi: 'gutenberg', titulli: 'Libri 5', autori: null, gjuha: null, faqja: 'https://www.gutenberg.org/ebooks/5' },
    ]);
  });
  test('cuts to KERKIMI_MAKS, drops repeats and malformed items, collapses title whitespace', () => {
    const shume = Array.from({ length: 40 }, (_, i) => gutenberg(i + 1));
    expect(L.liberaNgaGutendex({ results: shume })).toHaveLength(KERKIMI_MAKS);
    const r = L.liberaNgaGutendex({ results: [gutenberg(7, { title: ' Alice\r\n in  Wonderland ' }), gutenberg(7), null, 'x', gutenberg('8' as unknown as number), gutenberg(9, { title: '  ' })] });
    expect(r?.map((x) => [x.celesi, x.titulli])).toEqual([['gutenberg:7', 'Alice in Wonderland']]);
  });
  test('the shape is checked', () => {
    for (const j of [null, 'x', [], {}, { results: 'x' }, { results: {} }]) expect(L.liberaNgaGutendex(j)).toBeNull();
    expect(L.liberaNgaGutendex({ results: [] })).toEqual([]);
  });
});

describe('rafti: Wikisource JSON', () => {
  test('main pages only; no subpages, no repeats; author and language null', () => {
    const r = L.liberaNgaWikisource({ query: { search: [
      { ns: 0, title: 'Fjalët e Qiririt', pageid: 1 }, { ns: 0, title: 'Fjalët e Qiririt/Kapitulli 1', pageid: 2 },
      { ns: 0, title: 'Fjalët e Qiririt', pageid: 3 }, { ns: 0, title: ' ' }, { ns: 0, title: 'Bagëti e Bujqësija' }, 5,
    ] } });
    expect(r).toEqual([
      { celesi: 'wikisource:mul:Fjalët e Qiririt', burimi: 'wikisource', titulli: 'Fjalët e Qiririt', autori: null, gjuha: null, faqja: 'https://wikisource.org/wiki/Fjal%C3%ABt_e_Qiririt' },
      { celesi: 'wikisource:mul:Bagëti e Bujqësija', burimi: 'wikisource', titulli: 'Bagëti e Bujqësija', autori: null, gjuha: null, faqja: 'https://wikisource.org/wiki/Bag%C3%ABti_e_Bujq%C3%ABsija' },
    ]);
  });
  test('cut to KERKIMI_MAKS; shape checked', () => {
    expect(L.liberaNgaWikisource({ query: { search: Array.from({ length: 50 }, (_, i) => ({ title: `T${i}` })) } })).toHaveLength(KERKIMI_MAKS);
    for (const j of [null, {}, { query: {} }, { query: { search: 'x' } }, { error: { code: 'x' } }]) expect(L.liberaNgaWikisource(j)).toBeNull();
  });
});

describe.each([['telefon', nativ], ['web', uebi]] as const)('rafti.kerko (%s)', (emri, platforma) => {
  test('Gutenberg: requests the Gutendex URL and returns the parsed books', async () => {
    const { f, thirrjet } = fetchFals(() => ({ json: { results: [gutenberg(2680), gutenberg(9, { copyright: true })] } }));
    const r = await krijoRaftinMe(depoFals().depo, platforma, { fetch: f }).kerko('gutenberg', '  Marcus Ç ', undefined);
    expect(thirrjet.map((t) => t.url)).toEqual(['https://gutendex.com/books?search=Marcus%20%C3%87']);
    expect(r.map((x) => x.celesi)).toEqual(['gutenberg:2680']);
  });
  test('Wikisource: requests the MediaWiki URL', async () => {
    const { f, thirrjet } = fetchFals(() => ({ json: { query: { search: [{ title: 'Fjalët e Qiririt' }] } } }));
    const r = await krijoRaftinMe(depoFals().depo, platforma, { fetch: f }).kerko('wikisource', 'qiri');
    expect(thirrjet[0].url).toBe(L.urlKerkimiWikisource('qiri'));
    expect(r).toHaveLength(1);
  });
  test('an empty or blank query gives [] with no request', async () => {
    const { f, thirrjet } = fetchFals(() => ({ json: {} }));
    const r = krijoRaftinMe(depoFals().depo, platforma, { fetch: f });
    expect(await r.kerko('gutenberg', '')).toEqual([]);
    expect(await r.kerko('wikisource', ' \n\t ')).toEqual([]);
    expect(thirrjet).toHaveLength(0);
  });
  test('failures: no connection, HTTP error, unreadable JSON, wrong JSON shape', async () => {
    const mk = (drejt: Parameters<typeof fetchFals>[0]) => krijoRaftinMe(depoFals().depo, platforma, { fetch: fetchFals(drejt).f });
    expect((await gabimi(mk(() => new TypeError('Network request failed')).kerko('gutenberg', 'a'))).message).toBe('Nuk u lidh dot me Gutenberg. Kontrollo internetin dhe provo përsëri.');
    expect((await gabimi(mk(() => new TypeError('x')).kerko('wikisource', 'a'))).message).toBe('Nuk u lidh dot me Wikisource. Kontrollo internetin dhe provo përsëri.');
    expect((await gabimi(mk(() => ({ ok: false, status: 503 })).kerko('gutenberg', 'a'))).message).toBe('Gutenberg nuk u përgjigj. Provo përsëri më vonë.');
    expect((await gabimi(mk(() => ({ ok: false, status: 429 })).kerko('wikisource', 'a'))).message).toBe('Wikisource nuk u përgjigj. Provo përsëri më vonë.');
    expect((await gabimi(mk(() => ({ jsonGabim: true })).kerko('gutenberg', 'a'))).message).toBe('Përgjigja e Gutenberg nuk u kuptua. Provo përsëri.');
    expect((await gabimi(mk(() => ({ json: { query: 1 } })).kerko('wikisource', 'a'))).message).toBe('Përgjigja e Wikisource nuk u kuptua. Provo përsëri.');
    expect((await gabimi(mk(() => ({ json: { x: 1 } })).kerko('gutenberg', 'a'))).message).toBe('Përgjigja e Gutenberg nuk u kuptua. Provo përsëri.');
  });
  test(`${emri}: User-Agent is ${platforma.dergoUserAgent ? 'sent' : 'not sent, and no custom header at all'}`, async () => {
    const { f, thirrjet } = fetchFals(() => ({ json: { results: [] } }));
    await krijoRaftinMe(depoFals().depo, platforma, { fetch: f }).kerko('gutenberg', 'a');
    const h = thirrjet[0].init?.headers;
    if (emri === 'telefon') expect(h).toEqual({ 'User-Agent': 'Ngjyhja/0.5 (aplikacion leximi)' });
    else expect(h).toBeUndefined();
    expect(thirrjet[0].init?.signal).toBeInstanceOf(AbortSignal);
    expect(thirrjet[0].init?.credentials).toBe('omit'); // no cookies go to the sources
  });
  test(`${emri}: a decomposed Wikisource title gives the same key as the curated one (NFC)`, async () => {
    const zberthyer = 'Bage\u0308ti e Bujqe\u0308sija';
    const { f } = fetchFals(() => ({ json: { query: { search: [{ ns: 0, title: zberthyer }] } } }));
    const [l] = await krijoRaftinMe(depoFals().depo, platforma, { fetch: f }).kerko('wikisource', 'a');
    expect(l.celesi).toBe(RAFTI_I_KURUAR[0].librat[0].celesi);
  });
});

describe('rafti.kerko: koha dhe ndërprerja', () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });
  const pezull = (): { f: typeof fetch; sinjalet: AbortSignal[] } => {
    const sinjalet: AbortSignal[] = [];
    return { f: ((_u: unknown, init?: RequestInit) => { sinjalet.push(init!.signal as AbortSignal); return new Promise(() => undefined); }) as unknown as typeof fetch, sinjalet };
  };
  test('a request that never answers ends after KOHA_MAKS_KERKIMIT_MS with the time message (not "no internet"), and its controller is aborted', async () => {
    const { f, sinjalet } = pezull();
    const p = gabimi(krijoRaftinMe(depoFals().depo, nativ, { fetch: f }).kerko('gutenberg', 'a'));
    await jest.advanceTimersByTimeAsync(KOHA_MAKS_KERKIMIT_MS - 1);
    expect(sinjalet[0].aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    const e = await p;
    expect(e.message).toBe('Gutenberg po zgjat shumë. Provo përsëri më vonë.');
    expect(sinjalet[0].aborted).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  });
  test('the caller aborting gives "U ndërpre." with detaji nderprere, aborts the request and clears the timer', async () => {
    const { f, sinjalet } = pezull();
    const k = new AbortController();
    const p = gabimi(krijoRaftinMe(depoFals().depo, uebi, { fetch: f }).kerko('wikisource', 'a', k.signal));
    await jest.advanceTimersByTimeAsync(10);
    k.abort();
    const e = await p;
    expect(e).toMatchObject({ message: 'U ndërpre.', detaji: 'nderprere' });
    expect(sinjalet[0].aborted).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
  });
  test('an already aborted signal makes no request', async () => {
    const { f, sinjalet } = pezull();
    const k = new AbortController(); k.abort();
    expect(await gabimi(krijoRaftinMe(depoFals().depo, nativ, { fetch: f }).kerko('gutenberg', 'a', k.signal))).toMatchObject({ message: 'U ndërpre.', detaji: 'nderprere' });
    expect(sinjalet).toHaveLength(0);
  });
  test('the download has its own, longer limit', async () => {
    const { f } = pezull();
    const p = gabimi(krijoRaftinMe(depoFals().depo, nativ, { fetch: f }).shkarko(libriGutenberg()));
    await jest.advanceTimersByTimeAsync(KOHA_MAKS_KERKIMIT_MS + 1000);
    expect(jest.getTimerCount()).toBe(1); // still waiting
    await jest.advanceTimersByTimeAsync(KOHA_MAKS_SHKARKIMIT_MS);
    expect((await p).message).toBe('Gutenberg po zgjat shumë. Provo përsëri më vonë.');
    expect(jest.getTimerCount()).toBe(0);
  });
});

const libriGutenberg = (id = 2680): LiberFalas => ({ celesi: `gutenberg:${id}`, burimi: 'gutenberg', titulli: 'Meditations', autori: 'Marcus Aurelius', gjuha: 'en', faqja: `https://www.gutenberg.org/ebooks/${id}` });
const libriWiki = (t = 'Fjalët e Qiririt'): LiberFalas => ({ celesi: `wikisource:mul:${t}`, burimi: 'wikisource', titulli: t, autori: null, gjuha: null, faqja: L.faqjaWikisource(t) });

describe.each([['telefon', nativ], ['web', uebi]] as const)('rafti.shkarko (%s)', (emri, platforma) => {
  test('already on the shelf: returned as it is, no request, nothing stored', async () => {
    const { depo, mock } = depoFals([liber('a', null), liber('b', 'gutenberg:2680')]);
    const { f, thirrjet } = fetchFals(() => ({ bytes: EPUB }));
    const r = await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg());
    expect(r.id).toBe('b');
    expect(thirrjet).toHaveLength(0);
    expect(mock.shtoLiber).not.toHaveBeenCalled();
  });
  test('the shelf cannot be read: the download still goes on and the store gets the provenance (it refuses a second copy itself)', async () => {
    const { depo, mock } = depoFals();
    mock.listoLibrat.mockRejectedValueOnce(new GabimDepoje('Librat nuk u lexuan. Provo përsëri.'));
    const { f, thirrjet } = fetchFals(() => ({ bytes: EPUB }));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg());
    warn.mockRestore();
    expect(thirrjet).toHaveLength(1);
    expect(mock.shtoLiber.mock.calls[0][1]).toMatchObject({ burimi: 'gutenberg:2680' });
  });
  test('Gutenberg: downloads the epub3.images URL, hands the file and the provenance to the store', async () => {
    const { depo, thirrjet: dt } = depoFals();
    const { f, thirrjet } = fetchFals(() => ({ bytes: EPUB, kokat: { 'Content-Length': String(EPUB.length) } }));
    const r = await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg());
    expect(thirrjet.map((t) => t.url)).toEqual(['https://www.gutenberg.org/ebooks/2680.epub3.images']);
    expect(r).toMatchObject({ titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' });
    expect(dt).toHaveLength(1);
    expect(dt[0].p).toEqual({ titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' });
    expect(dt[0].s).toMatchObject({ emri: 'Meditations.epub', madhesia: EPUB.length });
    if (emri === 'web') {
      expect(dt[0].s.uri).toBeUndefined();
      expect(Buffer.from(dt[0].s.base64!, 'base64').equals(Buffer.from(EPUB))).toBe(true);
    } else {
      expect(dt[0].s.base64).toBeUndefined();
      expect(dt[0].s.uri).toMatch(/^file:\/\/\/cache\/rafti-.*\.epub$/);
    }
  });
  test('Wikisource: downloads from WS Export by title; the author is null', async () => {
    const { depo, thirrjet: dt } = depoFals();
    const { f, thirrjet } = fetchFals(() => ({ bytes: EPUB }));
    await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriWiki());
    expect(thirrjet[0].url).toBe('https://ws-export.wmcloud.org/?format=epub-3&lang=mul&page=Fjal%C3%ABt%20e%20Qiririt');
    expect(dt[0].p).toEqual({ titulli: 'Fjalët e Qiririt', autori: null, burimi: 'wikisource:mul:Fjalët e Qiririt' });
  });
  test('the URL is built from the key, whatever else the book object says', async () => {
    const { depo } = depoFals();
    const { f, thirrjet } = fetchFals(() => ({ bytes: EPUB }));
    await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko({ ...libriGutenberg(), faqja: 'https://evil.example/x.epub' });
    expect(thirrjet[0].url).toBe('https://www.gutenberg.org/ebooks/2680.epub3.images');
    expect((await gabimi(krijoRaftinMe(depo, platforma, { fetch: f }).shkarko({ ...libriGutenberg(), celesi: 'gutenberg:https://evil.example/x' }))).message).toBe('Ky libër nuk mund të shkarkohet.');
    expect(thirrjet).toHaveLength(1);
  });
  test('content-length over the limit is refused before the body is read', async () => {
    const { depo, mock } = depoFals();
    let pergj!: ReturnType<typeof pergjigje>;
    const { f } = fetchFals(() => { return { kokat: { 'content-length': String(MADHESIA_MAKS_LIBRIT + 1) }, bytes: EPUB }; });
    const fetchMePergjigje: typeof fetch = (async (u: unknown, i?: RequestInit) => { await (f as unknown as (u: unknown, i?: RequestInit) => Promise<unknown>)(u, i); pergj = pergjigje({ kokat: { 'content-length': String(MADHESIA_MAKS_LIBRIT + 1) }, bytes: EPUB }); return pergj; }) as unknown as typeof fetch;
    const e = await gabimi(krijoRaftinMe(depo, platforma, { fetch: fetchMePergjigje }).shkarko(libriGutenberg()));
    expect(e.message).toBe(GABIM_SHUME_I_MADH);
    expect(pergj.bytes).not.toHaveBeenCalled();
    expect(mock.shtoLiber).not.toHaveBeenCalled();
    expect([...mockSkedaret.keys()]).toEqual([]);
  });
  test('bytes over the limit (no content-length) are refused too', async () => {
    const { depo, mock } = depoFals();
    const shume = new Uint8Array(MADHESIA_MAKS_LIBRIT + 1); shume.set(EPUB);
    const { f } = fetchFals(() => ({ bytes: shume }));
    expect((await gabimi(krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg()))).message).toBe(GABIM_SHUME_I_MADH);
    expect(mock.shtoLiber).not.toHaveBeenCalled();
  });
  test('an HTML page (a bot check, an error page) is refused and nothing reaches the store or the disk', async () => {
    const html = Uint8Array.from(Buffer.from('<!doctype html><html><title>Making sure you are not a bot!</title>'));
    for (const [libri, pritet] of [[libriWiki(), 'Wikisource nuk e dha librin. Provo përsëri më vonë ose hape faqen.'], [libriGutenberg(), 'Gutenberg nuk dha një EPUB për këtë libër. Hape faqen e tij.']] as const) {
      const { depo, mock } = depoFals();
      const { f } = fetchFals(() => ({ bytes: html, kokat: { 'content-type': 'text/html' } }));
      expect((await gabimi(krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libri))).message).toBe(pritet);
      expect(mock.shtoLiber).not.toHaveBeenCalled();
    }
    expect([...mockSkedaret.keys()]).toEqual([]);
  });
  test('a PDF or empty body is not an EPUB either', async () => {
    for (const b of [Uint8Array.from(Buffer.from('%PDF-1.4 ....')), new Uint8Array(0)]) {
      const { depo, mock } = depoFals();
      const { f } = fetchFals(() => ({ bytes: b }));
      expect((await gabimi(krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg()))).message).toBe('Gutenberg nuk dha një EPUB për këtë libër. Hape faqen e tij.');
      expect(mock.shtoLiber).not.toHaveBeenCalled();
    }
  });
  test('HTTP error and no connection', async () => {
    const mk = (drejt: Parameters<typeof fetchFals>[0], libri: LiberFalas) => krijoRaftinMe(depoFals().depo, platforma, { fetch: fetchFals(drejt).f }).shkarko(libri);
    expect((await gabimi(mk(() => ({ ok: false, status: 404 }), libriGutenberg()))).message).toBe('Gutenberg nuk u përgjigj. Provo përsëri më vonë.');
    expect((await gabimi(mk(() => ({ ok: false, status: 403 }), libriWiki()))).message).toBe('Wikisource nuk u përgjigj. Provo përsëri më vonë.');
    expect((await gabimi(mk(() => new TypeError('offline'), libriWiki()))).message).toBe('Nuk u lidh dot me Wikisource. Kontrollo internetin dhe provo përsëri.');
  });
  test('a failing store: its error is passed on and no cache file is left', async () => {
    const { depo, gjendja } = depoFals();
    gjendja.gabim = new GabimDepoje('Libri nuk u ruajt. Provo përsëri.', 'x');
    const { f } = fetchFals(() => ({ bytes: EPUB }));
    expect((await gabimi(krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg()))).message).toBe('Libri nuk u ruajt. Provo përsëri.');
    gjendja.gabim = new Error('boom');
    expect((await gabimi(krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg()))).message).toBe('Libri nuk u ruajt. Provo përsëri.');
    expect([...mockSkedaret.keys()]).toEqual([]);
  });
  test('the caller aborting while the body is read ends with "U ndërpre." and stores nothing', async () => {
    const { depo, mock } = depoFals();
    const k = new AbortController();
    const f = (async (_u: unknown, init?: RequestInit) => {
      const r = pergjigje({});
      r.bytes = jest.fn(() => new Promise<Uint8Array>((_, refuzo) => init!.signal!.addEventListener('abort', () => refuzo(new Error('aborted')))));
      return r;
    }) as unknown as typeof fetch;
    const p = gabimi(krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(libriGutenberg(), k.signal));
    await new Promise((r) => setTimeout(r, 5));
    k.abort();
    expect(await p).toMatchObject({ message: 'U ndërpre.', detaji: 'nderprere' });
    expect(mock.shtoLiber).not.toHaveBeenCalled();
  });
});

describe('rafti: skedari i telefonit', () => {
  test('writes the bytes to a new cache file; pastro removes it and may be called twice', async () => {
    const s = await PlatformaNative.pergatitSkedarin(EPUB, 'a.epub');
    expect(s.skedari.uri).toMatch(/^file:\/\/\/cache\/rafti-/);
    expect(mockSkedaret.get(s.skedari.uri!)).toBe(EPUB);
    const t = await PlatformaNative.pergatitSkedarin(EPUB, 'a.epub');
    expect(t.skedari.uri).not.toBe(s.skedari.uri);
    s.pastro(); s.pastro();
    expect([...mockSkedaret.keys()]).toEqual([t.skedari.uri]);
  });
  test('a failed write leaves no file and the download ends with the "not saved" message', async () => {
    mockShkruajFalle = true;
    const { depo, mock } = depoFals();
    const { f } = fetchFals(() => ({ bytes: EPUB }));
    expect((await gabimi(krijoRaftinMe(depo, nativ, { fetch: f }).shkarko(libriGutenberg()))).message).toBe('Libri nuk u ruajt. Provo përsëri.');
    expect([...mockSkedaret.keys()]).toEqual([]);
    expect(mock.shtoLiber).not.toHaveBeenCalled();
  });
  test('the web twin encodes large files to base64 without overflowing the stack', async () => {
    const madh = new Uint8Array(300_000).map((_, i) => i % 251);
    const s = await PlatformaWeb.pergatitSkedarin(madh, 'a.epub');
    expect(Buffer.from(s.skedari.base64!, 'base64').equals(Buffer.from(madh))).toBe(true);
    expect(s.skedari.madhesia).toBe(300_000);
  });
});

describe('rafti: krijoRaftinFalas (platforma e vërtetë e këtij mjedisi)', () => {
  // Metro/Jest pick platforma.ts or platforma.web.ts by platform. The node project of jest-expo resolves the web file, so the expectation
  // comes from the module `index.ts` itself resolves; on ios and android it must be the phone file, in the browser project the web file.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const zgjedhur = require('../src/rafti/platforma') as typeof PlatformaNative;
  const sistemi = (() => { try { return (require('react-native') as { Platform: { OS: string } }).Platform.OS; } catch { return 'node'; } })();
  const eTelefonit = zgjedhur.DERGO_USER_AGENT;
  test('the right file is picked for the platform', () => {
    if (sistemi === 'ios' || sistemi === 'android') expect(eTelefonit).toBe(true);
    if (sistemi === 'web') expect(eTelefonit).toBe(false);
  });
  test('sends the User-Agent on phones and nothing custom in a browser', async () => {
    const { f, thirrjet } = fetchFals(() => ({ json: { results: [] } }));
    await krijoRaftinFalas(depoFals().depo, { fetch: f }).kerko('gutenberg', 'a');
    expect(thirrjet[0].init?.headers).toEqual(eTelefonit ? { 'User-Agent': 'Ngjyhja/0.5 (aplikacion leximi)' } : undefined);
  });
  test('downloads end to end through the real platform pieces', async () => {
    const { depo, thirrjet: dt } = depoFals();
    const { f } = fetchFals(() => ({ bytes: EPUB }));
    await krijoRaftinFalas(depo, { fetch: f }).shkarko(libriGutenberg());
    expect(eTelefonit ? dt[0].s.uri !== undefined && dt[0].s.base64 === undefined : dt[0].s.base64 !== undefined && dt[0].s.uri === undefined).toBe(true);
    expect([...mockSkedaret.keys()]).toEqual([]);
  });
});
