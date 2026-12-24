/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { GabimDepoje, GJATESIA_MAKS_SHENIMIT, GJATESIA_MAKS_VEPRIMIT, type Depo } from '../src/kontrata/depo';
import type { Ide, Liber } from '../src/kontrata/modeli';

const PDF = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');
const pauze = () => new Promise((r) => setTimeout(r, 4));
const AFATI = '2026-12-10T22:59:59.999Z';
const KRYER = '2026-12-11T09:00:00.000Z';

let depo: Depo;
let liber: Liber;
let idea: Ide;

beforeEach(async () => {
  (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory();
  depo = await hapDepon();
  liber = await depo.shtoLiber({ emri: 'fjalor.pdf', madhesia: 1000, base64: PDF });
  idea = await depo.shtoIde({ liberId: liber.id, vendi: 'duart', teksti: 'fjali', faqja: 1, cfi: null });
});

async function gabimiI(p: Promise<unknown>): Promise<GabimDepoje> {
  try { await p; } catch (e) { expect(e).toBeInstanceOf(GabimDepoje); return e as GabimDepoje; }
  throw new Error('pritej gabim');
}

describe('depo web faza 4: actions', () => {
  test('add stores an open action and list joins the idea and the book', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: '  Thirr \n mikun ', afati: AFATI });
    expect(p).toMatchObject({ ideId: idea.id, veprimi: 'Thirr mikun', afati: AFATI, kryer: null, siShkoi: null });
    expect(Object.keys(p).sort()).toEqual(['afati', 'id', 'ideId', 'kryer', 'siShkoi', 'veprimi']);
    expect(await depo.listoPlanet()).toEqual([{ plan: p, ide: idea, liberId: liber.id, titulliLibrit: liber.titulli }]);
  });

  test('newest first', async () => {
    const a = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    await pauze();
    const b = await depo.shtoPlan({ ideId: idea.id, veprimi: 'b', afati: null });
    await pauze();
    const c = await depo.shtoPlan({ ideId: idea.id, veprimi: 'c', afati: null });
    expect((await depo.listoPlanet()).map((x) => x.plan.id)).toEqual([c.id, b.id, a.id]);
  });

  test('text is cut to the limit; an unreadable deadline becomes null', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'x'.repeat(GJATESIA_MAKS_VEPRIMIT + 40), afati: 'nesër' });
    expect(p.veprimi).toHaveLength(GJATESIA_MAKS_VEPRIMIT);
    expect(p.afati).toBeNull();
    expect((await depo.listoPlanet())[0].plan).toEqual(p);
  });

  test('refusals: empty text, unknown idea, unknown action id', async () => {
    expect((await gabimiI(depo.shtoPlan({ ideId: idea.id, veprimi: '  \n ', afati: null }))).message).toBe('Shkruaj çfarë do të bësh.');
    expect((await gabimiI(depo.shtoPlan({ ideId: 'XX', veprimi: 'a', afati: null }))).message).toBe('Ideja nuk u gjet.');
    expect(await depo.listoPlanet()).toEqual([]);
    expect((await gabimiI(depo.ndryshoPlanin('XX', { veprimi: 'a', afati: null }))).message).toBe('Veprimi nuk u gjet.');
    expect((await gabimiI(depo.shenoKryer('XX', KRYER))).message).toBe('Veprimi nuk u gjet.');
    expect((await gabimiI(depo.ruajSiShkoi('XX', 'mirë'))).message).toBe('Veprimi nuk u gjet.');
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    expect((await gabimiI(depo.ndryshoPlanin(p.id, { veprimi: '   ', afati: null }))).message).toBe('Shkruaj çfarë do të bësh.');
    expect((await depo.listoPlanet())[0].plan.veprimi).toBe('a');
    await depo.fshiPlan('XX'); // unknown id is not an error
  });

  test('edit changes the text and the deadline', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: AFATI });
    await depo.ndryshoPlanin(p.id, { veprimi: ' b  c ', afati: null });
    expect((await depo.listoPlanet())[0].plan).toEqual({ ...p, veprimi: 'b c', afati: null });
    await depo.ndryshoPlanin(p.id, { veprimi: 'b', afati: 'xx' });
    expect((await depo.listoPlanet())[0].plan.afati).toBeNull();
  });

  test('done, undone, and si shkoi is kept when reopened', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    expect(await depo.numeroPlanetEKryera()).toBe(0);
    await depo.shenoKryer(p.id, KRYER);
    expect((await depo.listoPlanet())[0].plan.kryer).toBe(KRYER);
    expect(await depo.numeroPlanetEKryera()).toBe(1);
    await depo.ruajSiShkoi(p.id, '  shkoi mirë  ');
    expect((await depo.listoPlanet())[0].plan.siShkoi).toBe('shkoi mirë');
    await depo.shenoKryer(p.id, null);
    expect((await depo.listoPlanet())[0].plan).toMatchObject({ kryer: null, siShkoi: 'shkoi mirë' });
    expect(await depo.numeroPlanetEKryera()).toBe(0);
    await depo.shenoKryer(p.id, 'jo kohë');
    expect((await depo.listoPlanet())[0].plan.kryer).toBeNull();
  });

  test('si shkoi: cut, empty becomes null', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    await depo.ruajSiShkoi(p.id, 'y'.repeat(GJATESIA_MAKS_SHENIMIT + 30));
    expect((await depo.listoPlanet())[0].plan.siShkoi).toHaveLength(GJATESIA_MAKS_SHENIMIT);
    await depo.ruajSiShkoi(p.id, '   ');
    expect((await depo.listoPlanet())[0].plan.siShkoi).toBeNull();
    await depo.ruajSiShkoi(p.id, 'ok');
    await depo.ruajSiShkoi(p.id, null);
    expect((await depo.listoPlanet())[0].plan.siShkoi).toBeNull();
  });

  test('delete removes only that action; count counts only done ones', async () => {
    const a = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    const b = await depo.shtoPlan({ ideId: idea.id, veprimi: 'b', afati: null });
    await depo.shenoKryer(a.id, KRYER);
    await depo.shenoKryer(b.id, KRYER);
    expect(await depo.numeroPlanetEKryera()).toBe(2);
    await depo.fshiPlan(a.id);
    expect((await depo.listoPlanet()).map((x) => x.plan.id)).toEqual([b.id]);
    expect(await depo.numeroPlanetEKryera()).toBe(1);
  });

  test('removing the idea keeps the action, its book id and the title (book still on the shelf)', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    await depo.fshiIde(idea.id);
    expect(await depo.listoPlanet()).toEqual([{ plan: p, ide: null, liberId: liber.id, titulliLibrit: liber.titulli }]);
  });

  test('removing the idea then the book: the name stays with the action (rule 126), liberId kept', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    await depo.fshiIde(idea.id);
    await depo.fshiLiber(liber.id);
    expect(await depo.listoPlanet()).toEqual([{ plan: p, ide: null, liberId: liber.id, titulliLibrit: liber.titulli, hequr: true }]);
  });

  test('removing the book keeps the action and the idea; the name stays (rule 126), liberId kept', async () => {
    const p = await depo.shtoPlan({ ideId: idea.id, veprimi: 'a', afati: null });
    await depo.fshiLiber(liber.id);
    expect(await depo.listoPlanet()).toEqual([{ plan: p, ide: idea, liberId: liber.id, titulliLibrit: liber.titulli, hequr: true }]);
  });
});

describe('depo web faza 4: upgrade from a version 3 database', () => {
  test('keeps book, idea, review and session; actions work after', async () => {
    const idb = new IDBFactory();
    (globalThis as { indexedDB?: IDBFactory }).indexedDB = idb;
    const v3 = await new Promise<IDBDatabase>((zgjidh, refuzo) => {
      const k = idb.open('ngjyhja', 3);
      k.onupgradeneeded = () => {
        const db = k.result;
        db.createObjectStore('libra', { keyPath: 'id' });
        db.createObjectStore('pozicionet', { keyPath: 'liber_id' });
        db.createObjectStore('cilesimet', { keyPath: 'celesi' });
        db.createObjectStore('skedaret', { keyPath: 'id' });
        db.createObjectStore('idete', { keyPath: 'id' }).createIndex('liber_id', 'liber_id');
        db.createObjectStore('rikujtimet', { keyPath: 'ide_id' });
        db.createObjectStore('seancat', { keyPath: 'id' }).createIndex('mbaroi', 'mbaroi');
      };
      k.onsuccess = () => zgjidh(k.result);
      k.onerror = () => refuzo(k.error);
    });
    await new Promise<void>((zgjidh, refuzo) => {
      const t = v3.transaction(['libra', 'skedaret', 'idete', 'rikujtimet', 'seancat'], 'readwrite');
      t.objectStore('libra').put({ id: 'v3', titulli: 'Libri i vjetër', autori: null, lloji: 'pdf', skedari: 'skedaret/v3', faqe_gjithsej: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null });
      t.objectStore('skedaret').put({ id: 'v3', base64: PDF });
      t.objectStore('idete').put({ id: 'i3', liber_id: 'v3', vendi: 'barku', teksti: 'e vjetër', shenimi: null, faqja: 2, cfi: null, kapur: '2026-01-03T00:00:00.000Z' });
      t.objectStore('rikujtimet').put({ ide_id: 'i3', hapi: 1, radha_tjeter: '2026-02-01T00:00:00.000Z' });
      t.objectStore('seancat').put({ id: 's3', liber_id: 'v3', filloi: '2026-03-01T10:00:00.000Z', mbaroi: '2026-03-01T10:10:00.000Z', sekonda: 600, nga_perqind: 0.1, deri_perqind: 0.2, ide: 1 });
      t.oncomplete = () => zgjidh();
      t.onerror = () => refuzo(t.error);
    });
    v3.close();

    const d = await hapDepon();
    expect((await d.listoLibrat()).map((l) => l.liber.id)).toEqual(['v3']);
    expect(await d.lexoSkedarin('v3')).toBe(PDF);
    expect((await d.listoIdete()).map((x) => x.ide.id)).toEqual(['i3']);
    expect((await d.rikujtimet('2026-01-05T00:00:00.000Z')).tjetra).toBe('2026-02-01T00:00:00.000Z');
    expect(await d.listoSeancat('2026-03-01T00:00:00.000Z')).toHaveLength(1);
    expect(await d.listoPlanet()).toEqual([]);
    const p = await d.shtoPlan({ ideId: 'i3', veprimi: 'Bëje', afati: null });
    await d.shenoKryer(p.id, KRYER);
    expect(await d.numeroPlanetEKryera()).toBe(1);
    expect((await d.listoPlanet())[0]).toMatchObject({ liberId: 'v3', titulliLibrit: 'Libri i vjetër' });
  });
});
