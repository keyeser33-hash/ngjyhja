// 1.23.0, the shell (App.tsx) with stand-ins for every screen: downloads that belong to the app, returns that keep their place, the day that changes at
// midnight, the plan of the reminder when the phone is locked, and the ways the first steps and a book without a file open.
import React, { act } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import { GabimDepoje } from '../src/kontrata/depo';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockVendet: any = {}, mockBota: any = null, mockHap: () => Promise<any>;
jest.mock('../src/bota', () => ({
  ...jest.requireActual('../src/bota/logjikaEMendimeve'),
  EkraniBota: (p: any) => { mockBota = p; return null; }, ngritjaEFigures: () => 0, trupiIFigures: () => null,
}));
let mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 };
jest.mock('react-native-web/dist/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));
jest.mock('react-native-web/dist/cjs/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: async () => true, hideAsync: async () => true }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => { const { View } = require('react-native'); return { SafeAreaProvider: ({ children }: any) => children, SafeAreaView: View, useSafeAreaInsets: () => ({ top: 24, bottom: 34, left: 0, right: 0 }) }; });
jest.mock('../src/ekranet', () => {
  const { Text: T } = require('react-native');
  const bej = (emri: string) => (p: any) => { mockVendet[emri] = p; return require('react').createElement(T, null, `[${emri}]`); };
  return { EkraniBiblioteka: bej('biblioteka'), EkraniCilesimet: bej('cilesimet'), EkraniFusha: bej('fusha'), EkraniHapatEPare: bej('hapat'), EkraniHistoria: bej('historia'), EkraniPamja: bej('pamja'), EkraniPlani: bej('plani'),
    EkraniRaftiFalas: bej('rafti'), EkraniRruga: bej('rruga'), EkraniSot: bej('sot'), EkraniThesari: bej('thesari'), Koka: () => null, MberritjaELibrit: bej('mberritja'), libriNeDore: (l: any[]) => (l.length ? 0 : null), ndajSkedarin: async () => undefined, ruajNjeKopje: async () => undefined };
});
let mockSkaji = -1;
jest.mock('../src/lexuesi', () => ({ EkraniLexuesi: (p: any) => { mockVendet.lexuesi = p; mockSkaji = require('react').useContext(require('../src/kontrata/pamja').SkajiPoshte); return null; } }));
let mockFundi: (f: any) => void = () => undefined;
const mockShkarkimet = jest.fn();
jest.mock('../src/rafti', () => ({ krijoRaftinFalas: () => ({ jam: 'rafti' }), krijoShkarkimet: (...a: any[]) => { mockShkarkimet(...a); return { degjo: (f: any) => { mockFundi = f; return () => { mockFundi = () => undefined; }; } }; } }));
const mockPlani = jest.fn();
jest.mock('../src/kujtesa', () => ({ krijoKujtesen: () => ({ gjendja: async () => 'ok' }), sinkronizoKujtesen: async () => { mockPlani(); return 'ok'; } }));
jest.mock('../src/te-dhenat', () => ({ hapDepon: () => mockHap(), bazaPerRuajtje: async () => null, krijoRegjistrin: () => ({ shto: () => undefined, lista: async () => [], pastro: async () => undefined }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement, degjues: ((s: string) => void)[] = [];
const kalo = async (ms = 60) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const bej = async (f: () => void) => { await act(async () => { f(); }); await kalo(); };
const depo = (o: any = {}) => {
  const pref: any = { tingulli: false, dridhjet: true, hapatEPare: 'x', figura: null, ...o.pref };
  return {
    lexuar: 0, qellimi: 20,
    merrPreferencat: async () => pref, ndryshoPreferencat: async (n: any) => Object.assign(pref, n), listoLibrat: async function (this: any) { this.lexuar++; return o.librat ?? []; }, listoVazot: async () => [], listoPlanet: async () => [], listoIdete: async () => [],
    merrGjurmetELeximit: async () => ({ seancat: [], idete: o.idete ?? [], veprimet: [], mbaruar: [] }), rikujtimet: async () => ({ sot: o.sot ?? [] }), listoSeancat: async () => [], merrQellimin: async function (this: any) { return this.qellimi; }, plotesoTitujt: async () => 0,
  } as any;
};
const ndiz = async (d: any) => {
  if (d) mockHap = async () => d;
  const App = require('../App').default;
  rrenja = require('react-dom/client').createRoot(kutia, { onCaughtError: () => undefined });
  await act(async () => { rrenja.render(<App />); });
  await kalo(120);
};
const hapVendin = (vendi: any) => bej(() => mockBota.onHap({ lloji: 'vend', vendi }));
const gati = (titulli: string, o: object = {}) => ({ lloji: 'gati', celesi: titulli, liber: { id: titulli, titulli }, vendosur: true, ...o });
const lajmet = () => mockBota.lajmet.map((l: any) => l.teksti);
const IDEJA = { ide: { id: 'i1', teksti: 'Fjalia', vendi: 'zemra' }, titulliLibrit: 'L', rikujtim: {} };

ueb('1.23.0, the shell', () => {
  beforeEach(() => {
    mockVendet = {}; mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 }; mockShkarkimet.mockClear(); mockPlani.mockClear(); degjues = [];
    jest.useFakeTimers({ now: new Date('2026-12-24T22:58:00.000Z') }); // 23:58 in Tirana
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: any) => { degjues.push(f); return { remove: () => { degjues = degjues.filter((x) => x !== f); } }; }) as any);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined); jest.spyOn(console, 'error').mockImplementation(() => undefined);
    kutia = document.body.appendChild(document.createElement('div'));
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  test('one set of downloads for the app; a place that shows them says how they end, and the figure is not told twice', async () => {
    await ndiz(depo());
    for (const ku of ['rafti', 'plani'] as const) {
      await hapVendin({ ku });
      expect(mockVendet[ku].shkarkimet).toBeDefined();
      await bej(() => mockFundi(gati('A')));
    }
    await bej(() => mockVendet.plani.onFusha('X'));
    expect(mockVendet.fusha.shkarkimet).toBe(mockVendet.rafti.shkarkimet);
    await bej(() => mockFundi({ lloji: 'gabim', celesi: 'a', titulli: 'B', mesazhi: 'Nuk ka internet.' }));
    expect(mockShkarkimet).toHaveBeenCalledTimes(1);
    expect(lajmet()).toEqual([]);
  });

  test('a book that comes down after its place was closed: the shelf is read again, the figure says it, and once said it is forgotten', async () => {
    const d = depo();
    await ndiz(d);
    const para = d.lexuar;
    await bej(() => mockFundi(null)); // a start
    expect(d.lexuar).toBe(para);
    await bej(() => mockFundi(gati('Bisedat')));
    await bej(() => mockFundi({ lloji: 'ndalur', celesi: 'x' }));
    expect(d.lexuar).toBeGreaterThan(para);
    expect(lajmet()).toEqual(['«Bisedat» u shtua në raft.']);
    await bej(() => mockBota.onLajmet(mockBota.lajmet));
    expect(lajmet()).toEqual([]);
  });

  test('while a book is read the news waits; on the shelf itself the book just appears, a failure is said', async () => {
    await ndiz(depo());
    await bej(() => mockBota.onHap({ lloji: 'liber', liberId: 'L1' }));
    await bej(() => mockFundi(gati('A')));
    await bej(() => mockVendet.lexuesi.onMbyll());
    expect(lajmet()).toEqual(['«A» u shtua në raft.']);
    await bej(() => mockBota.onLajmet(mockBota.lajmet));
    await hapVendin({ ku: 'biblioteka' });
    const zgjimi = mockVendet.biblioteka.zgjimi;
    await bej(() => mockFundi(gati('B')));
    expect(mockVendet.biblioteka.zgjimi).toBe(zgjimi + 1);
    expect(lajmet()).toEqual([]);
    await bej(() => mockFundi({ lloji: 'gabim', celesi: 'c', titulli: 'C', mesazhi: 'Nuk ka internet.' }));
    expect(lajmet()).toEqual(['«C» nuk u shkarkua. Nuk ka internet.']);
  });

  test('a file let go while it was being added is told at the figure too, whichever door it came through', async () => {
    const d = depo();
    await ndiz(d);
    await bej(() => mockVendet.mberritja.onLajmi({ teksti: '«Libri im» u shtua në raft.', gabim: false }));
    await hapVendin({ ku: 'biblioteka' });
    await bej(() => mockVendet.biblioteka.onLajmi({ teksti: 'Libri nuk u shtua.', gabim: true }));
    await bej(() => mockVendet.biblioteka.onMbrapa());
    await hapVendin({ ku: 'plani' });
    await bej(() => mockVendet.plani.onFusha('X'));
    const { onLajmi } = mockVendet.fusha;
    await hapVendin({ ku: 'bota' });
    const lexuar = d.lexuar;
    await bej(() => onLajmi({ teksti: '«Etika» u vendos te Mendja.', gabim: false }));
    expect(d.lexuar).toBeGreaterThan(lexuar); // the number of books at the figure is read again
    expect(lajmet()).toEqual(['«Libri im» u shtua në raft.', 'Libri nuk u shtua.', '«Etika» u vendos te Mendja.']);
  });

  test.each([['rruga', { guri: 'g1', y: 800 }], ['rafti', { kerkimi: 'platon', y: 900 }]] as const)('%s after a book: as it was left; opened any other way: from its beginning', async (ku, si) => {
    await ndiz(depo());
    const hapLibrin = () => bej(() => (ku === 'rruga' ? mockVendet.rruga.onHapTe('L1') : mockVendet.rafti.onLexo('L1')));
    await hapVendin({ ku });
    expect(mockVendet[ku].kthimi).toBeNull();
    await bej(() => mockVendet[ku].onKthimi(si));
    await hapLibrin();
    mockVendet[ku] = null;
    await bej(() => mockVendet.lexuesi.onMbyll());
    expect(mockVendet[ku].kthimi).toEqual(si);
    await hapLibrin();
    await bej(() => mockVendet.lexuesi.onFigura()); // straight to the figure: nothing is kept
    mockVendet[ku] = null;
    await hapVendin({ ku });
    expect(mockVendet[ku].kthimi).toBeNull();
    await bej(() => mockVendet[ku].onKthimi(si));
    await hapVendin({ ku: 'biblioteka' });
    await bej(() => mockVendet.biblioteka.onHap('L1'));
    await bej(() => mockVendet.lexuesi.onMbyll());
    mockVendet[ku] = null;
    await hapVendin({ ku });
    expect(mockVendet[ku].kthimi).toBeNull();
  });

  test('back from a book in Thesari the list stands at the sentence that opened it', async () => {
    await ndiz(depo());
    await hapVendin({ ku: 'thesari', vendi: 'zemra' });
    await bej(() => mockVendet.thesari.onVendi('koka', 'qetësi'));
    await bej(() => mockVendet.thesari.onHapTe('L1', { cfi: 'x' }, 'i7'));
    await bej(() => mockVendet.lexuesi.onMbyll());
    expect(mockVendet.thesari).toMatchObject({ vendi: 'koka', kerkimi: 'qetësi', ideja: 'i7' });
  });

  test('the places that say "Vazhdo" get the book, and Rruga knows whether there are ideas at all', async () => {
    const libri = { liber: { id: 'L1', titulli: 'A', mbaruar: null, skedari: 'x', lloji: 'epub', shtuar: '2026-12-20T08:00:00.000Z' }, pozicioni: { perqind: 0.4, ndryshuar: '2026-12-23T08:00:00.000Z' } };
    await ndiz(depo({ librat: [libri], idete: [{ kur: '2026-12-20T08:30:00.000Z', vendi: 'koka' }] }));
    await hapVendin({ ku: 'thesari' });
    expect(mockVendet.thesari.vazhdo?.liber.id).toBe('L1');
    await hapVendin({ ku: 'rruga' });
    expect(mockVendet.rruga.kaIde).toBe(true);
    await bej(() => mockVendet.rruga.onVazhdo('L1'));
    expect(mockVendet.lexuesi.liberId).toBe('L1');
    await bej(() => mockVendet.lexuesi.onMbyll());
    await bej(() => mockVendet.rruga.onBiblioteka());
    expect(kutia.textContent).toContain('[biblioteka]');
    await act(async () => { rrenja.unmount(); });
    await ndiz(depo());
    await hapVendin({ ku: 'rruga' });
    expect(mockVendet.rruga.kaIde).toBe(false);
  });

  test('a book without its file: its own sheet on the shelf, once; its sheets in the reader know the bar the page already keeps clear of', async () => {
    await ndiz(depo());
    await bej(() => mockBota.onHap({ lloji: 'liber', liberId: 'L1' }));
    expect(mockSkaji).toBe(34);
    await bej(() => mockVendet.lexuesi.onBiblioteka('L1'));
    expect(mockVendet.biblioteka.libri).toBe('L1');
    await bej(() => mockVendet.biblioteka.onHap('L1'));
    mockVendet.biblioteka = null;
    await bej(() => mockVendet.lexuesi.onMbyll());
    expect(mockVendet.biblioteka.libri).toBeUndefined();
  });

  test('the first steps: the goal chosen there shows at once, a copy opens the settings at it, and from the settings they come back as "again"', async () => {
    const d = depo({ pref: { hapatEPare: null } });
    await ndiz(d);
    expect(mockVendet.hapat.perseri).toBe(false);
    expect(mockBota.teDhenat.sot).toEqual({ minuta: 0, qellimi: 20 });
    d.qellimi = 10;
    await bej(() => mockVendet.hapat.onMbaro());
    expect(mockBota.teDhenat.sot).toEqual({ minuta: 0, qellimi: 10 });
    await hapVendin({ ku: 'cilesimet' });
    expect(mockVendet.cilesimet.teKopja).toBeUndefined();
    await bej(() => mockVendet.cilesimet.onHapatEPare());
    await kalo(600);
    expect(mockVendet.hapat.perseri).toBe(true);
    await bej(() => mockVendet.hapat.onKopja());
    expect(mockVendet.cilesimet.teKopja).toBe('hapat');
    await bej(() => mockVendet.cilesimet.onMbrapa());
    expect(mockBota.neSkene).toBe(true);
  });

  test('the phone is locked: the reminder is planned in the same turn, with the timers of the app already stopped', async () => {
    await ndiz(depo());
    mockPlani.mockClear();
    let pasRuajtjes = false;
    degjues.push(() => { pasRuajtjes = true; }); // the reader's own listener, registered last
    mockPlani.mockImplementation(() => { expect(pasRuajtjes).toBe(true); });
    await act(async () => { degjues.forEach((f) => f('background')); for (let j = 0; j < 12; j++) await Promise.resolve(); }); // no timer moves
    expect(mockPlani).toHaveBeenCalledTimes(1);
    mockPlani.mockReset();
  });

  test('midnight with the app open: the figure and Rruga count the new day; behind another place no clock runs', async () => {
    const d = depo();
    await ndiz(d);
    const para = d.lexuar;
    await kalo(60_000);
    expect(d.lexuar).toBe(para);
    await kalo(70_000);
    expect(d.lexuar).toBeGreaterThan(para);
    await act(async () => { rrenja.unmount(); });
    jest.setSystemTime(new Date('2026-12-25T22:59:30.000Z'));
    const tjeter = depo();
    await ndiz(tjeter);
    await hapVendin({ ku: 'thesari' });
    const lexuar = tjeter.lexuar;
    await kalo(40_000);
    expect(tjeter.lexuar).toBe(lexuar);
    await hapVendin({ ku: 'bota' });
    expect(tjeter.lexuar).toBeGreaterThan(lexuar); // the day is compared again as soon as the figure stands in front
  });

  test('the store does not open: the figure is told, and no longer once it is tried again', async () => {
    let mire = false;
    mockHap = async () => { if (mire) return depo(); throw new GabimDepoje('Rafti nuk u hap. Provo përsëri.'); };
    await ndiz(null);
    expect(mockBota.teDhenat.raftiNukUHap).toBe(true);
    mire = true;
    await bej(() => mockVendet.mberritja.onProvoRaftin());
    expect(mockBota.teDhenat.raftiNukUHap).toBe(false);
  });

  /** The strip above the sheet is there only while the place is half open. */
  const plote = () => kutia.querySelector('[aria-label="Ngushto"]') !== null;
  test.each([[844, 1, 1, false, 120], [800, 1, 1, true, 120], [844, 1.3, 1, true, 120], [640, 1, 0, false, 120], [844, 1, 1, false, 185], [844, 1, 1, true, 210], [852, 1, 1, true, 240], [915, 1, 1, false, 210]])('Sot at %s px high with text x%s and %s ideas that wait opens fully: %s (%s letters)', async (height, fontScale, n, si, shkronja) => {
    mockDritare = { ...mockDritare, height, fontScale };
    await ndiz(depo({ sot: n ? [{ ...IDEJA, ide: { ...IDEJA.ide, teksti: 'a'.repeat(shkronja) } }] : [] }));
    await hapVendin({ ku: 'sot' });
    expect(plote()).toBe(si);
    await hapVendin({ ku: 'bota' });
    await hapVendin({ ku: 'biblioteka' });
    expect(plote()).toBe(false);
    await hapVendin({ ku: 'bota' });
    await hapVendin({ ku: 'rruga' });
    await bej(() => mockVendet.rruga.onSot());
    expect(plote()).toBe(si);
  });
});
