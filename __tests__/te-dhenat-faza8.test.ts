// Phase 8, phone store: preferences and reading traces, run against a real SQLite (node:sqlite) and an in-memory
// stand-in for expo-file-system. The store file is required with its full name so the web project of jest-expo/universal does not pick depo.web.ts.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import * as SQL from '../src/te-dhenat/sql';
import { type Depo, type SkedarIZgjedhur } from '../src/kontrata/depo';
import type { Ndertuesi } from './te-dhenat-faza7-pjesa';
import { suiteEFazes8 } from './te-dhenat-faza8-pjesa';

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

nese('depo e telefonit, faza 8', () => {
  let n = 0;
  const bazat: Db[] = [];
  const cache = (baj: Uint8Array, emri: string): SkedarIZgjedhur => {
    const uri = `file:///cache/${++n}-${emri}`;
    mockSkedaret.set(uri, baj);
    return { emri, madhesia: baj.length, uri };
  };
  const ndertuesi: Ndertuesi = {
    async hap() {
      mockDb = new DatabaseSync!(':memory:');
      bazat.push(mockDb);
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      return (require('../src/te-dhenat/depo.ts') as typeof import('../src/te-dhenat/depo')).hapDepon();
    },
    skedar: (lloji, emri) => (lloji === 'epub' ? cache(EPUB, emri ?? 'k.epub') : cache(PDF, emri ?? 'k.pdf')),
    paLiber: () => cache(new Uint8Array(Buffer.from('Ky nuk eshte liber.')), 'shenime.txt'),
  };
  beforeEach(() => { mockSkedaret.clear(); });
  afterEach(() => { while (bazat.length) bazat.pop()!.close(); });

  suiteEFazes8('telefoni', ndertuesi, async (_d: Depo, tekst: string) => { mockDb.prepare(SQL.RUAJ_CILESIMET).run('preferencat', tekst); });

  test('no migration: the database stays at version 6; the traces read only times and places, never words', async () => {
    const depo = await ndertuesi.hap();
    expect((mockDb.prepare(SQL.LEXO_VERSIONIN).get() as { user_version: number }).user_version).toBe(6);
    expect(SQL.KOHET_E_SEANCAVE).toBe('SELECT mbaroi FROM seancat ORDER BY mbaroi ASC');
    expect(SQL.KOHET_E_IDEVE).toBe('SELECT kapur, vendi FROM idete ORDER BY kapur ASC');
    expect(SQL.LIBRAT_E_MBARUAR).toBe('SELECT id, burimi, mbaruar FROM libra WHERE mbaruar IS NOT NULL');
    expect(SQL.KOHET_E_VEPRIMEVE).toBe('SELECT kryer FROM planet WHERE kryer IS NOT NULL ORDER BY kryer ASC');
    expect(await depo.merrGjurmetELeximit()).toEqual({ seancat: [], idete: [], veprimet: [], mbaruar: [] });
  });
});
