// The reader page (faqja.js) run for real in jsdom against a stand-in for epub.js whose book frame gets Literata late:
// when the font arrives the text reflows and the page on screen drifts (as headless Chrome showed: 14 pages in a long chapter).
// The page must show the saved place again before 'gati', and nothing but a page turn or a jump may be reported as a move.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } }; // eslint-disable-line @typescript-eslint/no-explicit-any

const burimi = readFileSync(join(__dirname, '..', 'src/lexuesi/faqja/faqja.js'), 'utf8');
type Msg = { t: string; cfi?: string | null; fillestar?: boolean; [k: string]: unknown };
const prit = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function ngrite(fontiVonohet: boolean) {
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' });
  const w = dom.window;
  const mesazhet: Msg[] = [];
  const shfaqjet: (string | undefined)[] = [];
  const ngjarjet: Record<string, ((x: unknown) => void)[]> = {};
  const hooks: ((c: unknown) => void)[] = [];
  let tani = 'fillimi';
  let rrjedhjet = 0;
  const radha: string[] = [];
  let hartaGati: () => void = () => undefined;
  // one book frame per section; its fonts start loading when the frame is laid out and finish 40 ms later
  const kornizat = new Map<string, any>(); // eslint-disable-line @typescript-eslint/no-explicit-any
  let korniza: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  // a page with only a picture has the place of the next text: '#n' names the page, and is not part of the place
  const vend = (cfi: string) => ({ start: { cfi: cfi.split('#')[0], index: cfi.startsWith('K1') ? 0 : 1, displayed: { page: Number(cfi.split('#')[1] ?? 1), total: 20 } } });
  const ngjarje = (e: string, x: unknown) => (ngjarjet[e] ?? []).forEach((f) => f(x));
  function kornizaE(seksioni: string) {
    if (kornizat.has(seksioni)) return kornizat.get(seksioni);
    const doc = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>').window.document;
    let statusi = fontiVonohet ? 'loading' : 'loaded';
    let mbaro: () => void = () => undefined;
    const ngarkuar = new Promise<void>((r) => { mbaro = r; });
    if (fontiVonohet) setTimeout(() => { statusi = 'loaded'; rrjedhjet++; mbaro(); if (korniza === k) { tani = seksioni + '-zhvendosur'; ngjarje('relocated', vend(tani)); } }, 40);
    else mbaro();
    doc.fonts = { get status() { return statusi; }, check: () => statusi === 'loaded', load: () => ngarkuar.then(() => [{}]), get ready() { return ngarkuar; } };
    const k = {
      on: (e: string, f: (x: unknown) => void) => { (ngjarjet['faqe:' + e] ??= []).push(f); },
      document: doc, window: doc.defaultView,
      addStylesheetCss(css: string, key: string) {
        const id = 'epubjs-inserted-css-' + key;
        let el = doc.getElementById(id);
        if (!el) { el = doc.createElement('style'); el.id = id; doc.head.appendChild(el); }
        el.textContent = css; return true;
      },
    };
    kornizat.set(seksioni, k);
    return k;
  }
  const rend = {
    hooks: { content: { register: (f: (c: unknown) => void) => hooks.push(f) } },
    themes: { register() {}, select() {}, fontSize() {} },
    on: (e: string, f: (x: unknown) => void) => { (ngjarjet[e] ??= []).push(f); },
    display(cfi?: string) {
      shfaqjet.push(cfi);
      const sek = (cfi ?? 'K1').split('-')[0];
      const e = korniza;
      korniza = kornizaE(sek);
      if (korniza !== e) hooks.forEach((f) => f(korniza));
      tani = cfi ?? 'K1-0';
      ngjarje('relocated', vend(tani));
      return Promise.resolve();
    },
    next() { if (radha.length) tani = radha.shift()!; else tani = tani + '+'; ngjarje('relocated', vend(tani)); return Promise.resolve(); },
    prev() { tani = tani + '-'; ngjarje('relocated', vend(tani)); return Promise.resolve(); },
    currentLocation: () => vend(tani),
    getContents: () => (korniza ? [korniza] : []),
    resize() {},
    manager: { on: (e: string, f: (x: unknown) => void) => { (ngjarjet['manager:' + e] ??= []).push(f); } },
  };
  const libri = { ready: Promise.resolve(), on() {}, destroy() {}, spine: { length: 2, hooks: { content: { register() {} } } }, locations: { generate: () => new Promise<void>((r) => { hartaGati = r; }), length: () => 0 }, renderTo: () => rend };
  w.ePub = Object.assign(() => libri, { CFI: class { compare(a: string, b: string) { return a === b ? 0 : a > b ? 1 : -1; } } });
  w.SHKRONJAT_CSS = "@font-face{font-family:'Literata'}";
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  w.eval(burimi);
  return {
    w, mesazhet, shfaqjet, kornizat, rrjedhjet: () => rrjedhjet,
    tani: () => tani, radha,
    /** The page that shows the place starts a little before it. */
    zhvendos: (cfi: string) => { tani = cfi; },
    /** A link in the text: epub.js shows its target by itself. */
    lidhje: (cfi: string) => { ngjarje('faqe:linkClicked', cfi); return rend.display(cfi); },
    /** The map of places, built in the background, is ready. */
    harta: () => { hartaGati(); return prit(0); },
    /** The book scrolled by someone else than the page (a screen reader that reads on). */
    rreshqit(cfi: string) { tani = cfi; ngjarje('manager:scrolled', {}); ngjarje('relocated', vend(tani)); },
    hap(cfi: string | null) {
      w.__nga({ t: 'pjese', i: 0, d: Buffer.from('libri').toString('base64') });
      w.__nga({ t: 'hap', lloji: 'epub', nga: cfi ? { cfi, perqind: 0.5 } : null });
    },
  };
}
const pozicionet = (m: Msg[]) => m.filter((x) => x.t === 'pozicioni');
const levizjet = (m: Msg[]) => pozicionet(m).filter((x) => !x.fillestar);

describe('vendi i leximit kur Literata arrin vonë (faza 9)', () => {
  test('the saved place is shown again after the font reflows it, and only then is the book ready', async () => {
    const f = ngrite(true);
    f.hap('K2-400');
    await prit(400);
    expect(f.rrjedhjet()).toBe(1);
    expect(f.shfaqjet).toEqual(['K2-400', 'K2-400']); // shown, then shown again once the font has loaded
    expect(f.tani()).toBe('K2-400');
    const iGatit = f.mesazhet.findIndex((m) => m.t === 'gati');
    expect(iGatit).toBeGreaterThan(-1);
    expect(pozicionet(f.mesazhet.slice(0, iGatit))).toEqual([]); // nothing before the book is ready
    expect(pozicionet(f.mesazhet).every((m) => m.cfi === 'K2-400')).toBe(true);
    expect(levizjet(f.mesazhet)).toEqual([]); // the opening place is never a move, so it never overwrites the saved place
  });

  test('a page turn is a move, and the font is added to a frame once', async () => {
    const f = ngrite(false);
    f.hap('K2-400');
    await prit(250);
    f.w.__nga({ t: 'faqja', drejt: 'para' });
    await prit(250);
    expect(levizjet(f.mesazhet).map((m) => m.cfi)).toEqual(['K2-400+']);
    const doc = f.kornizat.get('K2').document as Document;
    expect(doc.querySelectorAll('#epubjs-inserted-css-shkronjat-literata')).toHaveLength(1);
  });

  test('a screen reader that reads past the opening place is reading; going back to the start of the chapter is not', async () => {
    const f = ngrite(false);
    f.hap('K2-400');
    await prit(250);
    f.rreshqit('K2-100'); // it enters the chapter at its first line
    expect(levizjet(f.mesazhet)).toEqual([]);
    f.rreshqit('K2-500');
    f.rreshqit('K2-600');
    expect(levizjet(f.mesazhet).map((m) => m.cfi)).toEqual(['K2-500', 'K2-600']);
  });

  test('coming back into the text later does not pull the place back; past it again, or with a button, the place moves', async () => {
    const f = ngrite(false);
    f.hap('K2-400');
    await prit(250);
    f.rreshqit('K2-500');
    const para = f.mesazhet.length;
    f.rreshqit('K2-100'); // from "Aa" back into the text: the chapter's first line
    f.rreshqit('K2-200');
    expect(pozicionet(f.mesazhet.slice(para))).toEqual([]);
    await f.harta(); // the exact percent waits for a place that counts
    expect(f.mesazhet.slice(para).map((m) => m.t)).toEqual(['rrotulloi', 'rrotulloi']); // someone is there all the same
    f.rreshqit('K2-600');
    expect(levizjet(f.mesazhet).map((m) => m.cfi)).toEqual(['K2-500', 'K2-600']);
    f.rreshqit('K2-100');
    f.w.__nga({ t: 'faqja', drejt: 'para' });
    await prit(250);
    expect(levizjet(f.mesazhet).map((m) => m.cfi)[2]).toBe('K2-100+'); // turned by the reader's own hand: that is the place
  });

  test('a link inside the book moves the place, also after coming back into the text', async () => {
    const f = ngrite(false);
    f.hap('K2-400');
    await prit(250);
    f.rreshqit('K2-100');
    await f.lidhje('K1-50');
    await prit(250);
    f.rreshqit('K1-60');
    // a jump says once, where it lands, that it is one (rule 117)
    expect(levizjet(f.mesazhet).map((m) => [m.cfi, m.kercim])).toEqual([['K1-50', 'shko'], ['K1-60', undefined]]);
  });

  test('several steps of the letter size hold one place; after a page turn the new page is the place', async () => {
    const f = ngrite(false);
    const pamja = (k: number) => f.w.__nga({ t: 'pamja', tema: 'krem', shkronjat: k, zmadhimi: 100, ngjyrat: { fonu: '#fff', teksti: '#000' }, zgjedhja: '#ff0' });
    pamja(100);
    f.hap('K2-400');
    await prit(250);
    const para = f.shfaqjet.length;
    for (const k of [110, 120, 130]) { pamja(k); await prit(20); f.zhvendos('K2-39' + (k / 10 - 11)); }
    expect(f.shfaqjet.slice(para)).toEqual(['K2-400', 'K2-400', 'K2-400']);
    f.w.__nga({ t: 'faqja', drejt: 'para' });
    await prit(250);
    const pas = f.shfaqjet.length;
    pamja(140);
    await prit(20);
    expect(f.shfaqjet.slice(pas)).toEqual([f.tani()]);
    expect(f.tani()).toMatch(/\+$/);
  });

  test('the edge of the book is a page that did not change, not a place that repeats', async () => {
    const f = ngrite(false);
    f.hap('K2-400#3');
    await prit(250);
    f.radha.push('K2-400#4', 'K2-400#4'); // a page with only a picture, then the end
    f.w.__nga({ t: 'faqja', drejt: 'para' });
    await prit(250);
    expect(f.mesazhet.filter((m) => m.t === 'skaj')).toEqual([]);
    f.radha.push('K2-400#4');
    f.w.__nga({ t: 'faqja', drejt: 'para' });
    await prit(250);
    expect(f.mesazhet.filter((m) => m.t === 'skaj')).toEqual([{ t: 'skaj', drejt: 'para' }]);
  });

  test('a jump into a new chapter lands once, where the place settles after the font', async () => {
    const f = ngrite(true);
    f.hap(null);
    await prit(400);
    const para = f.mesazhet.length;
    f.w.__nga({ t: 'shko', cfi: 'K2-400' });
    await prit(400);
    const pas = pozicionet(f.mesazhet.slice(para));
    expect(f.tani()).toBe('K2-400');
    expect(pas.length).toBeGreaterThan(0);
    expect(pas.every((m) => m.cfi === 'K2-400' && !m.fillestar)).toBe(true); // the drifted place never reaches the app
  });

  test('a page turn during the wait wins over holding the place', async () => {
    const f = ngrite(true);
    f.hap(null);
    await prit(400);
    f.w.__nga({ t: 'shko', cfi: 'K2-400' });
    await prit(5);
    f.w.__nga({ t: 'faqja', drejt: 'para' });
    await prit(400);
    expect(f.tani()).not.toBe('K2-400');
  });
});
