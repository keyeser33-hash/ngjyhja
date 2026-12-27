// Version 1.21.0, browser store (IndexedDB, fake-indexeddb): the same suite as the phone store.
/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { webcrypto } from 'crypto';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
// A browser has crypto.subtle; some of the test environments do not.
if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
import { hapDepon } from '../src/te-dhenat/depo.web';
import { suite121 } from './tedhenat-1-21-pjesa';
import { gabimi } from './te-dhenat-faza7-pjesa';

const skedaret = () => new Promise<number>((zgjidh, refuzo) => {
  const k = indexedDB.open('ngjyhja');
  k.onerror = () => refuzo(k.error);
  k.onsuccess = () => { const r = k.result.transaction(['skedaret']).objectStore('skedaret').count(); r.onsuccess = () => { k.result.close(); zgjidh(r.result); }; };
});
const hap = async () => { (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory(); return hapDepon(); };
suite121('uebi', { hap, skedar: (b, emri) => ({ emri, madhesia: null, base64: Buffer.from(b).toString('base64') }), skedaretERuajtur: skedaret });

test('uebi: a removal that fails says "nuk u hoq", with the name the screens use', async () => {
  const depo = await hap();
  jest.spyOn(IDBObjectStore.prototype, 'delete').mockImplementation(() => { throw new Error('prish'); });
  expect((await gabimi(depo.fshiLiber('l'))).mesazhi).toBe('Libri nuk u hoq. Provo përsëri.');
  expect((await gabimi(depo.fshiIde('i'))).mesazhi).toBe('Fjalia nuk u hoq. Provo përsëri.');
  expect((await gabimi(depo.fshiPlan('p'))).mesazhi).toBe('Veprimi nuk u hoq. Provo përsëri.');
  jest.restoreAllMocks();
});
