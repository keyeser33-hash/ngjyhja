// The in-page bridge run for real in jsdom against a stand-in for the scene's DOM (the scene's controls: #mood, #sound, #p-gem, #p-gemd).
import { CELESAT, ndertoSkriptinURes, skriptiIFillimit } from '../src/bota/ura';
import type { FillimiISkenes } from '../src/bota/ura';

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
    <div id="p-gem"></div><div id="p-gemd"></div>`;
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
  test('reports ready, and the stone once from the plaque', async () => {
    nis();
    expect(llojet('gati')).toHaveLength(1);
    document.getElementById('p-gem')!.textContent = 'Ujë dhe safir.';
    document.getElementById('p-gemd')!.textContent = 'Sepse Koka kryeson.';
    await Promise.resolve(); // the MutationObserver callback is a microtask
    jest.advanceTimersByTime(400);
    expect(llojet('guri')).toEqual([{ t: 'guri', emri: 'Ujë dhe safir.', pershkrimi: 'Sepse Koka kryeson.' }]);
    jest.advanceTimersByTime(2000);
    expect(llojet('guri')).toHaveLength(1);
    document.getElementById('p-gemd')!.textContent = 'Tani Zemra.';
    await Promise.resolve();
    jest.advanceTimersByTime(400);
    expect(llojet('guri')).toHaveLength(2);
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
    merr({ k: 'boja', n: { K: 5, Z: 0, B: 0, D: 0 } });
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

  test('a moment plays once and the base comes back after its time plus a second', () => {
    nis();
    merr({ k: 'figura', baza: 'away', damare: 0, tingulli: false });
    merr({ k: 'castja', v: 'done' });
    expect(ndrysh()).toEqual(['away', 'done']);
    // the base arriving mid-moment does not cut it short
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away', 'done']);
    jest.advanceTimersByTime(9900);
    expect(ndrysh()).toEqual(['away', 'done']);
    jest.advanceTimersByTime(200);
    expect(ndrysh()).toEqual(['away', 'done', 'today']);
    expect(localStorage.getItem(CELESAT.castja)).toBeNull();
  });

  test('a Kremtim wins over a running Frymëzim, never the other way', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    merr({ k: 'castja', v: 'idea' });
    merr({ k: 'castja', v: 'done' });
    merr({ k: 'castja', v: 'idea' });
    expect(ndrysh()).toEqual(['idea', 'done']);
  });

  test('a moment during a pending restart waits in storage with an expiry, and is not played now', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 2, tingulli: false });
    merr({ k: 'castja', v: 'idea' });
    expect(ndrysh()).toEqual([]);
    const c = JSON.parse(localStorage.getItem(CELESAT.castja) as string);
    expect(c.l).toBe('idea');
    expect(c.ska - Date.now()).toBeGreaterThan(29000);
    expect(c.ska - Date.now()).toBeLessThanOrEqual(30000);
  });

  test('a moment already playing when a restart is requested is kept for the next page', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    merr({ k: 'castja', v: 'idea' });
    expect(ndrysh()).toEqual(['idea']);
    expect(localStorage.getItem(CELESAT.castja)).toBeNull();
    // the seams change right after (same visit): the page will be replaced, so the moment must survive it
    merr({ k: 'figura', baza: 'today', damare: 1, tingulli: false });
    const c = JSON.parse(localStorage.getItem(CELESAT.castja) as string);
    expect(c.l).toBe('idea');
    expect(c.ska - Date.now()).toBeGreaterThan(29000);
    jest.advanceTimersByTime(300);
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('a waiting Kremtim is never replaced by a Frymëzim', () => {
    nis();
    merr({ k: 'figura', baza: 'today', damare: 3, tingulli: false });   // restart pending
    merr({ k: 'castja', v: 'done' });
    merr({ k: 'castja', v: 'idea' });
    expect(JSON.parse(localStorage.getItem(CELESAT.castja) as string).l).toBe('done');
  });

  test('a stored moment plays after the next ready, then is deleted; an expired one is dropped', () => {
    jest.useFakeTimers();
    faqeRe();
    mesazhet = []; kliket = 0;
    (window as unknown as { __ndrysh: string[] }).__ndrysh = [];
    delete (window as unknown as { __ngjyhjaUra?: unknown }).__ngjyhjaUra;
    (window as unknown as { ReactNativeWebView: unknown }).ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
    localStorage.setItem(CELESAT.castja, JSON.stringify({ l: 'done', ska: Date.now() + 10000 }));
    ngrite(true);
    window.eval(ndertoSkriptinURes());
    jest.advanceTimersByTime(350);
    // it waits for the app to say what the figure is (base and sound), then plays
    expect(ndrysh()).toEqual([]);
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    expect(ndrysh()).toEqual(['done']);
    expect(localStorage.getItem(CELESAT.castja)).toBeNull();

    const vjeter = JSON.stringify({ l: 'done', ska: Date.now() - 1 });
    faqeRe();
    (window as unknown as { __ndrysh: string[] }).__ndrysh = [];
    (window as unknown as { ReactNativeWebView: unknown }).ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
    localStorage.setItem(CELESAT.castja, vjeter);
    ngrite(true);
    window.eval(ndertoSkriptinURes());
    jest.advanceTimersByTime(350);
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    expect(ndrysh()).toEqual([]);
    expect(localStorage.getItem(CELESAT.castja)).toBeNull();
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
    if (fillimi) window.eval(skriptiIFillimit(fillimi, false));
    ngrite(gati);
    const m = document.createElement('input'); m.id = 'month'; m.value = '4'; document.body.appendChild(m);
    m.addEventListener('input', () => { muajt.push(m.value); });
    document.body.appendChild(document.createElement('form')).id = 'own';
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

  const BOJA = { koka: 3 / 12, zemra: 0, barku: 1 / 12, duart: 0 };
  const vendet = () => (JSON.parse(localStorage.getItem(CELESAT.idete) ?? '[]') as { r: string }[]).map((x) => x.r).join('');

  test('what the app knows is in place before the scene reads it: the same ink afterwards asks for no restart', () => {
    nisMe({ [CELESAT.idete]: JSON.stringify([{ t: 'x', r: 'K', ura: 1 }, { t: 'e imja', r: 'Z' }, { t: 'x', r: 'D', ura: 1 }]) }, true, { boja: BOJA, figura: { baza: 'pritje', damare: 2 } });
    expect(vendet()).toBe('KZKKB'); // the reader's own entry stays, the bridge's follow the counts
    expect(localStorage.getItem(CELESAT.damare)).toBe('2');
    expect(ndrysh()).toEqual(['away']);
    merr({ k: 'boja', n: { K: 3, Z: 0, B: 1, D: 0 } });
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
      window.eval(skriptiIFillimit({ boja: null, figura: { baza: 'pritje', damare: 0 } }, neFaqe));
      ngrite(false);
      const m = document.createElement('div'); m.id = 'mats'; m.innerHTML = '<button></button>'; document.body.appendChild(m);
      await Promise.resolve();
      expect(ndrysh()).toEqual(neFaqe ? ['away'] : []);
      expect(localStorage.getItem(CELESAT.baza)).toBe('away');
    }
  });

  test('what the app does not know yet stays as the page had it', () => {
    nisMe({ [CELESAT.idete]: JSON.stringify([{ t: 'x', r: 'K', ura: 1 }]), [CELESAT.damare]: '1', [CELESAT.baza]: 'away' }, true, { boja: null, figura: null });
    expect(vendet()).toBe('K');
    expect(localStorage.getItem(CELESAT.damare)).toBe('1');
    expect(localStorage.getItem(CELESAT.baza)).toBe('away');
  });

  test('a scene that has already started is left alone: storage changed under it would hide the difference from the bridge', () => {
    nisMe({}, true);
    window.eval(skriptiIFillimit({ boja: BOJA, figura: { baza: 'pritje', damare: 3 } }, true));
    expect(localStorage.getItem(CELESAT.idete)).toBeNull();
    expect(localStorage.getItem(CELESAT.damare)).toBeNull();
    merr({ k: 'boja', n: { K: 3, Z: 0, B: 1, D: 0 } });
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
