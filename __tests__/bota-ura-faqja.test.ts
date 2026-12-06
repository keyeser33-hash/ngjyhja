// The in-page bridge run for real in jsdom against a stand-in for the scene's DOM (the scene's controls: #mood, #sound, #p-gem, #p-gemd).
import { CELESAT, ndertoSkriptinURes } from '../src/bota/ura';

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

  test('base mood: live #mood change and the storage key, no restart', () => {
    nis();
    merr({ k: 'figura', baza: 'away', damare: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away']);
    expect(localStorage.getItem(CELESAT.gjendja)).toBe('"away"');
    merr({ k: 'figura', baza: 'away', damare: 0, tingulli: false });
    expect(ndrysh()).toEqual(['away']); // no repeated change
    merr({ k: 'figura', baza: 'today', damare: 0, tingulli: false });
    expect(localStorage.getItem(CELESAT.gjendja)).toBeNull();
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
