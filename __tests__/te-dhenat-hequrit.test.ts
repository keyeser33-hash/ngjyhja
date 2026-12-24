// Version 1.10.0, phone store: the shared suite over a real SQLite and a real folder, then what only a phone has: a full disk, a digest that
// must not hold the queue, the copy kept aside before an upgrade and the ZIP of the data file.
/// <reference types="node" />
import * as nfs from 'fs';
import JSZip from 'jszip';
import * as SQL from '../src/te-dhenat/sql';
import type { Depo } from '../src/kontrata/depo';
import { disku } from './te-dhenat-disku-mock';
import { suiteETeHequrve, type NdertuesiIHequrve } from './te-dhenat-hequrit-pjesa';
import { gabimi } from './te-dhenat-faza7-pjesa';

type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] }; close(): void };
let DatabaseSync: (new (p: string) => Db) | null = null;
try { DatabaseSync = (require('node:sqlite') as { DatabaseSync: new (p: string) => Db }).DatabaseSync; } catch { DatabaseSync = null; }
const nese = DatabaseSync ? describe : describe.skip;

let mockDb: Db;
let mockDosjaEBazes: string | undefined;
jest.mock('expo-sqlite', () => ({
  get defaultDatabaseDirectory() { return mockDosjaEBazes; },
  openDatabaseAsync: async () => (require('./te-dhenat-sqlite-mock') as typeof import('./te-dhenat-sqlite-mock')).krijoDbMock(mockDb),
}), { virtual: true });
jest.mock('expo-file-system', () => (require('./te-dhenat-disku-mock') as typeof import('./te-dhenat-disku-mock')).modulIDiskut(), { virtual: true });

nese('depo e telefonit, 1.10.0', () => {
  const bazat: Db[] = [];
  let n = 0;
  const hapDepon = (): Promise<Depo> => (require('../src/te-dhenat/depo.ts') as typeof import('../src/te-dhenat/depo')).hapDepon();
  const bazaPerRuajtje = () => (require('../src/te-dhenat/ruajtja.ts') as typeof import('../src/te-dhenat/ruajtja')).bazaPerRuajtje();
  const shtegu = (e = '') => disku.shtegu('doc', 'SQLite', e);
  const hapBazen = () => { mockDb = new DatabaseSync!(shtegu(SQL.EMRI_DB)); bazat.push(mockDb); };
  const iRi = () => { disku.i_ri(); nfs.mkdirSync(shtegu(), { recursive: true }); mockDosjaEBazes = disku.shtegu('doc', 'SQLite'); hapBazen(); };
  const ndertuesi: NdertuesiIHequrve = {
    async hap() { iRi(); return hapDepon(); },
    skedar: (b, emri) => { const p = disku.shtegu('cache', `${++n}-${emri}`); nfs.writeFileSync(p, b); return { emri, madhesia: b.length, uri: `file://${p}` }; },
    skedaretERuajtur: async () => nfs.readdirSync(disku.shtegu('doc', 'librat')).length,
  };
  afterEach(() => { jest.restoreAllMocks(); while (bazat.length) bazat.pop()!.close(); disku.pastro(); });
  suiteETeHequrve('telefoni', ndertuesi);

  const PDF = new Uint8Array(Buffer.from(`%PDF-1.4\n${' '.repeat(80)}`));

  test('reading the file of a book being removed does not hold up a sentence saved meanwhile', async () => {
    const depo = await ndertuesi.hap();
    const a = await depo.shtoLiber(ndertuesi.skedar(PDF, 'a.pdf'));
    const b = await depo.shtoLiber(ndertuesi.skedar(PDF, 'b.pdf'));
    const ide = await depo.shtoIde({ liberId: a.id, vendi: 'koka', teksti: 'x', faqja: null, cfi: null });
    let liro!: () => void;
    disku.pritje = new Promise<void>((z) => { liro = z; });
    const fshirja = depo.fshiLiber(a.id);
    await depo.shtoIde({ liberId: b.id, vendi: 'koka', teksti: 'y', faqja: null, cfi: null });
    await depo.ndryshoPreferencat({ tingulli: true }); // a queued write
    await depo.fshiIde(ide.id);
    liro();
    await fshirja;
    expect((await depo.listoLibrat()).map((x) => x.liber.id)).toEqual([b.id]);
  });

  test.each([
    ['the error says so', new Error('write failed: ENOSPC (No space left on device)'), 1e12],
    ['less is free than the file needs', new Error('copy failed'), 10],
  ])('a full phone is said, not a broken book (%s), and no half copy stays', async (_, gabimi_, lire) => {
    const depo = await ndertuesi.hap();
    disku.gabimKopje = gabimi_; disku.lire = lire;
    expect((await gabimi(depo.shtoLiber(ndertuesi.skedar(PDF, 'a.pdf')))).mesazhi).toBe("S'ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.");
    expect(await ndertuesi.skedaretERuajtur()).toBe(0);
  });

  test('a full database says the same for any write; another failure keeps its own words', async () => {
    const depo = await ndertuesi.hap();
    const l = await depo.shtoLiber(ndertuesi.skedar(PDF, 'a.pdf'));
    mockDb.exec("CREATE TRIGGER plot BEFORE INSERT ON idete BEGIN SELECT RAISE(FAIL, 'database or disk is full'); END");
    expect((await gabimi(depo.shtoIde({ liberId: l.id, vendi: 'koka', teksti: 'x', faqja: null, cfi: null }))).mesazhi).toMatch(/S'ka vend në telefon/);
    mockDb.exec("DROP TRIGGER plot; CREATE TRIGGER tjeter BEFORE INSERT ON idete BEGIN SELECT RAISE(FAIL, 'tjeter'); END");
    expect((await gabimi(depo.shtoIde({ liberId: l.id, vendi: 'koka', teksti: 'x', faqja: null, cfi: null }))).mesazhi).toBe('Fjalia nuk u ruajt. Provo përsëri.');
  });

  const anash = () => nfs.readdirSync(shtegu()).filter((e) => SQL.KOPJA_ANASH.test(e)).sort();
  const bazaEVjeter = (v: number) => {
    iRi();
    for (let i = 0; i < v; i++) mockDb.exec(SQL.MIGRIMET[i]);
    mockDb.exec(SQL.VENDOS_VERSIONIN(v));
    mockDb.exec("INSERT INTO libra (id, titulli, lloji, shtuar) VALUES ('l', 'I vjetri', 'leter', '2026-01-01T00:00:00.000Z')");
  };
  const versioni = (d: Db) => (d.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;

  test('before an upgrade one copy is kept aside, at the old version; an earlier one goes', async () => {
    bazaEVjeter(5);
    nfs.writeFileSync(shtegu(SQL.emriIKopjesAnash(3)), 'e vjetër');
    await hapDepon();
    expect(anash()).toEqual(['ngjyhja-anash-v5.db']);
    const k = new DatabaseSync!(shtegu('ngjyhja-anash-v5.db'));
    expect(versioni(k)).toBe(5);
    expect(k.prepare('SELECT titulli FROM libra').all()).toHaveLength(1);
    k.close();
    expect(versioni(mockDb)).toBe(SQL.VERSIONI);
  });

  test('a copy that cannot be made only warns; the upgrade goes on', async () => {
    bazaEVjeter(5);
    mockDosjaEBazes = disku.shtegu('nuk', 'ekziston');
    const paralajmero = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await hapDepon();
    expect(versioni(mockDb)).toBe(SQL.VERSIONI);
    expect(anash()).toEqual([]);
    expect(paralajmero).toHaveBeenCalled();
  });

  test('a new database has no side copy; an old one goes after 30 days of healthy opens, not before', async () => {
    await ndertuesi.hap();
    expect(anash()).toEqual([]);
    const f = shtegu(SQL.emriIKopjesAnash(5));
    nfs.writeFileSync(f, 'x');
    const para = (dite: number) => new Date(Date.now() - dite * 86_400_000);
    nfs.utimesSync(f, para(29), para(29));
    await hapDepon();
    expect(anash()).toHaveLength(1);
    nfs.utimesSync(f, para(31), para(31));
    await hapDepon();
    expect(anash()).toEqual([]);
  });

  test('bazaPerRuajtje: a ZIP that opens, with the database, what SQLite left next to it and the side copy, also when the database is broken', async () => {
    iRi();
    nfs.writeFileSync(shtegu(SQL.EMRI_DB), 'kjo nuk eshte baze');
    nfs.writeFileSync(shtegu(`${SQL.EMRI_DB}-wal`), Buffer.alloc(70_000, 7));
    nfs.writeFileSync(shtegu(`${SQL.EMRI_DB}-journal`), 'faqet e para');
    nfs.writeFileSync(shtegu(SQL.emriIKopjesAnash(5)), 'anash');
    nfs.writeFileSync(disku.shtegu('cache', 'ngjyhja-te-dhenat-2020-01-01.zip'), 'e vjetër');
    const r = (await bazaPerRuajtje())!;
    expect(r).toMatchObject({ mime: 'application/zip', emri: expect.stringMatching(/^ngjyhja-te-dhenat-\d{4}-\d{2}-\d{2}\.zip$/) });
    expect(nfs.readdirSync(disku.shtegu('cache'))).toEqual([r.emri]);
    const zip = await JSZip.loadAsync(nfs.readFileSync(r.uri.slice(7)), { checkCRC32: true });
    expect(Object.keys(zip.files).sort()).toEqual(['ngjyhja-anash-v5.db', 'ngjyhja.db', 'ngjyhja.db-journal', 'ngjyhja.db-wal']);
    expect(await zip.file('ngjyhja.db')!.async('string')).toBe('kjo nuk eshte baze');
    expect((await zip.file('ngjyhja.db-wal')!.async('uint8array')).length).toBe(70_000);
    expect(await zip.file('ngjyhja.db-journal')!.async('string')).toBe('faqet e para');
  });

  test('bazaPerRuajtje: a database cut off in the middle of a write is whole again from what the ZIP holds', async () => {
    iRi();
    mockDb.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, x TEXT)');
    const shto = mockDb.prepare('INSERT INTO t (x) VALUES (?)');
    mockDb.exec('BEGIN'); for (let i = 0; i < 3000; i++) shto.run(`rreshti ${i} ${'x'.repeat(200)}`); mockDb.exec('COMMIT');
    // A small cache makes SQLite write pages into the file before the end; the ZIP is made there, as after a crash.
    mockDb.exec('PRAGMA cache_size = 2; BEGIN; DELETE FROM t WHERE id % 3 = 0; UPDATE t SET x = upper(x) || x');
    const r = (await bazaPerRuajtje())!;
    mockDb.exec('ROLLBACK');
    const zip = await JSZip.loadAsync(nfs.readFileSync(r.uri.slice(7)));
    const ku = disku.shtegu('ruajtur'); nfs.mkdirSync(ku);
    for (const e of Object.keys(zip.files)) nfs.writeFileSync(`${ku}/${e}`, await zip.file(e)!.async('uint8array'));
    const d = new DatabaseSync!(`${ku}/${SQL.EMRI_DB}`); bazat.push(d);
    expect(d.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    expect(d.prepare("SELECT COUNT(*) AS n FROM t WHERE x LIKE 'rreshti%'").get()).toEqual({ n: 3000 });
  });

  test('bazaPerRuajtje: null without a database; a full phone is said and no half file stays', async () => {
    disku.i_ri();
    expect(await bazaPerRuajtje()).toBeNull();
    nfs.mkdirSync(shtegu(), { recursive: true });
    nfs.writeFileSync(shtegu(SQL.EMRI_DB), 'x');
    disku.gabimShkrimi = new Error('ENOSPC');
    await expect(bazaPerRuajtje()).rejects.toMatchObject({ mesazhi: "S'ka vend në telefon. Liro rreth 30 MB dhe provo përsëri." });
    expect(nfs.readdirSync(disku.shtegu('cache'))).toEqual([]);
  });
});
