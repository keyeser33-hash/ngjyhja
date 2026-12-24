// Concept 6 (20 Dec 2026): one tap on the colour of the place, in a pill next to the sentence.
// The pure parts (the box from the page, where the pill goes, the texts) and the reader page itself, run in jsdom.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  GABIM_ZHVENDOSJA, NJOFTIMI_LARTESIA_FILLESTARE, PILULA, etiketaEVendit, kutiaNga, parsoMesazhin, tekstiBojes, vendiIPilules,
} from '../src/lexuesi/logjika';
import { RREZE } from '../src/kontrata/tema';

describe('kutia e zgjedhjes nga faqja', () => {
  test('a box of four finite numbers is kept as it is', () => {
    expect(kutiaNga({ x: 12, y: 340.5, w: 180, h: 44 })).toEqual({ x: 12, y: 340.5, w: 180, h: 44 });
    expect(kutiaNga({ x: -380, y: 0, w: 0, h: 20 })).toEqual({ x: -380, y: 0, w: 0, h: 20 }); // a caret-thin box still has a place
  });
  test('anything else is no box', () => {
    for (const v of [null, undefined, 5, 'x', [], { x: 1, y: 2, w: 3 }, { x: '1', y: 2, w: 3, h: 4 }, { x: 1, y: 2, w: -3, h: 4 }, { x: 1, y: 2, w: 0, h: 0 },
      { x: NaN, y: 2, w: 3, h: 4 }, { x: 1, y: Infinity, w: 3, h: 4 }, { x: 1e6, y: 2, w: 3, h: 4 }, { x: 1, y: 2, w: 3, h: 2e5 }]) {
      expect(kutiaNga(v)).toBeNull();
    }
  });
  test('zgjedhja carries the box only when it is usable; the rest of the message is unchanged', () => {
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: ' a  b ', faqja: 3, cfi: null, kuti: { x: 1, y: 2, w: 3, h: 4 } }))
      .toEqual({ t: 'zgjedhja', teksti: 'a b', faqja: 3, cfi: null, kuti: { x: 1, y: 2, w: 3, h: 4 } });
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: 'a', faqja: null, cfi: 'epubcfi(/6/2)', kuti: { x: 'keq' } }))
      .toEqual({ t: 'zgjedhja', teksti: 'a', faqja: null, cfi: 'epubcfi(/6/2)' });
    expect(parsoMesazhin('{"t":"zgjedhja","teksti":"a","kuti":"<b>"}')).toEqual({ t: 'zgjedhja', teksti: 'a', faqja: null, cfi: null });
  });
  test('rrotulloi is a message of its own', () => {
    expect(parsoMesazhin('{"t":"rrotulloi"}')).toEqual({ t: 'rrotulloi' });
    expect(parsoMesazhin({ t: 'rrotulloi', x: 1 })).toEqual({ t: 'rrotulloi' });
  });
});

describe('tekstet e kapjes', () => {
  test('the notice says which quality took the paint', () => {
    expect(tekstiBojes('koka')).toBe('Qetësia mori një pikë bojë');
    expect(tekstiBojes('zemra')).toBe('Bukuria mori një pikë bojë');
    expect(tekstiBojes('barku')).toBe('Disiplina mori një pikë bojë');
    expect(tekstiBojes('duart')).toBe('Zbatimi mori një pikë bojë');
    expect(tekstiBojes('tjeter' as never)).toBe('');
  });
  test('a place button says what a tap does, before and after the capture', () => {
    expect(etiketaEVendit('zemra', null)).toBe('Kap te Zemra: bukuria');
    expect(etiketaEVendit('zemra', 'zemra')).toBe('Kapur te Zemra');
    expect(etiketaEVendit('koka', 'zemra')).toBe('Kaloje te Koka: qetësia');
    expect(etiketaEVendit('tjeter' as never, null)).toBe('');
    expect(GABIM_ZHVENDOSJA).toBe('Vendi nuk u ndryshua. Provo përsëri.');
  });
});

describe('vendi i pilules', () => {
  const zona = { gjeresia: 390, lartesia: 640, lartesiaPilules: 72, rezervaPoshte: NJOFTIMI_LARTESIA_FILLESTARE + 16 };
  const maksTop = 640 - 92 - 72;
  test('below the sentence first, clear of the selection handles, with the arrow at its centre', () => {
    const v = vendiIPilules({ ...zona, kuti: { x: 40, y: 200, w: 200, h: 56 } });
    expect(v).toEqual({ top: 200 + 56 + PILULA.poshte, ana: 'poshte', shigjetaX: 40 + 100 - PILULA.anesia });
  });
  test('above it when there is no room below (the notice keeps its place at the bottom)', () => {
    const v = vendiIPilules({ ...zona, kuti: { x: 40, y: 480, w: 200, h: 30 } });
    expect(v.ana).toBe('siper');
    expect(v.top).toBe(480 - PILULA.siper - 72);
  });
  test('it never enters the room kept for the notice, nor leaves the area', () => {
    for (let y = -100; y <= 700; y += 7) {
      for (const h of [0, 20, 90, 400, 900]) {
        const v = vendiIPilules({ ...zona, kuti: { x: 10, y, w: 300, h } });
        expect(v.top).toBeGreaterThanOrEqual(PILULA.kufiri);
        expect(v.top + 72).toBeLessThanOrEqual(640 - 92);
        if (v.ana === 'poshte') expect(v.top).toBeGreaterThanOrEqual(y + h + PILULA.poshte); // never over the sentence
        if (v.ana === 'siper') expect(v.top + 72).toBeLessThanOrEqual(y - PILULA.siper);
      }
    }
  });
  test('at the bottom, without an arrow, when the box is unknown, scrolled away or too tall to go round', () => {
    const fund = { top: maksTop, ana: 'fund', shigjetaX: null };
    expect(vendiIPilules({ ...zona, kuti: null })).toEqual(fund);
    expect(vendiIPilules({ ...zona, kuti: undefined })).toEqual(fund);
    expect(vendiIPilules({ ...zona, kuti: { x: 0, y: -300, w: 100, h: 100 } })).toEqual(fund);
    expect(vendiIPilules({ ...zona, kuti: { x: 0, y: 700, w: 100, h: 30 } })).toEqual(fund);
    expect(vendiIPilules({ ...zona, kuti: { x: 0, y: 40, w: 390, h: 560 } })).toEqual(fund);
  });
  test('before the area is measured the pill waits at the top edge, and bad measures fall back to the first guess', () => {
    expect(vendiIPilules({ kuti: { x: 0, y: 10, w: 10, h: 10 }, gjeresia: 0, lartesia: 0, lartesiaPilules: 72, rezervaPoshte: 92 }).ana).toBe('fund');
    const v = vendiIPilules({ ...zona, lartesiaPilules: NaN, rezervaPoshte: -5, kuti: { x: 40, y: 200, w: 10, h: 10 } });
    expect(v.ana).toBe('poshte');
    expect(vendiIPilules({ ...zona, lartesiaPilules: NaN, rezervaPoshte: NaN, kuti: null }).top).toBe(640 - PILULA.lartesiaFillestare);
  });
  test('the arrow stays on the straight part of the pill, even for a word at the very edge', () => {
    const majtas = vendiIPilules({ ...zona, kuti: { x: 0, y: 100, w: 4, h: 20 } });
    const djathtas = vendiIPilules({ ...zona, kuti: { x: 386, y: 100, w: 4, h: 20 } });
    expect(majtas.shigjetaX).toBe(RREZE.l + PILULA.shigjeta);
    expect(djathtas.shigjetaX).toBe(390 - 2 * PILULA.anesia - RREZE.l - PILULA.shigjeta);
  });
});

// ---- the reader page (faqja.js) for real, in jsdom
// eslint-disable-next-line @typescript-eslint/no-require-imports
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } }; // eslint-disable-line @typescript-eslint/no-explicit-any
const burimi = readFileSync(join(__dirname, '..', 'src/lexuesi/faqja/faqja.js'), 'utf8');
type Msg = { t: string; [k: string]: unknown };
const prit = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function deri(f: () => boolean, ms = 2000) { const fund = Date.now() + ms; while (!f() && Date.now() < fund) await prit(10); }

function faqja() {
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' });
  const w = dom.window;
  const mesazhet: Msg[] = [];
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.HTMLCanvasElement.prototype.getContext = () => ({});
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  return { w, mesazhet, eval: () => w.eval(burimi), te: (t: string) => mesazhet.filter((m) => m.t === t) };
}

describe('faqja e leximit: PDF', () => {
  async function hapPdf() {
    const f = faqja();
    const faqe = { getViewport: ({ scale }: { scale: number }) => ({ width: 300 * scale, height: 400 * scale, scale, rawDims: { pageWidth: 300, pageHeight: 400 } }), render: () => ({ promise: Promise.resolve() }), streamTextContent: () => null, cleanup() {} };
    f.w.pdfjsLib = {
      getDocument: () => ({ promise: Promise.resolve({ numPages: 3, getPage: () => Promise.resolve(faqe) }) }),
      TextLayer: class { c: any; constructor(o: { container: unknown }) { this.c = o.container; } render() { const s = f.w.document.createElement('span'); s.id = 'fjalia'; s.textContent = 'Shtëpia nuk është muri.'; this.c.appendChild(s); return Promise.resolve(); } }, // eslint-disable-line @typescript-eslint/no-explicit-any
    };
    f.eval();
    f.w.__nga({ t: 'pjese', i: 0, d: 'JVBERi0=' });
    f.w.__nga({ t: 'hap', lloji: 'pdf' });
    await deri(() => f.te('pozicioni').length > 0);
    return f;
  }
  function zgjidh(f: ReturnType<typeof faqja>, kuti: { left: number; top: number; width: number; height: number } | null) {
    const w = f.w;
    if (kuti) w.Range.prototype.getBoundingClientRect = () => kuti; else delete w.Range.prototype.getBoundingClientRect;
    const r = w.document.createRange(); r.selectNodeContents(w.document.getElementById('fjalia'));
    const s = w.getSelection(); s.removeAllRanges(); s.addRange(r);
    w.document.dispatchEvent(new w.Event('selectionchange'));
  }

  test('the selection comes with its box', async () => {
    const f = await hapPdf();
    zgjidh(f, { left: 30.4, top: 200, width: 120, height: 44.6 });
    await deri(() => f.te('zgjedhja').length > 0);
    expect(f.te('zgjedhja')[0]).toEqual({ t: 'zgjedhja', teksti: 'Shtëpia nuk është muri.', faqja: 1, cfi: null, kuti: { x: 30, y: 200, w: 120, h: 45 } });
    expect(parsoMesazhin(JSON.stringify(f.te('zgjedhja')[0]))).toMatchObject({ kuti: { x: 30, y: 200, w: 120, h: 45 } });
  });
  test('no box when the phone cannot measure it: the selection is still sent', async () => {
    const f = await hapPdf();
    zgjidh(f, null);
    await deri(() => f.te('zgjedhja').length > 0);
    expect(f.te('zgjedhja')[0]).toEqual({ t: 'zgjedhja', teksti: 'Shtëpia nuk është muri.', faqja: 1, cfi: null });
  });
  test('scrolling a selected page sends the new box; with nothing selected it says once that the page moved', async () => {
    const f = await hapPdf();
    const pdf = f.w.document.getElementById('pdf');
    zgjidh(f, { left: 30, top: 200, width: 120, height: 44 });
    await deri(() => f.te('zgjedhja').length > 0);
    f.w.Range.prototype.getBoundingClientRect = () => ({ left: 30, top: 150, width: 120, height: 44 });
    for (let i = 0; i < 5; i++) pdf.dispatchEvent(new f.w.Event('scroll'));
    await prit(200);
    expect(f.te('zgjedhja')).toHaveLength(2); // five scroll events, one message
    expect(f.te('zgjedhja')[1].kuti).toEqual({ x: 30, y: 150, w: 120, h: 44 });
    expect(f.te('rrotulloi')).toHaveLength(0);
    f.w.__nga({ t: 'pastroZgjedhjen' }); // the app caught the sentence
    for (let i = 0; i < 5; i++) pdf.dispatchEvent(new f.w.Event('scroll'));
    await prit(200);
    expect(f.te('rrotulloi')).toHaveLength(1);
    expect(f.te('zgjedhja')).toHaveLength(2);
    await prit(450);
    pdf.dispatchEvent(new f.w.Event('scroll')); // a new scroll after a pause
    expect(f.te('rrotulloi')).toHaveLength(2);
  });
});

describe('faqja e leximit: EPUB', () => {
  test('a selection inside the book frame is moved by the frame\'s place on the page', async () => {
    const f = faqja();
    const ngjarjet: Record<string, ((...x: unknown[]) => void)[]> = {};
    const vend = { start: { cfi: 'epubcfi(/6/2)', index: 0, displayed: { page: 1, total: 1 } } };
    const rend = {
      hooks: { content: { register() {} } }, themes: { register() {}, select() {}, fontSize() {} },
      on: (e: string, fn: (...x: unknown[]) => void) => { (ngjarjet[e] ??= []).push(fn); },
      display: () => Promise.resolve(), currentLocation: () => vend, getContents: () => [], resize() {},
    };
    f.w.ePub = () => ({ ready: Promise.resolve(), on() {}, destroy() {}, spine: { length: 1, hooks: { content: { register() {} } } }, locations: { generate: () => new Promise(() => undefined), length: () => 0 }, renderTo: () => rend });
    f.eval();
    f.w.__nga({ t: 'pjese', i: 0, d: 'UEs=' });
    f.w.__nga({ t: 'hap', lloji: 'epub' });
    await deri(() => f.te('gati').length > 0);
    const brenda = (kuti: object | null) => ({
      getSelection: () => ({ toString: () => 'Drita që lë ndezur.', rangeCount: 1, getRangeAt: () => (kuti ? { getBoundingClientRect: () => kuti } : {}) }),
      frameElement: { getBoundingClientRect: () => ({ left: -760, top: 6 }) },
    });
    (ngjarjet.selected ?? []).forEach((fn) => fn('epubcfi(/6/2!/4/2,/1:0,/1:19)', { window: brenda({ left: 800, top: 120, width: 160, height: 26 }) }));
    (ngjarjet.selected ?? []).forEach((fn) => fn('epubcfi(/6/2!/4/2,/1:0,/1:19)', { window: brenda(null) }));
    expect(f.te('zgjedhja')).toEqual([
      { t: 'zgjedhja', teksti: 'Drita që lë ndezur.', faqja: null, cfi: 'epubcfi(/6/2!/4/2,/1:0,/1:19)', kuti: { x: 40, y: 126, w: 160, h: 26 } },
      { t: 'zgjedhja', teksti: 'Drita që lë ndezur.', faqja: null, cfi: 'epubcfi(/6/2!/4/2,/1:0,/1:19)' },
    ]);
  });
});
