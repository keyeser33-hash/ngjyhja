// Phase 7, phone store: preferences, backup export and restore, vendosSkedarin, run against a real SQLite (node:sqlite) and an in-memory
// stand-in for expo-file-system. The store file is required with its full name so the web project of jest-expo/universal does not pick depo.web.ts.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import * as SQL from '../src/te-dhenat/sql';
import { GabimDepoje, type Depo, type SkedarIZgjedhur } from '../src/kontrata/depo';
import { PREFERENCAT_BAZE } from '../src/kontrata/aplikacioni';
import { statistika } from './te-dhenat-sqlite-mock';
import { gabimi, klono, mbushe, suiteEFazes7, TANI, type Ndertuesi } from './te-dhenat-faza7-pjesa';

type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] }; close(): void };
let DatabaseSync: (new (p: string) => Db) | null = null;
try { DatabaseSync = (require('node:sqlite') as { DatabaseSync: new (p: string) => Db }).DatabaseSync; } catch { DatabaseSync = null; }
const nese = DatabaseSync ? describe : describe.skip;

const EPUB = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')));
const PDF = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')));

// ---- stand-ins (names start with `mock` so jest.mock factories may use them)
const mockSkedaret = new Map<string, Uint8Array>();
let mockDb: Db;
const mockUri = (a: unknown, b?: string): string => {
  const baza = typeof a === 'string' ? a : (a as { uri: string }).uri;
  return b === undefined ? baza : `${baza.replace(/\/$/, '')}/${b}`;
};

jest.mock('expo-sqlite', () => ({
  // The database is taken when the store opens, so two stores in one test stay apart.
  openDatabaseAsync: async () => (require('./te-dhenat-sqlite-mock') as typeof import('./te-dhenat-sqlite-mock')).krijoDbMock(mockDb),
}), { virtual: true });

jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(a: unknown, b?: string) { this.uri = mockUri(a, b); }
    get exists() { return mockSkedaret.has(this.uri); }
    get size() { return mockSkedaret.get(this.uri)?.length ?? 0; }
    delete() { mockSkedaret.delete(this.uri); }
    async copy(d: File) { mockSkedaret.set(d.uri, mockSkedaret.get(this.uri)!); }
    open() { const b = mockSkedaret.get(this.uri)!; return { readBytes: async (n: number) => b.slice(0, n), close: () => undefined }; }
    async base64() { return Buffer.from(mockSkedaret.get(this.uri)!).toString('base64'); }
  }
  class Directory { create() { /* folders are implicit */ } }
  return { File, Directory, Paths: { document: { uri: 'file:///doc/' }, cache: { uri: 'file:///cache/' } }, FileMode: { ReadOnly: 'r' } };
}, { virtual: true });

nese('depo e telefonit, faza 7', () => {
  let n = 0;
  const bazat: Db[] = [];
  const cache = (baj: Uint8Array, emri: string, madhesia?: number | null): SkedarIZgjedhur => {
    const uri = `file:///cache/${++n}-${emri}`;
    mockSkedaret.set(uri, baj);
    return { emri, madhesia: madhesia === undefined ? baj.length : madhesia, uri };
  };
  const ndertuesi: Ndertuesi = {
    async hap() {
      mockDb = new DatabaseSync!(':memory:');
      bazat.push(mockDb);
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return (require('../src/te-dhenat/depo.ts') as typeof import('../src/te-dhenat/depo')).hapDepon();
    },
    skedar: (lloji, emri) => (lloji === 'epub' ? cache(EPUB, emri ?? 'k.epub') : cache(PDF, emri ?? 'k.pdf')),
    paLiber: () => cache(new Uint8Array(Buffer.from('Ky nuk eshte liber, vetem tekst i thjeshte mjaftueshem i gjate per koken e skedarit.')), 'shenime.txt'),
  };
  beforeEach(() => { mockSkedaret.clear(); });
  afterEach(() => { while (bazat.length) bazat.pop()!.close(); });

  suiteEFazes7('telefoni', ndertuesi);

  test('a file gone from the phone: the book stays, without a file, and takes one again; a read that fails changes nothing', async () => {
    const depo = await ndertuesi.hap();
    const b = await mbushe(depo, ndertuesi);
    const shtegu = [...mockSkedaret.keys()].find((k) => k.startsWith('file:///doc/') && k.includes(b.pdf))!;
    const baj = mockSkedaret.get(shtegu)!;
    // there, but it cannot be read now (no memory): the row keeps its file
    mockSkedaret.set(shtegu, null as unknown as Uint8Array);
    expect((await gabimi(depo.lexoSkedarin(b.pdf))).mesazhi).toBe('Libri nuk u hap. Provo përsëri.');
    expect((await depo.listoLibrat()).find((x) => x.liber.id === b.pdf)!.liber.skedari).not.toBeNull();
    mockSkedaret.delete(shtegu);
    expect((await gabimi(depo.lexoSkedarin(b.pdf))).mesazhi).toBe('Ky libër nuk ka skedar në këtë telefon. Hape te Biblioteka dhe zgjidh skedarin.');
    const pas = (await depo.listoLibrat()).find((x) => x.liber.id === b.pdf)!;
    expect(pas.liber.skedari).toBeNull();
    expect(pas.pozicioni).toMatchObject({ faqja: 12 });
    expect((await depo.listoIdete()).some((x) => x.ide.id === b.idete[1])).toBe(true);
    await depo.vendosSkedarin(b.pdf, ndertuesi.skedar('pdf'));
    expect(await depo.lexoSkedarin(b.pdf)).toBe(Buffer.from(baj).toString('base64'));
  });

  describe('telefoni: veçoritë e SQLite-it dhe të skedarëve', () => {
    let depo: Depo;
    const nr = (t: string) => (mockDb.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n;
    const tabelat = ['libra', 'pozicionet', 'idete', 'rikujtimet', 'seancat', 'planet', 'vazot', 'cilesimet'];
    const pamja = () => tabelat.map((t) => mockDb.prepare(`SELECT * FROM ${t} ORDER BY 1, 2`).all());
    beforeEach(async () => { depo = await ndertuesi.hap(); });

    test('no migration: a new database is still at version 6 and preferences use the cilesimet table', async () => {
      expect((mockDb.prepare(SQL.LEXO_VERSIONIN).get() as { user_version: number }).user_version).toBe(6);
      await depo.ndryshoPreferencat({ hapatEPare: TANI });
      expect(mockDb.prepare('SELECT celesi FROM cilesimet').all()).toEqual([{ celesi: 'preferencat' }]);
    });

    test.each([
      ['not JSON', 'kjo nuk eshte json'], ['JSON null', 'null'], ['a number', '5'], ['an array', '[1]'],
      ['parts of the wrong type', JSON.stringify({ kujtesa: 'po', hapatEPare: 5, kopjaEFundit: 'dje' })],
      ['a bad hour', JSON.stringify({ kujtesa: { ndezur: true, ora: { ora: 99, minuta: 0 } } })],
    ])('a damaged stored value (%s) falls back part by part to the defaults', async (_e, vlera) => {
      mockDb.prepare(SQL.RUAJ_CILESIMET).run('preferencat', vlera);
      const p = await depo.merrPreferencat();
      expect(p.hapatEPare).toBeNull();
      expect(p.kopjaEFundit).toBeNull();
      expect(p.kujtesa.ora).toEqual(PREFERENCAT_BAZE.kujtesa.ora);
      expect(p.kujtesa.ndezur).toBe(vlera.includes('"ndezur":true'));
    });

    test('valid parts of a stored value are kept when another part is bad', async () => {
      mockDb.prepare(SQL.RUAJ_CILESIMET).run('preferencat', JSON.stringify({ kujtesa: { ndezur: true, ora: { ora: 6, minuta: 30 } }, hapatEPare: 'x', kopjaEFundit: TANI }));
      expect(await depo.merrPreferencat()).toEqual({ ...PREFERENCAT_BAZE, kujtesa: { ndezur: true, ora: { ora: 6, minuta: 30 } }, hapatEPare: null, kopjaEFundit: TANI });
    });

    test('restore adds with plain INSERTs: the books come in with skedari NULL and every position has its book', async () => {
      const burimi = await mbushe(depo, ndertuesi);
      const k = klono(await depo.eksporto(TANI));
      const ku = await ndertuesi.hap();
      await ku.rikthe(k);
      expect(mockDb.prepare('SELECT COUNT(*) AS n FROM libra WHERE skedari IS NOT NULL').get()).toEqual({ n: 0 });
      expect(nr('pozicionet')).toBe(2);
      expect(mockDb.prepare('PRAGMA foreign_key_check').all()).toEqual([]); // the transaction itself does not check it
      expect(burimi.epub).toBeTruthy();
    });

    test('a failure in the middle of a restore leaves nothing written, and the store works after it', async () => {
      const k = klono(await (async () => { const b = await ndertuesi.hap(); await mbushe(b, ndertuesi); return b.eksporto(TANI); })());
      const ku = await ndertuesi.hap();
      await ku.shtoLiber(ndertuesi.skedar('epub'), { titulli: 'Ekzistuese', autori: null, burimi: 'gutenberg:1' });
      await ku.ndryshoPreferencat({ hapatEPare: TANI });
      const para = pamja();
      // books, positions, ideas and reviews go in first, then the sessions fail
      mockDb.exec("CREATE TRIGGER prish BEFORE INSERT ON seancat BEGIN SELECT RAISE(ABORT, 'provë'); END");
      const e = await gabimi(ku.rikthe(k));
      expect(e).toBeInstanceOf(GabimDepoje);
      expect(e.mesazhi).toMatch(/Asgjë nuk u ndryshua/);
      expect(pamja()).toEqual(para);
      expect(nr('idete')).toBe(0);
      mockDb.exec('DROP TRIGGER prish');
      expect(await ku.rikthe(k)).toMatchObject({ libra: 2, idete: 2, seancat: 1 });
      expect(nr('seancat')).toBe(1);
    });

    test('a failed restore does not stop the next write in the queue', async () => {
      const ku = await ndertuesi.hap();
      const k = klono(await (async () => { const b = await ndertuesi.hap(); await mbushe(b, ndertuesi); return b.eksporto(TANI); })());
      const r = await Promise.allSettled([ku.rikthe({ lloji: 'tjeter' }), ku.ndryshoPreferencat({ hapatEPare: TANI }), ku.rikthe(k)]);
      expect(r.map((x) => x.status)).toEqual(['rejected', 'fulfilled', 'fulfilled']);
      expect((await ku.merrPreferencat()).hapatEPare).toBe(TANI);
    });

    test('vendosSkedarin: the picker copy is removed after success, after a refusal; a refused kind leaves no stored file', async () => {
      const b = await ndertuesi.hap();
      const ids = await mbushe(b, ndertuesi);
      const ku = await ndertuesi.hap();
      await ku.rikthe(klono(await b.eksporto(TANI)));
      const ruajtura = () => [...mockSkedaret.keys()].filter((u) => u.startsWith('file:///doc/librat/')).length;
      const para = ruajtura();
      const gabim = ndertuesi.skedar('epub', 'gabim.epub');
      await gabimi(ku.vendosSkedarin(ids.pdf, gabim));
      expect(mockSkedaret.has(gabim.uri!)).toBe(false);
      expect(ruajtura()).toBe(para);
      const mire = ndertuesi.skedar('epub', 'mire.epub');
      const l = await ku.vendosSkedarin(ids.epub, mire);
      expect(mockSkedaret.has(mire.uri!)).toBe(false);
      expect(l.skedari).toMatch(/^librat\/.+\.bin$/);
      expect(ruajtura()).toBe(para + 1);
      expect((mockDb.prepare('SELECT skedari FROM libra WHERE id = ?').get(ids.epub) as { skedari: string }).skedari).toBe(l.skedari);
      // a second file for the same book: refused, copy removed, still one stored file
      const e2 = ndertuesi.skedar('epub', 'edhe.epub');
      await gabimi(ku.vendosSkedarin(ids.epub, e2));
      expect(mockSkedaret.has(e2.uri!)).toBe(false);
      expect(ruajtura()).toBe(para + 1);
    });

    test('deleting a restored book (no file) works and keeps its ideas', async () => {
      const b = await ndertuesi.hap();
      const ids = await mbushe(b, ndertuesi);
      const ku = await ndertuesi.hap();
      await ku.rikthe(klono(await b.eksporto(TANI)));
      await ku.fshiLiber(ids.epub);
      expect((await ku.listoLibrat()).map((x) => x.liber.id)).toEqual([ids.pdf]);
      expect(await ku.listoIdete({ liberId: ids.epub })).toHaveLength(1);
    });

    describe('izolimi i rikthimit dhe kopjes', () => {
      const plote = async () => { const b = await ndertuesi.hap(); const ids = await mbushe(b, ndertuesi); return { k: klono(await b.eksporto(TANI)), ids }; };
      beforeEach(() => { statistika.ekskluzive = 0; statistika.pergatitur = 0; statistika.finalizuar = 0; statistika.paPritje = 0; });

      test('rikthe and eksporto each run in one exclusive transaction; every query goes through it (the main connection waits while it is open, so a stray query would hang)', async () => {
        const { k } = await plote();
        const ku = await ndertuesi.hap();
        statistika.ekskluzive = 0;
        await ku.rikthe(k);
        expect(statistika.ekskluzive).toBe(1);
        await ku.eksporto(TANI);
        expect(statistika.ekskluzive).toBe(2);
        expect(statistika.paPritje).toBe(0); // each waits for a write of the main connection instead of failing at once
      });

      test('shenoTeLexuar next to a restore does not open a transaction inside it: both finish and the restore is whole', async () => {
        const { k, ids } = await plote();
        const ku = await ndertuesi.hap();
        await ku.rikthe({ ...k, idete: [], rikujtimet: [], seancat: [], planet: [], vazot: [] });
        const r = await Promise.allSettled([ku.rikthe(k), ku.shenoTeLexuar(ids.epub, TANI), ku.shenoTeLexuar(ids.pdf, null)]);
        expect(r.map((x) => x.status)).toEqual(['fulfilled', 'fulfilled', 'fulfilled']);
        expect(nr('idete')).toBe(2);
        expect(nr('vazot')).toBe(2);
        expect(nr('seancat')).toBe(1);
        expect((await ku.listoLibrat()).find((x) => x.liber.id === ids.epub)?.liber.mbaruar).toBe(TANI);
      });

      test('two shenoTeLexuar at once, one for an unknown book: the good one is written, the bad one is refused and rolls back alone', async () => {
        const { k, ids } = await plote();
        const ku = await ndertuesi.hap();
        await ku.rikthe(k);
        const r = await Promise.allSettled([ku.shenoTeLexuar('nuk-ka', TANI), ku.shenoTeLexuar(ids.epub, TANI)]);
        expect(r.map((x) => x.status)).toEqual(['rejected', 'fulfilled']);
        expect((r[0] as PromiseRejectedResult).reason).toBeInstanceOf(GabimDepoje);
        expect((await ku.listoLibrat()).find((x) => x.liber.id === ids.epub)?.liber.mbaruar).toBe(TANI);
      });

      test('a restore writes with one prepared statement per table and finalizes every one, also when it fails', async () => {
        const { k } = await plote();
        const ku = await ndertuesi.hap();
        await ku.rikthe(k);
        expect(statistika.pergatitur).toBe(7);
        expect(statistika.finalizuar).toBe(7);
        const ku2 = await ndertuesi.hap();
        mockDb.exec("CREATE TRIGGER prish BEFORE INSERT ON seancat BEGIN SELECT RAISE(ABORT, 'provë'); END");
        statistika.pergatitur = 0; statistika.finalizuar = 0;
        await gabimi(ku2.rikthe(k));
        expect(statistika.pergatitur).toBeGreaterThan(0);
        expect(statistika.finalizuar).toBe(statistika.pergatitur);
        expect(nr('libra')).toBe(0);
      });

      test('a restore of a table with many rows is correct (the prepared statement is reused)', async () => {
        const { k } = await plote();
        const shume = Array.from({ length: 300 }, (_, i) => ({ id: `ide-${i}`, liberId: k.libra[0].id, vendi: 'koka' as const, teksti: `Ideja ${i}`, shenimi: null, faqja: null, cfi: null, kapur: TANI }));
        const ku = await ndertuesi.hap();
        expect(await ku.rikthe({ ...k, idete: [...k.idete, ...shume] })).toMatchObject({ idete: 302 });
        expect(nr('idete')).toBe(302);
      });

      test.each(['fshi-para', 'skedari-para'] as const)('fshiLiber and vendosSkedarin at once (%s) never leave a stored file nobody points at', async (radha) => {
        const { k, ids } = await plote();
        const ku = await ndertuesi.hap();
        await ku.rikthe(k); // the EPUB is here without its file
        const ruajtura = () => [...mockSkedaret.keys()].filter((u) => u.startsWith('file:///doc/librat/')).length;
        const para = ruajtura();
        const fshi = () => ku.fshiLiber(ids.epub);
        const vendos = () => ku.vendosSkedarin(ids.epub, ndertuesi.skedar('epub', 'vone.epub'));
        await Promise.allSettled(radha === 'fshi-para' ? [fshi(), vendos()] : [vendos(), fshi()]);
        expect(nr('libra WHERE id = \'' + ids.epub + '\'')).toBe(0);
        expect(ruajtura()).toBe(para);
      });
    });
  });
});
