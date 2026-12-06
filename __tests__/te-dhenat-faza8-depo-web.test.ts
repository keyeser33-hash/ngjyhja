// Phase 8, browser store (IndexedDB, fake-indexeddb): preferences and reading traces.
/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import type { SkedarIZgjedhur } from '../src/kontrata/depo';
import type { Ndertuesi } from './te-dhenat-faza7-pjesa';
import { suiteEFazes8 } from './te-dhenat-faza8-pjesa';

const EPUB = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')).toString('base64');
const PDF = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');

const ndertuesi: Ndertuesi = {
  async hap() { (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory(); return hapDepon(); },
  skedar: (lloji, emri): SkedarIZgjedhur => ({ emri: emri ?? (lloji === 'epub' ? 'k.epub' : 'k.pdf'), madhesia: null, base64: lloji === 'epub' ? EPUB : PDF }),
  paLiber: () => ({ emri: 'shenime.txt', madhesia: null, base64: Buffer.from('Ky nuk eshte liber.').toString('base64') }),
};

/** Writes the preferences text straight into the store, as an older version or a damaged file would have left it. */
function vendosTekstin(_depo: unknown, vlera: string): Promise<void> {
  return new Promise((zgjidh, refuzo) => {
    const k = indexedDB.open('ngjyhja');
    k.onsuccess = () => {
      const db = k.result;
      const t = db.transaction('cilesimet', 'readwrite');
      t.objectStore('cilesimet').put({ celesi: 'preferencat', vlera });
      t.oncomplete = () => { db.close(); zgjidh(); };
      t.onerror = () => refuzo(t.error);
    };
    k.onerror = () => refuzo(k.error);
  });
}

suiteEFazes8('uebi', ndertuesi, vendosTekstin);
