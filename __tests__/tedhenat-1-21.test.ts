// Version 1.21.0, phone store: the shared suite over a real SQLite and a real folder, then what only a phone has: a file that is moved out of the
// app's cache instead of copied, a move that fails, and the words of a removal that did not happen.
/// <reference types="node" />
import * as nfs from 'fs';
import type { Depo } from '../src/kontrata/depo';
import { disku } from './te-dhenat-disku-mock';
import { gabimi } from './te-dhenat-faza7-pjesa';
import { suite121, type Ndertuesi } from './tedhenat-1-21-pjesa';

type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] }; close(): void };
let DatabaseSync: (new (p: string) => Db) | null = null;
try { DatabaseSync = (require('node:sqlite') as { DatabaseSync: new (p: string) => Db }).DatabaseSync; } catch { DatabaseSync = null; }
const nese = DatabaseSync ? describe : describe.skip;

let mockDb: Db;
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: async () => (require('./te-dhenat-sqlite-mock') as typeof import('./te-dhenat-sqlite-mock')).krijoDbMock(mockDb),
}), { virtual: true });
jest.mock('expo-file-system', () => (require('./te-dhenat-disku-mock') as typeof import('./te-dhenat-disku-mock')).modulIDiskut(), { virtual: true });

nese('depo e telefonit, 1.21.0', () => {
  let n = 0;
  const hapDepon = (): Promise<Depo> => (require('../src/te-dhenat/depo.ts') as typeof import('../src/te-dhenat/depo')).hapDepon();
  const neCache = () => nfs.readdirSync(disku.shtegu('cache'));
  const neRaft = () => nfs.readdirSync(disku.shtegu('doc', 'librat'));
  const ndertuesi: Ndertuesi = {
    async hap() { disku.pastro(); disku.i_ri(); nfs.mkdirSync(disku.shtegu('doc', 'SQLite')); mockDb = new DatabaseSync!(':memory:'); return hapDepon(); },
    skedar: (b, emri) => { const p = disku.shtegu('cache', `${++n}-${emri}`); nfs.writeFileSync(p, b); return { emri, madhesia: b.length, uri: `file://${p}` }; },
    skedaretERuajtur: async () => { expect(neCache()).toEqual([]); return neRaft().length; }, // the picker's copy goes whatever happened
  };
  afterEach(() => { jest.restoreAllMocks(); disku.pastro(); });
  suite121('telefoni', ndertuesi);

  const PDF = new Uint8Array(Buffer.from(`%PDF-1.4\n${' '.repeat(80)}`));
  test('a file of the app\'s cache is moved: no moment with two copies of it', async () => {
    const depo = await ndertuesi.hap();
    const kopjo = jest.spyOn(nfs, 'copyFileSync');
    const s = ndertuesi.skedar(PDF, 'a.pdf');
    const inoda = nfs.statSync(s.uri!.slice(7)).ino;
    const l = await depo.shtoLiber(s);
    expect(kopjo).not.toHaveBeenCalled();
    expect(nfs.statSync(disku.shtegu('doc', l.skedari!)).ino).toBe(inoda);
    expect(neCache()).toEqual([]);
  });
  test('a file from anywhere else is copied and stays where it was', async () => {
    const depo = await ndertuesi.hap();
    const p = disku.shtegu('jashte.pdf');
    nfs.writeFileSync(p, PDF);
    const l = await depo.shtoLiber({ emri: 'jashte.pdf', madhesia: PDF.length, uri: `file://${p}` });
    expect(nfs.existsSync(p)).toBe(true);
    expect(nfs.readFileSync(disku.shtegu('doc', l.skedari!))).toEqual(Buffer.from(PDF));
  });
  test('a move that fails halfway is a copy, and the book is whole', async () => {
    const depo = await ndertuesi.hap();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(nfs, 'renameSync').mockImplementationOnce((_a, b) => { nfs.writeFileSync(b, 'gjysma'); throw new Error('EXDEV'); });
    const l = await depo.shtoLiber(ndertuesi.skedar(PDF, 'a.pdf'));
    expect(nfs.readFileSync(disku.shtegu('doc', l.skedari!))).toEqual(Buffer.from(PDF));
    expect(warn).toHaveBeenCalledTimes(1);
    expect([neCache(), neRaft().length]).toEqual([[], 1]);
  });
  test('a removal that fails says "nuk u hoq", with the name the screens use', async () => {
    const depo = await ndertuesi.hap();
    const pregatit = mockDb.prepare.bind(mockDb);
    mockDb.prepare = ((q: string) => { if (q.startsWith('DELETE')) throw new Error('disk I/O error'); return pregatit(q); }) as Db['prepare'];
    const l = await depo.shtoLiber(ndertuesi.skedar(PDF, 'a.pdf'));
    expect((await gabimi(depo.fshiLiber(l.id))).mesazhi).toBe('Libri nuk u hoq. Provo përsëri.');
    expect((await gabimi(depo.fshiIde('i'))).mesazhi).toBe('Fjalia nuk u hoq. Provo përsëri.');
    expect((await gabimi(depo.fshiPlan('p'))).mesazhi).toBe('Veprimi nuk u hoq. Provo përsëri.');
    expect((await depo.listoLibrat()).map((x) => x.liber.id)).toEqual([l.id]);
  });
});
