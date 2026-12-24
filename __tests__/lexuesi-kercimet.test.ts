// The reader page (faqja.js) run for real in jsdom: jumps say that they are jumps, the list of chapters, and a finger on the page (rules 117, 120).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsoMesazhin } from '../src/lexuesi/logjika';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };
const burimi = readFileSync(join(__dirname, '..', 'src/lexuesi/faqja/faqja.js'), 'utf8');
type Msg = { t: string; [k: string]: any };
const prit = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function deri(f: () => boolean, ms = 3000) { const fund = Date.now() + ms; while (!f() && Date.now() < fund) await prit(10); expect(f()).toBe(true); }

function faqja() {
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' });
  const w = dom.window;
  const mesazhet: Msg[] = [];
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.HTMLCanvasElement.prototype.getContext = () => ({});
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  const te = (t: string) => mesazhet.filter((m) => m.t === t);
  const hap = async (lloji: 'pdf' | 'epub') => { w.eval(burimi); w.__nga({ t: 'pjese', i: 0, d: 'UEs=' }); w.__nga({ t: 'hap', lloji }); await deri(() => te('pozicioni').length > 0); };
  return { w, mesazhet, te, hap, levizjet: () => te('pozicioni').filter((m) => !m.fillestar) };
}

// ---- EPUB: a stand-in for epub.js with three files, a contents file in another folder, and one frame per file
const SKEDARET = ['Text/k1.xhtml', 'Text/k 2.xhtml', 'Text/shenime.xhtml'];
const FAQET = [
  '<p>Teksti<a id="r1" epub:type="noteref" href="shenime.xhtml#n1">fjala</a> <sup><a id="r2" href="shenime.xhtml#n2">a</a></sup> <a id="r3" href="shenime.xhtml#n3">[3]</a> <a id="r4" href="k%202.xhtml">te kapitulli tjetër</a></p>',
  '<p>Kapitulli i dytë</p><h2 id="mesi">Mesi</h2><h2 id="këtu">Këtu</h2>',
  '<p id="n1">1. Shënim <a id="k1" href="k1.xhtml#r1">↩</a></p>',
];
async function epub(toc: any[] = []) {
  const f = faqja();
  const ngjarjet: Record<string, ((x: any) => void)[]> = {}, hooks: ((c: any) => void)[] = [];
  let tani = { sek: 0, cfi: 'c0-0' };
  const ngjarje = (e: string, x: unknown) => (ngjarjet[e] ?? []).forEach((h) => h(x));
  const vend = () => (shpejtesia.bosh ? {} : { start: { cfi: tani.cfi, index: tani.sek, displayed: { page: 1, total: 4 } } });
  const kornizat = SKEDARET.map((_, i) => {
    const w = new JSDOM(`<!DOCTYPE html><html xmlns:epub="x"><body>${FAQET[i]}</body></html>`).window;
    const lidhjet: ((h: string) => void)[] = [];
    return { sectionIndex: i, document: w.document, window: { frameElement: { getBoundingClientRect: () => ({ left: 0, top: 0 }) }, getSelection: () => null }, on: (_e: string, h: (x: string) => void) => lidhjet.push(h), addStylesheetCss: () => true, lidhjet };
  });
  let gjalle: any = null;
  const shfaqjet: string[] = [], permasat: (string | undefined)[] = [];
  let hartaGati = () => undefined as void;
  const shpejtesia = { ms: 0, bosh: false }; // how long a chapter takes to be laid out; `bosh`: after the next one there is no page
  const nr = (href: string) => SKEDARET.findIndex((x) => x === href || encodeURI(x) === href); // epub.js knows a file by both spellings
  const rend = {
    hooks: { content: { register: (h: any) => hooks.push(h) } }, themes: { register() {}, select() {}, fontSize() {} },
    on: (e: string, h: any) => { (ngjarjet[e] ??= []).push(h); },
    display(ku?: string) {
      if (ku) shfaqjet.push(ku);
      if (shfaqjet.length > 1) shpejtesia.bosh = false;
      const i = !ku ? 0 : ku.startsWith('c') ? Number(ku[1]) : nr(ku.split('#')[0]);
      if (i < 0) return Promise.reject(new Error('No Section Found'));
      if (gjalle !== kornizat[i]) { gjalle = kornizat[i]; hooks.forEach((h) => h(gjalle)); }
      tani = { sek: i, cfi: ku?.startsWith('c') ? ku : `c${i}-${ku?.split('#')[1] ?? '0'}` };
      if (shpejtesia.ms) return prit(shpejtesia.ms).then(() => ngjarje('relocated', vend()));
      ngjarje('relocated', vend()); return Promise.resolve();
    },
    next() { tani = { ...tani, cfi: tani.cfi + '+' }; ngjarje('relocated', vend()); return Promise.resolve(); },
    prev() { return Promise.resolve(); }, currentLocation: vend, getContents: () => (gjalle ? [gjalle] : []),
    /** A new height lays the text out again: epub.js names the page that now shows the place, which begins a little before it. */
    resize(_w: string, _h: string, ku?: string) { permasat.push(ku); tani = { ...tani, cfi: (ku ?? tani.cfi) + '~' }; ngjarje('relocated', vend()); }, manager: { on() {} },
  };
  const artikujt = SKEDARET.map((h, i) => ({ index: i, href: encodeURI(h) }));
  f.w.ePub = Object.assign(() => ({
    ready: Promise.resolve(), on() {}, destroy() {}, renderTo: () => rend, navigation: { toc }, packaging: { navPath: 'nav/toc.xhtml' },
    path: { relative: (h: string) => h }, locations: { generate: () => new Promise<void>((r) => { hartaGati = r; }), length: () => 0 },
    spine: { length: 3, spineItems: artikujt, hooks: { content: { register() {} } }, get: (x: number | string) => (typeof x === 'number' ? artikujt[x] : artikujt.find((a) => a.href === x || decodeURI(a.href) === x)) ?? null },
  }), { CFI: class { compare(a: string, b: string) { return a === b ? 0 : a > b ? 1 : -1; } } });
  await f.hap('epub');
  /** A finger on a link: the browser's click first, then epub.js names the address and shows it by itself. */
  const prek = (id: string, href: string) => {
    gjalle.document.getElementById(id).dispatchEvent(new gjalle.document.defaultView.MouseEvent('click', { bubbles: true }));
    gjalle.lidhjet.forEach((h: any) => h(href));
  };
  return { ...f, prek, shfaqjet, permasat, kornizat, shpejtesia, harta: async () => { hartaGati(); await prit(0); }, kthe: () => { f.w.__nga({ t: 'faqja', drejt: 'para' }); } };
}

describe('lidhjet brenda librit (EPUB)', () => {
  test.each([['r1', 'said by the book'], ['r2', 'above the line'], ['r3', 'only a number']])('a note mark (%s, %s) is a look', async (id) => {
    const f = await epub();
    f.prek(id, 'Text/shenime.xhtml#n1');
    await deri(() => f.levizjet().length > 0); await prit(60);
    expect(f.levizjet().map((m) => [m.cfi, m.kercim])).toEqual([['c2-n1', 'shiko']]);
  });
  test('the arrow back from the note is a look too; a link with words is a move; a page turn after it is no jump', async () => {
    const f = await epub();
    f.prek('r1', 'Text/shenime.xhtml#n1'); await deri(() => f.levizjet().length === 1);
    f.prek('k1', 'Text/k1.xhtml#r1'); await deri(() => f.levizjet().length === 2);
    f.prek('r4', 'Text/k 2.xhtml'); await deri(() => f.levizjet().length === 3); // written another way than the package file: found all the same
    f.kthe(); await deri(() => f.levizjet().length === 4);
    expect(f.levizjet().map((m) => [m.cfi, m.kercim])).toEqual([['c2-n1', 'shiko'], ['c0-r1', 'shiko'], ['c1-0', 'shko'], ['c1-0+', undefined]]);
  });
});

describe('vendi në faqe (EPUB)', () => {
  test('the place is the first letter on this page, not the blank or the lines of the page before', async () => {
    const f = await epub();
    // the text of the page: three lines of ten letters stand on the page before, then a blank, then the first word of this page
    const k = f.kornizat[1] as any, teksti = k.document.createTextNode('0123456789'.repeat(3) + ' Dita nis këtu.');
    k.range = () => ({ startContainer: teksti, startOffset: 0 });
    k.document.createRange = () => ({ o: 0, setStart(_n: any, o: number) { this.o = o; }, setEnd() {}, collapse() {}, getBoundingClientRect() { return { right: this.o < 30 ? -5 : 40 }; } });
    k.cfiFromRange = (r: any) => `c1-shkronja${r.o}`;
    f.prek('r4', 'Text/k 2.xhtml'); await deri(() => f.levizjet().length > 0);
    expect(f.levizjet()[0].cfi).toBe('c1-shkronja31');
  });
  test('another height of the reading area is no page turn: the same place is shown and said again', async () => {
    const f = await epub();
    f.kthe(); await deri(() => f.levizjet().length > 0); await prit(60);
    const vendi = f.levizjet().at(-1)!.cfi, sa = f.mesazhet.length;
    f.w.dispatchEvent(new f.w.Event('resize')); f.w.dispatchEvent(new f.w.Event('resize'));
    expect(f.permasat).toEqual([vendi, vendi]);
    await prit(60);
    expect(f.shfaqjet.at(-1)).toBe(vendi); // shown again by the page itself, so that it can be held while the font arrives in the new frame
    expect(new Set(f.mesazhet.slice(sa).map((m) => m.cfi))).toEqual(new Set([vendi]));
    f.kthe(); await deri(() => f.levizjet().at(-1)!.cfi !== vendi);
  });
  test('the keyboard that closes, or the map of places that is ready, while a jump is on its way: one landing, said as a jump', async () => {
    const f = await epub([{ label: 'Dy', href: '../Text/k%202.xhtml' }]);
    f.w.__nga({ t: 'permbajtja' }); await deri(() => f.te('permbajtja').length > 0);
    f.shpejtesia.ms = 80;
    f.w.__nga({ t: 'shko', si: 'shko', kapitulli: 0 }); await deri(() => f.shfaqjet.length > 0);
    f.w.dispatchEvent(new f.w.Event('resize')); await f.harta();
    expect(f.levizjet()).toEqual([]);
    await deri(() => f.levizjet().length > 0); await prit(60);
    expect(f.permasat).toEqual(['Text/k%202.xhtml']);
    expect(f.levizjet().map((m) => m.kercim)).toEqual(['shko']);
  });
  test('a new height that takes the page away in the middle of a jump: the landing still has a place', async () => {
    const f = await epub();
    f.shpejtesia.bosh = true;
    f.prek('r4', 'Text/k 2.xhtml'); await deri(() => f.levizjet().length > 0);
    expect(f.levizjet().map((m) => [m.cfi, m.kercim])).toEqual([['c1-0', 'shko']]);
  });
  test('a mark in the text written in the address with its own code (%C3%AB for ë) is looked for as the book writes it', async () => {
    const f = await epub([{ label: 'Këtu', href: '../Text/k%202.xhtml#k%C3%ABtu' }]);
    f.prek('r4', 'Text/k 2.xhtml#k%C3%ABtu'); await deri(() => f.levizjet().length > 0);
    f.w.__nga({ t: 'permbajtja' }); await deri(() => f.te('permbajtja').length > 0);
    f.w.__nga({ t: 'shko', si: 'shko', kapitulli: 0 }); await deri(() => f.levizjet().length > 1);
    expect(f.shfaqjet.filter((x) => x.includes('#')).every((x) => x.endsWith('#këtu'))).toBe(true);
    expect(f.shfaqjet.some((x) => x.endsWith('#këtu'))).toBe(true);
  });
});

describe('përmbajtja e librit (EPUB)', () => {
  const TOC = [{ label: ' Një\n ', href: '../Text/k1.xhtml', subitems: [] }, { label: 'Pjesa', href: 'mungon.xhtml', subitems: [{ label: 'Dy', href: '../Text/k%202.xhtml', subitems: [{ label: 'Mesi', href: '../Text/k%202.xhtml#mesi' }] }] }];
  test('chapters addressed from the contents file; a heading that leads nowhere is left out, not its chapters', async () => {
    const f = await epub(TOC);
    f.w.__nga({ t: 'permbajtja' });
    await deri(() => f.te('permbajtja').length > 0);
    expect(f.te('permbajtja')[0]).toEqual({ t: 'permbajtja', lista: [{ t: 'Një', n: 0, f: null }, { t: 'Dy', n: 0, f: null }, { t: 'Mesi', n: 1, f: null }], tani: 0 });
    f.w.__nga({ t: 'shko', si: 'shko', kapitulli: 2 });
    await deri(() => f.levizjet().length > 0);
    expect(f.shfaqjet[0]).toBe('Text/k%202.xhtml#mesi');
    expect(f.levizjet()[0]).toMatchObject({ kercim: 'shko', cfi: 'c1-mesi' });
    f.w.__nga({ t: 'permbajtja' });
    await deri(() => f.te('permbajtja').length > 1);
    expect(f.te('permbajtja')[1].tani).toBe(2);
  });
  test('no list in the book: an empty answer, never silence; a number that is not in the list moves nothing', async () => {
    const f = await epub([]);
    f.w.__nga({ t: 'permbajtja' }); await deri(() => f.te('permbajtja').length > 0);
    expect(f.te('permbajtja')[0]).toEqual({ t: 'permbajtja', lista: [], tani: -1 });
    f.w.__nga({ t: 'shko', si: 'shko', kapitulli: 5 }); await prit(60);
    expect(f.levizjet()).toEqual([]);
  });
  test('a percent before the map of places is ready: the chapter that stands there', async () => {
    const f = await epub();
    f.w.__nga({ t: 'shko', si: 'shko', perqind: 0.5 }); await deri(() => f.levizjet().length > 0);
    expect(f.levizjet()[0]).toMatchObject({ kercim: 'shko', cfi: 'c1-0' });
  });
});

// ---- PDF
async function pdf(skica: any[] | null = null) {
  const f = faqja();
  const faqe = { getViewport: ({ scale }: { scale: number }) => ({ width: 400 * scale, height: 300 * scale, scale, rawDims: { pageWidth: 300, pageHeight: 400 }, userUnit: 1 }), render: () => ({ promise: Promise.resolve() }), streamTextContent: () => null, cleanup() {} };
  f.w.pdfjsLib = {
    getDocument: () => ({ promise: Promise.resolve({ numPages: 9, getPage: () => Promise.resolve(faqe), getOutline: () => Promise.resolve(skica), getDestination: (e: string) => Promise.resolve(e === 'dy' ? [{ num: 5 }] : null), getPageIndex: (r: any) => (r.num < 20 ? Promise.resolve(r.num - 1) : Promise.reject(new Error('x'))) }) }),
    TextLayer: class { render() { return Promise.resolve(); } },
  };
  await f.hap('pdf');
  return f;
}

describe('PDF', () => {
  test('the text layer is measured by the page\'s own scale and lies as the page was written: the word under the finger is the word taken', async () => {
    const f = await pdf();
    const kuti = f.w.document.querySelector('.kuti'), shtresa = f.w.document.querySelector('.textLayer');
    const shkalla = Number(kuti.style.getPropertyValue('--total-scale-factor'));
    expect(shkalla).toBeGreaterThan(0);
    expect(parseFloat(shtresa.style.width)).toBeCloseTo(300 * shkalla, 3); // a turned page (400 x 300 on the screen): the layer keeps 300 x 400
    expect(parseFloat(shtresa.style.height)).toBeCloseTo(400 * shkalla, 3);
  });
  test('the style rules of pdf.js for the layer are there, in the source and in the built page', () => {
    for (const s of ['src/lexuesi/faqja/faqja.css', 'assets/lexuesi/lexuesi.html']) {
      const css = readFileSync(join(__dirname, '..', s), 'utf8');
      for (const r of ['--font-height', '--scale-x', '--rotate', '--total-scale-factor', 'data-main-rotation', '.markedContent']) expect([s, r, css.includes(r)]).toEqual([s, r, true]);
    }
  });
  test('the built page carries the page of the source (npm run ndert-lexuesin)', () => {
    const html = readFileSync(join(__dirname, '..', 'assets/lexuesi/lexuesi.html'), 'utf8');
    expect(html.includes(burimi.trim())).toBe(true);
  });
  test('the outline: names, levels and pages; a line that leads nowhere is left out; the chapter on the screen', async () => {
    const f = await pdf([{ title: 'Një', dest: [{ num: 1 }], items: [{ title: 'Brenda', dest: [2], items: [] }] }, { title: 'Dy', dest: 'dy', items: [] }, { title: 'Askund', dest: null, items: [] }, { title: 'I prishur', dest: [{ num: 77 }], items: [] }]);
    f.w.__nga({ t: 'shko', si: 'shiko', faqja: 6 }); await deri(() => f.levizjet().length > 0);
    expect(f.levizjet()[0]).toMatchObject({ faqja: 6, kercim: 'shiko' });
    f.w.__nga({ t: 'permbajtja' }); await deri(() => f.te('permbajtja').length > 0);
    expect(f.te('permbajtja')[0]).toEqual({ t: 'permbajtja', lista: [{ t: 'Një', n: 0, f: 1 }, { t: 'Brenda', n: 1, f: 3 }, { t: 'Dy', n: 0, f: 5 }], tani: 2 });
    f.w.__nga({ t: 'shko', si: 'shko', kapitulli: 1 }); await deri(() => f.levizjet().length > 1);
    expect(f.levizjet()[1]).toMatchObject({ faqja: 3, kercim: 'shko' });
    f.w.__nga({ t: 'faqja', drejt: 'para' }); await deri(() => f.levizjet().length > 2);
    expect(f.levizjet()[2]).not.toHaveProperty('kercim');
    expect(f.levizjet().every((m) => parsoMesazhin(JSON.stringify(m)) !== null)).toBe(true);
  });
  test('a finger on the page is a sign of the reader, at most every ten seconds', async () => {
    const f = await pdf();
    const prek = () => f.w.document.body.dispatchEvent(new f.w.MouseEvent('pointerdown', { bubbles: true }));
    prek(); prek(); prek();
    expect(f.te('prekje')).toHaveLength(1);
    const tani = f.w.Date.now(); f.w.Date.now = () => tani + 10_000;
    prek();
    expect(f.te('prekje')).toHaveLength(2);
  });
});
