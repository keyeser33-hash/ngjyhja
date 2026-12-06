// Phase 10: the reader page decodes each base64 chunk as it arrives and joins the bytes once, so a big book is never held as one
// base64 text (MESIMET 75). Run for real in jsdom with a stand-in for epub.js that keeps the bytes it was given.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MADHESIA_PJESES, gjeneroMesazhet } from '../src/lexuesi/logjika';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
// eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-explicit-any
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };

const burimi = readFileSync(join(__dirname, '..', 'src/lexuesi/faqja/faqja.js'), 'utf8');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const hapura: any[] = [];
afterEach(() => { while (hapura.length) hapura.pop().close(); });

function faqja() {
  const w = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window;
  const mesazhet: { t: string; mesazhi?: string }[] = [];
  const marre: Uint8Array[] = [];
  w.ePub = (buf: ArrayBuffer) => {
    marre.push(new Uint8Array(buf));
    return { ready: new Promise(() => undefined), on() {}, destroy() {}, renderTo: () => ({ hooks: { content: { register() {} } }, themes: { register() {}, select() {}, fontSize() {} }, on() {}, getContents: () => [] }) };
  };
  hapura.push(w); // the page's own timers (the open guard) end with the window
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  w.eval(burimi);
  return { w, mesazhet, marre };
}

describe('libri vjen pjesë-pjesë (faza 10)', () => {
  test('every chunk but the last is whole 4-character groups, so each decodes on its own', () => {
    expect(MADHESIA_PJESES % 4).toBe(0);
  });

  test.each([1, 2, 3, 100, 3 * 1024 + 1])('a book of %d bytes in small chunks arrives byte for byte', (n) => {
    const libri = Uint8Array.from({ length: n }, (_, i) => (i * 37 + 11) & 0xff);
    const b64 = Buffer.from(libri).toString('base64');
    const f = faqja();
    for (const m of gjeneroMesazhet(b64, 'epub', undefined, 8)) f.w.__nga(m);
    expect(f.marre).toHaveLength(1);
    expect(Array.from(f.marre[0])).toEqual(Array.from(libri));
    expect(f.mesazhet.filter((m) => m.t === 'gabim')).toEqual([]);
  });

  test('a missing chunk is an error, never a damaged book', () => {
    const b64 = Buffer.from(Uint8Array.from({ length: 64 }, (_, i) => i)).toString('base64');
    const f = faqja();
    const lista = [...gjeneroMesazhet(b64, 'epub', undefined, 8)];
    for (const m of lista) if (!(m.t === 'pjese' && m.i === 2)) f.w.__nga(m);
    expect(f.marre).toHaveLength(0);
    expect(f.mesazhet.some((m) => m.t === 'gabim' && /Mungon një pjesë/.test(m.mesazhi ?? ''))).toBe(true);
  });
});
