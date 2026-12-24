// Version 1.9.0, phone store: the book's own title and a file from another app, against a real SQLite (node:sqlite) and an in-memory stand-in for
// expo-file-system. The store file is required with its full name so the web project of jest-expo/universal does not pick depo.web.ts.
/// <reference types="node" />
import { createHash } from 'crypto';
import * as SQL from '../src/te-dhenat/sql';
import type { Depo, SkedarIZgjedhur } from '../src/kontrata/depo';
import { suiteETitujve, type NdertuesiITitujve } from './te-dhenat-titujt-pjesa';
import { bejEpub, emri } from './epub-prove';
import { gabimi } from './te-dhenat-faza7-pjesa';

type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] }; close(): void };
let DatabaseSync: (new (p: string) => Db) | null = null;
try { DatabaseSync = (require('node:sqlite') as { DatabaseSync: new (p: string) => Db }).DatabaseSync; } catch { DatabaseSync = null; }
const nese = DatabaseSync ? describe : describe.skip;

// ---- stand-ins (names start with `mock` so jest.mock factories may use them)
const mockSkedaret = new Map<string, Uint8Array>();
let mockDosja = { eshte: false };
const mockGjurmet = { sa: 0, prish: false };
/** The sizes that were asked for, and a copy that waits (another app that gives its file slowly). */
const mockMadhesite: string[] = [];
const mockPritja: { kopja: Promise<void> | null } = { kopja: null };
let mockDb: Db;
const mockUri = (a: unknown, b?: string): string => {
  const baza = typeof a === 'string' ? a : (a as { uri: string }).uri;
  return b === undefined ? baza : `${baza.replace(/\/$/, '')}/${b}`;
};
const mockGjurma = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => (require('./te-dhenat-sqlite-mock') as typeof import('./te-dhenat-sqlite-mock')).krijoDbMock(mockDb),
}), { virtual: true });
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(a: unknown, b?: string) { this.uri = mockUri(a, b); }
    get exists() { return mockSkedaret.has(this.uri); }
    get size() { mockMadhesite.push(this.uri); return mockSkedaret.get(this.uri)?.length ?? 0; }
    delete() { mockSkedaret.delete(this.uri); }
    async copy(d: File) { if (this.uri.startsWith('content:')) await mockPritja.kopja; const b = mockSkedaret.get(this.uri); if (!b) throw new Error('mungon'); mockSkedaret.set(d.uri, b); }
    async digest(a: string) { if (a !== 'SHA-256' || mockGjurmet.prish) throw new Error('digest'); mockGjurmet.sa++; return mockGjurma(mockSkedaret.get(this.uri)!); }
    open() {
      const b = mockSkedaret.get(this.uri)!;
      let mbyllur = false;
      return { offset: 0, get size() { return mbyllur ? null : b.length; }, async readBytes(n: number) { if (mbyllur) throw new Error('e mbyllur'); const r = b.slice(this.offset, this.offset + n); this.offset += r.length; return r; }, close: () => { mbyllur = true; } };
    }
    async base64() { return Buffer.from(mockSkedaret.get(this.uri)!).toString('base64'); }
  }
  class Directory { get exists() { return mockDosja.eshte; } create() { mockDosja.eshte = true; } }
  return { File, Directory, Paths: { document: { uri: 'file:///doc/' }, cache: { uri: 'file:///cache/' } }, FileMode: { ReadOnly: 'r' } };
}, { virtual: true });

nese('depo e telefonit, 1.9.0', () => {
  let n = 0;
  const bazat: Db[] = [];
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const hapDepon = (): Promise<Depo> => (require('../src/te-dhenat/depo.ts') as typeof import('../src/te-dhenat/depo')).hapDepon();
  const ruajtur = () => [...mockSkedaret.keys()].filter((u) => u.startsWith('file:///doc/librat/'));
  const skedar = (b: Uint8Array, e: string): SkedarIZgjedhur => { const uri = `file:///cache/${++n}-${e}`; mockSkedaret.set(uri, b); return { emri: e, madhesia: b.length, uri }; };
  const ndertuesi: NdertuesiITitujve = {
    async hap() { mockSkedaret.clear(); mockDosja = { eshte: false }; mockDb = new DatabaseSync!(':memory:'); bazat.push(mockDb); return hapDepon(); },
    rihap: hapDepon,
    skedar,
    async siMeParePerpara(id, titulli) { mockDb.prepare("UPDATE libra SET titulli = ?, autori = NULL, shtuar = '2026-12-10T08:00:00.000Z' WHERE id = ?").run(titulli, id); mockDb.prepare('DELETE FROM cilesimet').run(); },
    skedaretERuajtur: async () => ruajtur().length,
  };
  beforeEach(() => { mockGjurmet.sa = 0; mockGjurmet.prish = false; mockMadhesite.length = 0; mockPritja.kopja = null; });
  afterEach(() => { while (bazat.length) bazat.pop()!.close(); });
  suiteETitujve('telefoni', ndertuesi);

  describe('telefoni: skedarët', () => {
    const epub = (k = '') => bejEpub(emri('Meditime', 'Mark Aureli'), k);
    test('still version 6 of the database', async () => {
      await ndertuesi.hap();
      expect((mockDb.prepare(SQL.LEXO_VERSIONIN).get() as { user_version: number }).user_version).toBe(6);
    });
    test('the picker\'s copy goes, another app\'s own file (content://) is never touched', async () => {
      const depo = await ndertuesi.hap();
      const c = skedar(epub(), 'a.epub');
      await depo.pranoSkedarin(c);
      expect(mockSkedaret.has(c.uri!)).toBe(false);
      mockSkedaret.set('content://com.whatsapp.provider.media/item/7', epub('w'));
      expect((await depo.pranoSkedarin({ emri: '../../databases/x.epub', madhesia: null, uri: 'content://com.whatsapp.provider.media/item/7' })).iRi).toBe(true);
      expect(mockSkedaret.has('content://com.whatsapp.provider.media/item/7')).toBe(true);
      expect(ruajtur().every((u) => /^file:\/\/\/doc\/librat\/[0-9a-f-]{36}\.bin$/.test(u))).toBe(true);
    });
    test('a file that comes slowly keeps nothing else waiting, and its size is asked only of the copy', async () => {
      const depo = await ndertuesi.hap();
      const l = await depo.shtoLiber(skedar(epub(), 'a.epub'));
      mockMadhesite.length = 0;
      let lesho = () => undefined as void;
      mockPritja.kopja = new Promise<void>((z) => { lesho = z; });
      mockSkedaret.set('content://drive/9', epub('nga rrjeti'));
      const pritje = depo.pranoSkedarin({ emri: 'z.epub', madhesia: null, uri: 'content://drive/9' });
      expect((await depo.ndryshoLibrin(l.id, { titulli: 'Emri im', autori: null })).titulli).toBe('Emri im'); // goes through the same queue
      lesho();
      expect((await pritje).iRi).toBe(true);
      expect(mockMadhesite.filter((u) => u.startsWith('content:'))).toEqual([]);
    });
    test('the content is compared only among books of the same size; when it cannot be, the book is added', async () => {
      const depo = await ndertuesi.hap();
      await depo.pranoSkedarin(skedar(epub('a'), 'a.epub'));
      await depo.pranoSkedarin(skedar(epub('me shume shkronja'), 'b.epub'));
      expect(mockGjurmet.sa).toBe(0);
      mockGjurmet.prish = true;
      const w = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      expect((await depo.pranoSkedarin(skedar(epub('a'), 'a.epub'))).iRi).toBe(true);
      w.mockRestore();
    });
    test('a file that cannot be read says so and leaves nothing', async () => {
      const depo = await ndertuesi.hap();
      expect((await gabimi(depo.pranoSkedarin({ emri: 'a.epub', madhesia: null, uri: 'content://iku/1' }))).mesazhi).toBe('Ky skedar nuk mund të hapet.');
      expect(ruajtur()).toEqual([]);
    });
    test('after a restore without the books\' folder (Google\'s copy, rule 122) every book says that its file is not here; nothing else changes', async () => {
      const depo = await ndertuesi.hap();
      const a = await depo.shtoLiber(skedar(epub(), 'a.epub'));
      await depo.ruajPozicionin({ liberId: a.id, faqja: null, cfi: 'epubcfi(/6/4)', perqind: 0.4, ndryshuar: '2026-12-02T08:00:00.000Z' });
      await depo.shtoIde({ liberId: a.id, vendi: 'koka', teksti: 'Fjali.', faqja: null, cfi: 'epubcfi(/6/4)' });
      for (const u of ruajtur()) mockSkedaret.delete(u);
      mockDosja.eshte = false;
      const re = await ndertuesi.rihap();
      const l = await re.listoLibrat();
      expect(l[0].liber).toEqual({ ...a, skedari: null });
      expect(l[0].pozicioni?.perqind).toBe(0.4);
      expect(await re.listoIdete()).toHaveLength(1);
      await re.vendosSkedarin(a.id, skedar(epub(), 'a.epub'));
      expect((await re.listoLibrat())[0].liber.skedari).toMatch(/^librat\//);
    });
    test('while the folder is there, a normal start does not go over the files', async () => {
      const depo = await ndertuesi.hap();
      const a = await depo.shtoLiber(skedar(epub(), 'a.epub'));
      for (const u of ruajtur()) mockSkedaret.delete(u);
      expect((await (await ndertuesi.rihap()).listoLibrat())[0].liber).toEqual(a);
    });
  });
});
