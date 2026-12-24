// The stone and the water under a finger (rule 140), in a page against a stand-in for the scene's DOM. Where they are was measured on the real
// scene (the comment at ZONA_E_GURIT).
import { BAZA_URL, ndertoSkriptinURes, urdhriPerSkenen } from '../src/bota/ura';
import type { MesazhPerBoten } from '../src/bota/ura';
import { CELESI_I_NJOHJES, GJATESIA_E_RRESHQITJES_TE_LIBRI, KOHA_E_ARIT_MS } from '../src/bota/uraMendimet';
import type { Vendi, VendiITrupit } from '../src/kontrata/mesazhet';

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
function dergoNgaApp(m: MesazhPerBoten): void {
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


// The place of a point given in the scene's own units, as the bridge places the stone and the water on the screen.
function pika(u: number, v: number): [number, number] {
  const w = window.innerWidth, h = window.innerHeight, k = Math.min(w / 320, (h * 0.66) / 400);
  return [w / 2 + u * k, Math.max(250 * k + 12, h / 2) + v * k];
}
let ora = 1000;
function prek(u: number, v: number, o: { zgjat?: number; levizje?: number; objektiv?: Element; sceneBen?: () => void } = {}): void {
  const [x, y] = pika(u, v);
  const bej = (tipi: string, dx: number, t: number) => {
    const e = new window.Event(tipi, { bubbles: true, cancelable: true });
    Object.defineProperties(e, { pointerId: { value: 1 }, clientX: { value: x + dx }, clientY: { value: y }, timeStamp: { value: t } });
    (o.objektiv ?? window).dispatchEvent(e);
  };
  ora += 1000;
  bej('pointerdown', 0, ora);
  if (o.levizje) bej('pointermove', o.levizje, ora + 10);
  bej('pointerup', o.levizje ?? 0, ora + (o.zgjat ?? 80));
  o.sceneBen?.();   // the scene answers the same touch after the bridge has seen it
  tick(200);
}

const ARI: MesazhPerBoten = {
  t: 'ari', guri: { teksti: 'Guri yt: ende ujë.', veprimi: 'Hape te Sot' }, unaza: { teksti: '2 unaza ari: 2 libra që mbarove.', veprimi: 'Hape te Historia' },
  damari: { teksti: 'Damari i artë: u ktheve pas një pauze.', veprimi: 'Hape te Historia' },
};
const VENDET_BOSH = Object.fromEntries((['koka', 'zemra', 'barku', 'duart'] as Vendi[]).map((v) => [v, { fjalite: [], numri: 0, poshte: `Ende asnjë fjali (${v}).`, veprimi: '' }])) as unknown as Record<Vendi, VendiITrupit>;
function gati(ari: MesazhPerBoten = ARI, klasa = 'ready'): void {
  nis(klasa);
  dergoNgaApp({ t: 'trupi', vendet: VENDET_BOSH });
  dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
  dergoNgaApp(ari);
  tick();
}
const rreshti = () => (fundi().classList.contains('ngj-fsheh') ? '' : fundi().textContent);
const hapjet = () => llojet('hapAri').map((m) => m.ku);
const veAri = (x = 700) => tick(x);

describe('a touch on the stone or on the water', () => {
  test('the stone says its line, and a touch on the line opens Sot', () => {
    gati();
    prek(0, 200);
    expect(rreshti()).toBe('Guri yt: ende ujë.Hape te Sot');
    expect(hapjet()).toEqual([]);   // the first touch only says
    veAri(); klik(fundi()); tick();
    expect(hapjet()).toEqual(['sot']);
    expect(rreshti()).toBe('');
  });

  test('the water, under the stone and beside it, says the rings and opens Historia', () => {
    for (const [u, v] of [[0, 270], [-190, 180], [180, 240]]) {
      gati();
      prek(u, v);
      expect(rreshti()).toBe('2 unaza ari: 2 libra që mbarove.Hape te Historia');
      veAri(); klik(fundi());
      expect(hapjet()).toEqual(['historia']);
    }
  });

  test('a second touch while the line stands names the seams, a third goes back; without seams it stays', () => {
    gati();
    prek(0, 200); prek(0, 200);
    expect(rreshti()).toContain('Damari i artë');
    veAri(); klik(fundi());
    expect(hapjet()).toEqual(['historia']);
    gati({ ...ARI, damari: null });
    prek(0, 200); prek(0, 200);
    expect(rreshti()).toContain('Guri yt');
  });

  test('the line leaves by itself', () => {
    gati();
    prek(0, 200);
    tick(KOHA_E_ARIT_MS + 200);
    expect(rreshti()).toBe('');
  });

  test('the body, the sky and the far sides say nothing about the gold', () => {
    gati();
    for (const [u, v] of [[0, -140], [0, 0], [0, 140], [100, 100], [0, -220], [-190, 40]]) {
      prek(u, v);
      expect(rreshti()).toBe('');
    }
  });

  test('a touch the figure takes for a place stays a touch on the body', () => {
    gati();
    prek(0, 200, { sceneBen: () => tagu(3).click() });
    expect(rreshti()).not.toContain('Guri yt');
    gati();   // a place without ink only pulses
    prek(0, 200, { sceneBen: () => tagu(1).classList.add('pulse') });
    expect(rreshti()).toBe('Ende asnjë fjali (zemra).');
  });

  test('a drag, a long press, a button, and a touch that only puts something away say nothing', () => {
    gati();
    prek(0, 200, { levizje: 40 });
    prek(0, 200, { zgjat: 700 });
    prek(0, 200, { objektiv: drita() });
    expect(rreshti()).toBe('');
    stage().classList.add('reading');
    prek(0, 200, { sceneBen: () => stage().classList.remove('reading') });
    expect(rreshti()).toBe('');
    objs().classList.add('open');
    prek(0, 200, { sceneBen: () => objs().classList.remove('open') });
    expect(rreshti()).toBe('');
  });

  test('with a sheet over the figure a touch does nothing, and the line that stood is put away', () => {
    gati();
    prek(0, 200);
    dergoNgaApp({ t: 'perpara', aktiv: false, siper: 0, poshte: 0, shkalla: 1 });
    prek(0, 200);
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    tick();
    expect(rreshti()).toBe('');
  });

  test('before the app has told what the gold is, nothing is said', () => {
    nis();
    dergoNgaApp({ t: 'perpara', aktiv: true, siper: 0, poshte: 0, shkalla: 1 });
    prek(0, 200);
    expect(rreshti()).toBe('');
  });
});
