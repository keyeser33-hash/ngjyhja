// The reader page's PDF half (faqja.js with pdf.js and pdfFaqe.js) run for real in jsdom, with a stand-in for pdf.js that has pages of text.
// jsdom has no layout: what depends on places and sizes was looked at in a browser, here the boxes are given.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };
type Msg = { t: string; [k: string]: any };
const prit = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
async function deri(f: () => boolean, ms = 4000) { const fund = Date.now() + ms; while (!f() && Date.now() < fund) await prit(10); expect(f()).toBe(true); }

interface Libri { faqet: string[][]; etiketat?: string[]; lidhjet?: Record<number, any[]>; permbajtja?: any[]; kycur?: string; ngadale?: number; lart?: number }
async function libri(l: Libri, hap: object = {}, prisHapjen = true) {
  const w = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window;
  const mesazhet: Msg[] = [], vizatuar: number[] = [];
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {}, getImageData: (_x: number, _y: number, a: number, b: number) => ({ data: new Uint8ClampedArray(a * b * 4).fill(90) }) });
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  const el = w.document.getElementById('pdf');
  let gjeresia = 390, lartesia = 600;
  Object.defineProperty(el, 'clientWidth', { get: () => gjeresia }); Object.defineProperty(el, 'clientHeight', { get: () => lartesia });
  const faqja = (n: number) => ({
    getViewport: ({ scale }: any) => ({ width: 374 * scale, height: (l.lart ?? 500) * scale, scale, rawDims: { pageWidth: 374, pageHeight: 500 }, convertToViewportPoint: (x: number, y: number) => [x, 500 - y] }),
    render: () => { vizatuar.push(n); return { promise: prit(l.ngadale ?? 0) }; }, cleanup() {}, streamTextContent: () => n, imageCoordinates: null,
    getTextContent: async () => ({ items: l.faqet[n - 1].map((str, i) => ({ str, hasEOL: true, width: 200, height: 10, transform: [10, 0, 0, 10, 40, 460 - 14 * i] })) }),
    getAnnotations: async () => l.lidhjet?.[n] ?? [],
  });
  const pdf = { numPages: l.faqet.length, getPage: async (n: number) => faqja(n), getPageLabels: async () => l.etiketat ?? null, getOutline: async () => l.permbajtja ?? null, getDestination: async () => null, getPageIndex: async (r: any) => r.nr };
  const fjalekalimet: string[] = [];
  w.pdfjsLib = {
    getDocument: () => { const d: any = { promise: null };
      d.promise = Promise.resolve().then(() => { if (!l.kycur) return pdf; if (!d.onPassword) throw new Error('No password given');
        return new Promise((r) => { const pyet = (arsyeja: number) => d.onPassword((v: string) => { fjalekalimet.push(v); if (v === l.kycur) r(pdf); else pyet(2); }, arsyeja); pyet(1); }); });
      return d; },
    TextLayer: class { textDivs: any[] = []; constructor(private o: any) {} async render() { for (const t of l.faqet[this.o.textContentSource - 1]) { const s = w.document.createElement('span'); s.textContent = t; this.o.container.append(s, w.document.createElement('br')); this.textDivs.push(s); } } },
  };
  for (const e of ['fjalia', 'anet', 'pdf', 'pdfFaqe', 'faqja']) w.eval(readFileSync(join(__dirname, '..', `src/lexuesi/faqja/${e}.js`), 'utf8'));
  w.__nga({ t: 'pamja', tema: 'krem', ngjyrat: {}, shkronjat: 100, zmadhimi: 1 }); w.__nga({ t: 'pjese', i: 0, d: 'JVBERi0=' }); w.__nga({ t: 'hap', lloji: 'pdf', ...hap });
  const te = (t: string) => mesazhet.filter((m) => m.t === t), fundit = (t: string) => te(t).at(-1) as Msg;
  if (prisHapjen) await deri(() => te('pozicioni').length > 0);
  const zgjidh = async (a: number, oa: number, b: number, ob: number) => { const sa = te('zgjedhja').length, sp = w.document.querySelectorAll('.textLayer span'), r = w.document.createRange(); r.setStart(sp[a].firstChild, oa); r.setEnd(sp[b].firstChild, ob); const s = w.getSelection(); s.removeAllRanges(); s.addRange(r); await deri(() => te('zgjedhja').length > sa); return fundit('zgjedhja'); };
  return { w, el, te, fundit, vizatuar, fjalekalimet, zgjidh, nga: (m: object) => w.__nga(m), madhesia: (gj: number, la: number) => { gjeresia = gj; lartesia = la; w.dispatchEvent(new w.Event('resize')); } };
}
const FAQE = (n: number) => [`Era e parë e faqes ${n} nisi nga deti`, 'dhe shkoi deri te mali i madh.'];
const faqet = (n: number) => Array.from({ length: n }, (_, i) => FAQE(i + 1));

test('a page turn cut short by a new width is still reported, once, where it lands', async () => {
  const f = await libri({ faqet: faqet(5), ngadale: 30 });
  f.nga({ t: 'faqja', drejt: 'para' }); await prit(5); f.madhesia(700, 300);
  await deri(() => f.te('pozicioni').length === 2); await prit(300);
  expect(f.te('pozicioni').map((m) => [m.faqja, !!m.fillestar])).toEqual([[1, true], [2, false]]);
});
test('a lower reading area draws nothing again; another width does, and tells nobody of a new place', async () => {
  const f = await libri({ faqet: faqet(5) }); const sa = f.vizatuar.length;
  f.madhesia(390, 380); await prit(300); expect(f.vizatuar).toHaveLength(sa);
  f.madhesia(800, 300); await deri(() => f.vizatuar.length > sa); await prit(30); expect(f.te('pozicioni')).toHaveLength(1);
});
test('a new zoom while the first page is still being drawn: the book opens, and its place is the opening place', async () => {
  const f = await libri({ faqet: faqet(5), ngadale: 40 }, { nga: { faqja: 3 } }, false);
  await deri(() => f.te('gati').length > 0); f.nga({ t: 'pamja', tema: 'krem', ngjyrat: {}, shkronjat: 100, zmadhimi: 1.5 });
  await deri(() => f.te('pozicioni').length > 0); await prit(80);
  expect(f.te('pozicioni').map((m) => [m.faqja, m.fillestar])).toEqual([[3, true]]); expect(f.te('gabim')).toEqual([]);
});

describe('a locked file', () => {
  test('asks for its password, says when it was wrong, and opens with the right one', async () => {
    const f = await libri({ faqet: faqet(2), kycur: 'sekret' }, { fjalekalim: true }, false);
    await deri(() => f.te('fjalekalim').length === 1); expect(f.fundit('fjalekalim').gabuar).toBe(false);
    f.nga({ t: 'fjalekalimi', v: 'gabim' }); await deri(() => f.te('fjalekalim').length === 2); expect(f.fundit('fjalekalim').gabuar).toBe(true);
    f.nga({ t: 'fjalekalimi', v: 'sekret' }); await deri(() => f.te('pozicioni').length === 1);
    expect(f.fjalekalimet).toEqual(['gabim', 'sekret']); expect(JSON.stringify(f.te('gati'))).not.toContain('sekret');
  });
  test('without an app that can ask it stays an error', async () => {
    const f = await libri({ faqet: faqet(2), kycur: 'sekret' }, {}, false); await deri(() => f.te('gabim').length === 1);
    expect(f.te('fjalekalim')).toEqual([]);
  });
});

describe('a book of pictures', () => {
  test('is told once', async () => { const f = await libri({ faqet: Array.from({ length: 8 }, () => []) }); await deri(() => f.te('skanuar').length === 1); f.nga({ t: 'faqja', drejt: 'para' }); await deri(() => f.te('pozicioni').length === 2); await prit(200); expect(f.te('skanuar')).toHaveLength(1); });
  test('a cover without words is not one', async () => { const f = await libri({ faqet: [[], ...faqet(7)] }); await prit(300); expect(f.te('skanuar')).toEqual([]); });
});

describe('the words that are sent', () => {
  test('a word broken at the end of a line is one word, in a selection and in the whole sentence', async () => {
    const f = await libri({ faqet: [['Lumi rridhte poshtë urës dhe njerë-', 'zit kalonin pa e parë. Mbrëmja ra.']] });
    f.w.Selection.prototype.toString = function () { const r = this.rangeCount ? this.getRangeAt(0) : null; return r && !r.collapsed ? [...r.cloneContents().childNodes].map((n: any) => (n.nodeName === 'BR' ? '\n' : n.textContent)).join('') : ''; };
    const z = await f.zgjidh(0, 5, 1, 11); expect(z.teksti).toBe('rridhte poshtë urës dhe njerëzit kalonin'); expect(z.palexueshme).toBeUndefined();
  });
  test('a row of signs is marked as unreadable, and no whole sentence is offered', async () => {
    const keq = 'JM\u0003VKL\u0003LP\u0003PH\u0003W\u0003XO';
    const f = await libri({ faqet: [[keq, keq]] }); const z = await f.zgjidh(0, 0, 0, keq.length);
    expect(z.palexueshme).toBe(true); expect(z.fjalia).toBeUndefined(); expect(z.teksti).not.toContain('\u0003');
  });
});

describe('caught sentences on the page', () => {
  const kuti = (f: Awaited<ReturnType<typeof libri>>) => { f.w.Range.prototype.getClientRects = () => [{ left: 10, top: 20, width: 100, height: 12 }]; };
  test('are coloured on their page, once when caught twice, and go when the idea goes', async () => {
    const f = await libri({ faqet: faqet(3) }); kuti(f); const shenjat = () => [...f.w.document.querySelectorAll('.shenja')] as any[];
    const lista = [{ id: 'a', faqja: 2, teksti: 'Era e parë e faqes 2 nisi nga deti', ngjyra: '#c2542f' }, { id: 'b', faqja: 2, teksti: 'Era e parë e faqes 2 nisi nga deti', ngjyra: '#3a7ca5' }, { id: 'c', faqja: 2, teksti: 'Kjo nuk është gjëkundi në këtë faqe', ngjyra: '#000' }];
    f.nga({ t: 'shenjat', lista }); expect(shenjat()).toHaveLength(0);
    f.nga({ t: 'faqja', drejt: 'para' }); await deri(() => f.te('pozicioni').length === 2);
    expect(shenjat()).toHaveLength(1); expect(shenjat()[0].ngjIde).toEqual(['a', 'b']); expect(shenjat()[0].nextSibling.className).toBe('textLayer'); // under the words, which stay selectable
    f.nga({ t: 'shenjat', lista: [] }); expect(shenjat()).toHaveLength(0);
  });
  test('a jump to one brings it into view, also when the ideas come after the page', async () => {
    const f = await libri({ faqet: faqet(3) }, { nga: { faqja: 2, ide: true } }); kuti(f);
    f.w.Element.prototype.getBoundingClientRect = function () { return this.className === 'shenja' ? { left: 10, right: 110, top: 900, bottom: 912, width: 100, height: 12 } : { left: 0, right: 390, top: 0, bottom: 1000, width: 390, height: 1000 }; };
    f.el.scrollTop = 0; f.nga({ t: 'shenjat', lista: [] }); expect(f.el.scrollTop).toBe(0); // the ideas are not read yet: it is still waited for
    f.nga({ t: 'shenjat', lista: [{ id: 'a', faqja: 2, teksti: 'Era e parë e faqes 2 nisi nga deti', ngjyra: '#c2542f' }] });
    expect(f.el.scrollTop).toBeGreaterThan(500);
  });
  test('two on one page: the one that was named, or the highest when nobody said which, whatever the order of the list', async () => {
    const lista = [{ id: 'poshte', faqja: 2, teksti: 'dhe shkoi deri te mali i madh.', ngjyra: '#c2542f' }, { id: 'lart', faqja: 2, teksti: 'Era e parë e faqes 2 nisi nga deti', ngjyra: '#3a7ca5' }];
    const hapur = async (ide: string | true) => {
      const f = await libri({ faqet: faqet(3) }, { nga: { faqja: 2, ide } }); kuti(f);
      f.w.Element.prototype.getBoundingClientRect = function () { const y = this.ngjIde?.[0] === 'poshte' ? 1900 : 900; return this.className === 'shenja' ? { left: 10, right: 110, top: y, bottom: y + 12, width: 100, height: 12 } : { left: 0, right: 390, top: 0, bottom: 2500, width: 390, height: 2500 }; };
      f.el.scrollTop = 0; f.nga({ t: 'shenjat', lista }); return f.el.scrollTop;
    };
    const lart = await hapur('lart'), poshte = await hapur('poshte');
    expect([lart > 500 && lart < 900, poshte - lart]).toEqual([true, 1000]); expect(await hapur(true)).toBe(lart);
  });
});

describe('links and chapters', () => {
  const dest = (nr: number) => [{ nr }, { name: 'XYZ' }, 40, 200, null];
  test('a link of the printed contents is a move to its page; a web address is no link here', async () => {
    const f = await libri({ faqet: faqet(6), lidhjet: { 1: [{ subtype: 'Link', rect: [40, 440, 200, 460], dest: dest(3) }, { subtype: 'Link', rect: [40, 400, 200, 410], url: 'https://shembull.invalid/' }] } });
    const l = f.w.document.querySelectorAll('.lidhja'); expect(l).toHaveLength(1);
    l[0].dispatchEvent(new f.w.MouseEvent('click', { bubbles: true, cancelable: true })); await deri(() => f.te('pozicioni').length === 2);
    expect(f.fundit('pozicioni')).toMatchObject({ faqja: 4, kercim: 'shko' }); expect(f.w.location.hash).toBe('');
  });
  test('a small number keeps its own box, so the words beside it can be held; a tap right beside it still follows it, once, and turns no page', async () => {
    const shenimi = { subtype: 'Link', rect: [380, 440, 385, 448], dest: dest(4) }, f = await libri({ faqet: faqet(6), lidhjet: { 1: [shenimi] } }), l = f.w.document.querySelector('.lidhja');
    expect([l.style.left, l.style.width, l.style.height]).toEqual(['380px', '5px', '8px']);
    f.w.innerWidth = 390;
    const prek = (x: number, y: number) => { for (const t of ['pointerdown', 'pointerup']) f.w.document.querySelector('.textLayer span').dispatchEvent(new f.w.MouseEvent(t, { bubbles: true, clientX: x, clientY: y })); };
    prek(371, 50); l.dispatchEvent(new f.w.MouseEvent('click', { bubbles: true, cancelable: true })); // the browser may bring the same tap to the link as well
    await deri(() => f.te('pozicioni').length === 2); await prit(60);
    expect(f.te('pozicioni').map((m) => [m.faqja, !!m.kercim])).toEqual([[1, false], [5, true]]);
    f.nga({ t: 'shko', si: 'kthim', faqja: 1 }); await deri(() => f.te('pozicioni').length === 3);
    prek(371, 90); await deri(() => f.te('pozicioni').length === 4); expect(f.fundit('pozicioni')).toMatchObject({ faqja: 2 }); expect(f.fundit('pozicioni').kercim).toBeUndefined(); // the edge of the page, away from it
  });
  test('while something is being selected the links let the finger through to the words', () => {
    const css = readFileSync(join(__dirname, '..', 'src/lexuesi/faqja/pdf.css'), 'utf8');
    const d = new JSDOM(`<!DOCTYPE html><style>${css}</style><div id="pdf"><div class="kuti"><div class="textLayer"></div><a class="lidhja" href="#"></a></div></div>`).window;
    const l = d.document.querySelector('.lidhja'); expect(d.getComputedStyle(l).pointerEvents).not.toBe('none');
    d.document.querySelector('.textLayer').classList.add('selecting'); expect(d.getComputedStyle(l).pointerEvents).toBe('none');
  });
  test('two chapters on one page: the one that was chosen is the one that is shown as here', async () => {
    const f = await libri({ faqet: faqet(6), permbajtja: [{ title: 'Një', dest: dest(0) }, { title: 'Dy', dest: dest(3) }, { title: 'Tre', dest: dest(3) }] });
    const tani = async () => { const sa = f.te('permbajtja').length; f.nga({ t: 'permbajtja' }); await deri(() => f.te('permbajtja').length > sa); return f.fundit('permbajtja').tani; };
    expect(await tani()).toBe(0);
    f.nga({ t: 'shko', si: 'shko', kapitulli: 1 }); await deri(() => f.te('pozicioni').length === 2); expect(await tani()).toBe(1);
    f.nga({ t: 'faqja', drejt: 'para' }); await deri(() => f.te('pozicioni').length === 3); f.nga({ t: 'faqja', drejt: 'mbrapa' }); await deri(() => f.te('pozicioni').length === 4);
    expect(await tani()).toBe(2); // moved on and back: again the last one that begins here
  });
  test('the book’s own numbers travel with «gati», and only when it has them', async () => {
    expect((await libri({ faqet: faqet(4), etiketat: ['i', 'ii', '1', '2'] })).fundit('gati').etiketat).toEqual(['i', 'ii', '1', '2']);
    expect('etiketat' in (await libri({ faqet: faqet(4), etiketat: ['1', '2', '3', '4'] })).fundit('gati')).toBe(false);
  });
});

test('two fingers: the zoom is told to the app in its own steps, the page is drawn once, and no page is turned', async () => {
  const f = await libri({ faqet: faqet(5) }); const sa = f.vizatuar.length;
  f.w.Element.prototype.getBoundingClientRect = () => ({ left: 0, right: 374, top: 0, bottom: 500, width: 374, height: 500 });
  const prek = (t: string, d: number) => { const ev = new f.w.Event(t, { bubbles: true, cancelable: true }); ev.touches = d ? [{ clientX: 190 - d / 2, clientY: 200 }, { clientX: 190 + d / 2, clientY: 200 }] : []; f.el.dispatchEvent(ev); return ev; };
  expect(prek('touchstart', 100).defaultPrevented).toBe(true); prek('touchmove', 150); prek('touchmove', 200); prek('touchend', 0);
  await deri(() => f.vizatuar.length === sa + 1); await prit(40);
  expect(f.te('zmadhimi')).toEqual([{ t: 'zmadhimi', v: 200 }]); expect(f.te('pozicioni')).toHaveLength(1);
  f.nga({ t: 'pamja', tema: 'krem', ngjyrat: {}, shkronjat: 100, zmadhimi: 2 }); await prit(60); expect(f.vizatuar).toHaveLength(sa + 1); // the app's own answer draws nothing more
});

test('one tall page: how far it is read is how far it is scrolled, and it opens there again', async () => {
  const l = { faqet: [FAQE(1)], lart: 4000 };
  const f = await libri(l); Object.defineProperty(f.el, 'scrollHeight', { get: () => 4100 });
  f.el.scrollTop = 1750; f.el.dispatchEvent(new f.w.Event('scroll')); await deri(() => f.te('pozicioni').length === 2);
  expect(f.fundit('pozicioni')).toMatchObject({ faqja: 1, perqind: 0.5 });
  expect((await libri({ faqet: [FAQE(1)] })).fundit('pozicioni').perqind).toBe(1); // an ordinary page: it is all on the screen
});

describe('one tall page: a jump inside it is a jump', () => {
  const GJATE = { faqet: [FAQE(1)], lart: 4000 };
  const hapGjate = async (hap: object = {}, prisHapjen = true, l: Libri = GJATE) => { const f = await libri(l, hap, false); Object.defineProperty(f.el, 'scrollHeight', { get: () => 4100 }); if (prisHapjen) await deri(() => f.te('pozicioni').length > 0); return f; };
  const rrotullo = (f: Awaited<ReturnType<typeof libri>>, y: number) => { f.el.scrollTop = y; f.el.dispatchEvent(new f.w.Event('scroll')); };
  test('each place says how much of the way one screen is; a book of pages says nothing of it', async () => {
    expect((await hapGjate({ nga: { faqja: 1, perqind: 0.4 } })).fundit('pozicioni')).toMatchObject({ perqind: 0.4, ekrani: 600 / 3500, fillestar: true });
    expect('ekrani' in (await libri({ faqet: faqet(3) })).fundit('pozicioni')).toBe(false); expect('ekrani' in (await libri({ faqet: [FAQE(1)] })).fundit('pozicioni')).toBe(false);
  });
  test('the place it is left at is said before the jump, and the way back leads to the share the app kept', async () => {
    const f = await hapGjate(); rrotullo(f, 2100); // still settling when the jump comes
    f.nga({ t: 'shko', si: 'shiko', faqja: 1, ide: 'x' }); await deri(() => f.te('pozicioni').length === 3); await prit(560);
    expect(f.te('pozicioni').map((m) => [m.perqind, m.kercim ?? null])).toEqual([[0, null], [0.6, null], [0, 'shiko']]);
    f.nga({ t: 'shko', si: 'shiko', faqja: 1, ide: 'y' }); await deri(() => f.te('pozicioni').length === 4);
    f.nga({ t: 'shko', si: 'kthim', faqja: 1, perqind: 0.6 }); await deri(() => f.te('pozicioni').length === 5);
    expect([f.el.scrollTop, f.fundit('pozicioni')]).toMatchObject([2100, { perqind: 0.6, kercim: 'kthim' }]);
  });
  test('opened at a caught sentence it says its place once, where the sentence is, also when the ideas come later or never', async () => {
    const f = await hapGjate({ nga: { faqja: 1, ide: 'a' } }, false); await deri(() => f.w.document.querySelector('.textLayer') !== null); await prit(60); expect(f.te('pozicioni')).toEqual([]);
    f.w.Range.prototype.getClientRects = () => [{ left: 10, top: 20, width: 100, height: 12 }];
    f.w.Element.prototype.getBoundingClientRect = function () { return this.className === 'shenja' ? { left: 10, right: 110, top: 1900, bottom: 1912, width: 100, height: 12 } : { left: 0, right: 390, top: 0, bottom: 4000, width: 390, height: 4000 }; };
    f.nga({ t: 'shenjat', lista: [{ id: 'a', faqja: 1, teksti: 'Era e parë e faqes 1 nisi nga deti', ngjyra: '#c2542f' }] });
    expect(f.te('pozicioni')).toHaveLength(1); expect(f.fundit('pozicioni')).toMatchObject({ fillestar: true, perqind: f.el.scrollTop / 3500 }); expect(f.el.scrollTop).toBeGreaterThan(1500);
    f.el.dispatchEvent(new f.w.Event('scroll')); await prit(560); expect(f.te('pozicioni')).toHaveLength(1);
    const g2 = await hapGjate({ nga: { faqja: 1, ide: 'a' } }); expect(g2.te('pozicioni').map((m) => [m.perqind, m.fillestar])).toEqual([[0, true]]);
  });
});
