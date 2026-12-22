// Phase 7, browser store (IndexedDB, fake-indexeddb): the same suite as the phone store, plus what is particular to IndexedDB.
/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { GabimDepoje, type SkedarIZgjedhur } from '../src/kontrata/depo';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import { gabimi, klono, mbushe, suiteEFazes7, TANI, type Ndertuesi } from './te-dhenat-faza7-pjesa';

const EPUB = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')).toString('base64');
const PDF = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');

// Each store lives in its own factory; `hap` makes a new one and the database it opened stays with the store that holds it.
const ndertuesi: Ndertuesi = {
  async hap() { (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory(); return hapDepon(); },
  skedar: (lloji, emri): SkedarIZgjedhur => ({ emri: emri ?? (lloji === 'epub' ? 'k.epub' : 'k.pdf'), madhesia: null, base64: lloji === 'epub' ? EPUB : PDF }),
  paLiber: () => ({ emri: 'shenime.txt', madhesia: null, base64: Buffer.from('Ky nuk eshte liber, vetem tekst i thjeshte mjaftueshem i gjate per koken e skedarit.').toString('base64') }),
};

suiteEFazes7('uebi', ndertuesi);

/** All rows of one store, read from the factory that is current (the raw database, opened without a version so nothing upgrades). */
function rreshtat(magazina: string): Promise<Record<string, unknown>[]> {
  return new Promise((zgjidh, refuzo) => {
    const k = indexedDB.open('ngjyhja');
    k.onsuccess = () => {
      const db = k.result;
      const r = db.transaction(magazina, 'readonly').objectStore(magazina).getAll();
      r.onsuccess = () => { db.close(); zgjidh(r.result as Record<string, unknown>[]); };
      r.onerror = () => refuzo(r.error);
    };
    k.onerror = () => refuzo(k.error);
  });
}
function vendosRresht(magazina: string, r: Record<string, unknown>): Promise<void> {
  return new Promise((zgjidh, refuzo) => {
    const k = indexedDB.open('ngjyhja');
    k.onsuccess = () => {
      const db = k.result;
      const t = db.transaction(magazina, 'readwrite');
      t.objectStore(magazina).put(r);
      t.oncomplete = () => { db.close(); zgjidh(); };
      t.onerror = () => refuzo(t.error);
    };
    k.onerror = () => refuzo(k.error);
  });
}
const MAGAZINAT = ['libra', 'pozicionet', 'idete', 'rikujtimet', 'seancat', 'planet', 'vazot', 'cilesimet', 'skedaret'];
const pamja = async () => Promise.all(MAGAZINAT.map(rreshtat));

describe('uebi: veçoritë e IndexedDB-së', () => {
  test('IndexedDB stays at version 6 (no new store for phase 7); preferences use the cilesimet store', async () => {
    const depo = await ndertuesi.hap();
    await depo.ndryshoPreferencat({ hapatEPare: TANI });
    const versioni = await new Promise<number>((zgjidh) => { const k = indexedDB.open('ngjyhja'); k.onsuccess = () => { const v = k.result.version; k.result.close(); zgjidh(v); }; });
    expect(versioni).toBe(6);
    expect((await rreshtat('cilesimet')).map((r) => r.celesi)).toEqual(['preferencat']);
  });

  test.each([
    ['not JSON', 'kjo nuk eshte json'], ['an array', '[1]'],
    ['parts of the wrong type', JSON.stringify({ kujtesa: 'po', hapatEPare: 5, kopjaEFundit: 'dje' })],
    ['a bad hour', JSON.stringify({ kujtesa: { ndezur: true, ora: { ora: 99, minuta: 0 } } })],
  ])('a damaged stored value (%s) falls back to the defaults', async (_e, vlera) => {
    const depo = await ndertuesi.hap();
    await vendosRresht('cilesimet', { celesi: 'preferencat', vlera });
    const p = await depo.merrPreferencat();
    expect(p.hapatEPare).toBeNull();
    expect(p.kopjaEFundit).toBeNull();
    expect(p.kujtesa.ora).toEqual(PREFERENCAT_BAZE.kujtesa.ora);
  });

  test('a failure in the middle of a restore aborts the one transaction: nothing is written, and the store works after it', async () => {
    const b = await ndertuesi.hap();
    await mbushe(b, ndertuesi);
    const k = klono(await b.eksporto(TANI));
    const ku = await ndertuesi.hap();
    await ku.shtoLiber(ndertuesi.skedar('epub'), { titulli: 'Ekzistuese', autori: null, burimi: 'gutenberg:1' });
    await ku.ndryshoPreferencat({ hapatEPare: TANI });
    const para = await pamja();
    // the books, positions, ideas and reviews are added first; the fifth store (sessions) fails
    const proto = (globalThis as unknown as { IDBObjectStore: { prototype: { add(this: { name: string }, v: unknown): unknown } } }).IDBObjectStore.prototype;
    const origjinali = proto.add;
    const spiun = jest.spyOn(proto, 'add').mockImplementation(function (this: { name: string }, v: unknown) {
      if (this.name === 'seancat') throw new Error('provë');
      return origjinali.call(this, v);
    });
    try {
      const e = await gabimi(ku.rikthe(k));
      expect(e).toBeInstanceOf(GabimDepoje);
      expect(e.mesazhi).toMatch(/Asgjë nuk u ndryshua/);
      expect(spiun).toHaveBeenCalled();
    } finally { spiun.mockRestore(); }
    expect(await pamja()).toEqual(para);
    expect(await rreshtat('idete')).toEqual([]);
    expect(await ku.rikthe(k)).toMatchObject({ libra: 2, idete: 2, seancat: 1 });
  });

  test('restored books are in the books store without a file entry; the file store is untouched until a file is attached', async () => {
    const b = await ndertuesi.hap();
    const ids = await mbushe(b, ndertuesi);
    const ku = await ndertuesi.hap();
    await ku.rikthe(klono(await b.eksporto(TANI)));
    expect(await rreshtat('skedaret')).toEqual([]);
    expect((await rreshtat('libra')).every((r) => r.skedari === null)).toBe(true);
    await ku.vendosSkedarin(ids.epub, ndertuesi.skedar('epub'));
    expect((await rreshtat('skedaret')).map((r) => r.id)).toEqual([ids.epub]);
    expect((await rreshtat('libra')).find((r) => r.id === ids.epub)?.skedari).toBe(`skedaret/${ids.epub}`);
  });
});

test('a file record that is gone: the book stays, without a file, and takes one again', async () => {
  const depo = await ndertuesi.hap();
  const b = await mbushe(depo, ndertuesi);
  await new Promise<void>((zgjidh, refuzo) => {
    const k = indexedDB.open('ngjyhja');
    k.onsuccess = () => {
      const t = k.result.transaction('skedaret', 'readwrite');
      t.objectStore('skedaret').delete(b.pdf);
      t.oncomplete = () => { k.result.close(); zgjidh(); };
      t.onerror = () => refuzo(t.error);
    };
  });
  expect((await gabimi(depo.lexoSkedarin(b.pdf))).mesazhi).toBe('Ky libër nuk ka skedar në këtë telefon. Hape te Biblioteka dhe zgjidh skedarin.');
  const pas = (await depo.listoLibrat()).find((x) => x.liber.id === b.pdf)!;
  expect(pas.liber.skedari).toBeNull();
  expect(pas.pozicioni).toMatchObject({ faqja: 12 });
  await depo.vendosSkedarin(b.pdf, ndertuesi.skedar('pdf'));
  expect(await depo.lexoSkedarin(b.pdf)).toBe(PDF);
});
