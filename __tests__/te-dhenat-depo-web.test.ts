/// <reference types="node" />
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { readFileSync } from 'fs';
import { join } from 'path';

// fake-indexeddb clones stored values with structuredClone. The jsdom-based web project has no such global; a browser does.
// The stored records are plain objects of strings, numbers and nulls, so a JSON round trip is an exact copy for them.
if (typeof (globalThis as { structuredClone?: unknown }).structuredClone !== 'function') {
  (globalThis as { structuredClone?: (v: unknown) => unknown }).structuredClone = (v: unknown) => JSON.parse(JSON.stringify(v));
}
import { hapDepon } from '../src/te-dhenat/depo.web';
import { CILESIMET_BAZE, GabimDepoje, MADHESIA_MAKS_LIBRIT, type Depo } from '../src/kontrata/depo';
import { GABIM_JO_LIBER, GABIM_SHUME_I_MADH } from '../src/kontrata/ndihmese';
import type { Pozicioni } from '../src/kontrata/modeli';

// Web store on fake-indexeddb. Runs in every jest project the universal preset creates (ios, android, web, node).
// Each test gets a fresh database: a new IDBFactory, so nothing from an earlier test is left behind.

const SHEMBULL = (emri: string) => readFileSync(join(__dirname, '..', 'assets', 'lexuesi', emri));
const BASE64_PDF = SHEMBULL('shembull.pdf').toString('base64');
const BASE64_EPUB = SHEMBULL('shembull.epub').toString('base64');
const BASE64_TEKST = Buffer.from('Ky nuk eshte libër, eshte thjesht tekst.', 'utf8').toString('base64');
const BASE64_ZIP = Buffer.from([0x50, 0x4b, 0x03, 0x04, ...Buffer.from('pa mimetype fare kurr, vetem nje zip', 'latin1')]).toString('base64');

let depo: Depo;

beforeEach(async () => {
  (globalThis as { indexedDB?: IDBFactory }).indexedDB = new IDBFactory();
  depo = await hapDepon();
});

/** Raw write to the settings store, to simulate a row saved by an older version. */
async function shkruajCilesimeteTeVjetra(vlera: string): Promise<void> {
  const k = indexedDB.open('ngjyhja');
  const db = await new Promise<IDBDatabase>((zgjidh, refuzo) => {
    k.onsuccess = () => zgjidh(k.result);
    k.onerror = () => refuzo(k.error);
  });
  await new Promise<void>((zgjidh, refuzo) => {
    const t = db.transaction(['cilesimet'], 'readwrite');
    t.objectStore('cilesimet').put({ celesi: 'leximi', vlera });
    t.oncomplete = () => zgjidh();
    t.onerror = () => refuzo(t.error);
  });
  db.close();
}

describe('depo web: adding books', () => {
  test('the sample PDF and the sample EPUB are listed with the right type', async () => {
    await depo.shtoLiber({ emri: 'shembull.pdf', madhesia: Buffer.from(BASE64_PDF, 'base64').length, base64: BASE64_PDF });
    await depo.shtoLiber({ emri: 'shembull.epub', madhesia: Buffer.from(BASE64_EPUB, 'base64').length, base64: BASE64_EPUB });
    const libra = await depo.listoLibrat();
    expect(libra.map((x) => x.liber.lloji).sort()).toEqual(['epub', 'pdf']);
    expect(libra.map((x) => x.liber.titulli).sort()).toEqual(['Shembull EPUB', 'shembull']); // the EPUB says its title itself, the PDF has the name of its file
    expect(libra.every((x) => x.pozicioni === null)).toBe(true);
  });

  test('a plain zip is refused with the shared sentence and nothing is listed', async () => {
    await expect(depo.shtoLiber({ emri: 'dokument.docx', madhesia: null, base64: BASE64_ZIP })).rejects.toMatchObject({
      mesazhi: GABIM_JO_LIBER,
    });
    expect(await depo.listoLibrat()).toEqual([]);
  });

  test('a text file is refused with the shared sentence', async () => {
    const err = await depo.shtoLiber({ emri: 'shenim.txt', madhesia: null, base64: BASE64_TEKST }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GabimDepoje);
    expect((err as GabimDepoje).mesazhi).toBe(GABIM_JO_LIBER);
  });

  test('a size over the limit is refused with the size sentence', async () => {
    const err = await depo.shtoLiber({ emri: 'shembull.pdf', madhesia: MADHESIA_MAKS_LIBRIT + 1, base64: BASE64_PDF }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(GabimDepoje);
    expect((err as GabimDepoje).mesazhi).toBe(GABIM_SHUME_I_MADH);
    expect(await depo.listoLibrat()).toEqual([]);
  });

  test('a file whose real size is over the limit is refused even when its size is unknown', async () => {
    // 'A' is one base64 character per 6 bits: this text is about 41.9 MB after decoding, over the 40 MB limit.
    const grande = 'A'.repeat(55_924_060);
    const err = await depo.shtoLiber({ emri: 'shumë-i-madh.pdf', madhesia: null, base64: grande }).catch((e: unknown) => e);
    expect((err as GabimDepoje).mesazhi).toBe(GABIM_SHUME_I_MADH);
  });

  test('the title starts as the file name without its extension', async () => {
    const l = await depo.shtoLiber({ emri: 'Dr_Zhivago.pdf', madhesia: null, base64: BASE64_PDF });
    expect(l.titulli).toBe('Dr Zhivago');
  });
});

describe('depo web: reading the file back', () => {
  test('lexoSkedarin returns what went in', async () => {
    const l = await depo.shtoLiber({ emri: 'shembull.epub', madhesia: null, base64: BASE64_EPUB });
    expect(await depo.lexoSkedarin(l.id)).toBe(BASE64_EPUB);
  });

  test('a book id with no file is refused with the Albanian sentence', async () => {
    await expect(depo.lexoSkedarin('nuk-ekziston')).rejects.toMatchObject({ mesazhi: 'Libri nuk u gjet.' });
  });
});

describe('depo web: positions', () => {
  test('a saved position puts the read book first and the percent stays within 0..1', async () => {
    const a = await depo.shtoLiber({ emri: 'a.pdf', madhesia: null, base64: BASE64_PDF });
    await depo.shtoLiber({ emri: 'b.epub', madhesia: null, base64: BASE64_EPUB });

    const p: Pozicioni = { liberId: a.id, faqja: 2, cfi: null, perqind: 0.5, ndryshuar: new Date(Date.now() + 1000).toISOString() }; // read after both were added
    await depo.ruajPozicionin(p);
    const lista = await depo.listoLibrat();
    expect(lista[0].liber.id).toBe(a.id);
    expect(lista[0].pozicioni?.perqind).toBe(0.5);
    expect(await depo.merrPozicionin(a.id)).toEqual(p);
  });

  test('the percent is clamped to 0..1 on the way in', async () => {
    const a = await depo.shtoLiber({ emri: 'a.pdf', madhesia: null, base64: BASE64_PDF });
    await depo.ruajPozicionin({ liberId: a.id, faqja: 1, cfi: null, perqind: 1.7, ndryshuar: '2026-11-29T10:00:00.000Z' });
    expect((await depo.merrPozicionin(a.id))?.perqind).toBe(1);
    await depo.ruajPozicionin({ liberId: a.id, faqja: 1, cfi: null, perqind: -0.4, ndryshuar: '2026-11-29T10:00:01.000Z' });
    expect((await depo.merrPozicionin(a.id))?.perqind).toBe(0);
  });

  test('a position for a book that is not there is refused', async () => {
    await expect(depo.ruajPozicionin({ liberId: 'nuk-ekziston', faqja: 1, cfi: null, perqind: 0.2, ndryshuar: '2026-11-29T10:00:00.000Z' })).rejects.toMatchObject({
      mesazhi: 'Vendi i leximit nuk u ruajt.',
    });
    expect(await depo.merrPozicionin('nuk-ekziston')).toBeNull();
  });
});

describe('depo web: removing a book', () => {
  test('fshiLiber removes the book, its position and its file', async () => {
    const a = await depo.shtoLiber({ emri: 'a.pdf', madhesia: null, base64: BASE64_PDF });
    await depo.ruajPozicionin({ liberId: a.id, faqja: 1, cfi: null, perqind: 0.1, ndryshuar: '2026-11-29T10:00:00.000Z' });
    await depo.fshiLiber(a.id);
    expect(await depo.listoLibrat()).toEqual([]);
    expect(await depo.merrPozicionin(a.id)).toBeNull();
    await expect(depo.lexoSkedarin(a.id)).rejects.toBeInstanceOf(GabimDepoje);
  });

  test('two overlapping fshiLiber calls for the same id both resolve', async () => {
    const a = await depo.shtoLiber({ emri: 'a.pdf', madhesia: null, base64: BASE64_PDF });
    await expect(Promise.all([depo.fshiLiber(a.id), depo.fshiLiber(a.id)])).resolves.toEqual([undefined, undefined]);
    expect(await depo.listoLibrat()).toEqual([]);
  });
});

describe('depo web: settings', () => {
  test('the default settings are the cream theme at 100% for the text and the PDF zoom', async () => {
    expect(await depo.merrCilesimet()).toEqual({ ...CILESIMET_BAZE, paZgjedhur: true });
  });

  test('saved settings come back the same, also after the store is opened again', async () => {
    const c = { tema: 'sepia' as const, madhesiaShkronjave: 130, zmadhimiPdf: 175 };
    await depo.ruajCilesimet(c);
    expect(await depo.merrCilesimet()).toEqual(c);
    const riHapur = await hapDepon();
    expect(await riHapur.merrCilesimet()).toEqual(c);
  });

  test('settings saved before the PDF zoom existed load with the zoom at 100', async () => {
    await shkruajCilesimeteTeVjetra(JSON.stringify({ tema: 'erret', madhesiaShkronjave: 120 }));
    const riHapur = await hapDepon();
    expect(await riHapur.merrCilesimet()).toEqual({ tema: 'erret', madhesiaShkronjave: 120, zmadhimiPdf: 100 });
  });
});
