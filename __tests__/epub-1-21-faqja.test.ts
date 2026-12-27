// The EPUB half of the reader page (faqja.js) in 1.21.0, run in jsdom against a stand-in for epub.js: one mark per sentence, the percent of a book
// with a licence after it, jumps that find nothing, page numbers in a table of contents, a sentence that runs on, pictures at night, a locked book.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };
const lexo = (e: string) => readFileSync(join(__dirname, '..', `src/lexuesi/faqja/${e}.js`), 'utf8');
type Msg = { t: string; [k: string]: any };
const prit = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function deri(f: () => boolean, ms = 3000) { const fund = Date.now() + ms; while (!f() && Date.now() < fund) await prit(10); expect(f()).toBe(true); }

interface Pershtatje { trupi?: string; arkivi?: Record<string, any>; nga?: any; licenca?: number | null; pjeset?: number[] | null; metadata?: any; total?: number; jashteRadhes?: number[] }
/** A book of four chapters of ten pages. A place is 'epubcfi(<chapter>/<page>)'; the map of places holds one place per page. */
async function epub(o: Pershtatje = {}) {
  const w = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window;
  const mesazhet: Msg[] = [], te = (t: string) => mesazhet.filter((m) => m.t === t);
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  const ngjarjet: Record<string, ((...x: any[]) => void)[]> = {}, hooks: ((c: any) => void)[] = [], shfaqjet: string[] = [], temat: any[] = [];
  const vizatimet: string[] = []; // the marks drawn, as epub.js draws them: `remove` takes away one
  const lidhjet: ((h: string) => void)[] = [];
  const dok = new JSDOM(`<!DOCTYPE html><html><body>${o.trupi ?? '<p>Teksti</p>'}</body></html>`).window;
  let tani = { i: 0, f: 1 };
  const vend = () => ({ start: { cfi: `epubcfi(${tani.i}/${tani.f})`, index: tani.i, displayed: { page: tani.f, total: 10 } } });
  const korniza = { sectionIndex: 0, document: dok.document, window: { frameElement: { getBoundingClientRect: () => ({ left: 0, top: 0 }) }, getSelection: () => null, document: dok.document } as any, on: (_e: string, h: any) => lidhjet.push(h), addStylesheetCss: () => true, cfiFromRange: () => 'epubcfi(fjalia)' };
  const ngjarje = (e: string, ...x: any[]) => (ngjarjet[e] ?? []).forEach((h) => h(...x));
  const shko = (i: number, f: number) => { tani = { i, f }; korniza.sectionIndex = i; ngjarje('relocated', vend()); return Promise.resolve(); };
  const HREF = ['a.xhtml', 'b.xhtml', 'c.xhtml', 'd.xhtml'];
  const rend = {
    hooks: { content: { register: (h: any) => hooks.push(h) } }, themes: { register: (_: string, r: any) => temat.push(r), select() {}, fontSize() {} },
    annotations: { highlight: (cfi: string) => { vizatimet.push(cfi); }, remove: (cfi: string) => { const k = vizatimet.lastIndexOf(cfi); if (k >= 0) vizatimet.splice(k, 1); } },
    on: (e: string, h: any) => { (ngjarjet[e] ??= []).push(h); }, getContents: () => [korniza], currentLocation: vend, resize() {}, manager: { on() {} },
    display(ku?: string) {
      if (ku) shfaqjet.push(ku);
      const m = /^epubcfi\((\d+)\/(\d+)\)$/.exec(ku ?? 'epubcfi(0/1)');
      const i = m ? Number(m[1]) : HREF.indexOf(ku!.split('#')[0]);
      if (i < 0 || i > 3) return Promise.reject(new Error('No Section Found'));
      if (hooks.length && !shfaqur) { shfaqur = true; hooks.forEach((h) => h(korniza)); }
      return shko(i, m ? Number(m[2]) : 1);
    },
    next: () => (tani.f < 10 ? shko(tani.i, tani.f + 1) : shko(tani.i + 1, 1)), prev: () => shko(tani.i, tani.f - 1),
  };
  let shfaqur = false, hartaGati = () => undefined as void;
  const total = o.total ?? 40;
  const nr = (cfi: string) => { const m = /(\d+)\/(\d+)/.exec(cfi); return m ? Number(m[1]) * 10 + Number(m[2]) - 1 : 0; };
  let harta = false;
  const locations: any = {
    total, pause: 100, length: () => (harta ? total : 0), generate: () => new Promise<void>((r) => { hartaGati = () => { harta = true; r(); }; }),
    percentageFromCfi: (cfi: string) => (cfi.includes('!/4/2/1:0') ? nr(cfi.replace('!/4/2/1:0', '')) : nr(cfi)) / total,
    cfiFromLocation: (n: number) => `epubcfi(${Math.floor(n / 10)}/${(n % 10) + 1})`, cfiFromPercentage: (p: number) => locations.cfiFromLocation(Math.min(39, Math.ceil(total * p))),
  };
  const items = HREF.map((href, index) => ({ index, href, url: '/O/' + href, cfiBase: `${index}/1`, linear: !o.jashteRadhes?.includes(index) }));
  const metadata = o.metadata ?? {};
  w.ePub = Object.assign(() => ({
    ready: Promise.resolve(), loaded: { metadata: Promise.resolve(metadata) }, on() {}, destroy() {}, renderTo: () => rend, navigation: { toc: [] }, packaging: { metadata }, path: { relative: (h: string) => h }, locations,
    spine: { length: 4, spineItems: items, hooks: { content: { register() {} }, serialize: { register() {} } }, get: (x: number | string) => (typeof x === 'number' ? items[x] : items.find((a) => a.href === x)) ?? null },
  }), { CFI: class { s: string; constructor(s = '') { this.s = s; } compare(a: string, b: string) { return nr(a) - nr(b); } collapse() {} toString() { return this.s; } } });
  if ('licenca' in o || 'pjeset' in o || o.arkivi) w.ngjArkivi = { ruajKapitujt() {}, hartaMeVete() {}, iKycur: () => Promise.resolve(false), licenca: () => Promise.resolve(o.licenca ?? null), pjeset: () => o.pjeset ?? null, ...o.arkivi };
  w.eval(lexo('fjalia')); w.eval(lexo('faqja'));
  const nga = (m: any) => w.__nga(m);
  nga({ t: 'pjese', i: 0, d: 'UEs=' }); nga({ t: 'hap', lloji: 'epub', nga: o.nga });
  await deri(() => te('gati').length + te('gabim').length > 0); await prit(20);
  return {
    w, mesazhet, te, nga, shfaqjet, vizatimet, temat, korniza, dok, locations, metadata, ngjarje, levizjet: () => te('pozicioni').filter((m) => !m.fillestar), perqind: () => te('pozicioni').at(-1)!.perqind,
    harta: async () => { hartaGati(); await prit(10); }, kthe: async (n = 1) => { for (let i = 0; i < n; i++) { nga({ t: 'faqja', drejt: 'para' }); await prit(10); } },
    prek: (id: string, href: string) => { dok.document.getElementById(id).dispatchEvent(new dok.MouseEvent('click', { bubbles: true })); lidhjet.forEach((h) => h(href)); },
  };
}

describe('nënvizimet', () => {
  test('a sentence kept in two places has one mark, in the colour of the first; it goes when its idea goes, and never darkens', async () => {
    const f = await epub(), ide = (cfi: string, ngjyra: string) => ({ id: ngjyra, cfi, ngjyra }), sa: string[][] = [];
    for (const lista of [[ide('A', '#1'), ide('A', '#2')], [ide('A', '#2')], [ide('A', '#1'), ide('A', '#2'), ide('B', '#3')], [ide('A', '#1'), ide('A', '#2'), ide('B', '#3')], []]) { f.nga({ t: 'shenjat', lista }); sa.push([...f.vizatimet]); }
    expect(sa).toEqual([['A'], ['A'], ['A', 'B'], ['A', 'B'], []]);
  });
});

describe('përqindja', () => {
  test('with a licence after it, the book ends on its own last page: 100% there and over the licence, the text shares the rest', async () => {
    const f = await epub({ licenca: 2 });
    await f.harta();
    f.nga({ t: 'shko', si: 'shko', cfi: 'epubcfi(1/1)' }); await prit(20);
    expect(f.perqind()).toBeCloseTo(0.5); // 10 of 20 pages, not of 40
    f.nga({ t: 'shko', si: 'shko', cfi: 'epubcfi(1/9)' }); await prit(20);
    expect(f.perqind()).toBeCloseTo(0.9);
    await f.kthe(); expect(f.perqind()).toBe(1); // the last page of the text
    await f.kthe(); expect(f.perqind()).toBe(1); // the licence can still be read
  });
  test('a jump by percent counts in the same way: half is half of the text, and all of it is its last page, not the licence', async () => {
    const f = await epub({ licenca: 2 });
    await f.harta();
    for (const p of [0.5, 0.99, 1]) { f.nga({ t: 'shko', si: 'shko', perqind: p }); await prit(20); }
    expect(f.shfaqjet).toEqual(['epubcfi(1/1)', 'epubcfi(1/10)', 'epubcfi(1/10)']);
  });
  test('100% stands on the last page only: a page before it that begins in the last block of the map says 99%, with a licence after the text or without', async () => {
    for (const [licenca, i] of [[2, 1], [null, 3]] as const) {
      const f = await epub({ licenca });
      f.locations.percentageFromCfi = (cfi: string) => (cfi.includes('!/4/2/1:0') ? 0.5 : licenca ? 0.5 : 1); // every page is in the last block
      await f.harta();
      const lexo = async (faqja: number) => { f.nga({ t: 'shko', si: 'shko', cfi: `epubcfi(${i}/${faqja})` }); await prit(20); return f.perqind(); };
      expect(await lexo(8)).toBe(0.999); expect(await lexo(9)).toBe(0.999);
      expect(await lexo(10)).toBe(1);
    }
  });
  test('the last page is the last one that the pages come to: a list of notes outside the reading order does not count', async () => {
    const f = await epub({ jashteRadhes: [3] });
    await f.harta();
    f.nga({ t: 'shko', si: 'shko', cfi: 'epubcfi(2/10)' }); await prit(20); expect(f.perqind()).toBe(1);
    f.nga({ t: 'shko', si: 'shiko', cfi: 'epubcfi(3/10)' }); await prit(20); expect(f.perqind()).toBeLessThan(1);
  });
  test('all of the text is its last letter, where the map knows it', async () => {
    for (const licenca of [2, null]) {
      const f = await epub({ licenca }); f.locations.ngjFundet = { 1: 'epubcfi(1/10)', 3: 'epubcfi(3/10)' };
      await f.harta(); f.nga({ t: 'shko', si: 'shko', perqind: 1 }); await prit(20);
      expect(f.shfaqjet).toEqual([licenca ? 'epubcfi(1/10)' : 'epubcfi(3/10)']); expect(f.perqind()).toBe(1);
    }
  });
  test('a book without a licence is counted over all of it', async () => {
    const f = await epub({ licenca: null });
    await f.harta();
    f.nga({ t: 'shko', si: 'shko', perqind: 0.5 }); await prit(20);
    expect(f.shfaqjet).toEqual(['epubcfi(2/1)']); expect(f.perqind()).toBeCloseTo(0.5);
    f.nga({ t: 'shko', si: 'shko', cfi: 'epubcfi(3/10)' }); await prit(20);
    expect(f.perqind()).toBe(1); // its last page
  });
  test('until the map is ready the chapters weigh what they are long: no 25% after a short cover', async () => {
    const f = await epub({ pjeset: [0, 0.01, 0.41, 0.91, 1] });
    await f.kthe(10); // to the first page of the second chapter
    expect(f.perqind()).toBeCloseTo(0.01);
    await f.kthe(5); expect(f.perqind()).toBeCloseTo(0.01 + 0.5 * 0.4);
    f.nga({ t: 'shko', si: 'shko', perqind: 0.5 }); await prit(20);
    f.nga({ t: 'shko', si: 'shko', perqind: 1 }); await prit(20);
    expect(f.shfaqjet).toEqual(['c.xhtml', 'd.xhtml']);
  });
  test('and all of it is the last chapter of the text, not the licence', async () => {
    const f = await epub({ licenca: 3, pjeset: [0, 0.01, 0.41, 1, 1] });
    f.nga({ t: 'shko', si: 'shko', perqind: 1 }); await prit(20);
    expect(f.shfaqjet).toEqual(['c.xhtml']);
  });
  test('the map does not rest 100 ms after every file', async () => { expect((await epub()).locations.pause).toBe(5); });
});

describe('kërcimet', () => {
  test('a place that is not in this file: the reader is told, the page stays, and nothing is said to be a landing', async () => {
    const f = await epub();
    f.nga({ t: 'shko', si: 'shiko', cfi: 'epubcfi(9/1)' }); await deri(() => f.te('pa_vend').length === 1);
    await prit(30); expect(f.levizjet()).toEqual([]);
    await f.kthe(); // and reading goes on
    expect(f.levizjet().map((m) => [m.cfi, m.kercim])).toEqual([['epubcfi(0/2)', undefined]]);
  });
  test('a book opened at such a place begins at its start, and says why', async () => {
    const f = await epub({ nga: { cfi: 'epubcfi(9/1)', perqind: 0.4 } });
    expect(f.mesazhet.map((m) => m.t).filter((t) => t !== 'ecuria' && t !== 'shenim')).toEqual(['faqja_gati', 'gati', 'pa_vend', 'pozicioni']);
    expect((await epub()).te('pa_vend')).toEqual([]);
  });
  test('a page number in a table of contents chooses a chapter; a number in the text or in brackets is still a note', async () => {
    const f = await epub({ trupi: '<table><tr><td><a id="t" href="b.xhtml">204</a></td><td><a id="s" href="d.xhtml">[2]</a></td><td><a id="u" href="d.xhtml"><sup>3</sup></a></td></tr></table><p>Fjalë<a id="n" href="d.xhtml">12</a></p>' });
    for (const id of ['t', 's', 'u', 'n']) { f.prek(id, id === 't' ? 'b.xhtml' : 'd.xhtml'); await prit(20); }
    expect(f.levizjet().filter((m) => m.kercim).map((m) => m.kercim)).toEqual(['shko', 'shiko', 'shiko', 'shiko']);
  });
  test('a link to a note of the same chapter finds it on the web too, where epub.js loses the name of the chapter', async () => {
    const f = await epub({ trupi: '<p><a id="l" href="#sh%C3%ABnimi">shënimi</a></p>' });
    f.prek('l', '/null/OEBPS/#sh%C3%ABnimi'); await prit(20);
    expect(f.shfaqjet).toEqual(['a.xhtml#shënimi']); expect(f.te('pa_vend')).toEqual([]);
  });
});

describe('fjalia që vazhdon te faqja tjetër', () => {
  test.each([[[[10, 300]], undefined], [[[10, 300], [1034, 200]], 'pas'], [[[-1000, 200], [10, 300]], 'para'], [[[-1000, 200], [10, 300], [1034, 200]], 'dyja']])('%j: %s', async (kutite, pritet) => {
    const f = await epub({ trupi: '<p>Nata ra mbi lumë. Dita erdhi vonë dhe askush nuk foli. Pastaj ikën.</p>' });
    const d = f.dok.document, nyja = d.querySelector('p').firstChild, r = d.createRange(), i = nyja.data.indexOf('erdhi');
    r.setStart(nyja, i); r.setEnd(nyja, i + 5);
    f.dok.Range.prototype.getClientRects = () => kutite.map(([left, width]) => ({ left, width })); // the window is 1024 wide
    let zgjedhur = r; const sel = { rangeCount: 1, getRangeAt: () => zgjedhur, toString: () => zgjedhur.toString(), removeAllRanges() {}, addRange: (x: any) => { zgjedhur = x; } };
    f.korniza.window.getSelection = () => sel;
    f.ngjarje('selected', 'epubcfi(fjala)', f.korniza);
    f.nga({ t: 'gjithFjalia' });
    expect(f.te('zgjedhja').at(-1)).toMatchObject({ teksti: 'Dita erdhi vonë dhe askush nuk foli.' });
    expect(f.te('zgjedhja').at(-1)!.vazhdon).toBe(pritet);
  });
});

test('at night drawings stand on a light ground, photographs do not; what an svg draws in the colour of the text is dark there; by day nothing changes', async () => {
  const f = await epub(), pamja = (tema: string) => { f.nga({ t: 'pamja', tema, ngjyrat: { fonu: '#10152b', teksti: '#e8ecff' }, shkronjat: 100, zmadhimi: 1 }); return Object.entries<any>(f.temat.at(-1)).filter(([k]) => /img|svg/.test(k)); };
  expect(pamja('erret')).toEqual([
    ['img:not([data-ngj-foto])', { background: 'linear-gradient(#e8ecff,#e8ecff) center/var(--ngj-foto,100% 100%) no-repeat content-box' }],
    ['svg:not([data-ngj-foto])', { background: '#e8ecff', color: '#10152b !important' }],
    ['svg:not([data-ngj-foto]) *', { color: 'inherit !important' }], // a link or a <div> in the drawing, which have a colour of their own by our rules
  ]);
  expect(pamja('krem')).toEqual([]); expect(pamja('sepia')).toEqual([]);
});

test('the pictures are measured for that ground when night comes and at every new size, and only at night', async () => {
  const f = await epub(), sa: string[] = [], pamja = (tema: string, shkronjat = 100) => f.nga({ t: 'pamja', tema, ngjyrat: { fonu: '#10152b', teksti: '#e8ecff' }, shkronjat, zmadhimi: 1 });
  f.w.ngjStilet = { ngushtoTabelat: () => false, matFotot: (d: any) => sa.push(d === f.dok.document ? 'po' : 'jo') };
  pamja('krem'); pamja('krem', 120); expect(sa).toEqual([]);
  pamja('erret', 120); expect(sa).toEqual(['po']); pamja('erret', 140); expect(sa).toEqual(['po', 'po']);
});

test('a book locked by its seller does not open, and says so with a word of its own', async () => {
  const f = await epub({ arkivi: { iKycur: () => Promise.resolve(true) } });
  expect(f.te('gati')).toEqual([]); expect(f.te('gabim').map((m) => m.mesazhi)).toEqual(['EPUB i kyçur nga shitësi']);
});

test('a Japanese book bound from the right is laid out left to right; an Arabic one, or one that does not say its language, stays', async () => {
  const drejtimi = async (language?: string) => (await epub({ metadata: { direction: 'rtl', language } })).metadata.direction;
  expect(await Promise.all(['ja', 'ja-JP', 'zh-TW', 'ar', 'he', undefined].map(drejtimi))).toEqual(['ltr', 'ltr', 'ltr', 'rtl', 'rtl', 'rtl']);
});
