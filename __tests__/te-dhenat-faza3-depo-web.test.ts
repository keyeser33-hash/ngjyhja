/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { GabimDepoje, type Depo } from '../src/kontrata/depo';
import type { Ide, Liber, Seanca } from '../src/kontrata/modeli';
import { rikujtimiFillestar } from '../src/kontrata/ndihmese';

const PDF = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');
const DITA = 24 * 3600 * 1000;

let depo: Depo;
let liber: Liber;

beforeEach(async () => {
  (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory();
  depo = await hapDepon();
  liber = await depo.shtoLiber({ emri: 'fjalor.pdf', madhesia: 1000, base64: PDF });
});

const ideRe = (t = 'fjali') => depo.shtoIde({ liberId: liber.id, vendi: 'koka', teksti: t, faqja: 1, cfi: null });
async function gabimiI(p: Promise<unknown>): Promise<GabimDepoje> {
  try { await p; } catch (e) { expect(e).toBeInstanceOf(GabimDepoje); return e as GabimDepoje; }
  throw new Error('pritej gabim');
}
const pas = (i: Ide, ms: number) => new Date(Date.parse(i.kapur) + ms).toISOString();
const seanca = (p: Partial<Seanca> = {}): Seanca => ({ id: 's1', liberId: liber.id, filloi: '2026-03-01T10:00:00.000Z', mbaroi: '2026-03-01T10:10:00.000Z', sekonda: 600, ngaPerqind: 0.1, deriPerqind: 0.2, ide: 1, ...p });

describe('depo web faza 3: reviews', () => {
  test('an idea without a row follows rikujtimiFillestar: not due before a day, due after', async () => {
    const i = await ideRe();
    const para = await depo.rikujtimet(pas(i, 1000)); // the same local day it was caught
    expect(para.sot).toEqual([]);
    expect(para.tjetra).toBe(rikujtimiFillestar(i.id, i.kapur).radhaTjeter);
    const pasi = await depo.rikujtimet(pas(i, DITA));
    expect(pasi.sot).toEqual([{ ide: i, titulliLibrit: liber.titulli, rikujtim: rikujtimiFillestar(i.id, i.kapur) }]);
    expect(pasi.tjetra).toBeNull();
  });

  test('upsert replaces the state; a learnt idea is never due', async () => {
    const i = await ideRe();
    const tani = pas(i, 5 * DITA);
    await depo.ruajRikujtimin({ ideId: i.id, hapi: 1, radhaTjeter: pas(i, 8 * DITA) });
    let r = await depo.rikujtimet(tani);
    expect(r.sot).toEqual([]);
    expect(r.tjetra).toBe(pas(i, 8 * DITA));
    await depo.ruajRikujtimin({ ideId: i.id, hapi: 2, radhaTjeter: pas(i, 2 * DITA) });
    r = await depo.rikujtimet(tani);
    expect(r.sot).toHaveLength(1);
    expect(r.sot[0].rikujtim).toEqual({ ideId: i.id, hapi: 2, radhaTjeter: pas(i, 2 * DITA) });
    await depo.ruajRikujtimin({ ideId: i.id, hapi: 4, radhaTjeter: null });
    r = await depo.rikujtimet(pas(i, 500 * DITA));
    expect(r).toEqual({ sot: [], tjetra: null, kaIde: true });
  });

  test('hapi is clamped to 0..4', async () => {
    const i = await ideRe();
    await depo.ruajRikujtimin({ ideId: i.id, hapi: 9 as never, radhaTjeter: pas(i, 1) });
    expect((await depo.rikujtimet(pas(i, 2))).sot[0].rikujtim.hapi).toBe(4);
  });

  test('due ones come oldest first', async () => {
    const a = await ideRe('a'); const b = await ideRe('b');
    await depo.ruajRikujtimin({ ideId: a.id, hapi: 1, radhaTjeter: '2026-03-05T00:00:00.000Z' });
    await depo.ruajRikujtimin({ ideId: b.id, hapi: 1, radhaTjeter: '2026-03-04T00:00:00.000Z' });
    const r = await depo.rikujtimet('2026-03-06T00:00:00.000Z');
    expect(r.sot.map((x) => x.ide.id)).toEqual([b.id, a.id]);
  });

  test('an unknown idea is refused and nothing is written', async () => {
    const g = await gabimiI(depo.ruajRikujtimin({ ideId: 'nuk-ka', hapi: 1, radhaTjeter: null }));
    expect(g.mesazhi).toBe('Ideja nuk u gjet.');
    expect(await depo.rikujtimet('2100-01-01T00:00:00.000Z')).toEqual({ sot: [], tjetra: null, kaIde: false });
  });

  test('removing the idea removes its review (a new idea is not mixed up with it)', async () => {
    const i = await ideRe();
    await depo.ruajRikujtimin({ ideId: i.id, hapi: 2, radhaTjeter: pas(i, 3 * DITA) });
    await depo.fshiIde(i.id);
    expect(await depo.rikujtimet('2100-01-01T00:00:00.000Z')).toEqual({ sot: [], tjetra: null, kaIde: false });
    const g = await gabimiI(depo.ruajRikujtimin({ ideId: i.id, hapi: 2, radhaTjeter: null }));
    expect(g.mesazhi).toBe('Ideja nuk u gjet.');
  });

  test('removing the book keeps the idea and its review, with the name it had (rule 126)', async () => {
    const i = await ideRe();
    await depo.ruajRikujtimin({ ideId: i.id, hapi: 1, radhaTjeter: pas(i, 1) });
    await depo.fshiLiber(liber.id);
    const r = await depo.rikujtimet(pas(i, 2));
    expect(r.sot).toHaveLength(1);
    expect(r.sot[0]).toMatchObject({ titulliLibrit: liber.titulli, hequr: true });
  });
});

describe('depo web faza 3: sessions', () => {
  test('under 20 seconds is not stored; 20 is', async () => {
    await depo.ruajSeancen(seanca({ id: 'x', sekonda: 19 }));
    expect(await depo.listoSeancat('2000-01-01T00:00:00.000Z')).toEqual([]);
    await depo.ruajSeancen(seanca({ id: 'y', sekonda: 20 }));
    expect((await depo.listoSeancat('2000-01-01T00:00:00.000Z')).map((s) => s.id)).toEqual(['y']);
  });

  test('saving the same id twice replaces it', async () => {
    await depo.ruajSeancen(seanca({ sekonda: 30 }));
    await depo.ruajSeancen(seanca({ sekonda: 90, ide: 3 }));
    const l = await depo.listoSeancat('2000-01-01T00:00:00.000Z');
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ sekonda: 90, ide: 3 });
  });

  test('values are clamped; a session outlives its book', async () => {
    await depo.ruajSeancen(seanca({ ngaPerqind: -0.5, deriPerqind: 7, ide: -1, sekonda: 45.7 }));
    await depo.fshiLiber(liber.id);
    const [s] = await depo.listoSeancat('2000-01-01T00:00:00.000Z');
    expect(s).toMatchObject({ ngaPerqind: 0, deriPerqind: 1, ide: 0, sekonda: 45 });
  });

  test('listing from a time: end at or after, oldest first', async () => {
    await depo.ruajSeancen(seanca({ id: 'c', mbaroi: '2026-03-03T00:00:00.000Z' }));
    await depo.ruajSeancen(seanca({ id: 'a', mbaroi: '2026-03-01T00:00:00.000Z' }));
    await depo.ruajSeancen(seanca({ id: 'b', mbaroi: '2026-03-02T00:00:00.000Z' }));
    expect((await depo.listoSeancat('2026-03-02T00:00:00.000Z')).map((s) => s.id)).toEqual(['b', 'c']);
    expect((await depo.listoSeancat('2026-03-04T00:00:00.000Z'))).toEqual([]);
  });
});

describe('depo web faza 3: daily goal', () => {
  test('default 20, saves an allowed value, refuses others', async () => {
    expect(await depo.merrQellimin()).toBe(20);
    await depo.ruajQellimin(45);
    expect(await depo.merrQellimin()).toBe(45);
    for (const x of [25, 0, -10, NaN, '30' as never]) {
      expect((await gabimiI(depo.ruajQellimin(x as number))).mesazhi).toBe('Qëllimi nuk u ruajt.');
    }
    expect(await depo.merrQellimin()).toBe(45);
  });
  test('does not disturb the reading settings', async () => {
    await depo.ruajCilesimet({ tema: 'erret', madhesiaShkronjave: 120, zmadhimiPdf: 150 });
    await depo.ruajQellimin(10);
    expect(await depo.merrCilesimet()).toEqual({ tema: 'erret', madhesiaShkronjave: 120, zmadhimiPdf: 150 });
  });
});

describe('depo web faza 3: upgrade from a version 2 database', () => {
  test('keeps the book, position and idea; reviews and sessions work after', async () => {
    const idb = new IDBFactory();
    (globalThis as { indexedDB?: IDBFactory }).indexedDB = idb;
    const v2 = await new Promise<IDBDatabase>((zgjidh, refuzo) => {
      const k = idb.open('ngjyhja', 2);
      k.onupgradeneeded = () => {
        const db = k.result;
        db.createObjectStore('libra', { keyPath: 'id' });
        db.createObjectStore('pozicionet', { keyPath: 'liber_id' });
        db.createObjectStore('cilesimet', { keyPath: 'celesi' });
        db.createObjectStore('skedaret', { keyPath: 'id' });
        db.createObjectStore('idete', { keyPath: 'id' }).createIndex('liber_id', 'liber_id');
      };
      k.onsuccess = () => zgjidh(k.result);
      k.onerror = () => refuzo(k.error);
    });
    await new Promise<void>((zgjidh, refuzo) => {
      const t = v2.transaction(['libra', 'pozicionet', 'skedaret', 'idete'], 'readwrite');
      t.objectStore('libra').put({ id: 'v2', titulli: 'Libri i vjetër', autori: null, lloji: 'pdf', skedari: 'skedaret/v2', faqe_gjithsej: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null });
      t.objectStore('skedaret').put({ id: 'v2', base64: PDF });
      t.objectStore('pozicionet').put({ liber_id: 'v2', faqja: 5, cfi: null, perqind: 0.4, ndryshuar: '2026-01-02T00:00:00.000Z' });
      t.objectStore('idete').put({ id: 'i2', liber_id: 'v2', vendi: 'zemra', teksti: 'e vjetër', shenimi: null, faqja: 5, cfi: null, kapur: '2026-01-03T00:00:00.000Z' });
      t.oncomplete = () => zgjidh();
      t.onerror = () => refuzo(t.error);
    });
    v2.close();

    const d = await hapDepon();
    const libra = await d.listoLibrat();
    expect(libra).toHaveLength(1);
    expect(libra[0].pozicioni).toMatchObject({ faqja: 5, perqind: 0.4 });
    expect(await d.lexoSkedarin('v2')).toBe(PDF);
    expect((await d.listoIdete()).map((x) => x.ide.id)).toEqual(['i2']);
    // The old idea has no row: due one day after it was caught.
    const r = await d.rikujtimet('2026-01-05T00:00:00.000Z');
    expect(r.sot.map((x) => x.ide.id)).toEqual(['i2']);
    await d.ruajRikujtimin({ ideId: 'i2', hapi: 1, radhaTjeter: '2026-02-01T00:00:00.000Z' });
    expect((await d.rikujtimet('2026-01-05T00:00:00.000Z')).tjetra).toBe('2026-02-01T00:00:00.000Z');
    await d.ruajSeancen({ id: 's', liberId: 'v2', filloi: '2026-03-01T10:00:00.000Z', mbaroi: '2026-03-01T10:10:00.000Z', sekonda: 600, ngaPerqind: 0.4, deriPerqind: 0.5, ide: 0 });
    expect(await d.listoSeancat('2026-03-01T00:00:00.000Z')).toHaveLength(1);
    expect(await d.merrQellimin()).toBe(20);
  });
});
