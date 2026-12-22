// The thoughts part of the bridge (uraMendimet.ts) run in a page against a stand-in for the scene's DOM: the five thoughts, the sentence in the
// sky, the reader's words under the body, the light, the long stroke, the first-time introduction, what the page keeps, and the script's syntax.
import { BAZA_URL, CELESAT, HUMBJA_E_RE_MS, ndertoSkriptinURes, skriptPerNativ, urdhriPerSkenen } from '../src/bota/ura';
import { BIE_MS, CELESI_I_DITES, CELESI_I_NJOHJES, GJATESIA_E_RRESHQITJES_TE_LIBRI, PRITJA_E_NJOHJES_MS, QENDRIMI_TE_LIBRI_MS } from '../src/bota/uraMendimet';
import { MENDIMET } from '../src/kontrata/mesazhet';
import type { EmriIMendimit, Mendimi, MesazhPerSkenen, Vendi, VendiITrupit } from '../src/kontrata/mesazhet';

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

type Msg = { t: string; [k: string]: unknown };
let mesazhet: Msg[] = [];
// What the scene itself heard: its own thought and tag listeners, and the page's click bubbling to the document.
let sceneKlik: string[] = [];
let sceneTag: number[] = [];
let escCount = 0;

function faqeRe(): void {
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', { url: BAZA_URL, runScripts: 'outside-only', pretendToBeVisual: true });
  window = dom.window;
  document = window.document;
  localStorage = window.localStorage;
  // The page's timers and clock are the test's fake ones.
  window.setTimeout = setTimeout; window.clearTimeout = clearTimeout; window.setInterval = setInterval; window.clearInterval = clearInterval; window.Date = Date;
  // jsdom has no PointerEvent; the bridge only builds one to cancel a stroke, so a plain stand-in with the same name is enough.
  window.PointerEvent = class extends window.Event {
    pointerId: number;
    constructor(tipi: string, o: { pointerId?: number } = {}) { super(tipi, { bubbles: true, cancelable: true }); this.pointerId = o.pointerId ?? 0; }
  };
}

// The page as the scene leaves it: five thoughts (the third is the book), four tags with their counts, four sentence places, the figure's circle.
function ngrite(klasa: string): void {
  document.body.innerHTML = `
    <div class="app ${klasa}">
      <div class="stage">
        <div class="bota">
          <div id="objs">
            <div class="obj" tabindex="-1"><span class="nm">Rruga</span></div>
            <div class="obj" tabindex="-1"><span class="nm">Biblioteka</span></div>
            <div class="obj book" tabindex="-1"><span class="nm">Libri</span></div>
            <div class="obj" tabindex="-1"><span class="nm">Thesari</span></div>
            <div class="obj" tabindex="-1"><span class="nm">Cilesimet</span></div>
          </div>
          <div id="tags">
            <div class="tag" aria-pressed="false"><b><em>0</em></b>Koka</div>
            <div class="tag" aria-pressed="false"><b><em>0</em></b>Zemra</div>
            <div class="tag" aria-pressed="false"><b><em>0</em></b>Barku</div>
            <div class="tag" aria-pressed="false"><b><em>0</em></b>Duart</div>
          </div>
          <div id="words"><div class="word"></div><div class="word"></div><div class="word"></div><div class="word"></div></div>
          <div id="leads"><svg><circle cx="50" cy="50" r="8"></circle></svg></div>
        </div>
      </div>
    </div>
    <select id="mood"><option value="today">t</option><option value="away">a</option></select>
    <button id="sound" aria-pressed="false"></button>
    <div id="p-gem"></div><div id="p-gemd"></div>`;
}

// The scene's own behaviour, kept small: ArrowUp lets the thoughts out and focuses the book, ArrowDown puts them away, Escape closes the
// sentences and any sheet. A tag touch chooses that place, lets its sentences circle and writes the scene's own words.
function sceneta(): void {
  document.addEventListener('keydown', (e: Event) => {
    const k = (e as KeyboardEvent).key;
    if (k === 'ArrowUp') { document.getElementById('objs')!.classList.add('open'); (document.querySelectorAll('.obj')[2] as HTMLElement).focus(); }
    if (k === 'ArrowDown') { document.getElementById('objs')!.classList.remove('open'); }
    if (k === 'Escape') {
      escCount++;
      document.querySelector('.stage')!.classList.remove('reading');
      document.querySelector('.app')!.classList.remove('sheeted');
    }
  });
  document.querySelectorAll('.obj').forEach((o) => o.addEventListener('click', () => sceneKlik.push(o.className)));
  document.addEventListener('click', (e) => sceneKlik.push((e.target as Element).className));
  document.querySelectorAll('#tags .tag').forEach((t, i) => t.addEventListener('click', () => {
    sceneTag.push(i);
    document.querySelectorAll('#tags .tag').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    t.setAttribute('aria-pressed', 'true');
    document.querySelector('.stage')!.classList.add('reading');
    document.getElementById('words')!.innerHTML = '<div class="word"></div>'.repeat(4);
  }));
}

function nis(klasa = 'ready'): void {
  jest.useFakeTimers();
  faqeRe();
  mesazhet = []; sceneKlik = []; sceneTag = []; escCount = 0;
  localStorage.clear();
  // A reader who has seen the thoughts before: no introduction by itself. The introduction tests remove the key.
  localStorage.setItem(CELESI_I_NJOHJES, '1');
  window.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  ngrite(klasa);
  sceneta();
  window.eval(ndertoSkriptinURes());
  jest.advanceTimersByTime(350);
}

afterEach(() => { jest.useRealTimers(); });

const llojet = (t: string) => mesazhet.filter((m) => m.t === t);
const ultimi = (t: string) => { const l = llojet(t); return l[l.length - 1]; };
const tick = (ms = 100) => { jest.advanceTimersByTime(ms); };
const obj = (i: number) => document.querySelectorAll('.obj')[i] as HTMLElement;
const tagu = (i: number) => document.querySelectorAll('#tags .tag')[i] as HTMLElement;
const drita = () => document.querySelector('.ngj-drita') as HTMLElement;
const qiell = () => document.querySelector('.ngj-qiell') as HTMLElement;
const fundi = () => document.querySelector('.ngj-fundi') as HTMLButtonElement;
const objs = () => document.getElementById('objs')!;
const stage = () => document.querySelector('.stage')!;
const app = () => document.querySelector('.app')!;
const fjalet = () => Array.from(document.querySelectorAll('#words .word')).map((w) => w.textContent);
const PRAGU = () => GJATESIA_E_RRESHQITJES_TE_LIBRI * window.innerHeight;

// A click as a touch (detail 1) or as the keyboard (detail 0).
function klik(el: Element, detail = 1): void {
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, detail }));
}

// The app's message goes through the same mapping as in the app, then into the bridge's own entry point.
function dergoNgaApp(m: MesazhPerSkenen): void {
  const u = urdhriPerSkenen(m);
  if (!u) throw new Error('the bridge refused a valid app message');
  window.__ngjyhjaUra.merr(u);
}

// A pointer event with the fields the bridge reads. Own properties, so the test sets the clock and the position.
function punter(tipi: string, x: number, y: number, koha: number): void {
  const e = new window.Event(tipi, { bubbles: true, cancelable: true });
  Object.defineProperties(e, { pointerId: { value: 1 }, clientX: { value: x }, clientY: { value: y }, timeStamp: { value: koha } });
  window.dispatchEvent(e);
}

// A press at (x1, y1), a move to (x2, y2), and a release after `pushim` ms.
function gjest(x2: number, y2: number, pushim: number, x1 = 200, y1 = 700): void {
  punter('pointerdown', x1, y1, 1000);
  punter('pointermove', x2, y2, 1010);
  punter('pointerup', x2, y2, 1010 + pushim);
}

function mendimet(emrat: Record<Mendimi, EmriIMendimit> = EMRAT, lesho = 'Lexo librin', mesimi = ''): void {
  dergoNgaApp({ t: 'mendimet', emrat, lesho, mesimi });
}

function trupi(vendet: Record<Vendi, VendiITrupit> = VENDET_E_PARA): void {
  dergoNgaApp({ t: 'trupi', vendet });
}

// The app has said what the figure is and the thoughts are named: the page is ready for touches.
function pret(): void {
  nis();
  mendimet();
  dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
}

const EMRAT: Record<Mendimi, EmriIMendimit> = {
  rruga: { emri: 'Rruga', poshte: '3 sot' },
  biblioteka: { emri: 'Biblioteka', poshte: '12 libra' },
  libri: { emri: 'Libri', poshte: '' },
  thesari: { emri: 'Thesari', poshte: '40%' },
  cilesimet: { emri: 'Cilesimet', poshte: '' },
};

const VENDET_E_PARA: Record<Vendi, VendiITrupit> = {
  koka: { fjalite: ['Fjalia e dyte', 'Fjalia e pare'], numri: 2, poshte: 'Dy fjali ne koke', veprimi: 'Hap Thesarin' },
  zemra: { fjalite: [], numri: 0, poshte: 'Ende asgje ne zemer', veprimi: '' },
  barku: { fjalite: ['Barku'], numri: 1, poshte: 'Nje fjali', veprimi: 'Hap Thesarin' },
  duart: { fjalite: [], numri: 0, poshte: '', veprimi: '' },
};

describe('the thoughts in a page', () => {
  test('writes the name, the percent line and the aria-label under each thought', () => {
    pret();
    expect(obj(0).querySelector('.nm')!.firstChild!.nodeValue).toBe('Rruga');
    expect(obj(0).querySelector('.nm small')!.textContent).toBe('3 sot');
    expect(obj(0).getAttribute('aria-label')).toBe('Rruga, 3 sot');
    expect(obj(3).querySelector('.nm small')!.textContent).toBe('40%');
    // a thought with no small line gets none, and its aria-label is the name alone
    expect(obj(2).querySelector('.nm small')).toBeNull();
    expect(obj(2).getAttribute('aria-label')).toBe('Libri');
  });

  test('writes the names again when the scene writes its own', async () => {
    pret();
    document.querySelectorAll('.obj .nm')[0].textContent = 'Teksti i skenes';
    await Promise.resolve();
    expect(obj(0).querySelector('.nm')!.firstChild!.nodeValue).toBe('Rruga');
    expect(obj(0).querySelector('.nm small')!.textContent).toBe('3 sot');
  });

  test('a name with markup stays letters, and a very long name is cut to the page limit', () => {
    nis();
    dergoNgaApp({
      t: 'mendimet',
      emrat: { ...EMRAT, libri: { emri: '<img src=x onerror="window.__xss=1">Libri', poshte: '' }, rruga: { emri: 'R'.repeat(400), poshte: '' } },
      lesho: '', mesimi: '',
    });
    expect(obj(2).querySelector('img')).toBeNull();
    expect(obj(2).querySelector('.nm')!.firstChild!.nodeValue!.startsWith('<img src=x')).toBe(true);
    expect(obj(0).querySelector('.nm')!.firstChild!.nodeValue!.length).toBe(160);
    expect(window.__xss).toBeUndefined();
  });

  test('before the app has said anything the page writes nothing: the names and the sky stay as they are, and no count stands beside a name', () => {
    nis();
    tick(100);
    expect(obj(0).querySelector('.nm')!.textContent).toBe('Rruga');
    expect(obj(0).getAttribute('aria-label')).toBeNull();
    expect(Array.from(document.querySelectorAll('#tags .tag b em')).map((e) => e.textContent)).toEqual(['', '', '', '']);
    expect(qiell().classList.contains('ngj-fsheh')).toBe(true);
  });

  test('the counts on the names show the places\' sentences, and nothing before they are known; a NaN count is none', async () => {
    pret();
    const numrat = () => Array.from(document.querySelectorAll('#tags .tag b em')).map((e) => e.textContent);
    expect(numrat()).toEqual(['', '', '', '']); // the scene's drops of ink are not the reader's count: nothing stands there until it is known
    document.querySelector('#tags .tag b em')!.textContent = '8'; // the scene writes its own count again
    await Promise.resolve();
    expect(numrat()[0]).toBe('');
    trupi();
    expect(numrat()).toEqual(['2', '0', '1', '0']);
    dergoNgaApp({ t: 'trupi', vendet: { ...VENDET_E_PARA, koka: { ...VENDET_E_PARA.koka, numri: NaN } } });
    expect(numrat()[0]).toBe('0');
  });

  test('a touch on each thought sends its place to the app, and the scene never hears the touch', () => {
    pret();
    for (const o of Array.from(document.querySelectorAll('.obj'))) klik(o);
    expect(llojet('hap')).toEqual(MENDIMET.map((cka) => ({ t: 'hap', cka })));
    expect(sceneKlik).toEqual([]);
  });

  test('the light lets the thoughts out and tells the app, then the light itself hides', () => {
    pret();
    klik(drita());
    tick(100);
    expect(objs().classList.contains('open')).toBe(true);
    expect(ultimi('dalja')).toEqual({ t: 'dalja', cka: 'mendimet' });
    expect(drita().classList.contains('ngj-fsheh')).toBe(true);
    expect(drita().getAttribute('aria-label')).toBe('Nxirr vendet');
  });

  test('after a touch the focus does not stay on the book; from the keyboard it does', () => {
    pret();
    klik(drita(), 0);
    expect(document.activeElement).toBe(obj(2));
    dergoNgaApp({ t: 'pusho' });
    klik(drita(), 1);
    expect(objs().classList.contains('open')).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });

  test('the page writes the words under the body, the first touch lets them circle, and the line under the feet says what the place holds', async () => {
    pret();
    trupi();
    klik(tagu(0));
    await Promise.resolve();
    tick(100);
    expect(sceneTag).toEqual([0]);
    expect(fjalet()).toEqual(['Fjalia e dyte', 'Fjalia e pare', '', '']);
    expect(fundi().querySelector('span')!.textContent).toBe('Dy fjali ne koke');
    expect(fundi().querySelector('u')!.textContent).toBe('Hap Thesarin');
    expect(llojet('hap')).toEqual([]);
  });

  test('the light stays while the sentences circle, and lets the thoughts out from there', () => {
    pret();
    trupi();
    klik(tagu(0));
    tick(200);
    expect(stage().classList.contains('reading')).toBe(true);
    expect(drita().classList.contains('ngj-fsheh')).toBe(false);
    klik(drita());
    expect(objs().classList.contains('open')).toBe(true);
  });

  test('the text size of the phone reaches the page as one number', () => {
    pret();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1.2 });
    expect(document.documentElement.style.getPropertyValue('--ngj-sh')).toBe('1.2');
  });

  test('a second touch on the same place sends it to the app and the scene does not hear it; the line under the feet opens it too', () => {
    pret();
    trupi();
    klik(tagu(0));
    klik(tagu(0));
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'koka' }]);
    expect(sceneTag).toEqual([0]);
    klik(tagu(0));
    klik(fundi());
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'koka' }, { t: 'hap', cka: 'koka' }]);
  });

  test('an empty place shows its line, the line cannot open anything, and nothing is sent', () => {
    pret();
    trupi();
    klik(tagu(1));
    klik(tagu(1));
    tick(100);
    expect(llojet('hap')).toEqual([]);
    expect(fundi().querySelector('span')!.textContent).toBe('Ende asgje ne zemer');
    expect(fundi().disabled).toBe(true);
  });

  test('with reduced motion the first touch on a place opens it', () => {
    nis();
    window.matchMedia = () => ({ matches: true });
    mendimet();
    trupi();
    klik(tagu(0));
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'koka' }]);
    expect(sceneTag).toEqual([]);
  });

  test('a sheet that opens over the figure is closed at once', async () => {
    pret();
    app().classList.add('sheeted');
    await Promise.resolve();
    expect(app().classList.contains('sheeted')).toBe(false);
    expect(escCount).toBe(1);
  });

  test('the sentence in the sky is text, never markup, even through the native script', () => {
    nis();
    const u = urdhriPerSkenen({
      t: 'qielli',
      fjalia: {
        teksti: '<img src=x onerror="window.__xss=1">Fjalia </script> e lexuesit',
        poshte: '</script><b>Thesari</b>', vendi: 'koka', hapet: true, etiketa: '<i>Etiketë</i>',
      },
    });
    if (!u) throw new Error('the bridge refused a valid sky message');
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    window.eval(skriptPerNativ(u));
    tick(100);
    const q = qiell();
    expect(q.querySelector('img')).toBeNull();
    expect(q.querySelectorAll('b')).toHaveLength(1);
    expect(q.querySelector('b')!.textContent).toBe('<img src=x onerror="window.__xss=1">Fjalia </script> e lexuesit');
    expect(q.querySelector('small')!.textContent).toBe('</script><b>Thesari</b>');
    expect(q.getAttribute('aria-label')).toBe('<i>Etiketë</i>');
    expect(q.classList.contains('ngj-fsheh')).toBe(false);
    expect(window.__xss).toBeUndefined();
  });

  test('a long sentence in the sky is cut by the app, and with no label its aria-label is the sentence', () => {
    nis();
    dergoNgaApp({ t: 'qielli', fjalia: { teksti: 'fjale '.repeat(80), poshte: '', vendi: null, hapet: false, etiketa: '' } });
    tick(100);
    const tekst = qiell().querySelector('b')!.textContent!;
    expect(tekst.length).toBeGreaterThan(0);
    expect(tekst.length).toBeLessThanOrEqual(124);
    expect(qiell().getAttribute('aria-label')).toBe(tekst);
  });

  test('null hides the sky; a sentence shows it; hapet false shows it but a touch does nothing; hapet true sends the sky', () => {
    nis();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick(100);
    expect(qiell().classList.contains('ngj-fsheh')).toBe(true);
    dergoNgaApp({ t: 'qielli', fjalia: { teksti: 'Fjali', poshte: '', vendi: null, hapet: false, etiketa: 'Fjali' } });
    tick(100);
    expect(qiell().classList.contains('ngj-fsheh')).toBe(false);
    klik(qiell());
    expect(llojet('hap')).toEqual([]);
    dergoNgaApp({ t: 'qielli', fjalia: { teksti: 'Fjali', poshte: '', vendi: null, hapet: true, etiketa: 'Fjali' } });
    klik(qiell());
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'qielli' }]);
    dergoNgaApp({ t: 'qielli', fjalia: null });
    tick(100);
    expect(qiell().classList.contains('ngj-fsheh')).toBe(true);
  });

  test('the light is hidden in 3D-less mode even with the figure in front', () => {
    nis('nogl');
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick(100);
    expect(drita().classList.contains('ngj-fsheh')).toBe(true);
  });

  test('the page says whether the sky is bright, as the data-theme says, and only when it changes', () => {
    nis();
    tick(100);
    const dritat = () => llojet('drita').map((m) => m.ndritur);
    expect(dritat()).toEqual([false]);
    document.documentElement.setAttribute('data-theme', 'light');
    tick(100);
    expect(dritat()).toEqual([false, true]);
    document.documentElement.setAttribute('data-theme', 'dark');
    tick(100);
    expect(dritat()).toEqual([false, true, false]);
    tick(500);
    expect(dritat()).toEqual([false, true, false]);
  });
});

describe('the long stroke up', () => {
  test('a stroke past 26% of the height that rests for 110 ms opens the book', () => {
    pret();
    gjest(200, 700 - (PRAGU() + 20), QENDRIMI_TE_LIBRI_MS);
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'libri' }]);
  });

  test('a stroke that stops short of 26% of the height sends nothing', () => {
    pret();
    gjest(200, 700 - (PRAGU() - 20), QENDRIMI_TE_LIBRI_MS + 50);
    expect(llojet('hap')).toEqual([]);
  });

  test('a quick flick past the height, released before 110 ms, sends nothing', () => {
    pret();
    gjest(200, 700 - (PRAGU() + 20), QENDRIMI_TE_LIBRI_MS - 10);
    expect(llojet('hap')).toEqual([]);
  });

  test('a stroke that comes back down before it lets go sends nothing', () => {
    pret();
    punter('pointerdown', 200, 700, 1000);
    punter('pointermove', 200, 700 - (PRAGU() + 20), 1010);
    punter('pointermove', 200, 700, 1100);
    punter('pointerup', 200, 700, 1300);
    expect(llojet('hap')).toEqual([]);
  });

  test('a sideways stroke sends nothing even when it is long enough upward', () => {
    pret();
    gjest(200 + 2 * (PRAGU() + 20), 700 - (PRAGU() + 20), QENDRIMI_TE_LIBRI_MS + 10);
    expect(llojet('hap')).toEqual([]);
  });

  test('a cancelled stroke sends nothing and puts the book back', () => {
    pret();
    punter('pointerdown', 200, 700, 1000);
    punter('pointermove', 200, 700 - (PRAGU() + 20), 1010);
    tick(180);
    expect(app().classList.contains('ngj-liber')).toBe(true);
    punter('pointercancel', 200, 480, 1300);
    expect(llojet('hap')).toEqual([]);
    expect(app().classList.contains('ngj-liber')).toBe(false);
  });

  test('while the stroke is out the book says what letting go does, and says its own name again after', () => {
    pret();
    punter('pointerdown', 200, 700, 1000);
    punter('pointermove', 200, 700 - (PRAGU() + 20), 1010);
    expect(app().classList.contains('ngj-liber')).toBe(false); // still flicking: nothing is promised yet
    tick(180);
    expect(app().classList.contains('ngj-liber')).toBe(true);
    expect(obj(2).classList.contains('cue')).toBe(true);
    expect(obj(2).querySelector('.nm')!.textContent).toBe('Lexo librin');
    punter('pointerup', 200, 480, 1200);
    expect(app().classList.contains('ngj-liber')).toBe(false);
    expect(obj(2).querySelector('.nm')!.textContent).toBe('Libri');
  });

  test('what the words promise, letting go does: they come only once the pause is long enough', () => {
    for (const pas of [0, 20, 60, QENDRIMI_TE_LIBRI_MS - 10, QENDRIMI_TE_LIBRI_MS, QENDRIMI_TE_LIBRI_MS + 30]) {
      pret();
      punter('pointerdown', 200, 700, 1000);
      punter('pointermove', 200, 700 - (PRAGU() + 20), 1010);            // quick
      punter('pointermove', 200, 700 - (PRAGU() + 22), 1100);            // slow from here on
      punter('pointermove', 200, 700 - (PRAGU() + 23), 1100 + pas);
      const premtuar = app().classList.contains('ngj-liber');
      punter('pointerup', 200, 700 - (PRAGU() + 23), 1100 + pas + 2);
      if (premtuar) expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'libri' }]);
      expect(premtuar).toBe(pas >= QENDRIMI_TE_LIBRI_MS);
    }
  });

  // A finger on the way up: `px` in `ms`, one event every 16 ms, as a phone sends them.
  const ngjit = (px: number, ms: number): number => {
    punter('pointerdown', 200, 700, 1000);
    const hapa = Math.round(ms / 16);
    for (let i = 1; i <= hapa; i++) punter('pointermove', 200, 700 - (px * i) / hapa, 1000 + 16 * i);
    return 1000 + 16 * hapa;
  };

  test('a long quick flick never opens the book nor promises it, however far it goes', () => {
    pret();
    const t = ngjit(600, 300);
    expect(app().classList.contains('ngj-liber')).toBe(false);
    punter('pointerup', 200, 100, t + 8);
    expect(llojet('hap')).toEqual([]);
  });

  test('a slow stroke without any pause opens the book: the words were there before the finger left', () => {
    pret();
    const t = ngjit(PRAGU() + 120, 700);
    expect(app().classList.contains('ngj-liber')).toBe(true);
    punter('pointerup', 200, 400, t + 8);
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'libri' }]);
  });

  test('a stroke that already turns the figure never opens the book', () => {
    pret();
    app().classList.add('turning');
    gjest(200, 700 - (PRAGU() + 20), QENDRIMI_TE_LIBRI_MS + 200);
    expect(llojet('hap')).toEqual([]);
  });

  test('without motion the words stand under the feet, because the book does not come forward', () => {
    pret();
    window.matchMedia = () => ({ matches: true });
    punter('pointerdown', 200, 700, 1000);
    punter('pointermove', 200, 700 - (PRAGU() + 20), 1010);
    tick(180);
    expect(fundi().textContent).toBe('Lexo librin');
    expect(fundi().classList.contains('ngj-fsheh')).toBe(false);
    punter('pointerup', 200, 480, 1300);
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'libri' }]);
  });

  test('a tap right after a drag opens nothing for 350 ms', () => {
    pret();
    punter('pointerdown', 100, 400, 1000);
    punter('pointermove', 160, 400, 1010);
    punter('pointerup', 160, 400, 1020);
    klik(obj(3));
    klik(drita());
    expect(llojet('hap')).toEqual([]);
    expect(objs().classList.contains('open')).toBe(false);
    tick(349);
    klik(obj(3));
    expect(llojet('hap')).toEqual([]);
    tick(1);
    klik(obj(3));
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'thesari' }]);
  });

  test('while the figure is not in front no stroke is listened to; once it is in front again the stroke works', () => {
    pret();
    dergoNgaApp({ t: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    gjest(200, 700 - (PRAGU() + 20), QENDRIMI_TE_LIBRI_MS + 10);
    expect(llojet('hap')).toEqual([]);
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    gjest(200, 700 - (PRAGU() + 20), QENDRIMI_TE_LIBRI_MS + 10);
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'libri' }]);
  });
});

describe('the figure going back and the first-time introduction', () => {
  test('when the figure is not in front, everything hides and what is out closes', () => {
    pret(); trupi();
    klik(drita());
    klik(tagu(0));
    tick(100);
    expect(objs().classList.contains('open')).toBe(true);
    dergoNgaApp({ t: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    expect(document.documentElement.classList.contains('ngj-mbi')).toBe(true);
    expect(objs().classList.contains('open')).toBe(false);
    expect(stage().classList.contains('reading')).toBe(false);
    expect(Array.from(document.querySelectorAll('style')).map((s) => s.textContent).join('')).toContain('.ngj-mbi .objs');
  });

  test('the back button (pusho) puts the thoughts and the sentences away, and nothing is out afterwards', () => {
    pret(); trupi();
    klik(drita());
    klik(tagu(0));
    tick(100);
    expect(ultimi('dalja')).toEqual({ t: 'dalja', cka: 'mendimet' });
    dergoNgaApp({ t: 'pusho' });
    tick(100);
    expect(objs().classList.contains('open')).toBe(false);
    expect(stage().classList.contains('reading')).toBe(false);
    expect(ultimi('dalja')).toEqual({ t: 'dalja', cka: 'asgje' });
    expect(llojet('hap')).toEqual([]);
  });

  test('the first time the thoughts come out by themselves, after the wait, and the page then keeps the key', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    mendimet(EMRAT, 'Lexo librin', 'Prek nje gjest');
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    jest.advanceTimersByTime(PRITJA_E_NJOHJES_MS - 1);
    expect(objs().classList.contains('open')).toBe(false);
    jest.advanceTimersByTime(1);
    expect(objs().classList.contains('open')).toBe(true);
    expect(localStorage.getItem(CELESI_I_NJOHJES)).toBe('1');
    expect(ultimi('dalja')).toEqual({ t: 'dalja', cka: 'mendimet' });
  });

  test('the line under the feet gives the first-time words, and they go after nine seconds', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    mendimet(EMRAT, 'Lexo librin', 'Prek nje gjest');
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    jest.advanceTimersByTime(PRITJA_E_NJOHJES_MS);
    tick(100);
    expect(fundi().querySelector('span')!.textContent).toBe('Prek nje gjest');
    tick(9000);
    expect(fundi().classList.contains('ngj-fsheh')).toBe(true);
  });

  test('after the first time nothing opens by itself again', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick(PRITJA_E_NJOHJES_MS + 100);
    expect(objs().classList.contains('open')).toBe(true);
    dergoNgaApp({ t: 'pusho' });
    dergoNgaApp({ t: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick(PRITJA_E_NJOHJES_MS + 1000);
    expect(objs().classList.contains('open')).toBe(false);
  });

  test('a touch before the introduction only puts it off: it comes after the finger has left', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    mendimet();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    jest.advanceTimersByTime(PRITJA_E_NJOHJES_MS - 500);
    punter('pointerdown', 200, 400, 1000);
    jest.advanceTimersByTime(3000);
    expect(objs().classList.contains('open')).toBe(false);
    punter('pointerup', 200, 400, 4000);
    jest.advanceTimersByTime(PRITJA_E_NJOHJES_MS);
    expect(objs().classList.contains('open')).toBe(true);
  });

  test('an introduction cut short by a restart of the page is given again by the next page', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    mendimet();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    jest.advanceTimersByTime(PRITJA_E_NJOHJES_MS + 100);
    expect(localStorage.getItem(CELESI_I_NJOHJES)).toBe('1');
    dergoNgaApp({ t: 'figura', baza: 'qetesi', damare: 2, unaza: 0, tingulli: false });
    expect(localStorage.getItem(CELESI_I_NJOHJES)).toBeNull();
  });

  test('while drops fall into the body the introduction waits, and comes when they are done', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    mendimet();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    window.__ngjyhjaUra.luan = true;
    tick(PRITJA_E_NJOHJES_MS + 100);
    expect(objs().classList.contains('open')).toBe(false);
    window.__ngjyhjaUra.luan = false;
    tick(PRITJA_E_NJOHJES_MS);
    expect(objs().classList.contains('open')).toBe(true);
  });

  test('no introduction begins on a page that is about to be replaced', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    mendimet();
    dergoNgaApp({ t: 'figura', baza: 'qetesi', damare: 2, unaza: 0, tingulli: false });
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    jest.advanceTimersByTime(PRITJA_E_NJOHJES_MS + 100);
    expect(objs().classList.contains('open')).toBe(false);
    expect(localStorage.getItem(CELESI_I_NJOHJES)).toBeNull();
  });

  test('a page that already holds the key never opens the thoughts by itself', () => {
    nis();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick(PRITJA_E_NJOHJES_MS + 1000);
    expect(objs().classList.contains('open')).toBe(false);
  });

  test('the introduction waits while the figure is not in front, and the wait starts again when it is', () => {
    nis();
    localStorage.removeItem(CELESI_I_NJOHJES);
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick(1000);
    dergoNgaApp({ t: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    tick(PRITJA_E_NJOHJES_MS + 1000);
    expect(objs().classList.contains('open')).toBe(false);
    expect(localStorage.getItem(CELESI_I_NJOHJES)).toBeNull();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    jest.advanceTimersByTime(PRITJA_E_NJOHJES_MS - 1);
    expect(objs().classList.contains('open')).toBe(false);
    jest.advanceTimersByTime(1);
    expect(objs().classList.contains('open')).toBe(true);
  });
});

describe('what the page may not do by itself', () => {
  const humb = () => { const c = document.createElement('canvas'); document.body.appendChild(c); const s = jest.fn(); c.addEventListener('webglcontextlost', s); c.dispatchEvent(new window.Event('webglcontextlost', { cancelable: true })); return s; };

  test('it never makes the phone vibrate: that is the app\'s setting', () => {
    const v = jest.fn(() => true);
    jest.useFakeTimers();
    faqeRe();
    window.navigator.vibrate = v;
    ngrite('ready');
    window.eval(ndertoSkriptinURes());
    expect(window.navigator.vibrate(8)).toBe(false);
    expect(v).not.toHaveBeenCalled();
  });

  test('going back leads to the figure\'s own address, not through a history the page may not have', () => {
    pret();
    window.location.hash = 'fleta';
    window.history.back();
    expect(window.location.hash).toBe('#sot');
  });

  test('when the phone takes the graphics away the app opens the page again; the scene never reloads itself', () => {
    pret();
    const skena = humb();
    expect(skena).not.toHaveBeenCalled();
    expect(llojet('rinis-pret')).toHaveLength(1);
    jest.advanceTimersByTime(250);
    expect(llojet('rinis')).toHaveLength(1);
    expect(localStorage.getItem(CELESAT.lehte)).toBeNull();
  });

  test('the second time in one day it comes back light', () => {
    pret();
    localStorage.setItem(CELESAT.humbja, new Date().toDateString());
    humb();
    expect(localStorage.getItem(CELESAT.lehte)).toBe('1');
    jest.advanceTimersByTime(250);
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('the light version comes back the same way; losing the graphics again within a minute it gives way to the list', () => {
    pret();
    localStorage.setItem(CELESAT.lehte, '1');
    expect(humb()).not.toHaveBeenCalled(); // the scene would wait for the phone and draw one empty colour
    jest.advanceTimersByTime(250);
    expect(llojet('rinis')).toHaveLength(1);
    expect(llojet('gabim')).toEqual([]);

    // the next page, half a minute later
    const u = localStorage.getItem(CELESAT.humbjaMs) as string;
    pret();
    localStorage.setItem(CELESAT.lehte, '1'); localStorage.setItem(CELESAT.humbjaMs, u);
    jest.advanceTimersByTime(30_000);
    humb();
    jest.advanceTimersByTime(300);
    expect(llojet('rinis')).toEqual([]);
    expect(mesazhet.filter((m) => m.t === 'rinis-pret' || m.t === 'gabim').map((m) => m.t)).toEqual(['rinis-pret', 'gabim']); // covered first, so the app hears an error of a figure that is opening
  });

  test('losing it once more after a long while is a new start, not an error', () => {
    pret();
    localStorage.setItem(CELESAT.lehte, '1'); localStorage.setItem(CELESAT.humbjaMs, String(Date.now() - HUMBJA_E_RE_MS - 1));
    humb();
    jest.advanceTimersByTime(250);
    expect(llojet('gabim')).toEqual([]);
    expect(llojet('rinis')).toHaveLength(1);
  });

  test('without the reader\'s sentences no empty words circle: the touch goes to the app, which says what is wrong', () => {
    pret();
    klik(tagu(1));
    expect(sceneTag).toEqual([]);
    expect(llojet('hap')).toEqual([{ t: 'hap', cka: 'zemra' }]);
  });
});

describe('what the page keeps', () => {
  test('the reader\'s names, titles, sentences and lines are never in localStorage', () => {
    nis();
    mendimet({ ...EMRAT, libri: { emri: 'Libri SEKRET', poshte: 'poshte SEKRET' } }, 'Lexo SEKRET', 'Mesim SEKRET');
    dergoNgaApp({ t: 'qielli', fjalia: { teksti: 'Fjali SEKRET', poshte: 'Poshte SEKRET', vendi: 'koka', hapet: true, etiketa: 'Etiketa SEKRET' } });
    trupi({ ...VENDET_E_PARA, koka: { fjalite: ['Fjalia SEKRET e dyte'], numri: 1, poshte: 'SEKRET', veprimi: 'SEKRET' } });
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    klik(drita());
    klik(tagu(0));
    tick(100);
    punter('pointerdown', 200, 700, 1000);
    punter('pointermove', 200, 700 - (PRAGU() + 20), 1010);
    tick(100);
    punter('pointerup', 200, 480, 1200);
    const parat: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      parat.push(k, localStorage.getItem(k) ?? '');
    }
    expect(localStorage.length).toBeGreaterThan(0);
    for (const p of parat) expect(p).not.toMatch(/SEKRET|Fjali|Lexo|Mesim|Libri|Poshte|Etiketa/);
  });
});

// The script without its comments and without the contents of its strings, so that words in those do not count as code.
function kodiBosh(s: string): string {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    const d = s[i + 1];
    if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const j = s.indexOf('*/', i + 2); i = j < 0 ? s.length : j + 2; out += ' '; continue; }
    if (c === '"' || c === "'") {
      i++;
      while (i < s.length && s[i] !== c) { if (s[i] === '\\') i++; i++; }
      i++;
      out += '""';
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

// jsdom lays nothing out: the scene's circle gets a place by hand, so the light has somewhere to stand.
function vendosRrethin(): void {
  (document.querySelector('#leads circle') as unknown as { getBoundingClientRect: () => object }).getBoundingClientRect = () => ({ left: 192, top: 292, width: 16, height: 16 });
}

describe('the light over the head holds the day', () => {
  const SOT = '2026-12-22';
  const madhesia = () => Number(drita().style.getPropertyValue('--sa'));
  const madhesiaBosh = () => { dergoNgaApp({ t: 'dita', pjesa: 0, sot: '', etiketa: '' }); return madhesia(); };

  test('it shows what it last showed, then grows to the minutes of today, and its words say them', () => {
    pret();
    localStorage.setItem(CELESI_I_DITES, `${SOT}|0.25`);
    dergoNgaApp({ t: 'dita', pjesa: 0.25, sot: SOT, etiketa: '' });
    const para = madhesia();
    dergoNgaApp({ t: 'dita', pjesa: 0.5, sot: SOT, etiketa: 'Sot 15 nga 30 minuta' });
    expect(madhesia()).toBe(para);
    expect(drita().getAttribute('data-d')).toBe('0');
    expect(drita().getAttribute('aria-label')).toBe('Nxirr vendet. Sot 15 nga 30 minuta');
    tick(450);
    expect(madhesia()).toBeGreaterThan(para);
    expect(drita().classList.contains('ngj-mbush')).toBe(false);
    expect(localStorage.getItem(CELESI_I_DITES)).toBe(`${SOT}|0.5`); // the page remembers it: the app may be closed before the next time
  });

  test('on a new day, or when the page kept something else, it starts from the small light', () => {
    for (const v of ['2026-12-21|0.9', `${SOT}|shume`, `${SOT}|7`, 'x']) {
      pret();
      const bosh = madhesiaBosh();
      localStorage.setItem(CELESI_I_DITES, v);
      dergoNgaApp({ t: 'dita', pjesa: 0.5, sot: SOT, etiketa: '' });
      expect(madhesia()).toBe(bosh);
    }
  });

  test('the surface, not the width, follows the minutes: half a day adds half of the surface', () => {
    pret();
    const siperfaqja = (pjesa: number) => { dergoNgaApp({ t: 'dita', pjesa, sot: SOT, etiketa: '' }); tick(450); return madhesia() ** 2; };
    const bosh = siperfaqja(0), gjysma = siperfaqja(0.5), plot = siperfaqja(1);
    expect(plot).toBeCloseTo(1, 2);
    expect(bosh).toBeGreaterThan(0.15);
    expect(gjysma - bosh).toBeCloseTo(plot - gjysma, 2);
  });

  test('at the goal the ring turns gold and lets one wave out, only at the moment it is reached', () => {
    pret();
    localStorage.setItem(CELESI_I_DITES, `${SOT}|0.8`);
    dergoNgaApp({ t: 'dita', pjesa: 1, sot: SOT, etiketa: '' });
    expect(drita().getAttribute('data-d')).toBe('0');
    tick(450);
    expect(drita().getAttribute('data-d')).toBe('1');
    expect(drita().classList.contains('ngj-mbush')).toBe(true);
    // the same day later, also in a new page: full from the start, no second wave
    const kujtesa = localStorage.getItem(CELESI_I_DITES)!;
    pret();
    localStorage.setItem(CELESI_I_DITES, kujtesa);
    dergoNgaApp({ t: 'dita', pjesa: 1, sot: SOT, etiketa: '' });
    tick(1000);
    expect(drita().getAttribute('data-d')).toBe('1');
    expect(drita().classList.contains('ngj-mbush')).toBe(false);
  });

  test('a new message while the last one is still waiting replaces it', () => {
    pret();
    dergoNgaApp({ t: 'dita', pjesa: 1, sot: SOT, etiketa: '' });
    dergoNgaApp({ t: 'dita', pjesa: 0.2, sot: SOT, etiketa: '' });
    tick(1000);
    expect(drita().getAttribute('data-d')).toBe('0');
    expect(drita().classList.contains('ngj-mbush')).toBe(false);
  });

  test('a page without a number for the day keeps the small light of every morning', () => {
    pret();
    expect(drita().hasAttribute('data-d')).toBe(false);
    expect(drita().getAttribute('aria-label')).toBe('Nxirr vendet');
  });
});

describe('a drop falls from the light into the crown', () => {
  const pikat = () => document.querySelectorAll('.ngj-pike');
  const lesho = (r: string) => { const ra = jest.fn(); window.__ngjyhjaUra.pika(r, ra); return ra; };

  // From the app's message to the scene's form, with the real light: the whole way of one idea.
  test('an idea told by the app falls first, then enters the scene by its own form, and the page keeps the app\'s list', () => {
    pret();
    document.body.insertAdjacentHTML('beforeend', `<form id="own"><input id="own-text">${['K', 'Z', 'B', 'D'].map((r) => `<input type="radio" name="reg" value="${r}" id="reg-${r}">`).join('')}</form>`);
    const hyne: string[] = [];
    document.getElementById('own')!.addEventListener('submit', (e) => { e.preventDefault(); hyne.push((document.querySelector('input[name=reg]:checked') as HTMLInputElement).value); });
    vendosRrethin();
    tick(100);
    dergoNgaApp({ t: 'ngjarja', bien: [{ vendi: 'barku', mbetet: true }], avull: true, ari: false, castja: 'frymezim', pas: { pikat: ['koka', 'barku'], baza: 'qetesi', damare: 0, unaza: 0 } });
    expect(llojet('luan')).toEqual([{ t: 'luan', cka: 'ngjarja' }]);
    expect(pikat()).toHaveLength(1);
    tick(BIE_MS - 1);
    expect(hyne).toEqual([]);
    tick(1);
    expect(hyne).toEqual(['B']);
    expect(pikat()).toHaveLength(0);
    tick(1000);
    expect((JSON.parse(localStorage.getItem(CELESAT.idete)!) as { r: string }[]).map((x) => x.r)).toEqual(['K', 'B']);
  });

  test('while a finger turns the figure the drops wait, and fall one after the other when it has left; a place that opens meanwhile keeps the event new', () => {
    pret();
    vendosRrethin();
    tick(100);
    const NGJ: MesazhPerSkenen = { t: 'ngjarja', bien: [{ vendi: 'barku', mbetet: false }, { vendi: 'koka', mbetet: false }], avull: false, ari: false, castja: null, pas: { pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 } };
    punter('pointerdown', 200, 400, 1000); punter('pointermove', 260, 405, 1010);
    dergoNgaApp(NGJ);
    tick(3000);
    expect([llojet('luan'), pikat().length]).toEqual([[], 0]);
    dergoNgaApp({ t: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    punter('pointerup', 260, 405, 4000);
    tick(3000);
    expect(llojet('luan')).toEqual([]);
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick(400);
    dergoNgaApp(NGJ);
    expect([llojet('luan').length, pikat().length]).toEqual([1, 1]);
    punter('pointerdown', 200, 400, 9000); punter('pointermove', 260, 405, 9010);
    tick(4000);
    expect(pikat()).toHaveLength(0); // the second one waits
    punter('pointerup', 260, 405, 13000);
    tick(400);
    expect(pikat()).toHaveLength(1);
  });

  test('it wears the colour of its place, falls, goes away and only then the scene hears of it', () => {
    pret();
    vendosRrethin();
    tick(100);
    const ra = lesho('D');
    expect(pikat()).toHaveLength(1);
    expect((pikat()[0] as HTMLElement).style.getPropertyValue('--c')).toBe(drita().style.getPropertyValue('--c'));
    expect(pikat()[0].getAttribute('aria-hidden')).toBe('true');
    expect(drita().classList.contains('ngj-lesho')).toBe(true);
    tick(BIE_MS - 1);
    expect(ra).not.toHaveBeenCalled();
    tick(1);
    expect(ra).toHaveBeenCalledTimes(1);
    expect(pikat()).toHaveLength(0);
    expect(drita().classList.contains('ngj-lesho')).toBe(false);
  });

  test('where nothing can be seen falling it says so and draws nothing: no motion wanted, thoughts out, a place that is not one', () => {
    pret();
    vendosRrethin();
    tick(100);
    const jo = (r: string) => { const ra = jest.fn(); expect(window.__ngjyhjaUra.pika(r, ra)).toBe(false); tick(BIE_MS); expect(ra).not.toHaveBeenCalled(); expect(pikat()).toHaveLength(0); };
    jo('X');
    klik(drita());
    tick(100);
    jo('K');
    dergoNgaApp({ t: 'pusho' });
    tick(100);
    window.matchMedia = () => ({ matches: true });
    jo('K');
  });

  test('before the light has a place nothing is drawn in the corner of the page', () => {
    nis();
    expect(window.__ngjyhjaUra.pika('K', jest.fn())).toBe(false);
    expect(pikat()).toHaveLength(0);
  });
});

describe('the generated script is ES5', () => {
  const s = ndertoSkriptinURes();

  test('has no backtick and no template placeholder', () => {
    expect(s).not.toContain('`');
    expect(s).not.toContain('${');
  });

  test('has no arrow function, no let, no const and no class in its code (comments and strings aside)', () => {
    const kodi = kodiBosh(s);
    expect(kodi).not.toContain('=>');
    expect(kodi).not.toMatch(/\b(let|const|class)\b/);
    expect(kodi).not.toContain('...');
  });

  test('parses with new Function', () => {
    expect(() => new Function(s)).not.toThrow();
  });
});
