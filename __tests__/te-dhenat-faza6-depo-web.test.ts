/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { GabimDepoje, GJATESIA_MAKS_TITULLIT, type Depo } from '../src/kontrata/depo';
import { FUSHAT } from '../src/kontrata/plani';

const EPUB = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')).toString('base64');
const PDF = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');
const skedar = (base64 = EPUB, emri = 'k.epub') => ({ emri, madhesia: null, base64 });

let depo: Depo;
beforeEach(async () => {
  (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory();
  depo = await hapDepon();
});

const liber = (burimi?: string, titulli = 'Meditations') => depo.shtoLiber(skedar(), burimi ? { titulli, autori: 'Marcus', burimi } : undefined);

/** All rows of one store in the raw database (opened without a version, so no upgrade). */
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
async function shtoRreshtVazo(r: Record<string, unknown>): Promise<void> {
  await new Promise<void>((zgjidh, refuzo) => {
    const k = indexedDB.open('ngjyhja');
    k.onsuccess = () => {
      const db = k.result;
      const t = db.transaction('vazot', 'readwrite');
      t.objectStore('vazot').put(r);
      t.oncomplete = () => { db.close(); zgjidh(); };
      t.onerror = () => refuzo(t.error);
    };
    k.onerror = () => refuzo(k.error);
  });
}

describe('depo web faza 6: vazot', () => {
  test('a title without a book: trimmed, collapsed, cut; author trimmed, empty -> null; several without a book or key side by side', async () => {
    const a = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: '  Atomic \n  Habits ', autori: '  ' });
    expect(a).toMatchObject({ fusha: 'mendja', nendarja: 'qetesia', liberId: null, titulli: 'Atomic Habits', autori: null, celesiFalas: null });
    expect(Math.abs(Date.parse(a.shtuar) - Date.now())).toBeLessThan(5000);
    const b = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'x'.repeat(GJATESIA_MAKS_TITULLIT + 40), autori: ' Walker ' });
    expect(b.titulli).toHaveLength(GJATESIA_MAKS_TITULLIT);
    expect(b.autori).toBe('Walker');
    await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Atomic Habits' });
    expect(await rreshtat('vazot')).toHaveLength(3);
  });

  test('refuses an unknown field, a subdivision of another field, an empty title without a book, an unknown book; writes nothing', async () => {
    const mire = { fusha: 'mendja' as const, nendarja: 'qetesia', titulli: 'T' };
    await expect(depo.shtoVazo({ ...mire, fusha: 'gjeografia' as never })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ ...mire, nendarja: 'gjumi' })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ ...mire, titulli: '   ' })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia' })).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shtoVazo({ ...mire, liberId: 'ska' })).rejects.toBeInstanceOf(GabimDepoje);
    expect(await rreshtat('vazot')).toEqual([]);
  });

  test('every subdivision of every field is accepted', async () => {
    for (const f of FUSHAT) for (const nd of f.nendarjet) await depo.shtoVazo({ fusha: f.kodi, nendarja: nd.kodi, titulli: `${f.kodi}/${nd.kodi}` });
    expect(await rreshtat('vazot')).toHaveLength(21);
  });

  test('with a book: title, author and key come from the book unless given', async () => {
    const l = await liber('gutenberg:2680');
    expect(await depo.shtoVazo({ fusha: 'mendja', nendarja: 'kuptimi', liberId: l.id })).toMatchObject({ liberId: l.id, titulli: 'Meditations', autori: 'Marcus', celesiFalas: 'gutenberg:2680' });
    const p = await liber();
    expect(await depo.shtoVazo({ fusha: 'trupi', nendarja: 'levizja', liberId: p.id })).toMatchObject({ liberId: p.id, titulli: p.titulli, autori: null, celesiFalas: null });
    const q = await liber('gutenberg:1', 'Tjetri');
    const x = await depo.shtoVazo({ fusha: 'bota', nendarja: 'natyra', liberId: q.id, titulli: '  Titulli im  ', autori: ' Une ', celesiFalas: 'gutenberg:777' });
    expect(x).toMatchObject({ titulli: 'Titulli im', autori: 'Une', celesiFalas: 'gutenberg:777' });
    expect(await depo.listoVazot({ fusha: 'bota' })).toEqual([{ vazo: x, liberId: q.id }]);
  });

  test('one pot per book: the same book again moves the pot and returns it', async () => {
    const l = await liber('gutenberg:2680');
    const a = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    const b = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: l.id, titulli: 'Titull tjeter' });
    expect(b).toMatchObject({ id: a.id, fusha: 'trupi', nendarja: 'gjumi', titulli: 'Meditations', shtuar: a.shtuar });
    expect(await rreshtat('vazot')).toHaveLength(1);
  });

  test('a title with a key, then the same book downloaded: the pot is moved and takes the book id', async () => {
    const a = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'Meditations', celesiFalas: 'gutenberg:2680' });
    expect((await depo.listoVazot())[0].liberId).toBeNull();
    const l = await liber('gutenberg:2680');
    expect((await depo.listoVazot())[0]).toEqual({ vazo: a, liberId: l.id });
    const b = await depo.shtoVazo({ fusha: 'biznesi', nendarja: 'shitja', liberId: l.id });
    expect(b).toMatchObject({ id: a.id, fusha: 'biznesi', nendarja: 'shitja', liberId: l.id });
    const c = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'psikologjia', titulli: 'x', celesiFalas: 'gutenberg:2680' });
    expect(c).toMatchObject({ id: a.id, fusha: 'mendja', nendarja: 'psikologjia', liberId: l.id });
    expect(await rreshtat('vazot')).toHaveLength(1);
  });

  test('two calls at the same moment for one book or one key give one pot', async () => {
    const l = await liber('gutenberg:2680');
    const [a, b] = await Promise.all([
      depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id }),
      depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', liberId: l.id }),
    ]);
    expect(b.id).toBe(a.id);
    const [c, d] = await Promise.all([
      depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', titulli: 'A', celesiFalas: 'gutenberg:5' }),
      depo.shtoVazo({ fusha: 'bota', nendarja: 'natyra', titulli: 'A', celesiFalas: 'gutenberg:5' }),
    ]);
    expect(d.id).toBe(c.id);
    expect(await rreshtat('vazot')).toHaveLength(2);
  });

  test('listing: oldest first, then id; the field filter; liberId from the pot, from the key, or null', async () => {
    const a = await liber('gutenberg:1', 'Pare');
    const b = await liber('gutenberg:2', 'Dyte');
    const v1 = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: a.id });
    const v2 = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Pa liber' });
    const v3 = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'kuptimi', titulli: 'Me celes', celesiFalas: 'gutenberg:2' });
    const sipasId = new Map((await rreshtat('vazot')).map((r) => [r.id as string, r]));
    for (const [v, k] of [[v1, '2026-01-03'], [v2, '2026-01-01'], [v3, '2026-01-02']] as const) await shtoRreshtVazo({ ...sipasId.get(v.id)!, shtuar: `${k}T00:00:00.000Z` });
    expect((await depo.listoVazot()).map((x) => [x.vazo.id, x.liberId])).toEqual([[v2.id, null], [v3.id, b.id], [v1.id, a.id]]);
    expect((await depo.listoVazot({ fusha: 'mendja' })).map((x) => x.vazo.id)).toEqual([v3.id, v1.id]);
    expect(await depo.listoVazot({ fusha: 'bota' })).toEqual([]);
    for (const r of sipasId.values()) await shtoRreshtVazo({ ...r, shtuar: '2026-02-01T00:00:00.000Z' });
    expect((await depo.listoVazot()).map((x) => x.vazo.id)).toEqual([v1.id, v2.id, v3.id].sort());
  });

  test('removing a book keeps its pot; the listing falls back to the key, then to null; a new download of the book takes the old pot', async () => {
    const l = await liber('gutenberg:2680');
    const v = await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    await depo.fshiLiber(l.id);
    expect(await rreshtat('vazot')).toHaveLength(1);
    expect(await depo.listoVazot()).toEqual([{ vazo: v, liberId: null }]);
    const l2 = await liber('gutenberg:2680');
    expect(await depo.listoVazot()).toEqual([{ vazo: v, liberId: l2.id }]);
    const w = await depo.shtoVazo({ fusha: 'trupi', nendarja: 'levizja', liberId: l2.id });
    expect(w).toMatchObject({ id: v.id, liberId: l2.id, fusha: 'trupi' });
    expect(await rreshtat('vazot')).toHaveLength(1);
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
    await depo.fshiVazo(v.id); await depo.fshiVazo(v.id); await depo.fshiVazo('ska');
    expect(await depo.listoVazot()).toEqual([]);
    expect((await depo.listoLibrat()).map((x) => x.liber.id)).toEqual([l.id]);
  });

  test('shenoTeLexuar sets and clears Liber.mbaruar (round trip through the list); unknown book and unreadable time refused', async () => {
    const l = await liber();
    await depo.shenoTeLexuar(l.id, '2026-12-06T10:00:00.000Z');
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBe('2026-12-06T10:00:00.000Z');
    await depo.shenoTeLexuar(l.id, null);
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBeNull();
    await expect(depo.shenoTeLexuar('ska', '2026-12-06T10:00:00.000Z')).rejects.toBeInstanceOf(GabimDepoje);
    await expect(depo.shenoTeLexuar(l.id, 'jo-kohe')).rejects.toBeInstanceOf(GabimDepoje);
    expect((await depo.listoLibrat())[0].liber.mbaruar).toBeNull();
  });

  test('removing a book leaves its pot, its ideas and its actions', async () => {
    const l = await liber('gutenberg:2680');
    await depo.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: l.id });
    const i = await depo.shtoIde({ liberId: l.id, vendi: 'koka', teksti: 'Fjali', faqja: null, cfi: null });
    await depo.shtoPlan({ ideId: i.id, veprimi: 'Bej dicka', afati: null });
    await depo.fshiLiber(l.id);
    expect(await rreshtat('vazot')).toHaveLength(1);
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
    expect((await rreshtat('vazot'))[0]).toMatchObject({ mbaruar: kur });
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
    const r = (await rreshtat('vazot'))[0]; delete r.mbaruar; await shtoRreshtVazo(r);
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
});

describe('depo web faza 6: upgrade from a version 5 database', () => {
  test('keeps books, ideas, reviews, sessions, actions and burimi; adds the vazot store with its indexes', async () => {
    const idb = new IDBFactory();
    (globalThis as { indexedDB?: IDBFactory }).indexedDB = idb;
    const v5 = await new Promise<IDBDatabase>((zgjidh, refuzo) => {
      const k = idb.open('ngjyhja', 5);
      k.onupgradeneeded = () => {
        const db = k.result;
        const l = db.createObjectStore('libra', { keyPath: 'id' });
        l.createIndex('burimi', 'burimi', { unique: true });
        db.createObjectStore('pozicionet', { keyPath: 'liber_id' });
        db.createObjectStore('cilesimet', { keyPath: 'celesi' });
        db.createObjectStore('skedaret', { keyPath: 'id' });
        db.createObjectStore('idete', { keyPath: 'id' }).createIndex('liber_id', 'liber_id');
        db.createObjectStore('rikujtimet', { keyPath: 'ide_id' });
        db.createObjectStore('seancat', { keyPath: 'id' }).createIndex('mbaroi', 'mbaroi');
        const p = db.createObjectStore('planet', { keyPath: 'id' });
        p.createIndex('ide_id', 'ide_id'); p.createIndex('liber_id', 'liber_id');
      };
      k.onsuccess = () => zgjidh(k.result);
      k.onerror = () => refuzo(k.error);
    });
    await new Promise<void>((zgjidh, refuzo) => {
      const t = v5.transaction(['libra', 'skedaret', 'pozicionet', 'idete', 'rikujtimet', 'seancat', 'planet'], 'readwrite');
      t.objectStore('libra').put({ id: 'a', titulli: 'Libri im', autori: null, lloji: 'pdf', skedari: 'skedaret/a', faqe_gjithsej: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null });
      t.objectStore('libra').put({ id: 'g', titulli: 'Meditations', autori: 'Marcus', lloji: 'epub', skedari: 'skedaret/g', faqe_gjithsej: null, shtuar: '2026-01-02T00:00:00.000Z', mbaruar: null, burimi: 'gutenberg:2680' });
      t.objectStore('skedaret').put({ id: 'a', base64: PDF }); t.objectStore('skedaret').put({ id: 'g', base64: EPUB });
      t.objectStore('pozicionet').put({ liber_id: 'a', faqja: 2, cfi: null, perqind: 0.1, ndryshuar: '2026-01-02T00:00:00.000Z' });
      t.objectStore('idete').put({ id: 'j1', liber_id: 'a', vendi: 'duart', teksti: 'Fjali', shenimi: null, faqja: 3, cfi: null, kapur: '2026-01-02T00:00:00.000Z' });
      t.objectStore('rikujtimet').put({ ide_id: 'j1', hapi: 1, radha_tjeter: '2026-01-09T00:00:00.000Z' });
      t.objectStore('seancat').put({ id: 's1', liber_id: 'a', filloi: '2026-01-02T10:00:00.000Z', mbaroi: '2026-01-02T10:20:00.000Z', sekonda: 1200, nga_perqind: 0, deri_perqind: 0.1, ide: 1 });
      t.objectStore('planet').put({ id: 'p1', ide_id: 'j1', liber_id: 'a', veprimi: 'Ta provoj', afati: null, kryer: null, si_shkoi: null, krijuar: '2026-01-03T00:00:00.000Z' });
      t.oncomplete = () => zgjidh();
      t.onerror = () => refuzo(t.error);
    });
    v5.close();

    const d = await hapDepon();
    expect((await d.listoLibrat()).map((x) => [x.liber.id, x.liber.burimi ?? null, x.liber.mbaruar]).sort()).toEqual([['a', null, null], ['g', 'gutenberg:2680', null]]);
    expect((await d.listoIdete()).map((x) => x.ide.id)).toEqual(['j1']);
    expect((await d.listoPlanet()).map((x) => [x.plan.id, x.liberId, x.titulliLibrit])).toEqual([['p1', 'a', 'Libri im']]);
    expect((await d.listoSeancat('2026-01-01T00:00:00.000Z')).map((s) => s.id)).toEqual(['s1']);
    expect(await d.merrPozicionin('a')).toMatchObject({ faqja: 2 });
    expect(await d.lexoSkedarin('g')).toBe(EPUB);
    expect(await d.listoVazot()).toEqual([]);

    // the new store works: a pot for the old book, a title found later by its key, and a duplicate book moves the pot
    const p1 = await d.shtoVazo({ fusha: 'mendja', nendarja: 'qetesia', liberId: 'g' });
    expect(p1).toMatchObject({ liberId: 'g', celesiFalas: 'gutenberg:2680', titulli: 'Meditations' });
    expect(await d.shtoVazo({ fusha: 'bota', nendarja: 'historia', liberId: 'g' })).toMatchObject({ id: p1.id, fusha: 'bota' });
    await d.shtoVazo({ fusha: 'trupi', nendarja: 'gjumi', titulli: 'Pa libër' });
    expect(await d.listoVazot()).toHaveLength(2);
    await d.shenoTeLexuar('a', '2026-12-06T10:00:00.000Z');
    expect((await d.listoLibrat()).find((x) => x.liber.id === 'a')?.liber.mbaruar).toBe('2026-12-06T10:00:00.000Z');

    const info = await new Promise<{ v: number; magazinat: string[]; indekset: string[]; unike: Record<string, boolean> }>((zgjidh, refuzo) => {
      const k = indexedDB.open('ngjyhja');
      k.onsuccess = () => {
        const db = k.result;
        const s = db.transaction('vazot').objectStore('vazot');
        const r = { v: db.version, magazinat: [...db.objectStoreNames].sort(), indekset: [...s.indexNames].sort(), unike: Object.fromEntries([...s.indexNames].map((n) => [n, s.index(n).unique])) };
        db.close(); zgjidh(r);
      };
      k.onerror = () => refuzo(k.error);
    });
    expect(info.v).toBe(6);
    expect(info.magazinat).toEqual(['cilesimet', 'idete', 'libra', 'planet', 'pozicionet', 'rikujtimet', 'seancat', 'skedaret', 'vazot']);
    expect(info.indekset).toEqual(['celesi_falas', 'fusha', 'liber_id']);
    expect(info.unike).toEqual({ celesi_falas: true, fusha: false, liber_id: true });
  });
});
