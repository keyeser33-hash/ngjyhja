// Version 1.10.0, browser store (IndexedDB, fake-indexeddb): the same suite as the phone store, and a full browser.
/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { webcrypto } from 'crypto';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
// A browser has crypto.subtle; some of the test environments do not.
if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
import { hapDepon } from '../src/te-dhenat/depo.web';
import { bazaPerRuajtje } from '../src/te-dhenat/ruajtja.web';
import { suiteETeHequrve } from './te-dhenat-hequrit-pjesa';
import { gabimi } from './te-dhenat-faza7-pjesa';

const skedaret = () => new Promise<number>((zgjidh, refuzo) => {
  const k = indexedDB.open('ngjyhja');
  k.onerror = () => refuzo(k.error);
  k.onsuccess = () => { const r = k.result.transaction(['skedaret']).objectStore('skedaret').count(); r.onsuccess = () => { k.result.close(); zgjidh(r.result); }; };
});
const hap = async () => { (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory(); return hapDepon(); };
suiteETeHequrve('uebi', { hap, skedar: (b, emri) => ({ emri, madhesia: null, base64: Buffer.from(b).toString('base64') }), skedaretERuajtur: skedaret });

describe('uebi: shfletuesi plot', () => {
  test('a quota error says the browser is full, and nothing is half stored', async () => {
    const depo = await hap();
    const { IDBObjectStore } = require('fake-indexeddb') as typeof import('fake-indexeddb');
    const spiun = jest.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => { throw new DOMException('plot', 'QuotaExceededError'); });
    const s = { emri: 'a.pdf', madhesia: null, base64: Buffer.from('%PDF-1.4\n' + ' '.repeat(80)).toString('base64') };
    expect((await gabimi(depo.shtoLiber(s))).mesazhi).toBe("S'ka vend në shfletues. Hiq një libër dhe provo përsëri.");
    spiun.mockRestore();
    expect(await depo.listoLibrat()).toEqual([]);
  });
  test('a browser has no data file to hand over', async () => { expect(await bazaPerRuajtje()).toBeNull(); });
});
