/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { GJATESIA_MAKS_IDES, GJATESIA_MAKS_SHENIMIT, GabimDepoje, type Depo } from '../src/kontrata/depo';
import type { Liber } from '../src/kontrata/modeli';

const PDF = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');

let depo: Depo;
let liber: Liber;

async function shtoLiber(emri: string): Promise<Liber> {
  return depo.shtoLiber({ emri, madhesia: 1000, base64: PDF });
}
const pauze = () => new Promise((r) => setTimeout(r, 3));

beforeEach(async () => {
  (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory();
  depo = await hapDepon();
  liber = await shtoLiber('fjalor.pdf');
});

async function gabimiI(p: Promise<unknown>): Promise<GabimDepoje> {
  try { await p; } catch (e) { expect(e).toBeInstanceOf(GabimDepoje); return e as GabimDepoje; }
  throw new Error('pritej gabim');
}

describe('depo web: ideas', () => {
  test('add returns the stored idea; list shows it with the book title', async () => {
    const i = await depo.shtoIde({ liberId: liber.id, vendi: 'zemra', teksti: '  Një   fjali \n e kapur ', faqja: 3, cfi: null });
    expect(i).toMatchObject({ liberId: liber.id, vendi: 'zemra', teksti: 'Një fjali e kapur', shenimi: null, faqja: 3, cfi: null });
    expect(i.id).toBeTruthy();
    expect(await depo.listoIdete()).toEqual([{ ide: i, titulliLibrit: liber.titulli, autoriLibrit: liber.autori }]);
  });

  test('long text is cut, not refused', async () => {
    const i = await depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: 'x'.repeat(GJATESIA_MAKS_IDES + 200), faqja: null, cfi: 'epubcfi(/6/4)' });
    expect(i.teksti).toHaveLength(GJATESIA_MAKS_IDES);
    expect(i.cfi).toBe('epubcfi(/6/4)');
  });

  test('refusals: empty text, unknown book, bad place', async () => {
    const a = await gabimiI(depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: '  \n ', faqja: null, cfi: null }));
    expect(a.mesazhi).toBe('Fjalia nuk u kap. Provo përsëri.');
    const b = await gabimiI(depo.shtoIde({ liberId: 'nuk-ka', vendi: 'koka', teksti: 'a', faqja: null, cfi: null }));
    expect(b.mesazhi).toBe('Ky libër nuk është më në raft.');
    await gabimiI(depo.shtoIde({ liberId: liber.id, vendi: 'këmbë' as never, teksti: 'a', faqja: null, cfi: null }));
    expect(await depo.listoIdete()).toEqual([]);
  });

  test('order newest first, filters by book and place', async () => {
    const dyte = await shtoLiber('tjeter.pdf');
    const a = await depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: 'a', faqja: 1, cfi: null });
    await pauze();
    const b = await depo.shtoIde({ liberId: dyte.id, vendi: 'zemra', teksti: 'b', faqja: 1, cfi: null });
    await pauze();
    const c = await depo.shtoIde({ liberId: liber.id, vendi: 'zemra', teksti: 'c', faqja: 2, cfi: null });
    expect((await depo.listoIdete()).map((x) => x.ide.id)).toEqual([c.id, b.id, a.id]);
    expect((await depo.listoIdete({ liberId: liber.id })).map((x) => x.ide.id)).toEqual([c.id, a.id]);
    expect((await depo.listoIdete({ vendi: 'zemra' })).map((x) => x.ide.id)).toEqual([c.id, b.id]);
    expect((await depo.listoIdete({ liberId: dyte.id, vendi: 'zemra' })).map((x) => x.ide.id)).toEqual([b.id]);
    expect(await depo.listoIdete({ liberId: dyte.id, vendi: 'koka' })).toEqual([]);
  });

  test('the place that colours each book: most ideas, the newest on a tie, none for a book without ideas', async () => {
    const dyte = await shtoLiber('dytë.pdf');
    expect((await depo.vendetELibrave()).size).toBe(0);
    const shto = async (liberId: string, vendi: 'koka' | 'zemra' | 'barku' | 'duart') => { await pauze(); return depo.shtoIde({ liberId, vendi, teksti: 'fjali', faqja: 1, cfi: null }); };
    await shto(liber.id, 'koka');
    const zemra = await shto(liber.id, 'zemra');
    expect([...(await depo.vendetELibrave())]).toEqual([[liber.id, 'zemra']]);
    await shto(dyte.id, 'duart');
    await shto(liber.id, 'koka');
    const v = await depo.vendetELibrave();
    expect([v.get(liber.id), v.get(dyte.id)]).toEqual(['koka', 'duart']);
    for (const x of await depo.listoIdete({ liberId: liber.id })) if (x.ide.id !== zemra.id) await depo.fshiIde(x.ide.id);
    expect((await depo.vendetELibrave()).get(liber.id)).toBe('zemra');
    await depo.fshiIde(zemra.id);
    expect((await depo.vendetELibrave()).has(liber.id)).toBe(false);
  });

  test('removing the book keeps its ideas, with its name (rule 126)', async () => {
    const i = await depo.shtoIde({ liberId: liber.id, vendi: 'barku', teksti: 'mbetet', faqja: null, cfi: null });
    await depo.fshiLiber(liber.id);
    const l = await depo.listoIdete();
    expect(l).toEqual([{ ide: i, titulliLibrit: liber.titulli, autoriLibrit: liber.autori, hequr: true }]);
    expect(await depo.listoIdete({ liberId: liber.id })).toHaveLength(1);
    await gabimiI(depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: 'x', faqja: null, cfi: null }));
  });

  test('note: trimmed, cut, cleared with empty or null, unknown id refused', async () => {
    const i = await depo.shtoIde({ liberId: liber.id, vendi: 'duart', teksti: 'a', faqja: null, cfi: null });
    await depo.ndryshoShenimin(i.id, '  do ta provoj  ');
    expect((await depo.listoIdete())[0].ide.shenimi).toBe('do ta provoj');
    await depo.ndryshoShenimin(i.id, 'y'.repeat(GJATESIA_MAKS_SHENIMIT + 9));
    expect((await depo.listoIdete())[0].ide.shenimi).toHaveLength(GJATESIA_MAKS_SHENIMIT);
    await depo.ndryshoShenimin(i.id, '   ');
    expect((await depo.listoIdete())[0].ide.shenimi).toBeNull();
    await depo.ndryshoShenimin(i.id, 'prap');
    await depo.ndryshoShenimin(i.id, null);
    expect((await depo.listoIdete())[0].ide.shenimi).toBeNull();
    await gabimiI(depo.ndryshoShenimin('nuk-ka', 'a'));
  });

  test('delete removes one idea; an unknown id resolves', async () => {
    const a = await depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: 'a', faqja: null, cfi: null });
    const b = await depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: 'b', faqja: null, cfi: null });
    await depo.fshiIde(a.id);
    await expect(depo.fshiIde('nuk-ka')).resolves.toBeUndefined();
    expect((await depo.listoIdete()).map((x) => x.ide.id)).toEqual([b.id]);
  });

});

describe('depo web: upgrade from a version 1 database', () => {
  test('keeps the book, the position and the settings, and the ideas work after', async () => {
    const idb = new IDBFactory();
    (globalThis as { indexedDB?: IDBFactory }).indexedDB = idb;
    // A version 1 database exactly as the phase 1 app left it.
    const v1 = await new Promise<IDBDatabase>((zgjidh, refuzo) => {
      const k = idb.open('ngjyhja', 1);
      k.onupgradeneeded = () => {
        const db = k.result;
        db.createObjectStore('libra', { keyPath: 'id' });
        db.createObjectStore('pozicionet', { keyPath: 'liber_id' });
        db.createObjectStore('cilesimet', { keyPath: 'celesi' });
        db.createObjectStore('skedaret', { keyPath: 'id' });
      };
      k.onsuccess = () => zgjidh(k.result);
      k.onerror = () => refuzo(k.error);
    });
    await new Promise<void>((zgjidh, refuzo) => {
      const t = v1.transaction(['libra', 'pozicionet', 'cilesimet', 'skedaret'], 'readwrite');
      t.objectStore('libra').put({ id: 'v1', titulli: 'Libri i vjetër', autori: null, lloji: 'pdf', skedari: 'skedaret/v1', faqe_gjithsej: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null });
      t.objectStore('skedaret').put({ id: 'v1', base64: PDF });
      t.objectStore('pozicionet').put({ liber_id: 'v1', faqja: 5, cfi: null, perqind: 0.4, ndryshuar: '2026-01-02T00:00:00.000Z' });
      t.objectStore('cilesimet').put({ celesi: 'leximi', vlera: JSON.stringify({ tema: 'erret', madhesiaShkronjave: 120, zmadhimiPdf: 150 }) });
      t.oncomplete = () => zgjidh();
      t.onerror = () => refuzo(t.error);
    });
    v1.close();

    const d = await hapDepon();
    const libra = await d.listoLibrat();
    expect(libra).toHaveLength(1);
    expect(libra[0].liber.titulli).toBe('Libri i vjetër');
    expect(libra[0].pozicioni).toMatchObject({ faqja: 5, perqind: 0.4 });
    expect(await d.lexoSkedarin('v1')).toBe(PDF);
    expect(await d.merrCilesimet()).toEqual({ tema: 'erret', madhesiaShkronjave: 120, zmadhimiPdf: 150 });
    expect(await d.listoIdete()).toEqual([]);
    const i = await d.shtoIde({ liberId: 'v1', vendi: 'koka', teksti: 'pas përmirësimit', faqja: 5, cfi: null });
    expect(await d.listoIdete({ liberId: 'v1' })).toEqual([{ ide: i, titulliLibrit: 'Libri i vjetër', autoriLibrit: null }]);
  });
});
