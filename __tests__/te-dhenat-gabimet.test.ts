// Rule 139: the errors the app caught, kept outside the database. The list itself, then the phone file and the browser's storage.
/// <reference types="node" />
import * as nfs from 'fs';
import { GABIME_MAKS } from '../src/kontrata/gabimet';
import { GABIMET_PUSHIMI_MS, mesazhiPaVend, pareGabimet, regjistriMbi } from '../src/te-dhenat/logjika';
import { disku } from './te-dhenat-disku-mock';

jest.mock('expo-file-system', () => (require('./te-dhenat-disku-mock') as typeof import('./te-dhenat-disku-mock')).modulIDiskut(), { virtual: true });
const telefoni = () => (require('../src/te-dhenat/gabimet.ts') as typeof import('../src/te-dhenat/gabimet')).krijoRegjistrin();
const uebi = () => (require('../src/te-dhenat/gabimet.web.ts') as typeof import('../src/te-dhenat/gabimet.web')).krijoRegjistrin();

// Fake timers in every test: a pause still waiting must not write after its test is over.
beforeEach(() => { jest.useFakeTimers(); disku.i_ri(); jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); disku.pastro(); });

describe('lista e gabimeve', () => {
  test('newest first, no quoted words or paths, the same one in a row is counted, at most twenty', async () => {
    const r = telefoni();
    r.shto('thesari', new Error('nuk u lexua "Fjalia ime" te /data/user/0/libri.epub'));
    r.shto('figura', new Error('b'));
    r.shto('figura', new Error('b'));
    let l = await r.lista();
    expect(l.map((g) => [g.vendi, g.sa])).toEqual([['figura', 2], ['thesari', 1]]);
    expect(JSON.stringify(l)).not.toMatch(/Fjalia|libri\.epub/);
    for (let i = 0; i < 30; i++) r.shto('sfond', new Error(`g${i}`));
    l = await r.lista();
    expect(l).toHaveLength(GABIME_MAKS);
    expect(l[0].mesazhi).toBe('Error: g29');
  });

  test('a burst writes the first at once and the last soon after, not every one', async () => {
    let tekst = '';
    const shkruaj = jest.fn((t: string) => { tekst = t; });
    const r = regjistriMbi(() => null, shkruaj, '1.10.0');
    for (let i = 0; i < 200; i++) r.shto('figura', new Error('cikli'));
    expect(shkruaj).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(GABIMET_PUSHIMI_MS);
    expect(shkruaj).toHaveBeenCalledTimes(2);
    expect(pareGabimet(tekst)[0].sa).toBe(200);
  });

  test('on the phone it is read again after a restart, and cleared', async () => {
    telefoni().shto('biblioteka', new Error('x'));
    expect(await telefoni().lista()).toHaveLength(1);
    await telefoni().pastro();
    expect(await telefoni().lista()).toEqual([]);
  });

  test.each(['{', 'null', '{"a":1}', '[1,null,{"kur":"dje"}]'])('a damaged file (%s) is an empty list, and writing goes on', async (tekst) => {
    nfs.writeFileSync(disku.shtegu('doc', 'gabimet.json'), tekst);
    const r = telefoni();
    expect(await r.lista()).toEqual([]);
    r.shto('a', 'b');
    expect(await telefoni().lista()).toHaveLength(1);
  });

  test('it never throws: the disk refuses, the value cannot even be read as text', async () => {
    disku.gabimShkrimi = new Error('plot');
    const r = telefoni();
    expect(() => r.shto('a', { toString() { throw new Error('jo'); } })).not.toThrow();
    await expect(r.pastro()).resolves.toBeUndefined();
  });

  test('in the browser: localStorage, also when it refuses', async () => {
    const ruajtur = new Map<string, string>();
    const para = (globalThis as { localStorage?: unknown }).localStorage;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => ruajtur.get(k) ?? null, setItem: (k: string, v: string) => { ruajtur.set(k, v); } } });
    uebi().shto('a', new Error('b'));
    expect(await uebi().lista()).toHaveLength(1);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('ndaluar'); } });
    const r = uebi();
    expect(() => r.shto('a', new Error('c'))).not.toThrow();
    expect(await r.lista()).toHaveLength(1);
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: para, writable: true });
  });

  test('the room to free: what is missing, in tens, never under thirty', () => {
    expect(mesazhiPaVend(10, null)).toContain(' 30 MB');
    expect(mesazhiPaVend(40 * 1048576, 1048576)).toContain(' 40 MB');
    expect(mesazhiPaVend(100 * 1048576, 0)).toContain(' 100 MB');
  });
});
