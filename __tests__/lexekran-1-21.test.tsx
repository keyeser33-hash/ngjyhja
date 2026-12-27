// The reader screen in 1.21.0, with a stand-in for the page: the two ends of a book, "E mbarova", the panel, the closing card, the list of ideas,
// a sentence caught twice, the way out of a bad file, and what is stored while someone reads.
import React, { act } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockHost: any = null;
const mockDergesat: any[] = [];
jest.mock('../src/lexuesi/Host', () => {
  const R = require('react');
  return { Host: (p: any) => { mockHost = p; R.useImperativeHandle(p.ref, () => ({ dergo: (m: any) => mockDergesat.push(m) }), []); return null; } };
});
jest.mock('../src/lexuesi/skedaret', () => ({ ngarkoFaqen: async () => '<html></html>' }));
jest.mock('../src/lexuesi/zgjuar', () => ({ krijoEkraninZgjuar: () => ({ nis: () => undefined, shenje: () => undefined, ndalo: () => undefined }) }));
jest.mock('../src/kontrata/dridhja', () => ({ dridh: async () => undefined }));
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
let mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 }; // jsdom gives no window and no text size
jest.mock('react-native-web/dist/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));
jest.mock('react-native-web/dist/cjs/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
const EPUB = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.alloc(26), Buffer.from('mimetypeapplication/epub+zip')]).toString('base64');
const PDF = Buffer.from('%PDF-1.7 prova').toString('base64');
// Sizes, which jsdom does not give either: the advice beside the pill waits for both heights.
const LARTESITE: Record<string, number> = { 'shiriti-kapjes': 72, 'keshilla-vendi': 100, 'zona-librit': 510, '': 600 };
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return LARTESITE[this.dataset.testid ?? ''] ?? 0; } });
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 390 });
  (window as any).ResizeObserver = class { cb: any; constructor(cb: any) { this.cb = cb; } observe(target: any) { this.cb([{ target }]); } unobserve() { /* nothing */ } disconnect() { /* nothing */ } };
}
const TANI = '2026-12-23T09:00:00.000Z';
const MESUAR = { kapjaUMesua: TANI };
const IDE = { id: 'i1', liberId: 'L', vendi: 'zemra', teksti: 'Drita që lë ndezur.', shenimi: null, cfi: 'z', faqja: null, kapur: '2026-12-01T10:00:00.000Z' };

function depo(o: { lloji?: 'epub' | 'pdf'; poz?: any; idete?: any[]; pref?: any; liber?: any } = {}): any {
  const lloji = o.lloji ?? 'epub';
  const gj: any = { poz: o.poz ?? null, idete: o.idete ?? [], pref: { tingulli: false, dridhjet: true, hapatEPare: 'x', figura: null, ...(o.pref ?? MESUAR) }, seancat: [], lexuar: [], ndryshuar: [], ideteTeGjitha: 0 };
  const liber = { id: 'L', titulli: 'Meditime', autori: null, lloji, skedari: 'x', faqeGjithsej: lloji === 'pdf' ? 200 : null, mbaruar: null, ...o.liber };
  return {
    gj, liber,
    merrPreferencat: async () => ({ ...gj.pref }), ndryshoPreferencat: async (n: any) => { gj.pref = { ...gj.pref, ...n }; return gj.pref; },
    listoLibrat: async () => [{ liber, pozicioni: gj.poz }],
    merrPozicionin: async () => gj.poz, ruajPozicionin: async (p: any) => { gj.poz = p; },
    merrCilesimet: async () => ({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100 }), ruajCilesimet: async () => undefined,
    lexoSkedarin: async () => (lloji === 'pdf' ? PDF : EPUB),
    listoIdete: async (f?: any) => { if (!f) gj.ideteTeGjitha += 1; return gj.idete.map((ide: any) => ({ ide, titulliLibrit: 'Meditime' })); },
    shtoIde: async (i: any) => { const ide = { id: `r${gj.idete.length + 1}`, shenimi: null, kapur: new Date().toISOString(), ...i }; gj.idete.push(ide); return ide; },
    ndryshoIden: async (id: string, n: any) => { gj.ndryshuar.push([id, n]); gj.idete = gj.idete.map((x: any) => (x.id === id ? { ...x, ...n } : x)); return gj.idete.find((x: any) => x.id === id); },
    ndryshoShenimin: async (id: string, t: string) => { gj.idete = gj.idete.map((x: any) => (x.id === id ? { ...x, shenimi: t } : x)); },
    fshiIde: async (id: string) => { gj.idete = gj.idete.filter((x: any) => x.id !== id); },
    ruajSeancen: async (s: any) => { gj.seancat.push(s); },
    shenoTeLexuar: async (id: string, kur: any) => { gj.lexuar.push([id, kur]); liber.mbaruar = kur; },
  };
}

let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const kaloShpejt = async (ms: number) => { await act(async () => { jest.advanceTimersByTime(ms); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const thote = async (m: any) => { await act(async () => { mockHost.onMesazh(JSON.stringify(m)); }); await kalo(); };
const gjej = (id: string) => kutia.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const etiketa = (t: string) => kutia.querySelector<HTMLElement>(`[aria-label="${t}"]`);
const kliko = async (e: HTMLElement | null, cfare: string) => { if (!e) throw new Error(`mungon ${cfare}: ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const prek = (id: string) => kliko(gjej(id), id);
const vendi = (cfi: string, perqind: number, o: any = {}) => ({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi, perqind, faqeGjithsej: null, ...o });
const faqe = (n: number, o: any = {}) => ({ t: 'pozicioni', lloji: 'pdf', faqja: n, cfi: null, perqind: (n - 1) / 199, faqeGjithsej: 200, ...o });
const zgjedhja = { t: 'zgjedhja', teksti: IDE.teksti, faqja: null, cfi: 'z', kuti: { x: 30, y: 200, w: 120, h: 44 } };

async function vizato(d: any, o: any = {}) {
  mockDergesat.length = 0; mockThene.length = 0;
  const { EkraniLexuesi } = require('../src/lexuesi/EkraniLexuesi'), { createRoot } = require('react-dom/client');
  kutia = document.body.appendChild(document.createElement('div'));
  rrenja = createRoot(kutia);
  await act(async () => { rrenja.render(<EkraniLexuesi depo={d} liberId="L" onMbyll={() => undefined} {...o} />); });
  await kalo(60);
}
async function hap(d: any, o: any = {}) {
  await vizato(d, o);
  await thote({ t: 'faqja_gati' });
  await thote({ t: 'gati', lloji: d.liber.lloji, faqeGjithsej: null });
  mockDergesat.length = 0;
  return d;
}

ueb('lexuesi 1.21.0', () => {
  beforeEach(() => {
    mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 };
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.spyOn(AppState, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.useFakeTimers({ now: new Date(TANI) });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); });
  const zbehur = (id: string) => Number(getComputedStyle(gjej(id)!).opacity || 1) < 1;

  describe('the two ends of a book', () => {
    test('a page button with no page that way says so on the screen for a few seconds, and looks spent meanwhile', async () => {
      await hap(depo());
      await thote(vendi('k0', 0, { fillestar: true }));
      expect(zbehur('btn-mbrapa')).toBe(false);
      await prek('btn-mbrapa'); await thote({ t: 'skaj', drejt: 'mbrapa' });
      expect([gjej('njoftimi-vogel')?.textContent, zbehur('btn-mbrapa'), zbehur('btn-para')]).toEqual(['Je te fillimi i librit.', true, false]);
      expect(gjej('btn-mbrapa')!.getAttribute('aria-disabled')).not.toBe('true'); // still a button: the page knows its edge
      expect(mockThene.at(-1)).toBe('Je te fillimi i librit.');
      await kalo(4200);
      expect([gjej('njoftimi-vogel'), zbehur('btn-mbrapa')]).toEqual([null, false]);
    });
    test('the line goes with the next page, and does not stand over a pill', async () => {
      await hap(depo());
      await thote(vendi('k0', 0, { fillestar: true })); await thote({ t: 'skaj', drejt: 'mbrapa' });
      await thote(vendi('k1', 0.02));
      expect(gjej('njoftimi-vogel')).toBeNull();
      await thote({ t: 'skaj', drejt: 'mbrapa' }); await thote(zgjedhja);
      expect([gjej('njoftimi-vogel'), gjej('shiriti-kapjes') !== null]).toEqual([null, true]);
    });
    test('a PDF dims the button at its first and last page from the start', async () => {
      await hap(depo({ lloji: 'pdf' }));
      await thote(faqe(1, { fillestar: true }));
      expect([zbehur('btn-mbrapa'), zbehur('btn-para')]).toEqual([true, false]);
      await thote(faqe(200));
      expect([zbehur('btn-mbrapa'), zbehur('btn-para')]).toEqual([false, true]);
      await prek('btn-para');
      expect(mockDergesat).toContainEqual({ t: 'faqja', drejt: 'para' });
    });
    test('at the end of a book that is not marked: "E mbarova", stored once, and said', async () => {
      const d = await hap(depo());
      await thote(vendi('k9', 0.99)); await thote(vendi('k10', 1)); await thote({ t: 'skaj', drejt: 'para' });
      expect(mockThene.at(-1)).toBe('Je te fundi i librit. E mbarova: butoni poshtë');
      await prek('btn-e-mbarova');
      expect(d.gj.lexuar).toEqual([]); // the second of two quick touches on the edge of the page is not an answer
      await kalo(500); await prek('btn-e-mbarova');
      expect(d.gj.lexuar).toEqual([['L', expect.stringMatching(/^2026-12-23T09:/)]]);
      expect([gjej('njoftimi-vogel')?.textContent, gjej('btn-e-mbarova')]).toEqual(['«Meditime» u shënua si i lexuar.', null]);
      expect(mockThene.at(-1)).toBe('«Meditime» u shënua si i lexuar.');
      await thote({ t: 'skaj', drejt: 'para' });
      expect([gjej('njoftimi-vogel')?.textContent, gjej('btn-e-mbarova')]).toEqual(['Je te fundi i librit.', null]);
    });
    test('not after a jump to the last page, and not for a book already marked', async () => {
      await hap(depo({ poz: { liberId: 'L', faqja: null, cfi: 'k1', perqind: 0.07, ndryshuar: TANI } }));
      await thote(vendi('k1', 0.07, { fillestar: true })); await thote(vendi('fund', 1, { kercim: 'shko' })); await thote({ t: 'skaj', drejt: 'para' });
      expect([gjej('njoftimi-vogel')?.textContent, gjej('btn-e-mbarova')]).toEqual(['Je te fundi i librit.', null]);
      await act(async () => { rrenja.unmount(); }); kutia.remove();
      await hap(depo({ liber: { mbaruar: TANI } }));
      await thote(vendi('k9', 1)); await thote({ t: 'skaj', drejt: 'para' });
      expect(gjej('btn-e-mbarova')).toBeNull();
    });
    test('"E mbarova" stands outside the quarters of the page that turn it: one more touch on the edge marks nothing', async () => {
      await hap(depo());
      await thote(vendi('k9', 1)); await thote({ t: 'skaj', drejt: 'para' });
      const b = gjej('btn-e-mbarova')!, karta = gjej('njoftimi-vogel')!, stili = getComputedStyle(b);
      // under the line, in the middle of a card with the same room at both sides
      expect([b.parentElement, b.previousElementSibling, stili.alignSelf]).toEqual([karta, gjej('njoftimi-vogel-teksti'), 'center']);
      expect([getComputedStyle(karta).left, getComputedStyle(karta).paddingLeft]).toEqual([getComputedStyle(karta).right, getComputedStyle(karta).paddingRight]);
      // the narrowest phone with the largest letters (the web build draws "E mbarova" 71 px wide)
      expect(18 + 8 + 2 * parseFloat(stili.paddingLeft) + 2 + 71 * 1.3).toBeLessThanOrEqual(320 / 2);
    });
    test('a mark that is not stored says so, and the button stays', async () => {
      const d = depo(); d.shenoTeLexuar = async () => { throw new Error('plot'); };
      await hap(d);
      await thote(vendi('k9', 1)); await thote({ t: 'skaj', drejt: 'para' }); await kalo(500); await prek('btn-e-mbarova');
      expect(gjej('gabim-mbarimit')?.textContent).toBe('Libri nuk u shënua. Provo përsëri.');
      await kalo(5000);
      expect(gjej('btn-e-mbarova')).not.toBeNull();
    });
  });

  describe('the closing card', () => {
    async function deriTeKarta(d: any, perqind: number, o: any = {}) {
      await hap(d, o);
      await kaloShpejt(70_000); await thote(vendi('b', perqind)); await prek('btn-mbaro');
      expect(gjej('karta-seances')).not.toBeNull();
    }
    test('from 95% it offers "E mbarova"; once touched it says that the book is marked', async () => {
      const d = depo();
      await deriTeKarta(d, 0.94);
      expect(gjej('btn-e-mbarova')).toBeNull();
      await act(async () => { rrenja.unmount(); }); kutia.remove();
      await deriTeKarta(d, 0.95);
      await prek('btn-e-mbarova');
      expect([d.gj.lexuar.length, gjej('btn-e-mbarova'), gjej('seanca-mbarimi')?.textContent]).toEqual([1, null, '«Meditime» u shënua si i lexuar.']);
    });
    test('a mark that is not stored keeps the card and says so', async () => {
      const d = depo(); d.shenoTeLexuar = async () => { throw new Error('plot'); };
      await deriTeKarta(d, 1);
      await prek('btn-e-mbarova');
      expect(gjej('karta-seances')?.textContent).toContain('Libri nuk u shënua.');
      expect(gjej('btn-e-mbarova')).not.toBeNull();
    });
    test('"Vazhdo leximin" goes back to the page where they stopped, with a session of its own: no time counted twice', async () => {
      const d = depo(), onMbyll = jest.fn();
      await deriTeKarta(d, 0.2, { onMbyll });
      await prek('btn-vazhdo-leximin'); await kalo(60);
      expect([gjej('karta-seances'), onMbyll.mock.calls.length]).toEqual([null, 0]);
      await thote({ t: 'faqja_gati' });
      expect(mockDergesat.at(-1)).toMatchObject({ t: 'hap', nga: { cfi: 'b' } });
      await thote({ t: 'gati', lloji: 'epub', faqeGjithsej: null }); await thote(vendi('b', 0.2, { fillestar: true }));
      await kaloShpejt(65_000); await thote(vendi('c', 0.3)); await prek('btn-mbaro');
      const sipasIdse = new Map(d.gj.seancat.map((s: any) => [s.id, s]));
      expect(sipasIdse.size).toBe(2);
      const [e1, e2] = [...sipasIdse.values()] as any[];
      expect(Date.parse(e2.filloi)).toBeGreaterThanOrEqual(Date.parse(e1.mbaroi));
      expect([e1.sekonda >= 70 && e1.sekonda < 75, e2.sekonda >= 65 && e2.sekonda < 70]).toEqual([true, true]);
    });
    test('after a jump that is not reading yet it opens the page that was on the screen, with the way back beside it', async () => {
      const d = depo({ poz: { liberId: 'L', faqja: null, cfi: 'k1', perqind: 0.16, ndryshuar: TANI } });
      await hap(d);
      await thote(vendi('k1', 0.16, { fillestar: true })); await kaloShpejt(70_000);
      await thote(vendi('k60', 0.61, { kercim: 'shko' })); await prek('btn-mbaro'); await prek('btn-vazhdo-leximin'); await kalo(60);
      await thote({ t: 'faqja_gati' });
      expect(mockDergesat.at(-1)).toMatchObject({ t: 'hap', nga: { cfi: 'k60' } });
      await thote({ t: 'gati', lloji: 'epub', faqeGjithsej: null }); await thote(vendi('k60', 0.61, { fillestar: true })); await kalo(1100);
      expect([gjej('vendi')?.textContent, gjej('btn-kthimi')?.textContent, d.gj.poz.cfi]).toEqual(['61%', 'Kthehu te 16%', 'k1']);
      await thote(vendi('k61', 0.62)); await kalo(1100); // a chapter they chose, and one page turned: that is reading
      expect(d.gj.poz.cfi).toBe('k61');
      // the next time it is the saved place again, with nothing to go back to
      await thote(vendi('k62', 0.63)); await thote(vendi('k63', 0.64)); await kaloShpejt(65_000); await thote(vendi('k64', 0.65)); await prek('btn-mbaro'); await prek('btn-vazhdo-leximin'); await kalo(60);
      await thote({ t: 'faqja_gati' });
      expect([mockDergesat.at(-1).nga, gjej('btn-kthimi')]).toEqual([expect.objectContaining({ cfi: 'k64' }), null]);
    });
    test('the card for the very first sentence comes once: the reading after "Vazhdo leximin" is an ordinary one, without the empty strip', async () => {
      const d = depo({ pref: {} }), onMbyll = jest.fn();
      await hap(d, { onMbyll, onFigura: () => undefined });
      await thote(vendi('k0', 0, { fillestar: true })); await thote(zgjedhja); await prek('kap-zemra');
      expect(gjej('rripi')).not.toBeNull(); // it stays, empty, so that the book does not move under the finger
      await prek('btn-mbaro');
      expect(gjej('btn-shiko-piken')).not.toBeNull();
      await prek('btn-vazhdo-leximin'); await kalo(60);
      await thote({ t: 'faqja_gati' }); await thote({ t: 'gati', lloji: 'epub', faqeGjithsej: null }); await thote(vendi('k0', 0, { fillestar: true }));
      expect(gjej('rripi')).toBeNull();
      await thote({ ...zgjedhja, teksti: 'Tjetër fjali.', cfi: 'y' }); await prek('kap-koka'); await prek('btn-mbaro');
      expect([d.gj.idete.length, gjej('karta-seances'), onMbyll.mock.calls.length]).toEqual([2, null, 1]);
    });
    test('a reading that is not stored keeps its card: "Vazhdo leximin" would forget it', async () => {
      const d = depo(); d.ruajSeancen = async () => { throw new Error('plot'); };
      await deriTeKarta(d, 0.2);
      await prek('btn-vazhdo-leximin'); await kalo(60);
      expect(gjej('karta-seances')?.textContent).toContain('Leximi nuk u ruajt.');
      d.ruajSeancen = async (s: any) => { d.gj.seancat.push(s); };
      await prek('btn-vazhdo-leximin'); await kalo(60);
      expect([gjej('karta-seances'), d.gj.seancat.length]).toEqual([null, 1]);
    });
  });

  test('the Aa panel goes with a touch on the page, which turns nothing, and with a page turn', async () => {
    await hap(depo({ lloji: 'pdf' }));
    await thote(faqe(2));
    await prek('btn-aa');
    expect([gjej('paneli-pamjes') !== null, gjej('paneli-pamjes')?.textContent?.includes('Hiq anët e bardha')]).toEqual([true, true]);
    await prek('perdja-e-panelit');
    expect([gjej('paneli-pamjes'), gjej('perdja-e-panelit'), mockDergesat]).toEqual([null, null, []]);
    await prek('btn-aa'); await prek('btn-zmadho');
    await thote(faqe(2)); // a new size reports the place again: the panel stays under the finger
    expect(gjej('paneli-pamjes')).not.toBeNull();
    await prek('btn-para');
    expect([gjej('paneli-pamjes'), mockDergesat.at(-1)]).toEqual([null, { t: 'faqja', drejt: 'para' }]);
  });

  describe('a sentence caught before', () => {
    test('chosen again for its own place: nothing is written, and the notice has nothing to undo', async () => {
      const d = await hap(depo({ idete: [IDE] }));
      await thote(vendi('k0', 0, { fillestar: true })); await thote(zgjedhja); await prek('kap-zemra');
      expect([d.gj.idete, d.gj.ndryshuar]).toEqual([[IDE], []]);
      expect([gjej('njoftimi-titulli')?.textContent, gjej('btn-zhbej')]).toEqual(['Është tashmë te Zemra', null]);
      expect(mockDergesat).toContainEqual({ t: 'pastroZgjedhjen' });
    });
    test('for another place: the same idea moves, and "Zhbëj" takes it back, never away', async () => {
      const d = await hap(depo({ idete: [{ ...IDE, shenimi: 'imja' }] }));
      await thote(vendi('k0', 0, { fillestar: true })); await thote(zgjedhja); await prek('kap-koka');
      expect(d.gj.idete).toEqual([{ ...IDE, shenimi: 'imja', vendi: 'koka' }]);
      expect(gjej('njoftimi-kapjes')?.textContent).toContain('Kaloi te KokaMë parë ishte te Zemra.');
      await kalo(500); await prek('kap-duart'); // the pill beside the sentence moves the same idea on
      expect(d.gj.idete).toEqual([{ ...IDE, shenimi: 'imja', vendi: 'duart' }]);
      expect(gjej('njoftimi-boja')?.textContent).toBe('Më parë ishte te Zemra.');
      await kalo(500); await prek('btn-zhbej');
      expect(d.gj.idete).toEqual([{ ...IDE, shenimi: 'imja' }]);
      expect([gjej('njoftimi-kapjes'), mockThene.at(-1)]).toEqual([null, 'Fjalia kaloi te Zemra.']);
    });
    test('it is not counted on the closing card, and a move that fails says so in the pill', async () => {
      const d = await hap(depo({ idete: [IDE] }));
      const { ndryshoIden } = d; d.ndryshoIden = async () => { throw new Error('plot'); };
      await thote(zgjedhja); await prek('kap-koka');
      expect(gjej('gabim-kapjes')?.textContent).toBe('Vendi nuk u ndryshua. Provo përsëri.');
      d.ndryshoIden = ndryshoIden; await prek('kap-koka');
      await kaloShpejt(70_000); await thote(vendi('b', 0.2)); await prek('btn-mbaro');
      expect([gjej('karta-seances') !== null, gjej('seanca-ide'), d.gj.seancat.at(-1).ide]).toEqual([true, null, 0]);
    });
  });

  describe('the list of this book\'s ideas', () => {
    const lista = async (idete: any[]) => { const d = await hap(depo({ idete })); await thote(vendi('k0', 0, { fillestar: true })); await prek('btn-idete'); return d; };
    test('the sheet of one idea moves it, and the page gets the new colour', async () => {
      const d = await lista([{ ...IDE, shenimi: 'imja' }]);
      expect(gjej('ide-i1')?.getAttribute('aria-label')).toBe('Shko te fjalia: Drita që lë ndezur. Zemra. imja'); // no second full stop
      await kliko(etiketa('Më shumë për «Drita që lë ndezur.»'), 'tri pikat');
      mockDergesat.length = 0;
      await kliko(etiketa('Vendi: Barku'), 'Barku');
      expect(d.gj.idete).toEqual([{ ...IDE, shenimi: 'imja', vendi: 'barku' }]);
      expect([mockThene.at(-1), mockDergesat.at(-1)?.t, mockDergesat.at(-1)?.lista?.length]).toEqual(['Fjalia kaloi te Barku.', 'shenjat', 1]);
      await prek('btn-mbyll-idene');
      expect([gjej('btn-mbyll-idene'), gjej('fleta-idete') !== null]).toEqual([null, true]);
    });
    test('a note from there comes back to the list with it', async () => {
      const d = await lista([IDE]);
      await prek('me-shume-i1'); await prek('btn-shenimi-i-idese');
      const e = gjej('fusha-shenimit') as HTMLTextAreaElement;
      await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, 'e re'); e.dispatchEvent(new Event('input', { bubbles: true })); });
      await prek('btn-ruaj-shenimin');
      expect([d.gj.idete[0].shenimi, gjej('fleta-shenimit'), gjej('fleta-idete')?.textContent?.includes('e re')]).toEqual(['e re', null, true]);
    });
    test('taken away only after the question, which can be left; the last one closes the list', async () => {
      const d = await lista([IDE]);
      await prek('me-shume-i1'); await prek('btn-hiqe-idene');
      expect([d.gj.idete.length, kutia.textContent?.includes('Ta heq këtë fjali nga Thesari? Nuk kthehet më.')]).toEqual([1, true]);
      await prek('btn-anulo-heqjen');
      expect(d.gj.idete).toHaveLength(1);
      await prek('me-shume-i1'); await prek('btn-hiqe-idene'); await kalo(400); await prek('btn-po-hiqe');
      expect([d.gj.idete, gjej('fleta-idete'), gjej('btn-idete'), mockThene.at(-1)]).toEqual([[], null, null, 'Fjalia u hoq.']);
    });
    test('a sentence caught in this session and taken away here is not counted on the closing card', async () => {
      const d = await hap(depo());
      await thote(vendi('k0', 0, { fillestar: true })); await thote(zgjedhja); await prek('kap-zemra');
      await prek('btn-idete'); await prek(`me-shume-${d.gj.idete[0].id}`); await prek('btn-hiqe-idene'); await kalo(400); await prek('btn-po-hiqe');
      expect(gjej('njoftimi-kapjes')).toBeNull(); // its "Zhbëj" has nothing left to undo
      await kaloShpejt(70_000); await thote(vendi('b', 0.2)); await prek('btn-mbaro');
      expect([gjej('karta-seances') !== null, d.gj.seancat.at(-1).ide]).toEqual([true, 0]);
    });
  });

  describe('the first advice, and what the pill says', () => {
    test('it names the button that stands above it, and without the button what to look at', async () => {
      await hap(depo({ pref: {} }));
      await thote(vendi('k0', 0, { fillestar: true }));
      await thote({ ...zgjedhja, teksti: 'Drita', fjalia: true });
      expect(gjej('keshilla-vendi')?.textContent).toContain('Prek «Gjithë fjalinë», pastaj zgjidh ku jeton.');
      await thote(zgjedhja);
      expect(gjej('keshilla-vendi')?.textContent).toContain('Kur fjalia është e zgjedhur e gjitha, prek ku jeton.');
    });
    test('a selection over the limit says how much is kept', async () => {
      const d = await hap(depo());
      await thote(zgjedhja);
      expect(gjej('zgjedhja-u-pre')).toBeNull();
      await thote({ ...zgjedhja, teksti: 'fjalë '.repeat(210) });
      expect(gjej('zgjedhja-u-pre')?.textContent).toBe('Ruhen vetëm 1000 shkronjat e para.');
      await prek('kap-koka');
      expect(d.gj.idete[0].teksti.endsWith('fjalë')).toBe(true);
    });
    test('whoever has ideas from before the advice is asked once, not at every opening', async () => {
      const d = depo({ idete: [IDE], pref: {} });
      await hap(d);
      expect([gjej('rripi'), typeof d.gj.pref.kapjaUMesua, d.gj.ideteTeGjitha]).toEqual([null, 'string', 1]);
      await act(async () => { rrenja.unmount(); }); kutia.remove();
      await hap(d);
      expect(d.gj.ideteTeGjitha).toBe(1);
    });
  });

  // Widths of the words as the web build draws them at 16 px: "Mbaro" 49, "99 ide" 47.4, "1 ide" 34.
  test.each([[1, 64], [1.15, 72], [1.3, 79], [2, 79]])('the room of the ideas button is there before the first idea, for "99 ide", and takes about what "1 ide" took: text %f', async (shkalla, pritet) => {
    mockDritare = { width: 360, height: 640, scale: 2, fontScale: shkalla };
    const k = Math.min(1.3, shkalla), d = await hap(depo());
    await thote(vendi('k0', 0, { fillestar: true }));
    const stili = getComputedStyle(gjej('vendi-i-ideve')!), para = parseFloat(stili.minWidth), anet = 2 * parseFloat(stili.paddingLeft);
    expect([gjej('btn-idete'), para]).toEqual([null, pritet]);
    expect([para >= anet + 47.4 * k, para <= 2 * 16 + 34 * k + 3]).toEqual([true, true]);
    // the title, this room and "Mbaro" still share one row at 360 px (16 px at the sides, 8 between)
    const baza = parseFloat(getComputedStyle(gjej('titulli')!.parentElement!).flexBasis);
    expect(baza + 8 + para + 8 + (2 * 17 + 49 * k)).toBeLessThanOrEqual(360 - 2 * 16);
    await thote(zgjedhja); await prek('kap-zemra');
    expect([gjej('vendi-i-ideve'), parseFloat(getComputedStyle(gjej('btn-idete')!).minWidth), d.gj.idete.length]).toEqual([null, para, 1]);
    // on a narrower screen the two buttons go under the title together, at the right
    expect([gjej('btn-idete')!.parentElement === gjej('btn-mbaro')!.parentElement, getComputedStyle(gjej('btn-mbaro')!.parentElement!).marginLeft]).toEqual([true, 'auto']);
  });

  test('while someone reads, the session is stored about every minute in one row', async () => {
    const d = await hap(depo());
    await thote(vendi('k0', 0, { fillestar: true }));
    for (let i = 1; i <= 6; i++) { await kaloShpejt(29_000); await thote(vendi(`k${i}`, i / 100)); await kalo(1100); }
    expect(d.gj.seancat.length).toBeGreaterThanOrEqual(2);
    expect(d.gj.seancat.length).toBeLessThanOrEqual(3);
    expect(new Set(d.gj.seancat.map((s: any) => s.id)).size).toBe(1);
    expect(d.gj.seancat.at(-1).sekonda).toBeGreaterThan(110);
    d.ruajSeancen = async () => { throw new Error('plot'); };
    await kaloShpejt(61_000); await thote(vendi('k9', 0.2)); await kalo(1100);
    expect(kutia.textContent).not.toContain('nuk u ruajt'); // no message over the book
  });

  describe('a book that does not open', () => {
    const LETRA = 'Te Biblioteka, prek tri pikat e librit dhe «Zgjidh një skedar tjetër».';
    test('without a file on this phone: "Hap Bibliotekën" leads to this book; without the way there, only "Kthehu"', async () => {
      const onBiblioteka = jest.fn();
      await vizato(depo({ liber: { skedari: null } }), { onBiblioteka });
      expect([gjej('btn-provo'), gjej('btn-biblioteka')?.textContent, gjej('btn-kthehu') !== null]).toEqual([null, 'Hap Bibliotekën', true]);
      await prek('btn-biblioteka');
      expect(onBiblioteka).toHaveBeenCalledWith('L');
      await act(async () => { rrenja.unmount(); }); kutia.remove();
      await vizato(depo({ liber: { skedari: null } }));
      expect([gjej('btn-biblioteka'), gjej('btn-kthehu') !== null]).toEqual([null, true]);
    });
    test.each([
      ['a damaged PDF', {}, 'InvalidPDFException: bad', `Ky skedar është i dëmtuar. ${LETRA}`],
      ['a locked PDF', {}, 'PasswordException: No password given', 'Ky PDF kërkon fjalëkalim dhe nuk hapet këtu.'],
      ['a damaged free book', { burimi: 'gutenberg:1' }, 'InvalidPDFException: bad', 'hiqe nga rafti dhe shkarkoje përsëri'],
    ])('%s: the way out in words, and no second try', async (_emri, liber, gabimi, teksti) => {
      await hap(depo({ lloji: 'pdf', liber }));
      await thote({ t: 'gabim', mesazhi: gabimi });
      expect(gjej('gjendje-gabim')?.textContent).toContain(teksti);
      expect(gjej('btn-provo')).toBeNull();
    });
    test('anything else keeps "Provo përsëri", also with the way to Biblioteka', async () => {
      await hap(depo(), { onBiblioteka: jest.fn() });
      await thote({ t: 'gabim', mesazhi: 'diçka' });
      expect([gjej('btn-provo') !== null, gjej('btn-biblioteka')]).toEqual([true, null]);
    });
  });

  test.each([[390, 1, 'Përqindja, 0 deri 100'], [360, 1, 'Përqindja, 0 deri 100'], [320, 1, '0 deri 100%'], [360, 1.15, '0 deri 100%'], [412, 1.3, '0 deri 100%'], [320, 0.85, '0 deri 100%']])('the hint of the percent field at %i px and text %f shows its limits', async (w, shkalla, pritet) => {
    mockDritare = { width: w, height: 800, scale: 2, fontScale: shkalla };
    await hap(depo());
    await thote(vendi('k0', 0, { fillestar: true })); await prek('btn-permbajtja');
    expect([gjej('fusha-numri')?.getAttribute('placeholder'), gjej('fusha-numri')?.getAttribute('aria-label')]).toEqual([pritet, 'Përqindja, 0 deri 100']);
  });
});
