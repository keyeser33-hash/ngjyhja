// The in-page bridge run for real in jsdom against a stand-in for the scene's DOM (the scene's controls: #mood, #sound, and #own, its form for an
// idea of one's own, which lets a drop fall).
import { CELESAT, HAPI_I_PIKAVE_MS, PAS_PIKAVE_MS, ndertoSkriptinURes, skriptiIFillimit } from '../src/bota/ura';
import type { FillimiISkenes } from '../src/bota/ura';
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
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', { url: 'https://bota.ngjyhja.invalid/', runScripts: 'outside-only' });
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
    <select id="mood"><option value="today">t</option><option value="away">a</option><option value="idea">i</option><option value="done">d</option></select>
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
    merr({ k: 'figura', baza: 'away', damare: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away']);
    expect(localStorage.getItem(CELESAT.baza)).toBe('away');
    expect(localStorage.getItem(CELESAT.gjendja)).toBeNull(); // with it the land would stay ice after the figure has melted
    merr({ k: 'figura', baza: 'away', damare: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away']); // no repeated change
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    expect(localStorage.getItem(CELESAT.baza)).toBeNull();
    jest.advanceTimersByTime(1000);
    expect(llojet('rinis')).toHaveLength(0);
  });

  test('seams: one restart only when the number changed; ink + seams share it', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    jest.advanceTimersByTime(1000);
    expect(llojet('rinis')).toHaveLength(0);
    merr({ k: 'figura', baza: 'today', damare: 3, tingulli: false });
    merr({ k: 'boja', p: 'KKKKK' });
    merr({ k: 'tema', v: 'nate' });
    jest.advanceTimersByTime(1000);
    expect(localStorage.getItem(CELESAT.damare)).toBe('3');
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('sound: clicks only when the state differs', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    expect(kliket).toBe(0);
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: true });
    expect(kliket).toBe(1);
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: true });
    expect(kliket).toBe(1);
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    expect(kliket).toBe(2);
  });

  const NGJARJA = { k: 'ngjarja', bien: '', avull: false, ari: false, v: '', p: '', baza: 'today', damare: 0 };
  const vendetTani = () => (JSON.parse(localStorage.getItem(CELESAT.idete) ?? '[]') as { r: string }[]).map((x) => x.r).join('');
  const gjendja = () => (document.getElementById('mood') as HTMLSelectElement).value;

  test('a moment without drops plays once and the base comes back after its time plus a second', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    merr({ ...NGJARJA, v: 'done' });
    jest.advanceTimersByTime(1);
    expect(ndrysh()).toEqual(['done']);
    // the same figure arriving mid-moment does not cut it short
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    jest.advanceTimersByTime(9900);
    expect(ndrysh()).toEqual(['done']);
    jest.advanceTimersByTime(200);
    expect(ndrysh()).toEqual(['done', 'today']);
  });

  test('the ideas fall one after the other, the page is not started again, and the storage ends as the app\'s list', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0 });
    merr({ ...NGJARJA, bien: 'ZB', avull: true, v: 'idea', p: 'KZB' });
    // what the app says as soon as the event is on its way waits for its end
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: true });
    merr({ k: 'boja', p: 'KZB' });
    expect(ndrysh()).toEqual(['pika Z']);
    expect(kliket).toBe(0);
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS);
    expect(ndrysh()).toEqual(['pika Z', 'pika B']);
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS);
    expect(kliket).toBe(1);
    expect(vendetTani()).toBe('KZB');
    expect((JSON.parse(localStorage.getItem(CELESAT.idete)!) as { ura?: number }[]).every((x) => x.ura === 1)).toBe(true);
    expect(gjendja()).toBe('idea');
    jest.advanceTimersByTime(11000);
    expect(gjendja()).toBe('today');
    expect(llojet('rinis')).toEqual([]);
  });

  test('back after a pause: the figure stands in ice, the first drop melts it and lays one seam, and nothing starts again', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'pritje', damare: 1 });
    merr({ ...NGJARJA, bien: 'BK', avull: true, ari: true, v: 'idea', p: 'KBK', damare: 2 });
    merr({ k: 'figura', baza: 'today', damare: 2, tingulli: false });
    jest.advanceTimersByTime(30000);
    expect(ndrysh()).toEqual(['away', 'pika B', 'pika K', 'today']);
    expect(localStorage.getItem(CELESAT.damare)).toBe('2');
    expect(localStorage.getItem(CELESAT.baza)).toBeNull();
    expect(llojet('rinis')).toEqual([]);
  });

  test('the gold of the event is there already (the page started with it): no second seam', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 2 });
    merr({ ...NGJARJA, bien: 'B', avull: true, ari: true, v: 'idea', p: 'KB', damare: 2 });
    jest.advanceTimersByTime(30000);
    expect(localStorage.getItem(CELESAT.damare)).toBe('2');
    expect(ndrysh()).toEqual(['pika B', 'today']);
  });

  test('ice without new gold: the drop falls into water, no seam is laid, and the figure waits again afterwards', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'pritje', damare: 0 });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ', baza: 'away' });
    merr({ k: 'figura', baza: 'away', damare: 0, tingulli: false });
    jest.advanceTimersByTime(30000);
    expect(ndrysh()).toEqual(['away', 'today', 'pika Z', 'away']);
    expect(localStorage.getItem(CELESAT.damare)).toBe('0');
    expect(localStorage.getItem(CELESAT.baza)).toBe('away');
    expect(llojet('rinis')).toEqual([]);
  });

  test('a done action falls without steam, and the figure keeps its state, also in ice', () => {
    for (const baza of ['qetesi', 'pritje'] as const) {
      nisMe({}, true, { pikat: ['koka'], baza, damare: 0 });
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
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0 });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'done', p: 'KZ' });
    jest.advanceTimersByTime(HAPI_I_PIKAVE_MS + PAS_PIKAVE_MS - 1);
    expect(ndrysh()).toEqual(['pika Z']);
    jest.advanceTimersByTime(1);
    expect(ndrysh()).toEqual(['pika Z', 'done']);
    jest.advanceTimersByTime(9900);
    expect(gjendja()).toBe('done');
    jest.advanceTimersByTime(200);
    expect(gjendja()).toBe('today');
  });

  test('a second event while one is being shown, or while the page is about to start again, is not played over it', () => {
    nisMe({}, true, { pikat: ['koka'], baza: 'qetesi', damare: 0 });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ' });
    merr({ ...NGJARJA, bien: 'Z', avull: true, v: 'idea', p: 'KZ' });
    jest.advanceTimersByTime(5000);
    expect(ndrysh()).toEqual(['pika Z']);
    merr({ k: 'tema', v: 'nate' });
    merr({ ...NGJARJA, bien: 'B', avull: true, v: 'idea', p: 'KZB' });
    expect(ndrysh()).toEqual(['pika Z']);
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
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false }); // back after a book: it melts, the land too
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
    nisMe({ [CELESAT.idete]: JSON.stringify([{ t: 'x', r: 'K', ura: 1 }, { t: 'e imja', r: 'Z' }, { t: 'x', r: 'D', ura: 1 }]) }, true, { pikat: PIKAT, baza: 'pritje', damare: 2 });
    expect(vendetTani()).toBe('ZKBKK'); // what the reader once wrote in the scene stays, first; then the app's drops, in their order
    expect(localStorage.getItem(CELESAT.damare)).toBe('2');
    expect(ndrysh()).toEqual(['away']);
    merr({ k: 'boja', p: 'KBKK' });
    merr({ k: 'figura', baza: 'away', damare: 2, tingulli: false });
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
      window.eval(skriptiIFillimit({ pikat: [], baza: 'pritje', damare: 0 }, neFaqe));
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
    window.eval(skriptiIFillimit({ pikat: PIKAT, baza: 'pritje', damare: 3 }, true));
    expect(localStorage.getItem(CELESAT.idete)).toBeNull();
    expect(localStorage.getItem(CELESAT.damare)).toBeNull();
    merr({ k: 'boja', p: 'KBKK' });
    jest.advanceTimersByTime(300);
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('before ready nothing is dispatched; the base is applied at ready', () => {
    nis(false);
    merr({ k: 'figura', baza: 'away', damare: 0, tingulli: true });
    expect(ndrysh()).toEqual([]);
    expect(kliket).toBe(0);
    document.querySelector('.app')!.classList.add('ready');
    jest.advanceTimersByTime(350);
    expect(ndrysh()).toEqual(['away']);
    expect(kliket).toBe(1);
  });
});
