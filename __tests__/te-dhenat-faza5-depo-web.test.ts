/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { GabimDepoje, GJATESIA_MAKS_TITULLIT, type Depo } from '../src/kontrata/depo';
import { GABIM_JO_LIBER } from '../src/kontrata/ndihmese';

const EPUB = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')).toString('base64');
const PDF = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');
const HTML = Buffer.from('<html>Anubis</html>').toString('base64');
const prej = (p: Partial<{ titulli: string; autori: string | null; burimi: string }> = {}) => ({ titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680', ...p });
const skedar = (base64 = EPUB, emri = 'k.epub') => ({ emri, madhesia: null, base64 });

let depo: Depo;
beforeEach(async () => {
  (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory();
  depo = await hapDepon();
});

/** Opens the raw database (no version, so no upgrade) and counts file rows. */
function numroSkedaret(): Promise<number> {
  return new Promise((zgjidh, refuzo) => {
    const k = indexedDB.open('ngjyhja');
    k.onsuccess = () => {
      const db = k.result;
      const r = db.transaction('skedaret', 'readonly').objectStore('skedaret').count();
      r.onsuccess = () => { db.close(); zgjidh(r.result); };
      r.onerror = () => refuzo(r.error);
    };
    k.onerror = () => refuzo(k.error);
  });
}

describe('depo web faza 5: shtoLiber me prejardhje', () => {
  test('stores title, author and burimi; list and read give them back', async () => {
    const l = await depo.shtoLiber(skedar(), prej());
    expect(l).toMatchObject({ titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680', lloji: 'epub' });
    expect((await depo.listoLibrat())[0].liber).toEqual(l);
    expect(await depo.lexoSkedarin(l.id)).toBe(EPUB);
  });

  test('title trimmed, whitespace collapsed, cut; empty falls back to the file name; author trimmed, empty -> null', async () => {
    expect(await depo.shtoLiber(skedar(EPUB, 'emri_i_skedarit.epub'), prej({ titulli: '  ', autori: '   ', burimi: 'gutenberg:1' }))).toMatchObject({ titulli: 'emri i skedarit', autori: null });
    expect(await depo.shtoLiber(skedar(), prej({ titulli: ' Alice\r\n in  Wonderland ', autori: ' Carroll ', burimi: 'gutenberg:2' }))).toMatchObject({ titulli: 'Alice in Wonderland', autori: 'Carroll' });
    expect((await depo.shtoLiber(skedar(), prej({ titulli: 'x'.repeat(GJATESIA_MAKS_TITULLIT + 50), burimi: 'gutenberg:3' }))).titulli).toHaveLength(GJATESIA_MAKS_TITULLIT);
  });

  test('a title already used gets "(2)"', async () => {
    await depo.shtoLiber(skedar(), prej());
    expect((await depo.shtoLiber(skedar(), prej({ burimi: 'gutenberg:9' }))).titulli).toBe('Meditations (2)');
  });

  test('same burimi again returns the stored book and stores no second file', async () => {
    const a = await depo.shtoLiber(skedar(), prej());
    const b = await depo.shtoLiber(skedar(PDF, 'a.pdf'), prej({ titulli: 'Tjetër' }));
    expect(b).toEqual(a);
    expect(await depo.listoLibrat()).toHaveLength(1);
    expect(await numroSkedaret()).toBe(1);
  });

  test('a known burimi is answered before the file is looked at', async () => {
    const a = await depo.shtoLiber(skedar(), prej());
    expect(await depo.shtoLiber(skedar(HTML), prej())).toEqual(a);
  });

  test('two racing calls with one burimi give one book and one file', async () => {
    const [a, b] = await Promise.all([depo.shtoLiber(skedar(), prej()), depo.shtoLiber(skedar(), prej())]);
    expect(b.id).toBe(a.id);
    expect(await depo.listoLibrat()).toHaveLength(1);
    expect(await numroSkedaret()).toBe(1);
  });

  test('without a provenance: the title inside the EPUB, burimi null, picked files never clash', async () => {
    const a = await depo.shtoLiber(skedar(EPUB, 'libri_im.epub'));
    const b = await depo.shtoLiber(skedar(EPUB, 'libri_im.epub'));
    expect(a).toMatchObject({ titulli: 'Shembull EPUB', autori: null, burimi: null });
    expect(b.titulli).toBe('Shembull EPUB (2)');
    expect(await depo.listoLibrat()).toHaveLength(2);
  });

  test('a non-book is refused and nothing is stored', async () => {
    for (const p of [undefined, prej({ burimi: 'wikisource:mul:X' })]) {
      const e = await depo.shtoLiber(skedar(HTML), p).then(() => null, (x) => x);
      expect(e).toBeInstanceOf(GabimDepoje);
      expect((e as GabimDepoje).message).toBe(GABIM_JO_LIBER);
    }
    expect(await depo.listoLibrat()).toEqual([]);
    expect(await numroSkedaret()).toBe(0);
  });

  test('removing a book frees its burimi', async () => {
    const a = await depo.shtoLiber(skedar(), prej());
    await depo.fshiLiber(a.id);
    const b = await depo.shtoLiber(skedar(), prej());
    expect(b.id).not.toBe(a.id);
  });
});

describe('depo web faza 5: upgrade from a version 4 database', () => {
  test('keeps the old books (burimi null), adds the unique index', async () => {
    const idb = new IDBFactory();
    (globalThis as { indexedDB?: IDBFactory }).indexedDB = idb;
    const v4 = await new Promise<IDBDatabase>((zgjidh, refuzo) => {
      const k = idb.open('ngjyhja', 4);
      k.onupgradeneeded = () => {
        const db = k.result;
        db.createObjectStore('libra', { keyPath: 'id' });
        db.createObjectStore('pozicionet', { keyPath: 'liber_id' });
        db.createObjectStore('cilesimet', { keyPath: 'celesi' });
        db.createObjectStore('skedaret', { keyPath: 'id' });
        db.createObjectStore('idete', { keyPath: 'id' }).createIndex('liber_id', 'liber_id');
        db.createObjectStore('rikujtimet', { keyPath: 'ide_id' });
        db.createObjectStore('seancat', { keyPath: 'id' }).createIndex('mbaroi', 'mbaroi');
        const p = db.createObjectStore('planet', { keyPath: 'id' });
        p.createIndex('ide_id', 'ide_id'); p.createIndex('liber_id', 'liber_id');
      };
      k.onsuccess = () => zgjidh(k.result);
      k.onerror = () => refuzo(k.error);
    });
    await new Promise<void>((zgjidh, refuzo) => {
      const t = v4.transaction(['libra', 'skedaret', 'idete', 'planet'], 'readwrite');
      for (const id of ['v4a', 'v4b']) {
        t.objectStore('libra').put({ id, titulli: `Libri ${id}`, autori: null, lloji: 'pdf', skedari: `skedaret/${id}`, faqe_gjithsej: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null });
        t.objectStore('skedaret').put({ id, base64: PDF });
      }
      // the person's own work at version 4 must come through the upgrade untouched
      t.objectStore('idete').put({ id: 'j1', liber_id: 'v4a', vendi: 'duart', teksti: 'Fjali', shenimi: null, faqja: 3, cfi: null, kapur: '2026-01-02T00:00:00.000Z' });
      t.objectStore('planet').put({ id: 'p1', ide_id: 'j1', liber_id: 'v4a', veprimi: 'Ta provoj', afati: null, kryer: null, si_shkoi: null, krijuar: '2026-01-03T00:00:00.000Z' });
      t.oncomplete = () => zgjidh();
      t.onerror = () => refuzo(t.error);
    });
    v4.close();

    const d = await hapDepon();
    const lista = await d.listoLibrat();
    expect(lista.map((x) => x.liber.id).sort()).toEqual(['v4a', 'v4b']); // two rows without burimi do not clash
    expect(lista.every((x) => x.liber.burimi === null)).toBe(true);
    expect((await d.listoIdete()).map((x) => x.ide.id)).toEqual(['j1']);
    expect((await d.listoPlanet()).map((x) => [x.plan.id, x.liberId, x.titulliLibrit])).toEqual([['p1', 'v4a', 'Libri v4a']]);
    const g = await d.shtoLiber(skedar(), prej());
    expect(await d.shtoLiber(skedar(), prej())).toEqual(g);
    expect(await d.listoLibrat()).toHaveLength(3);
    // the database really is at version 6 with the index in place
    const info = await new Promise<{ v: number; indekset: string[] }>((zgjidh, refuzo) => {
      const k = indexedDB.open('ngjyhja');
      k.onsuccess = () => { const db = k.result; const ix = [...db.transaction('libra').objectStore('libra').indexNames]; db.close(); zgjidh({ v: db.version, indekset: ix }); };
      k.onerror = () => refuzo(k.error);
    });
    expect(info).toEqual({ v: 6, indekset: ['burimi'] });
  });
});
