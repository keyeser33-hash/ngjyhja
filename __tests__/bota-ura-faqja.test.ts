// The in-page bridge run for real in jsdom against a stand-in for the scene's DOM (the scene's controls: #mood, #sound, and #own, its form for an
// idea of one's own, which lets a drop fall).
import { CELESAT, HAPI_I_PIKAVE_MS, HAPI_ME_DUART_MS, PAS_PIKAVE_MS, ndertoSkriptinURes, skriptiIFillimit } from '../src/bota/ura';
import type { FillimiISkenes } from '../src/bota/ura';
import { BIE_MS } from '../src/bota/uraMendimet';
import { SEKONDA_FRYMEZIMI } from '../src/kontrata/figura';
import type { Vendi } from '../src/kontrata/mesazhet';

// jsdom is created by hand (not as the jest environment) so the suite also runs under the ios and android presets.
// The web preset (already jsdom) lacks TextEncoder, which jsdom needs.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o: object) => { window: any } };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let window: any;
let document: Document;
let localStorage: Storage;
function faqeRe(): void {
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', { url: 'https://bota.ngjyhja.invalid/', runScripts: 'outside-only', pretendToBeVisual: true });
  window = dom.window;
  document = window.document;
  localStorage = window.localStorage;
  // The page's timers and clock are the test's fake ones.
  window.setTimeout = setTimeout; window.clearTimeout = clearTimeout; window.setInterval = setInterval; window.clearInterval = clearInterval; window.Date = Date;
}

type Msg = { t: string; [k: string]: unknown };
let mesazhet: Msg[];
let kliket: number;

function ngrite(gati = true): void {
  document.body.innerHTML = `
    <div class="app ${gati ? 'ready' : ''}"></div>
    <input type="hidden" id="books" value="0">
    <select id="mood"><option value="today">t</option><option value="reading">r</option><option value="away">a</option><option value="idea">i</option><option value="done">d</option></select>
    <button id="sound" aria-pressed="false"></button>
    <form id="own"><input id="own-text">${['K', 'Z', 'B', 'D'].map((r) => `<input type="radio" name="reg" value="${r}" id="reg-${r}">`).join('')}</form>`;
  // As the scene does it: the idea goes to the end of its list and its storage, a figure in ice melts and gets a seam, and the steam rises.
  let bazaESkenes = 'today';
  document.getElementById('mood')!.addEventListener('change', (e) => { const v = (e.target as HTMLSelectElement).value; if (v !== 'done') bazaESkenes = v; });
  document.getElementById('own')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const r = (document.querySelector('input[name=reg]:checked') as HTMLInputElement).value;
    const a = JSON.parse(localStorage.getItem(CELESAT.idete) ?? '[]') as unknown[];
    a.push({ t: (document.getElementById('own-text') as HTMLInputElement).value, r });
    localStorage.setItem(CELESAT.idete, JSON.stringify(a));
    if (bazaESkenes === 'away') { bazaESkenes = 'today'; localStorage.setItem(CELESAT.damare, String(Number(localStorage.getItem(CELESAT.damare) ?? 0) + 1)); }
    (document.getElementById('mood') as HTMLSelectElement).value = 'idea';
    window.__ndrysh.push(`pika ${r}`);
  });
  document.getElementById('mood')!.addEventListener('change', (e) => { window.__ndrysh.push((e.target as HTMLSelectElement).value); });
  document.getElementById('books')!.addEventListener('change', (e) => { window.__ndrysh.push(`unaza ${(e.target as HTMLInputElement).value}`); });
  document.getElementById('sound')!.addEventListener('click', (e) => {
    kliket++;
    const b = e.currentTarget as HTMLElement;
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
  });
}
const ndrysh = () => (window as unknown as { __ndrysh: string[] }).__ndrysh;
const merr = (u: unknown) => (window as unknown as { __ngjyhjaUra: { merr(u: unknown): void } }).__ngjyhjaUra.merr(u);

function nis(gati = true): void {
  jest.useFakeTimers();
  faqeRe();
  mesazhet = [];
  kliket = 0;
  localStorage.clear();
  (window as unknown as { __ndrysh: string[] }).__ndrysh = [];
  delete (window as unknown as { __ngjyhjaUra?: unknown }).__ngjyhjaUra;
  (window as unknown as { ReactNativeWebView: unknown }).ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  ngrite(gati);
  window.eval(ndertoSkriptinURes());
  jest.advanceTimersByTime(350);
}
const llojet = (t: string) => mesazhet.filter((m) => m.t === t);

afterEach(() => { jest.useRealTimers(); });

describe('the bridge in a page', () => {
  test('reports ready once', () => {
    nis();
    jest.advanceTimersByTime(2000);
    expect(llojet('gati')).toHaveLength(1);
  });

  test('base mood: live #mood change and the bridge\'s own key, no restart; the scene\'s key for a mood chosen by hand stays empty', () => {
    nis();
    merr({ k: 'figura', baza: 'away', damare: 0, unaza: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away']);
    expect(localStorage.getItem(CELESAT.baza)).toBe('away');
    expect(localStorage.getItem(CELESAT.gjendja)).toBeNull(); // with it the land would stay ice after the figure has melted
    merr({ k: 'figura', baza: 'away', damare: 0, unaza: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away']); // no repeated change
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    expect(localStorage.getItem(CELESAT.baza)).toBeNull();
    jest.advanceTimersByTime(1000);
    expect(llojet('rinis')).toHaveLength(0);
  });

  test('seams: one restart only when the number changed; ink + seams share it', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    jest.advanceTimersByTime(1000);
    expect(llojet('rinis')).toHaveLength(0);
    merr({ k: 'figura', baza: 'today', damare: 3, unaza: 0, tingulli: false });
    merr({ k: 'boja', p: 'KKKKK' });
    merr({ k: 'tema', v: 'nate' });
    jest.advanceTimersByTime(1000);
    expect(localStorage.getItem(CELESAT.damare)).toBe('3');
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('after a reading the head is bowed: live, kept for the next start, and the idea that comes then rises from it and goes back to it', () => {
    nis();
    merr({ k: 'figura', baza: 'reading', damare: 0, unaza: 0, tingulli: false });
    expect([ndrysh(), localStorage.getItem(CELESAT.baza)]).toEqual([['reading'], 'reading']);
    nisMe({}, true, { pikat: ['koka'], baza: 'perqendrim', damare: 0, unaza: 0 });
    expect(gjendja()).toBe('reading');
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ', baza: 'reading' });
    jest.advanceTimersByTime(30000);
    expect(ndrysh()).toEqual(['reading', 'pika Z', 'reading']); // no seam: it never stood in ice
    expect(localStorage.getItem(CELESAT.damare)).toBe('0');
  });

  test('the rings of the books: told live, without a restart, only when the number changes, and there from the start on the next page', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 2, tingulli: false });
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 2, tingulli: true });
    jest.advanceTimersByTime(1000);
    expect(ndrysh()).toEqual(['unaza 2']);
    expect([localStorage.getItem(CELESAT.unaza), llojet('rinis')]).toEqual(['2', []]);
    nisMe({}, true, { pikat: [], baza: 'qetesi', damare: 0, unaza: 5 });
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 5, tingulli: false });
    expect([localStorage.getItem(CELESAT.unaza), ndrysh()]).toEqual(['5', []]);
  });

  test('the ring of a finished book is laid with its Kremtim: not before, and not at all when it is called off', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 1 });
    meDrite();
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'done', p: 'KZ', unaza: 2 });
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS + 100);
    merr({ k: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    jest.advanceTimersByTime(30000);
    expect([localStorage.getItem(CELESAT.unaza), ndrysh().filter((x) => /unaza/.test(x))]).toEqual(['1', []]);
    merr({ ...NGJARJA, v: 'done', p: 'KZ', unaza: 2 });
    expect(ndrysh().slice(-2)).toEqual(['done', 'unaza 2']);
    expect(localStorage.getItem(CELESAT.unaza)).toBe('2');
  });

  test('sound: clicks only when the state differs', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    expect(kliket).toBe(0);
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: true });
    expect(kliket).toBe(1);
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: true });
    expect(kliket).toBe(1);
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    expect(kliket).toBe(2);
  });

  const NGJARJA = { k: 'ngjarja', bien: '', avull: false, ari: false, v: '', p: '', baza: 'today', damare: 0 };
  const vendetTani = () => (JSON.parse(localStorage.getItem(CELESAT.idete) ?? '[]') as { r: string }[]).map((x) => x.r).join('');
  const gjendja = () => (document.getElementById('mood') as HTMLSelectElement).value;
  // The light over the head stands in this page: a drop takes its time to the crown (the real one falls in bota-ura-mendimet.test.ts).
  let rane: string[] = [];
  const meDrite = () => { rane = []; window.__ngjyhjaUra.pika = (r: string, pasi: () => void) => { rane.push(r); setTimeout(pasi, BIE_MS); return true; }; };
  const luajtur = () => llojet('luan').map((m) => m.cka);

  // 1.11.0: what the reader chooses by hand (rules 144 and 145).
  test('a chosen state stands over the one from the reading, outlives its messages, is never stored, and lets go', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    merr({ k: 'gjendja', v: '' });
    expect(ndrysh()).toEqual([]);
    merr({ k: 'gjendja', v: 'away' });
    merr({ k: 'figura', baza: 'reading', damare: 0, unaza: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away']);
    expect(localStorage.getItem(CELESAT.baza)).toBe('reading');
    merr({ k: 'gjendja', v: 'idea' });
    jest.advanceTimersByTime(60_000);
    expect(ndrysh()).toEqual(['away', 'idea']); // steam chosen by hand stays, unlike the one of an idea
    merr({ k: 'gjendja', v: '' });
    expect(ndrysh()).toEqual(['away', 'idea', 'reading']);
    expect(llojet('rinis')).toHaveLength(0);
  });

  test('a chosen Kremtim plays once and gives back what was chosen before it', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    merr({ k: 'gjendja', v: 'away' });
    merr({ k: 'gjendja', v: 'done' });
    jest.advanceTimersByTime(9900);
    expect(ndrysh()).toEqual(['away', 'done']);
    jest.advanceTimersByTime(200);
    expect(ndrysh()).toEqual(['away', 'done', 'away']);
    expect(llojet('luan')).toHaveLength(0); // no finished book: nothing for the app to count as seen
  });

  test('an event ends the choice before its first drop, so gold is laid only where the reading put ice', () => {
    nisMe({}, true, { pikat: [], baza: 'qetesi', damare: 0, unaza: 0 });
    meDrite();
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    merr({ k: 'gjendja', v: 'away' });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'Z' });
    merr({ k: 'gjendja', v: 'away' }); // on its way when the event began
    jest.advanceTimersByTime(BIE_MS);
    expect(ndrysh().slice(0, 3)).toEqual(['away', 'today', 'pika Z']);
    expect(localStorage.getItem(CELESAT.damare) ?? '0').toBe('0');
    jest.advanceTimersByTime(60_000);
    expect(gjendja()).toBe('today');
  });

  test('the material changes by the scene\'s own button, without a restart; without the button it starts from the storage', () => {
    nis();
    document.body.insertAdjacentHTML('beforeend', '<div id="mats"><button data-m="auto"></button><button data-m="s"></button></div>');
    let shtypur: string[] = [];
    document.getElementById('mats')!.addEventListener('click', (e) => { const m = (e.target as HTMLElement).dataset.m!; shtypur.push(m); localStorage.setItem(CELESAT.lenda, m); });
    merr({ k: 'lenda', v: 'auto' });
    expect(shtypur).toEqual([]); // a new page already stands so
    merr({ k: 'lenda', v: 's' });
    merr({ k: 'lenda', v: 's' });
    expect(shtypur).toEqual(['s']);
    merr({ k: 'lenda', v: 'auto' });
    expect(shtypur).toEqual(['s', 'auto']);
    jest.advanceTimersByTime(1000);
    expect(llojet('rinis')).toHaveLength(0);
    shtypur = [];
    merr({ k: 'lenda', v: 'r' });
    jest.advanceTimersByTime(1000);
    expect(localStorage.getItem(CELESAT.lenda)).toBe('r');
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('a storage that keeps nothing is not asked for a restart again and again', () => {
    nis();
    const S = Object.getPrototypeOf(localStorage) as Storage;
    const ruajtja = jest.spyOn(S, 'setItem').mockImplementation(() => { throw new Error('plot'); });
    merr({ k: 'tema', v: 'muzg' });
    merr({ k: 'lenda', v: 'r' });
    jest.advanceTimersByTime(1000);
    ruajtja.mockRestore();
    expect(llojet('rinis')).toHaveLength(0);
  });

  test('a moment without drops plays once and the base comes back after its time plus a second', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    merr({ ...NGJARJA, v: 'done' });
    jest.advanceTimersByTime(1);
    expect(ndrysh()).toEqual(['done']);
    // the same figure arriving mid-moment does not cut it short
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false });
    jest.advanceTimersByTime(9900);
    expect(ndrysh()).toEqual(['done']);
    jest.advanceTimersByTime(200);
    expect(ndrysh()).toEqual(['done', 'today']);
  });

  test('the ideas fall one after the other, the page is not started again, and the storage ends as the app\'s list', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    meDrite();
    merr({ ...NGJARJA, bien: 'ZB', avull: true, v: 'idea', p: 'KZB' });
    expect(luajtur()).toEqual(['ngjarja']); // the app hears of it as it begins
    expect(ndrysh()).toEqual([]);
    // what the app says as soon as the event is on its way waits for its end
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: true });
    merr({ k: 'boja', p: 'KZB' });
    jest.advanceTimersByTime(BIE_MS);
    expect(ndrysh()).toEqual(['pika Z']);
    expect(kliket).toBe(0);
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS);
    expect(ndrysh()).toEqual(['pika Z', 'pika B']);
    expect(rane).toEqual(['Z', 'B']);
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS);
    expect(kliket).toBe(1);
    expect(vendetTani()).toBe('KZB');
    expect((JSON.parse(localStorage.getItem(CELESAT.idete)!) as { ura?: number }[]).every((x) => x.ura === 1)).toBe(true);
    expect(gjendja()).toBe('idea');
    jest.advanceTimersByTime(11000);
    expect(gjendja()).toBe('today');
    expect(llojet('rinis')).toEqual([]);
  });

  test('with a drop to Duart among them the ideas fall slower: its way is the longest, and the scene remembers only three on their way', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    meDrite();
    merr({ ...NGJARJA, bien: 'DZ', avull: true, v: 'idea', p: 'KDZ' });
    jest.advanceTimersByTime(HAPI_ME_DUART_MS - 1);
    expect(rane).toEqual(['D']);
    jest.advanceTimersByTime(1);
    expect(rane).toEqual(['D', 'Z']);
  });

  test('back after a pause: the figure stands in ice, the first drop melts it and lays one seam, and nothing starts again', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'pritje', damare: 1, unaza: 0 });
    merr({ ...NGJARJA, bien: 'BK', avull: true, ari: true, v: 'idea', p: 'KBK', damare: 2 });
    merr({ k: 'figura', baza: 'today', damare: 2, unaza: 0, tingulli: false });
    jest.advanceTimersByTime(30000);
    expect(ndrysh()).toEqual(['away', 'pika B', 'pika K', 'today']);
    expect(localStorage.getItem(CELESAT.damare)).toBe('2');
    expect(localStorage.getItem(CELESAT.baza)).toBeNull();
    expect(llojet('rinis')).toEqual([]);
  });

  test('the gold of the event is there already (the page started with it): no second seam', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 2, unaza: 0 });
    merr({ ...NGJARJA, bien: 'B', avull: true, ari: true, v: 'idea', p: 'KB', damare: 2 });
    jest.advanceTimersByTime(30000);
    expect(localStorage.getItem(CELESAT.damare)).toBe('2');
    expect(ndrysh()).toEqual(['pika B', 'today']);
  });

  test('ice without new gold: the drop falls into water, no seam is laid, and the figure waits again afterwards', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'pritje', damare: 0, unaza: 0 });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ', baza: 'away' });
    merr({ k: 'figura', baza: 'away', damare: 0, unaza: 0, tingulli: false });
    jest.advanceTimersByTime(30000);
    expect(ndrysh()).toEqual(['away', 'today', 'pika Z', 'away']);
    expect(localStorage.getItem(CELESAT.damare)).toBe('0');
    expect(localStorage.getItem(CELESAT.baza)).toBe('away');
    expect(llojet('rinis')).toEqual([]);
  });

  test('a done action falls without steam, and the figure keeps its state, also in ice', () => {
    for (const baza of ['qetesi', 'perqendrim', 'pritje'] as const) {
      nisMe({}, true, { pikat: ['koka'], baza, damare: 0, unaza: 0 });
      const para = gjendja();
      merr({ ...NGJARJA, bien: 'D', p: 'KD', baza: para });
      expect(gjendja()).toBe(para);
      jest.advanceTimersByTime(30000);
      expect(gjendja()).toBe(para);
      expect(vendetTani()).toBe('KD');
      expect(localStorage.getItem(CELESAT.damare)).toBe('0');
    }
  });

  test('a finished book: the Kremtim starts only when the last drop has reached its place, and wins over the steam', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    meDrite();
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'done', p: 'KZ' });
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS + PAS_PIKAVE_MS - 1);
    expect(ndrysh()).toEqual(['pika Z']);
    expect(luajtur()).toEqual(['ngjarja']); // not seen yet
    jest.advanceTimersByTime(1);
    expect(ndrysh()).toEqual(['pika Z', 'done']);
    expect(luajtur()).toEqual(['ngjarja', 'kremtim']);
    jest.advanceTimersByTime(9900);
    expect(gjendja()).toBe('done');
    jest.advanceTimersByTime(200);
    expect(gjendja()).toBe('today');
  });

  test('a second event while one is being shown, or while the page is about to start again, is not played over it', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    meDrite();
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ' });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ' });
    jest.advanceTimersByTime(5000);
    expect(ndrysh()).toEqual(['pika Z']);
    merr({ k: 'tema', v: 'nate' });
    merr({ ...NGJARJA, bien: 'B', avull: true, v: 'idea', p: 'KZB' });
    expect(ndrysh()).toEqual(['pika Z']);
    expect(luajtur()).toEqual(['ngjarja']); // the app is told of one: it still holds the last as new, for the next page
  });

  test('a drop takes less time to the crown than there is until the next: the end never comes before the last one has landed', () => {
    expect(BIE_MS).toBeLessThan(HAPI_I_PIKAVE_MS);
  });

  test('where no drop can be seen falling (no motion wanted) the figure is what it is now at once, and the Kremtim does not wait', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    merr({ ...NGJARJA, bien: 'ZBD', avull: true, v: 'done', p: 'KZBD' });
    expect(ndrysh()).toEqual(['pika Z', 'pika B', 'pika D', 'done']);
    expect(vendetTani()).toBe('KZBD');
    expect(luajtur()).toEqual(['ngjarja', 'kremtim']);
  });

  test('a drop the full body has no room for falls as light: no ink, but the ice melts and the steam rises', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'pritje', damare: 1, unaza: 0 });
    meDrite();
    merr({ ...NGJARJA, bien: 'zb', avull: true, v: 'idea', p: 'K', damare: 1 });
    jest.advanceTimersByTime(30000);
    expect(rane).toEqual(['Z', 'B']); // seen all the same
    expect(ndrysh()).toEqual(['away', 'idea', 'today']);
    expect(vendetTani()).toBe('K');
    expect(localStorage.getItem(CELESAT.damare)).toBe('1');
    expect(llojet('rinis')).toEqual([]);
  });

  test('the gold comes with the first drop that stays', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'pritje', damare: 0, unaza: 0 });
    merr({ ...NGJARJA, bien: 'zB', avull: true, ari: true, v: 'idea', p: 'KB', damare: 1 });
    expect(ndrysh()).toEqual(['away', 'idea', 'away', 'pika B']);
    expect(localStorage.getItem(CELESAT.damare)).toBe('1');
  });

  test('a body drawn again in new proportions: the page starts again only after the steam', () => {
    nisMe({}, true, { pikat: ['koka', 'koka', 'zemra'], baza: 'qetesi', damare: 0, unaza: 0 });
    meDrite();
    merr({ ...NGJARJA, bien: 'z', avull: true, v: 'idea', p: 'KZZ' });
    merr({ k: 'boja', p: 'KZZ' });
    jest.advanceTimersByTime(BIE_MS + (SEKONDA_FRYMEZIMI + 1) * 1000 - 1);
    expect(vendetTani()).toBe('KZZ'); // kept at once, should the app be closed now
    expect(llojet('rinis-pret')).toEqual([]);
    jest.advanceTimersByTime(300);
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('a place comes over the figure before the Kremtim has begun: it is called off, and the app does not hear that it was seen', () => {
    for (const ne of [100, HAPI_I_PIKAVE_MS + 100]) { // while the drop falls, and in the pause after it
      nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
      meDrite();
      merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'done', p: 'KZ' });
      jest.advanceTimersByTime(ne);
      merr({ k: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
      merr({ k: 'boja', p: 'KZ' });
      jest.advanceTimersByTime(30000);
      expect(ndrysh()).toEqual(['pika Z', 'today']);
      expect(vendetTani()).toBe('KZ');
      expect(luajtur()).toEqual(['ngjarja']);
      expect(llojet('rinis')).toEqual([]);
      merr({ ...NGJARJA, v: 'done', p: 'KZ' }); // back at the figure
      expect(luajtur()).toEqual(['ngjarja', 'ngjarja', 'kremtim']);
    }
  });

  test('the app is out of sight: no event begins there, and a Kremtim whose turn has come is called off and stays new', () => {
    const fshihet = (v: boolean) => Object.defineProperty(document, 'hidden', { value: v, configurable: true });
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    meDrite();
    fshihet(true);
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'done', p: 'KZ' });
    jest.advanceTimersByTime(5000);
    expect([ndrysh(), luajtur()]).toEqual([[], []]);
    fshihet(false);
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'done', p: 'KZ' });
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS + 100);
    fshihet(true);
    jest.advanceTimersByTime(30000);
    expect(luajtur()).toEqual(['ngjarja']);
    expect(ndrysh()).toEqual(['pika Z', 'today']);
    fshihet(false);
    merr({ ...NGJARJA, v: 'done', p: 'KZ' });
    expect(luajtur()).toEqual(['ngjarja', 'ngjarja', 'kremtim']);
  });

  test('two places with the same number of drops: when the other one takes the lead the body is drawn again, though the numbers are the same', () => {
    nisMe({}, true, { pikat: ['koka', 'koka', 'zemra', 'zemra'], baza: 'qetesi', damare: 0, unaza: 0 });
    merr({ ...NGJARJA, bien: 'z', avull: true, v: 'idea', p: 'ZZKK' });
    jest.advanceTimersByTime(BIE_MS + (SEKONDA_FRYMEZIMI + 2) * 1000);
    expect(llojet('rinis')).toHaveLength(1);
    expect(vendetTani()).toBe('ZZKK');
  });

  test('the drop of a done action does not end a Kremtim that is still on', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    merr({ ...NGJARJA, v: 'done', p: 'K' });
    jest.advanceTimersByTime(4000);
    merr({ ...NGJARJA, bien: 'D', p: 'KD' });
    expect(ndrysh()).toEqual(['done', 'pika D']);
    jest.advanceTimersByTime(7000);
    expect(gjendja()).toBe('today');
  });

  test('sentences that circle keep their place: the drop does not choose another one for the reader', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
    document.body.insertAdjacentHTML('beforeend', '<div class="stage reading"><div id="tags"><i class="tag" aria-pressed="true"></i><i class="tag" aria-pressed="false"></i></div></div>');
    const te = () => Array.from(document.querySelectorAll('#tags .tag')).map((x) => x.getAttribute('aria-pressed'));
    document.getElementById('own')!.addEventListener('submit', () => { document.querySelectorAll('#tags .tag').forEach((x, i) => x.setAttribute('aria-pressed', String(i === 1))); });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ' });
    expect(te()).toEqual(['true', 'false']);
    document.querySelector('.stage')!.classList.remove('reading');
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZZ' });
    expect(te()).toEqual(['false', 'true']);
  });

  // A page whose storage already holds something when the bridge comes, as after a restart.
  function nisMe(ruajtur: Record<string, string>, gati: boolean, fillimi?: FillimiISkenes, lexuar = 'interactive'): void {
    jest.useFakeTimers();
    faqeRe();
    Object.defineProperty(document, 'readyState', { get: () => lexuar, configurable: true });
    mesazhet = []; kliket = 0;
    (window as unknown as { __ndrysh: string[] }).__ndrysh = [];
    (window as unknown as { ReactNativeWebView: unknown }).ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
    for (const [k, v] of Object.entries(ruajtur)) localStorage.setItem(k, v);
    if (fillimi !== undefined) window.eval(skriptiIFillimit(fillimi, false));
    ngrite(gati);
    const m = document.createElement('input'); m.id = 'month'; m.value = '4'; document.body.appendChild(m);
    m.addEventListener('input', () => { muajt.push(m.value); });
    muajt = [];
    window.eval(ndertoSkriptinURes());
    jest.advanceTimersByTime(350);
  }
  let muajt: string[] = [];

  test('the sample ideas are gone before the page is ready, without a word from the app: under a place no ink is sent', () => {
    nisMe({}, false);
    expect(muajt).toEqual(['0']);
    expect(llojet('gati')).toEqual([]);
    document.querySelector('.app')!.classList.add('ready');
    jest.advanceTimersByTime(350);
    expect(llojet('gati')).toHaveLength(1);
    expect(muajt).toEqual(['0']);
  });

  test('nothing is touched while the page is still being read: the scene\'s own script has not run yet', () => {
    nisMe({ [CELESAT.baza]: 'away' }, false, undefined, 'loading');
    expect(muajt).toEqual([]);
    expect(ndrysh()).toEqual([]);
    Object.defineProperty(document, 'readyState', { get: () => 'interactive', configurable: true });
    document.dispatchEvent(new window.Event('DOMContentLoaded'));
    expect(muajt).toEqual(['0']);
    expect(ndrysh()).toEqual(['away']);
  });

  test('it does not wait for the whole page: the first picture, which chooses the land, comes before that', async () => {
    nisMe({ [CELESAT.baza]: 'away' }, false, undefined, 'loading');
    const lendet = document.createElement('div'); lendet.id = 'mats'; document.body.appendChild(lendet);
    await Promise.resolve();
    expect(ndrysh()).toEqual([]); // the list is there, the script has not filled it yet
    lendet.appendChild(document.createElement('button'));
    await Promise.resolve(); // the watcher is a microtask: right after the script, before the next frame
    expect(muajt).toEqual(['0']);
    expect(ndrysh()).toEqual(['away']);
  });

  test('a page that starts while the reader is away is ice from the start, by the scene\'s own control', () => {
    nisMe({ [CELESAT.baza]: 'away' }, false);
    expect(ndrysh()).toEqual(['away']);
    document.querySelector('.app')!.classList.add('ready');
    merr({ k: 'figura', baza: 'today', damare: 0, unaza: 0, tingulli: false }); // back after a book: it melts, the land too
    jest.advanceTimersByTime(350);
    expect(ndrysh()).toEqual(['away', 'today']);
  });

  test('what an older version left in the scene\'s key moves to the bridge\'s own', () => {
    nisMe({ [CELESAT.gjendja]: '"away"' }, true);
    expect(localStorage.getItem(CELESAT.gjendja)).toBeNull();
    expect(localStorage.getItem(CELESAT.baza)).toBe('away');
    expect(ndrysh()).toEqual(['away']);
  });

  const PIKAT: Vendi[] = ['koka', 'barku', 'koka', 'koka'];

  test('what the app knows is in place before the scene reads it: the same ink afterwards asks for no restart', () => {
    nisMe({ [CELESAT.idete]: JSON.stringify([{ t: 'x', r: 'K', ura: 1 }, { t: 'e imja', r: 'Z' }, { t: 'x', r: 'D', ura: 1 }]) }, true, { pikat: PIKAT, baza: 'pritje', damare: 2, unaza: 0 });
    expect(vendetTani()).toBe('ZKBKK'); // what the reader once wrote in the scene stays, first; then the app's drops, in their order
    expect(localStorage.getItem(CELESAT.damare)).toBe('2');
    expect(ndrysh()).toEqual(['away']);
    merr({ k: 'boja', p: 'KBKK' });
    merr({ k: 'figura', baza: 'away', damare: 2, unaza: 0, tingulli: false });
    jest.advanceTimersByTime(1000);
    expect(llojet('rinis')).toEqual([]);
  });

  // As a phone opens it: the script stands in the head of the scene's page, and the bridge may come only after the scene has started (Android).
  test('in the page\'s own head it sets the start without the bridge, before the first picture; the app\'s own page is never watched', async () => {
    jest.useFakeTimers();
    for (const neFaqe of [true, false]) {
      faqeRe();
      Object.defineProperty(document, 'readyState', { get: () => 'loading', configurable: true });
      (window as unknown as { __ndrysh: string[] }).__ndrysh = [];
      window.eval(skriptiIFillimit({ pikat: [], baza: 'pritje', damare: 0, unaza: 0 }, neFaqe));
      ngrite(false);
      const m = document.createElement('div'); m.id = 'mats'; m.innerHTML = '<button></button>'; document.body.appendChild(m);
      await Promise.resolve();
      expect(ndrysh()).toEqual(neFaqe ? ['away'] : []);
      expect(localStorage.getItem(CELESAT.baza)).toBe('away');
    }
  });

  test('what the app does not know yet stays as the page had it', () => {
    nisMe({ [CELESAT.idete]: JSON.stringify([{ t: 'x', r: 'K', ura: 1 }]), [CELESAT.damare]: '1', [CELESAT.baza]: 'away' }, true, null);
    expect(vendetTani()).toBe('K');
    expect(localStorage.getItem(CELESAT.damare)).toBe('1');
    expect(localStorage.getItem(CELESAT.baza)).toBe('away');
  });

  test('a scene that has already started is left alone: storage changed under it would hide the difference from the bridge', () => {
    nisMe({}, true);
    window.eval(skriptiIFillimit({ pikat: PIKAT, baza: 'pritje', damare: 3, unaza: 0 }, true));
    expect(localStorage.getItem(CELESAT.idete)).toBeNull();
    expect(localStorage.getItem(CELESAT.damare)).toBeNull();
    merr({ k: 'boja', p: 'KBKK' });
    jest.advanceTimersByTime(300);
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('before ready nothing is dispatched; the base is applied at ready', () => {
    nis(false);
    merr({ k: 'figura', baza: 'away', damare: 0, unaza: 0, tingulli: true });
    expect(ndrysh()).toEqual([]);
    expect(kliket).toBe(0);
    document.querySelector('.app')!.classList.add('ready');
    jest.advanceTimersByTime(350);
    expect(ndrysh()).toEqual(['away']);
    expect(kliket).toBe(1);
  });
});
