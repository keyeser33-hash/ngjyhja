// Phase 5, phone store: shtoLiber with a provenance, run against a real SQLite (node:sqlite) and an in-memory stand-in for expo-file-system.
// The store file is required with its full name so the web project of jest-expo/universal does not pick depo.web.ts.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import * as SQL from '../src/te-dhenat/sql';
import { GabimDepoje, GJATESIA_MAKS_TITULLIT, type Depo } from '../src/kontrata/depo';
import { librinERiMePrejardhje } from '../src/te-dhenat/logjika';
import { GABIM_JO_LIBER } from '../src/kontrata/ndihmese';

type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] }; close(): void };
let DatabaseSync: (new (p: string) => Db) | null = null;
try { DatabaseSync = (require('node:sqlite') as { DatabaseSync: new (p: string) => Db }).DatabaseSync; } catch { DatabaseSync = null; }
const nese = DatabaseSync ? describe : describe.skip;

const EPUB = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')));
const PDF = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')));

// ---- stand-ins (names start with `mock` so jest.mock factories may use them)
const mockSkedaret = new Map<string, Uint8Array>();
let mockDb: Db;
let mockKopjaPeng: Promise<void> | null = null; // lets a test hold a copy open to interleave two calls
const mockUri = (a: unknown, b?: string): string => {
  const baza = typeof a === 'string' ? a : (a as { uri: string }).uri;
  return b === undefined ? baza : `${baza.replace(/\/$/, '')}/${b}`;
};

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => ({
    execAsync: async (s: string) => { mockDb.exec(s); },
    getFirstAsync: async (s: string, p: unknown[] = []) => mockDb.prepare(s).get(...p) ?? null,
    getAllAsync: async (s: string, p: unknown[] = []) => mockDb.prepare(s).all(...p),
    runAsync: async (s: string, p: unknown[] = []) => ({ changes: Number(mockDb.prepare(s).run(...p).changes) }),
    withTransactionAsync: async (f: () => Promise<void>) => { mockDb.exec('BEGIN'); try { await f(); mockDb.exec('COMMIT'); } catch (e) { mockDb.exec('ROLLBACK'); throw e; } },
    closeAsync: async () => undefined,
  }),
}), { virtual: true });

jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(a: unknown, b?: string) { this.uri = mockUri(a, b); }
    get exists() { return mockSkedaret.has(this.uri); }
    get size() { return mockSkedaret.get(this.uri)?.length ?? 0; }
    delete() { mockSkedaret.delete(this.uri); }
    async copy(d: File) { if (mockKopjaPeng) await mockKopjaPeng; mockSkedaret.set(d.uri, mockSkedaret.get(this.uri)!); }
    open() { const b = mockSkedaret.get(this.uri)!; return { readBytes: async (n: number) => b.slice(0, n), close: () => undefined }; }
    async base64() { return Buffer.from(mockSkedaret.get(this.uri)!).toString('base64'); }
  }
  class Directory { create() { /* folders are implicit */ } }
  return { File, Directory, Paths: { document: { uri: 'file:///doc/' }, cache: { uri: 'file:///cache/' } }, FileMode: { ReadOnly: 'r' } };
}, { virtual: true });

nese('depo e telefonit, faza 5: shtoLiber me prejardhje', () => {
  let depo: Depo;
  let n = 0;
  const cache = (bajtat: Uint8Array = EPUB, emri = `k${++n}.epub`) => {
    const uri = `file:///cache/${emri}`;
    mockSkedaret.set(uri, bajtat);
    return { emri, madhesia: bajtat.length, uri };
  };
  const dosjetERa = () => [...mockSkedaret.keys()].filter((k) => k.startsWith('file:///doc/'));
  const cacheMbetur = () => [...mockSkedaret.keys()].filter((k) => k.startsWith('file:///cache/'));
  const prej = (p: Partial<{ titulli: string; autori: string | null; burimi: string }> = {}) => ({ titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680', ...p });

  beforeEach(async () => {
    mockSkedaret.clear(); mockKopjaPeng = null;
    mockDb = new DatabaseSync!(':memory:');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    depo = await (require('../src/te-dhenat/depo.ts') as typeof import('../src/te-dhenat/depo')).hapDepon();
  });
  afterEach(() => { mockDb.close(); });

  test('opening migrates a fresh database to version 5', () => {
    expect((mockDb.prepare(SQL.LEXO_VERSIONIN).get() as { user_version: number }).user_version).toBe(5);
  });

  test('stores title, author and burimi from the provenance; the cache copy goes away', async () => {
    const l = await depo.shtoLiber(cache(), prej());
    expect(l).toMatchObject({ titulli: 'Meditations', autori: 'Marcus Aurelius', burimi: 'gutenberg:2680', lloji: 'epub' });
    expect(cacheMbetur()).toEqual([]);
    expect(dosjetERa()).toHaveLength(1);
    const [r] = await depo.listoLibrat();
    expect(r.liber).toEqual(l);
    expect(await depo.lexoSkedarin(l.id)).toBe(Buffer.from(EPUB).toString('base64'));
  });

  test('title is trimmed, whitespace collapsed, cut to the limit; an empty title falls back to the file name; author trimmed, empty -> null', async () => {
    const a = await depo.shtoLiber(cache(EPUB, 'emri_i_skedarit.epub'), prej({ titulli: '   ', autori: '  ', burimi: 'gutenberg:1' }));
    expect(a).toMatchObject({ titulli: 'emri i skedarit', autori: null });
    const b = await depo.shtoLiber(cache(), prej({ titulli: `  Alice\r\n  in Wonderland  `, autori: ' Lewis Carroll ', burimi: 'gutenberg:2' }));
    expect(b).toMatchObject({ titulli: 'Alice in Wonderland', autori: 'Lewis Carroll' });
    const c = await depo.shtoLiber(cache(), prej({ titulli: 'x'.repeat(GJATESIA_MAKS_TITULLIT + 80), burimi: 'gutenberg:3' }));
    expect(c.titulli).toHaveLength(GJATESIA_MAKS_TITULLIT);
  });

  test('a title already on the shelf gets "(2)" (titullUnik), the burimi still differs', async () => {
    await depo.shtoLiber(cache(), prej());
    const b = await depo.shtoLiber(cache(), prej({ burimi: 'gutenberg:9' }));
    expect(b.titulli).toBe('Meditations (2)');
  });

  test('same burimi again: the stored book is returned, nothing is copied, the cache copy is removed', async () => {
    const a = await depo.shtoLiber(cache(), prej());
    const antes = dosjetERa();
    const b = await depo.shtoLiber(cache(), prej({ titulli: 'Tjetër titull' }));
    expect(b).toEqual(a);
    expect(dosjetERa()).toEqual(antes);
    expect(cacheMbetur()).toEqual([]);
    expect(await depo.listoLibrat()).toHaveLength(1);
  });

  test('a known burimi is answered even before the file is looked at (a bad file is not an error then)', async () => {
    const a = await depo.shtoLiber(cache(), prej());
    expect(await depo.shtoLiber(cache(new Uint8Array([1, 2, 3])), prej())).toEqual(a);
  });

  test('two racing calls with one burimi: one book, one file, both get the same book', async () => {
    let lironi!: () => void;
    mockKopjaPeng = new Promise<void>((z) => { lironi = z; });
    const p1 = depo.shtoLiber(cache(), prej());
    const p2 = depo.shtoLiber(cache(), prej());
    await new Promise((r) => setTimeout(r, 10)); // both passed the first lookup and wait inside the copy
    lironi();
    const [a, b] = await Promise.all([p1, p2]);
    expect(b.id).toBe(a.id);
    expect(await depo.listoLibrat()).toHaveLength(1);
    expect(dosjetERa()).toHaveLength(1); // the loser's copied file was removed
    expect(cacheMbetur()).toEqual([]);
  });

  test('without a provenance nothing changes: file-name title, burimi null, two picks of one file both stored', async () => {
    const a = await depo.shtoLiber(cache(EPUB, 'libri_im.epub'));
    const b = await depo.shtoLiber(cache(EPUB, 'libri_im.epub'));
    expect(a).toMatchObject({ titulli: 'libri im', autori: null, burimi: null });
    expect(b.titulli).toBe('libri im (2)');
    expect((await depo.listoLibrat()).map((x) => x.liber.burimi)).toEqual([null, null]);
  });

  test('a file that is not a book is refused and leaves no copy, with or without a provenance', async () => {
    const html = Uint8Array.from(Buffer.from('<html>Anubis</html>'));
    for (const p of [undefined, prej({ burimi: 'wikisource:mul:X' })]) {
      const e = await depo.shtoLiber(cache(html), p).then(() => null, (x) => x);
      expect(e).toBeInstanceOf(GabimDepoje);
      expect((e as GabimDepoje).message).toBe(GABIM_JO_LIBER);
    }
    expect(dosjetERa()).toEqual([]);
    expect(cacheMbetur()).toEqual([]);
    expect(await depo.listoLibrat()).toEqual([]);
  });

  test('a PDF can carry a provenance too', async () => {
    expect(await depo.shtoLiber(cache(PDF, 'a.pdf'), prej({ burimi: 'gutenberg:77' }))).toMatchObject({ lloji: 'pdf', burimi: 'gutenberg:77' });
  });

  test('the pure builder agrees with the store', () => {
    expect(librinERiMePrejardhje('i', 'f.epub', 'epub', 'librat/i.bin', prej(), '2026-12-06T00:00:00.000Z'))
      .toEqual({ id: 'i', titulli: 'Meditations', autori: 'Marcus Aurelius', lloji: 'epub', skedari: 'librat/i.bin', faqeGjithsej: null, shtuar: '2026-12-06T00:00:00.000Z', mbaruar: null, burimi: 'gutenberg:2680' });
  });
});

describe('SQL e fazës 5 (tekst)', () => {
  test('migration 5 adds the column and a partial unique index; version is 5', () => {
    expect(SQL.VERSIONI).toBe(5);
    expect(SQL.MIGRIMET[4]).toMatch(/ALTER TABLE libra ADD COLUMN burimi TEXT\s*;/);
    expect(SQL.MIGRIMET[4]).toMatch(/CREATE UNIQUE INDEX libra_burimi ON libra \(burimi\) WHERE burimi IS NOT NULL/);
    expect(SQL.SHTO_LIBRIN).not.toMatch(/burimi/);
    expect(SQL.SHTO_LIBRIN_ME_BURIM).toMatch(/burimi\) VALUES \(\?, \?, \?, \?, \?, \?, \?, \?, \?\)/);
  });
});
