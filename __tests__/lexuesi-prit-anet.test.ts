// "Prit anët" (rule 131) over a book of scans: pdf.js keeps the unpacked pictures of a page until it is told to let them go. The reading page
// (faqja.js) runs in jsdom with a stand-in for pdf.js that keeps them as pdf.js does.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };
const prit = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function deri(f: () => boolean, ms = 4000) { const fund = Date.now() + ms; while (!f() && Date.now() < fund) await prit(10); expect(f()).toBe(true); }

async function skanim(pritAnet: boolean) {
  const w = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window;
  const mesazhet: any[] = [], mbajtur = new Set<number>(), vizatuar: string[] = [];
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.HTMLCanvasElement.prototype.getContext = () => ({ getImageData: (_x: number, _y: number, gj: number, l: number) => ({ data: new Uint8ClampedArray(gj * l * 4).fill(255) }) });
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  const faqet: Record<number, any> = {};
  const faqja = (n: number) => (faqet[n] ??= (() => {
    let duke = 0, lesho = false;
    const provo = () => { if (lesho && !duke) { mbajtur.delete(n); lesho = false; } }; // as pdf.js: never while it is being drawn
    return {
      getViewport: ({ scale }: { scale: number }) => ({ width: 300 * scale, height: 400 * scale, scale, rawDims: { pageWidth: 300, pageHeight: 400 } }), streamTextContent: () => null,
      render: ({ viewport }: any) => { duke++; lesho = false; mbajtur.add(n); vizatuar.push(`${n}${viewport.width === 200 ? ' matje' : ''}${w.document.querySelector('.kuti') ? '' : ' para faqes'}`); return { promise: prit(15).then(() => { duke--; provo(); }) }; },
      cleanup() { lesho = true; provo(); },
    };
  })());
  w.pdfjsLib = { getDocument: () => ({ promise: Promise.resolve({ numPages: 20, getPage: (n: number) => Promise.resolve(faqja(n)) }) }), TextLayer: class { render() { return Promise.resolve(); } } };
  for (const e of ['anet', 'faqja']) w.eval(readFileSync(join(__dirname, '..', `src/lexuesi/faqja/${e}.js`), 'utf8'));
  w.__nga({ t: 'pamja', tema: 'krem', ngjyrat: {}, shkronjat: 100, zmadhimi: 1, pritAnet }); w.__nga({ t: 'pjese', i: 0, d: 'JVBERi0=' }); w.__nga({ t: 'hap', lloji: 'pdf', nga: { faqja: 3 } });
  const te = () => mesazhet.filter((m) => m.t === 'pozicioni');
  await deri(() => te().length > 0);
  const kthe = async (m: object) => { const sa = te().length; w.__nga(m); await deri(() => te().length > sa); };
  return { w, te, kthe, vizatuar, mban: () => [...mbajtur].sort((a, b) => a - b) };
}

test('only the page on the screen and the next one are kept, on opening, after many pages, after a jump and going back', async () => {
  const f = await skanim(true);
  await deri(() => String(f.mban()) === '3,4'); // the pages measured for the book's one factor (5, 9, 13, 17) are let go
  for (let i = 0; i < 4; i++) await f.kthe({ t: 'faqja', drejt: 'para' });
  await deri(() => f.vizatuar.includes('8 matje')); await deri(() => String(f.mban()) === '7,8');
  await f.kthe({ t: 'shko', si: 'shko', faqja: 15 }); await deri(() => String(f.mban()) === '15,16');
  await f.kthe({ t: 'faqja', drejt: 'mbrapa' }); await prit(60);
  expect(f.mban()).toEqual([14, 15]);
});
test('jumps faster than the pages are drawn leave nothing behind', async () => {
  const f = await skanim(true); await deri(() => String(f.mban()) === '3,4');
  for (const faqja of [18, 5, 11, 2, 15]) f.w.__nga({ t: 'shko', si: 'shko', faqja });
  await deri(() => f.te().at(-1).faqja === 15); await deri(() => String(f.mban()) === '15,16');
});
test('without "Prit anët" one page is kept', async () => {
  const f = await skanim(false);
  await f.kthe({ t: 'faqja', drejt: 'para' }); await f.kthe({ t: 'faqja', drejt: 'para' });
  expect(f.mban()).toEqual([5]);
});
test('the next page is measured after this one is on the screen, not before the browser has painted it', async () => {
  const f = await skanim(true); await deri(() => f.vizatuar.includes('4 matje'));
  await f.kthe({ t: 'faqja', drejt: 'para' }); await f.kthe({ t: 'faqja', drejt: 'para' }); // 5, whose next one was not measured yet
  expect(f.te().at(-1).faqja).toBe(5);
  expect(f.vizatuar).not.toContain('6 matje'); // the page is reported and nothing holds the browser
  await deri(() => f.vizatuar.includes('6 matje'));
});
