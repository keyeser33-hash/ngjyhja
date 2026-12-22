// Phase 6, phone store: pots (vazot) and shenoTeLexuar, run against a real SQLite (node:sqlite) and an in-memory stand-in for expo-file-system.
// The store file is required with its full name so the web project of jest-expo/universal does not pick depo.web.ts.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import * as SQL from '../src/te-dhenat/sql';
import { GabimDepoje, GJATESIA_MAKS_TITULLIT, type Depo } from '../src/kontrata/depo';
import { FUSHAT } from '../src/kontrata/plani';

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
  openDatabaseAsync: async () => (require('./te-dhenat-sqlite-mock') as typeof import('./te-dhenat-sqlite-mock')).krijoDbMock(mockDb),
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

nese('depo e telefonit, faza 6: vazot', () => {
  let depo: Depo;
  let n = 0;
  const cache = (emri = `k${++n}.epub`) => { const uri = `file:///cache/${emri}`; mockSkedaret.set(uri, EPUB); return { emri, madhesia: EPUB.length, uri }; };
  const liber = (burimi?: string, titulli = 'Meditations') => depo.shtoLiber(cache(), burimi ? { titulli, autori: 'Marcus', burimi } : undefined);
  const rreshtat = (t: string) => mockDb.prepare(`SELECT * FROM ${t}`).all();

  beforeEach(async () => {
    mockSkedaret.clear(); mockKopjaPeng = null;
    mockDb = new DatabaseSync!(':memory:');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    depo = await (require('../src/te-dhenat/depo.ts') as typeof import('../src/te-dhenat/depo')).hapDepon();
  });
  afterEach(() => { mockDb.close(); });

  test('the place that colours each book (rule 116): counted by the database, the newest idea on a tie', async () => {
    const a = await liber('gutenberg:1'), b = await liber('gutenberg:2'), c = await liber('gutenberg:3');
    expect((await depo.vendetELibrave()).size).toBe(0);
    let k = 0;
    const ide = (l: string, vendi: string) => mockDb.prepare('INSERT INTO idete VALUES (?, ?, ?, ?, NULL, NULL, NULL, ?)').run(`i${++k}`, l, vendi, 'fjali', `2026-12-01T00:00:${String(k).padStart(2, '0')}.000Z`);
    for (const v of ['koka', 'koka', 'zemra']) ide(a.id, v);
    for (const v of ['barku', 'duart', 'duart', 'barku']) ide(b.id, v);
    const v = await depo.vendetELibrave();
    expect([v.get(a.id), v.get(b.id), v.has(c.id)]).toEqual(['koka', 'barku', false]);
  });

  test('a fresh database is at version 6 and has the vazot table', () => {
    expect((mockDb.prepare(SQL.LEXO_VERSIONIN).get() as { user_version: number }).user_version).toBe(6);
    expect(rreshtat('vazot')).toEqual([]);
  });

  test('a title without a book: trimmed, collapsed, cut; author trimmed, empty -> null; shtuar is now', async () => {
    const para = Date.now();
    const a = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: '  Atomic \n  Habits ', autori: '  ' });
    expect(a).toMatchObject({ fusha: 'mendja', nendarja: 'qetesia', liberId: null, titulli: 'Atomic Habits', autori: null, celesiFalas: null });
    expect(Math.abs(Date.parse(a.shtuar) - para)).toBeLessThan(5000);
    const b = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'x'.repeat(GJATESIA_MAKS_TITULLIT + 40), autori: ' Walker ' });
    expect(b.titulli).toHaveLength(GJATESIA_MAKS_TITULLIT);
    expect(b.autori).toBe('Walker');
    expect(rreshtat('vazot')).toHaveLength(2);
    // two titles without a book or a key are two pots (nothing is shared between them)
    await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Atomic Habits' });
    expect(rreshtat('vazot')).toHaveLength(3);
  });

  test('refuses an unknown field, a subdivision of another field, an empty title without a book, an unknown book; writes nothing', async () => {
    const mire = { fusha: 'mendja' as const, nendarja: 'qetesia', titulli: 'T' };
    await expect(depo.shtoVazo({ ...mire, fusha: 'gjeografia' as never })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ ...mire, nendarja: 'gjumi' })).rejects.toBeInstanceOf(GabimDepoje); // gjumi is in trupi
    await expect(depo.shtoVazo({ ...mire, nendarja: 'asgje' })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ ...mire, titulli: '   ' })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia' })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ ...mire, liberId: 'ska' })).rejects.toThrow(/libër/);
    expect(rreshtat('vazot')).toEqual([]);
    const e = await depo.shtoVazo({ ...mire, titulli: ' ' }).catch((x: unknown) => x);
    expect((e as GabimDepoje).mesazhi).toMatch(/titullin/);
  });

  test('every subdivision of every field is accepted', async () => {
    for (const f of FUSHAT) for (const nd of f.nendarjet) await depo.shtoVazo({ fusha: f.kodi, nendarja: nd.kodi, titulli: `${f.kodi}/${nd.kodi}` });
    expect(rreshtat('vazot')).toHaveLength(21);
  });

  test('with a book: title, author and key come from the book unless given; whitespace and length rules hold', async () => {
    const l = await liber('gutenberg:2680');
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'kuptimi', liberId: l.id });
    expect(v).toMatchObject({ liberId: l.id, titulli: 'Meditations', autori: 'Marcus', celesiFalas: 'gutenberg:2680' });
    const p = await liber(); // a picked file: no key
    const w = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'levizja', liberId: p.id });
    expect(w).toMatchObject({ liberId: p.id, titulli: p.titulli, autori: null, celesiFalas: null });
    const q = await liber('gutenberg:1', 'Tjetri');
    const x = await depo.shtoVazo({ fusha: 'bota', nendarja: 'natyra', liberId: q.id, titulli: '  Titulli im  ', autori: ' Une ', celesiFalas: 'gutenberg:777' });
    expect(x).toMatchObject({ titulli: 'Titulli im', autori: 'Une', celesiFalas: 'gutenberg:777' });
    const [r] = await depo.listoVazot({ fusha: 'bota' });
    expect(r).toEqual({ vazo: x, liberId: q.id });
  });

  test('one pot per book: the same book again moves the pot and returns it, no second row', async () => {
    const l = await liber('gutenberg:2680');
    const a = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    const b = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: l.id, titulli: 'Titull tjeter' });
    expect(b.id).toBe(a.id);
    expect(b).toMatchObject({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Meditations', shtuar: a.shtuar }); // only the place changes
    expect(rreshtat('vazot')).toHaveLength(1);
  });

  test('a title with a key, then the same book downloaded: the pot is moved and takes the book id', async () => {
    const a = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'Meditations', celesiFalas: 'gutenberg:2680' });
    expect(a.liberId).toBeNull();
    // the listing finds nothing on the shelf yet
    expect((await depo.listoVazot())[0].liberId).toBeNull();
    const l = await liber('gutenberg:2680');
    expect((await depo.listoVazot())[0]).toEqual({ vazo: a, liberId: l.id }); // resolved through the key
    const b = await depo.shtoVazo({ fusha: 'biznesi', nendarja: 'shitja', liberId: l.id });
    expect(b).toMatchObject({ id: a.id, fusha: 'biznesi', nendarja: 'shitja', liberId: l.id });
    expect(rreshtat('vazot')).toHaveLength(1);
    // and the same key again, with no book: moves too
    const c = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'psikologjia', titulli: 'x', celesiFalas: 'gutenberg:2680' });
    expect(c).toMatchObject({ id: a.id, fusha: 'mendja', nendarja: 'psikologjia', liberId: l.id });
    expect(rreshtat('vazot')).toHaveLength(1);
  });

  test('two calls at the same moment for one book give one pot', async () => {
    const l = await liber('gutenberg:2680');
    const [a, b] = await Promise.all([
      depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id }),
      depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: l.id }),
    ]);
    expect(b.id).toBe(a.id);
    expect(rreshtat('vazot')).toHaveLength(1);
    const [c, d] = await Promise.all([
      depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'A', celesiFalas: 'gutenberg:5' }),
      depo.shtoVazo({ fusha: 'bota', nendarja: 'natyra', titulli: 'A', celesiFalas: 'gutenberg:5' }),
    ]);
    expect(d.id).toBe(c.id);
    expect(rreshtat('vazot')).toHaveLength(2);
  });

  test('the insert refuses an unknown book inside the statement even if it vanished after the first read', async () => {
    const l = await liber('gutenberg:2680');
    const tek = mockDb.prepare.bind(mockDb);
    let fshire = false;
    mockDb.prepare = ((s: string) => {
      if (!fshire && s.startsWith('INSERT INTO vazot')) { fshire = true; mockDb.exec(`DELETE FROM libra WHERE id = '${l.id}'`); }
      return tek(s);
    }) as typeof mockDb.prepare;
    await expect(depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id })).rejects.toBeInstanceOf(GabimDepoje);
    mockDb.prepare = tek;
    expect(rreshtat('vazot')).toEqual([]);
  });

  test('listing: oldest first, then id; the field filter; liberId from the pot, from the key, or null', async () => {
    const a = await liber('gutenberg:1', 'Pare');
    const b = await liber('gutenberg:2', 'Dyte');
    const v1 = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: a.id });
    const v2 = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Pa liber' });
    const v3 = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'kuptimi', titulli: 'Me celes', celesiFalas: 'gutenberg:2' });
    mockDb.prepare('UPDATE vazot SET shtuar = ? WHERE id = ?').run('2026-01-03T00:00:00.000Z', v1.id);
    mockDb.prepare('UPDATE vazot SET shtuar = ? WHERE id = ?').run('2026-01-01T00:00:00.000Z', v2.id);
    mockDb.prepare('UPDATE vazot SET shtuar = ? WHERE id = ?').run('2026-01-02T00:00:00.000Z', v3.id);
    expect((await depo.listoVazot()).map((x) => [x.vazo.id, x.liberId])).toEqual([[v2.id, null], [v3.id, b.id], [v1.id, a.id]]);
    expect((await depo.listoVazot({ fusha: 'mendja' })).map((x) => x.vazo.id)).toEqual([v3.id, v1.id]);
    expect(await depo.listoVazot({ fusha: 'bota' })).toEqual([]);
    // same time: by id
    mockDb.prepare('UPDATE vazot SET shtuar = ?').run('2026-02-01T00:00:00.000Z');
    expect((await depo.listoVazot()).map((x) => x.vazo.id)).toEqual([v1.id, v2.id, v3.id].sort());
  });

  test('removing a book keeps its pot (the book id stays on the pot, the listing falls back to the key, then to null)', async () => {
    const l = await liber('gutenberg:2680');
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    await depo.fshiLiber(l.id);
    expect(rreshtat('vazot')).toHaveLength(1);
    expect(await depo.listoVazot()).toEqual([{ vazo: v, liberId: null }]); // the key matches no book now
    const l2 = await liber('gutenberg:2680'); // downloaded again
    expect(await depo.listoVazot()).toEqual([{ vazo: v, liberId: l2.id }]);
    // adding the new book moves the old pot and points it at the new book
    const w = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'levizja', liberId: l2.id });
    expect(w).toMatchObject({ id: v.id, liberId: l2.id, fusha: 'trupi' });
    expect(rreshtat('vazot')).toHaveLength(1);
  });

  test('zhvendosVazon moves; refuses an unknown id, field, or a subdivision of another field', async () => {
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'T' });
    await depo.zhvendosVazon(v.id, 'paraja', 'kursimi');
    expect((await depo.listoVazot())[0].vazo).toMatchObject({ id: v.id, fusha: 'paraja', nendarja: 'kursimi', titulli: 'T', shtuar: v.shtuar });
    await expect(depo.zhvendosVazon('ska', 'paraja', 'kursimi')).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.zhvendosVazon(v.id, 'xx' as never, 'kursimi')).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.zhvendosVazon(v.id, 'paraja', 'gjumi')).rejects.toBeInstanceOf(GabimDepoje);
    expect((await depo.listoVazot())[0].vazo).toMatchObject({ fusha: 'paraja', nendarja: 'kursimi' });
  });

  test('fshiVazo removes the pot only; an unknown id is not an error', async () => {
    const l = await liber('gutenberg:2680');
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    await depo.fshiVazo(v.id);
    await depo.fshiVazo(v.id);
    await depo.fshiVazo('ska');
    expect(await depo.listoVazot()).toEqual([]);
    expect((await depo.listoLibrat()).map((x) => x.liber.id)).toEqual([l.id]);
  });

  test('shenoTeLexuar sets and clears Liber.mbaruar, and it round-trips through the list; unknown book and unreadable time refused', async () => {
    const l = await liber();
    await depo.shenoTeLexuar(l.id, '2026-12-06T10:00:00.000Z');
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBe('2026-12-06T10:00:00.000Z');
    await depo.shenoTeLexuar(l.id, null);
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBeNull();
    await expect(depo.shenoTeLexuar('ska', '2026-12-06T10:00:00.000Z')).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shenoTeLexuar(l.id, 'jo-kohe')).rejects.toBeInstanceOf(GabimDepoje);
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBeNull();
  });

  test('removing a read book leaves its pot with the read mark, the ideas and the actions untouched', async () => {
    const kur = '2026-12-06T10:00:00.000Z';
    const l = await liber('gutenberg:2680');
    await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    await depo.shenoTeLexuar(l.id, kur);
    const i = await depo.shtoIde({ liberId: l.id, vendi: 'koka', teksti: 'Fjali', faqja: null, cfi: null });
    await depo.shtoPlan({ ideId: i.id, veprimi: 'Bej dicka', afati: null });
    await depo.fshiLiber(l.id);
    expect(rreshtat('vazot')).toHaveLength(1);
    expect(rreshtat('vazot')[0]).toMatchObject({ liber_id: l.id, mbaruar: kur });
    expect((await depo.listoVazot())[0]).toMatchObject({ liberId: null, vazo: { mbaruar: kur } });
    expect(await depo.listoIdete()).toHaveLength(1);
    expect(await depo.listoPlanet()).toHaveLength(1);
  });

  test('shenoTeLexuar writes the book and its pot in one go; the copy survives fshiLiber; unmarking clears both', async () => {
    const l = await liber('gutenberg:2680');
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    expect(v.mbaruar).toBeNull();
    const kur = '2026-12-06T10:00:00.000Z';
    await depo.shenoTeLexuar(l.id, kur);
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBe(kur);
    expect((await depo.listoVazot())[0].vazo.mbaruar).toBe(kur);
    expect((rreshtat('vazot'))[0]).toMatchObject({ mbaruar: kur });
    await depo.fshiLiber(l.id);
    const mbetur = await depo.listoVazot();
    expect(mbetur).toHaveLength(1);
    expect(mbetur[0]).toMatchObject({ liberId: null, vazo: { id: v.id, mbaruar: kur } });
    // a new download of the book takes the pot back; unmarking clears the book and the pot together
    const l2 = await liber('gutenberg:2680');
    await depo.shenoTeLexuar(l2.id, kur);
    await depo.shenoTeLexuar(l2.id, null);
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBeNull();
    expect((await depo.listoVazot())[0].vazo.mbaruar).toBeNull();
  });

  test('shenoTeLexuar finds the pot by the book id or by the free-book key; a book without a pot only updates the book; other pots untouched', async () => {
    const kur = '2026-12-06T10:00:00.000Z';
    const a = await liber('gutenberg:1', 'Pare');
    const b = await liber('gutenberg:2', 'Dyte');
    const c = await liber(undefined, 'Pa pot');
    const vKey = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'Me celes', celesiFalas: 'gutenberg:1' });
    const vBook = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: b.id });
    const vTjeter = await depo.shtoVazo({ fusha: 'bota', nendarja: 'natyra', titulli: 'Tjeter' });
    await depo.shenoTeLexuar(a.id, kur);
    await depo.shenoTeLexuar(c.id, kur);
    const sipasId = new Map((await depo.listoVazot()).map((x) => [x.vazo.id, x.vazo]));
    expect(sipasId.get(vKey.id)!.mbaruar).toBe(kur);
    expect(sipasId.get(vBook.id)!.mbaruar).toBeNull();
    expect(sipasId.get(vTjeter.id)!.mbaruar).toBeNull();
    expect((await depo.listoLibrat()).find((x) => x.liber.id === c.id)!.liber.mbaruar).toBe(kur);
    await expect(depo.shenoTeLexuar('ska', kur)).rejects.toBeInstanceOf(GabimDepoje);
    expect([...(await depo.listoVazot())].filter((x) => x.vazo.mbaruar !== null)).toHaveLength(1);
  });

  test('a pot made for an already read book copies the mark; without a book it is null; moving a pot keeps it', async () => {
    const kur = '2026-12-06T10:00:00.000Z';
    const l = await liber('gutenberg:2680');
    await depo.shenoTeLexuar(l.id, kur);
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    expect(v.mbaruar).toBe(kur);
    expect((await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Pa liber' })).mbaruar).toBeNull();
    await depo.zhvendosVazon(v.id, 'paraja', 'kursimi');
    expect((await depo.listoVazot()).find((x) => x.vazo.id === v.id)!.vazo).toMatchObject({ fusha: 'paraja', mbaruar: kur });
    const w = await depo.shtoVazo({ fusha: 'bota', nendarja: 'natyra', liberId: l.id }); // the same book again moves its pot
    expect(w).toMatchObject({ id: v.id, fusha: 'bota', mbaruar: kur });
  });

  test('a pot row stored before the column existed reads as not read', async () => {
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'Vjeter' });
    mockDb.prepare('UPDATE vazot SET mbaruar = NULL WHERE id = ?').run(v.id);
    expect((await depo.listoVazot())[0].vazo.mbaruar).toBeNull();
  });

  test('no user-facing message mentions a vase', async () => {
    const mesazhet: string[] = [];
    const kap = async (p: Promise<unknown>) => { try { await p; } catch (e) { if (e instanceof GabimDepoje) mesazhet.push(e.mesazhi); } };
    await kap(depo.zhvendosVazon('ska', 'paraja', 'kursimi'));
    await kap(depo.zhvendosVazon('ska', 'paraja', 'gjumi'));
    await kap(depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: 'ska' }));
    await kap(depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia' }));
    await kap(depo.shenoTeLexuar('ska', null));
    expect(mesazhet.length).toBeGreaterThanOrEqual(4);
    for (const m of mesazhet) expect(m).not.toMatch(/vazo/i);
    expect(mesazhet).toContain('Ky libër nuk është më në plan.');
    // the wording of the failures that need a broken database is checked in the source: no Albanian text of the store says "vazo"
    for (const f of ['depo.ts', 'depo.web.ts', 'logjika.ts', 'sql.ts']) {
      const burimi = readFileSync(join(__dirname, '..', 'src', 'te-dhenat', f), 'utf8');
      const tekstet = burimi.match(/'(?:[^'\\\n]|\\.)*'|`[^`]*`/g) ?? [];
      for (const t of tekstet) if (/[ëç]|nuk |Provo/.test(t) && !/^'\w+: /.test(t) && !/^`\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER)/i.test(t)) expect(t).not.toMatch(/vazo/i);
    }
    for (const t of ['Libri nuk u vendos në fushë. Provo përsëri.', 'Libri nuk u zhvendos. Provo përsëri.', 'Libri nuk u hoq nga fusha. Provo përsëri.', 'Plani nuk u lexua. Provo përsëri.']) {
      for (const f of ['depo.ts', 'depo.web.ts']) expect(readFileSync(join(__dirname, '..', 'src', 'te-dhenat', f), 'utf8')).toContain(t);
    }
  });

  test('shenoTeLexuar is atomic: when the pot cannot be written, the book keeps its old mark', async () => {
    const l = await liber('gutenberg:2680');
    await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    mockDb.exec("CREATE TRIGGER pengo BEFORE UPDATE ON vazot BEGIN SELECT RAISE(ABORT, 'pengo'); END");
    await expect(depo.shenoTeLexuar(l.id, '2026-12-06T10:00:00.000Z')).rejects.toMatchObject({ mesazhi: 'Libri nuk u shënua. Provo përsëri.' });
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBeNull();
    mockDb.exec('DROP TRIGGER pengo');
    await depo.shenoTeLexuar(l.id, '2026-12-06T10:00:00.000Z');
    expect((await depo.listoVazot())[0].vazo.mbaruar).toBe('2026-12-06T10:00:00.000Z');
  });

});
