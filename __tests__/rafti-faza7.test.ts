// Phase 7, the free shelf: `shkarkoPerseri`, and `shkarko` for a book that is on the shelf without its file (restored from a backup).
/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { GabimDepoje, type Depo, type LiberNeRaft, type PrejardhjaELibrit, type SkedarIZgjedhur } from '../src/kontrata/depo';
import type { Liber } from '../src/kontrata/modeli';
import type { LiberFalas } from '../src/kontrata/rafti';
import { GABIM_CELESI, GABIM_PA_BURIM } from '../src/rafti/logjika';
import { krijoRaftinMe, type Platforma } from '../src/rafti/rafti';
import { hapDepon } from '../src/te-dhenat/depo.web';
/* eslint-enable @typescript-eslint/no-require-imports */

const EPUB = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')));

const liber = (id: string, burimi: string | null, skedari: string | null, p: Partial<Liber> = {}): Liber =>
  ({ id, titulli: `Titulli ${id}`, autori: 'Autori', lloji: 'epub', skedari, faqeGjithsej: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, burimi, ...p });
function depoFals(libra: Liber[]) {
  const thirrjet: { s: SkedarIZgjedhur; p?: PrejardhjaELibrit }[] = [];
  const depo = {
    listoLibrat: jest.fn(async (): Promise<LiberNeRaft[]> => libra.map((l) => ({ liber: l, pozicioni: null }))),
    shtoLiber: jest.fn(async (s: SkedarIZgjedhur, p?: PrejardhjaELibrit) => { thirrjet.push({ s, p }); return liber('i-ri', p?.burimi ?? null, 'librat/i-ri.bin'); }),
  };
  return { depo: depo as unknown as Depo, mock: depo, thirrjet };
}
function fetchFals() {
  const urls: string[] = [];
  const f = jest.fn(async (url: unknown) => {
    urls.push(String(url));
    return { ok: true, status: 200, headers: { get: () => String(EPUB.length) }, json: async () => ({}), bytes: async () => EPUB };
  });
  return { f: f as unknown as typeof fetch, urls };
}
const platforma: Platforma = { dergoUserAgent: false, merrFetch: () => fetch, pergatitSkedarin: async (b, emri) => ({ skedari: { emri, madhesia: b.length, base64: Buffer.from(b).toString('base64') }, pastro: () => undefined }) };
const gjendjaMeSkedar = liber('a', 'gutenberg:2680', 'librat/a.bin');
const gjendjaPaSkedar = liber('b', 'gutenberg:2680', null);
const falas = (celesi = 'gutenberg:2680'): LiberFalas => ({ celesi, burimi: 'gutenberg', titulli: 'Meditations', autori: 'Marcus Aurelius', gjuha: 'en', faqja: 'x' });

describe('rafti.shkarko: libri në raft pa skedar', () => {
  test('a book on the shelf with its file is still returned as it is: no request, no store call', async () => {
    const { depo, mock } = depoFals([gjendjaMeSkedar]);
    const { f, urls } = fetchFals();
    expect(await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(falas())).toBe(gjendjaMeSkedar);
    expect(urls).toHaveLength(0);
    expect(mock.shtoLiber).not.toHaveBeenCalled();
  });
  test('a book on the shelf without its file is not a shortcut: the file is downloaded and handed to shtoLiber with the key', async () => {
    const { depo, thirrjet } = depoFals([gjendjaPaSkedar]);
    const { f, urls } = fetchFals();
    const r = await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(falas());
    expect(urls).toEqual(['https://www.gutenberg.org/ebooks/2680.epub3.images']);
    expect(thirrjet).toHaveLength(1);
    expect(thirrjet[0].p).toEqual({ titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' });
    expect(r.skedari).not.toBeNull();
  });
  test('a paper book with that key never exists, and a book with another key does not stop the download', async () => {
    const { depo, thirrjet } = depoFals([liber('c', 'gutenberg:1', null)]);
    const { f } = fetchFals();
    await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(falas());
    expect(thirrjet).toHaveLength(1);
  });
});

describe('rafti.shkarkoPerseri', () => {
  test('a book without a burimi is refused with a plain message, nothing is requested', async () => {
    const { depo, mock } = depoFals([]);
    const { f, urls } = fetchFals();
    for (const l of [liber('x', null, null), { ...liber('y', null, null), burimi: undefined }, liber('z', '', null)]) {
      await expect(krijoRaftinMe(depo, platforma, { fetch: f }).shkarkoPerseri(l)).rejects.toMatchObject({ message: GABIM_PA_BURIM });
    }
    await expect(krijoRaftinMe(depo, platforma, { fetch: f }).shkarkoPerseri(liber('x', null, null))).rejects.toBeInstanceOf(GabimDepoje);
    expect(urls).toHaveLength(0);
    expect(mock.shtoLiber).not.toHaveBeenCalled();
  });
  test('a key this app does not make is refused the same way a download of it is', async () => {
    const { depo } = depoFals([]);
    const { f, urls } = fetchFals();
    await expect(krijoRaftinMe(depo, platforma, { fetch: f }).shkarkoPerseri(liber('x', 'gutenberg:12/../x', null))).rejects.toMatchObject({ message: GABIM_CELESI });
    expect(urls).toHaveLength(0);
  });
  test('downloads again for the book key and keeps the title and author of the book', async () => {
    const l = liber('b', 'gutenberg:2680', null, { titulli: 'Titulli im', autori: null });
    const { depo, thirrjet } = depoFals([l]);
    const { f, urls } = fetchFals();
    await krijoRaftinMe(depo, platforma, { fetch: f }).shkarkoPerseri(l);
    expect(urls).toEqual(['https://www.gutenberg.org/ebooks/2680.epub3.images']);
    expect(thirrjet[0].p).toEqual({ titulli: 'Titulli im', autori: null, burimi: 'gutenberg:2680' });
    expect(thirrjet[0].s.emri).toBe('Titulli im.epub');
  });
  test('a Wikisource book is downloaded again from its own page', async () => {
    const l = liber('w', 'wikisource:mul:Fjalët e Qiririt', null);
    const { depo } = depoFals([l]);
    const { f, urls } = fetchFals();
    await krijoRaftinMe(depo, platforma, { fetch: f }).shkarkoPerseri(l);
    expect(urls[0]).toBe('https://ws-export.wmcloud.org/?format=epub-3&lang=mul&page=Fjal%C3%ABt%20e%20Qiririt');
  });
  test('a book that already has its file is returned as it is (no second download)', async () => {
    const { depo } = depoFals([gjendjaMeSkedar]);
    const { f, urls } = fetchFals();
    expect(await krijoRaftinMe(depo, platforma, { fetch: f }).shkarkoPerseri(gjendjaMeSkedar)).toBe(gjendjaMeSkedar);
    expect(urls).toHaveLength(0);
  });
  test('the caller can stop it before any request', async () => {
    const { depo } = depoFals([gjendjaPaSkedar]);
    const { f, urls } = fetchFals();
    const k = new AbortController(); k.abort();
    await expect(krijoRaftinMe(depo, platforma, { fetch: f }).shkarkoPerseri(gjendjaPaSkedar, k.signal)).rejects.toMatchObject({ message: 'U ndërpre.' });
    expect(urls).toHaveLength(0);
  });
});

describe('rafti + depo (IndexedDB): from a backup to a book with its file', () => {
  test('a restored free book gets its file through shkarkoPerseri and through shkarko; its ideas stay where they are', async () => {
    const burimi = await (async () => { (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory(); return hapDepon(); })();
    const e = await burimi.shtoLiber({ emri: 'a.epub', madhesia: null, base64: Buffer.from(EPUB).toString('base64') }, { titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680' });
    await burimi.shtoIde({ liberId: e.id, vendi: 'koka', teksti: 'Një fjali.', faqja: null, cfi: 'epubcfi(/6/4)' });
    const kopja = JSON.parse(JSON.stringify(await burimi.eksporto('2026-12-06T10:00:00.000Z'))) as unknown;
    (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory();
    const depo = await hapDepon();
    await depo.rikthe(kopja);
    const rafti = krijoRaftinMe(depo, platforma, { fetch: fetchFals().f });
    const pa = (await depo.listoLibrat())[0].liber;
    expect(pa.skedari).toBeNull();
    const me = await rafti.shkarkoPerseri(pa);
    expect(me).toMatchObject({ id: e.id, titulli: 'Meditations', autori: 'Marcus Aurelius' });
    expect(me.skedari).not.toBeNull();
    expect((await depo.lexoSkedarin(e.id)).length).toBeGreaterThan(100);
    expect(await depo.listoLibrat()).toHaveLength(1);
    expect(await depo.listoIdete()).toHaveLength(1);
    // with its file now, shkarko is the shortcut again
    const { f, urls } = fetchFals();
    expect(await krijoRaftinMe(depo, platforma, { fetch: f }).shkarko(falas())).toEqual(me);
    expect(urls).toHaveLength(0);
  });
});
