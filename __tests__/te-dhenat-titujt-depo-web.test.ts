// Version 1.9.0, browser store (IndexedDB, fake-indexeddb): the same suite as the phone store.
/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { suiteETitujve } from './te-dhenat-titujt-pjesa';

function me<T>(magazinat: string[], pune: (t: IDBTransaction) => IDBRequest<T>): Promise<T> {
  return new Promise((zgjidh, refuzo) => {
    const k = indexedDB.open('ngjyhja');
    k.onerror = () => refuzo(k.error);
    k.onsuccess = () => { const t = k.result.transaction(magazinat, 'readwrite'), r = pune(t); t.oncomplete = () => { k.result.close(); zgjidh(r.result); }; t.onerror = () => refuzo(t.error); };
  });
}
suiteETitujve('uebi', {
  async hap() { (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory(); return hapDepon(); },
  rihap: hapDepon,
  skedar: (b, emri) => ({ emri, madhesia: null, base64: Buffer.from(b).toString('base64') }),
  async siMeParePerpara(id, titulli) {
    const r = await me(['libra'], (t) => t.objectStore('libra').get(id) as IDBRequest<Record<string, unknown>>);
    await me(['libra'], (t) => t.objectStore('libra').put({ ...r, titulli, autori: null, shtuar: '2026-12-10T08:00:00.000Z' }));
    await me(['cilesimet'], (t) => t.objectStore('cilesimet').clear());
  },
  skedaretERuajtur: () => me(['skedaret'], (t) => t.objectStore('skedaret').count()),
});
