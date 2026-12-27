// The shell (App.tsx) with stand-ins for every screen: the ways between places that 1.10.0 added, a place that falls while it is drawn (rule 139),
// a store that does not open (rule 138), and what today still asks for (rule 134).
import React, { act } from 'react';
import { AccessibilityInfo, AppState, Platform, Text } from 'react-native';
import { GabimDepoje } from '../src/kontrata/depo';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockVendet: any = {}, mockBota: any = null, mockPrish: string | null = null;
const mockGabimet: [string, string][] = [];
const mockNdarje: any[] = [], mockKopje: any[] = [];
let mockHap: () => Promise<any>, mockBaza: () => Promise<any>;
jest.mock('../src/bota', () => ({
  EkraniBota: (p: any) => { mockBota = p; if (mockPrish === 'bota') throw new Error('figura ra'); return null; },
  ngritjaEFigures: () => 0, rreshtiICastit: (_n: any, _b: any, ePara: boolean) => ({ teksti: ePara ? 'e para' : 'tjetër', poshte: '', vendi: null }), trupiIFigures: () => null,
}));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
const mockIkja = jest.fn(async () => true);
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: async () => true, hideAsync: () => mockIkja() }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => { const { View } = require('react-native'); return { SafeAreaProvider: ({ children }: any) => children, SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }; });
jest.mock('../src/ekranet', () => {
  const { Text: T } = require('react-native');
  const bej = (emri: string) => (p: any) => { mockVendet[emri] = p; if (mockPrish === emri) throw new Error(`${emri} ra`); return require('react').createElement(T, null, `[${emri}]`); };
  return { EkraniBiblioteka: bej('biblioteka'), EkraniCilesimet: bej('cilesimet'), EkraniFusha: bej('fusha'), EkraniHapatEPare: bej('hapat'), EkraniHistoria: bej('historia'), EkraniPamja: bej('pamja'), EkraniPlani: bej('plani'),
    EkraniRaftiFalas: bej('rafti'), EkraniRruga: bej('rruga'), EkraniSot: bej('sot'), EkraniThesari: bej('thesari'), MberritjaELibrit: bej('mberritja'), libriNeDore: () => null,
    Koka: (p: any) => { mockVendet.koka = p; return null; }, ndajSkedarin: async (s: any) => { mockNdarje.push(s); }, ruajNjeKopje: async (d: any) => { mockKopje.push(d); } };
});
jest.mock('../src/lexuesi', () => ({ EkraniLexuesi: (p: any) => { mockVendet.lexuesi = p; return null; } }));
jest.mock('../src/rafti', () => ({ krijoRaftinFalas: () => ({}), krijoShkarkimet: () => ({ degjo: () => () => undefined }) }));
jest.mock('../src/kujtesa', () => ({ krijoKujtesen: () => ({ gjendja: async () => 'ok' }), sinkronizoKujtesen: async () => 'ok' }));
jest.mock('../src/te-dhenat', () => ({
  hapDepon: () => mockHap(), bazaPerRuajtje: () => mockBaza(),
  krijoRegjistrin: () => ({ shto: (v: string, e: any) => { mockGabimet.push([v, String(e?.message ?? e)]); }, lista: async () => [], pastro: async () => undefined }),
}));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 60) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const bej = async (f: () => void) => { await act(async () => { f(); }); await kalo(); };
const prek = async (teksti: string) => { const e = [...kutia.querySelectorAll<HTMLElement>('[role="button"]')].find((x) => x.textContent === teksti); if (!e) throw new Error(`mungon "${teksti}": ${kutia.textContent}`); await bej(() => e.click()); };
const rikujtim = (n: number) => ({ ide: { id: `i${n}`, teksti: `Fjalia ${n}`, vendi: 'zemra' }, titulliLibrit: 'L', rikujtim: {} });
const depo = (o: any = {}) => {
  const pref: any = { tingulli: false, dridhjet: true, hapatEPare: 'x', figura: null, ...o.pref };
  return {
    merrPreferencat: async () => pref, ndryshoPreferencat: async (n: any) => Object.assign(pref, n), listoLibrat: async () => o.librat ?? [], listoVazot: async () => [], listoPlanet: async () => [], listoIdete: async () => [],
    merrGjurmetELeximit: async () => ({ seancat: [], idete: o.idete ?? [], veprimet: [], mbaruar: [] }), rikujtimet: async () => ({ sot: o.sot ?? [] }), listoSeancat: async () => [], merrQellimin: async () => 20, plotesoTitujt: async () => 0,
  };
};
const ndiz = async (d: any) => {
  if (d) mockHap = async () => d;
  const App = require('../App').default;
  rrenja = require('react-dom/client').createRoot(kutia, { onCaughtError: () => undefined });
  await act(async () => { rrenja.render(<App />); });
  await kalo(120);
};
const hapVendin = (vendi: any) => bej(() => mockBota.onHap({ lloji: 'vend', vendi }));

ueb('1.10.0, the shell', () => {
  beforeEach(() => {
    mockVendet = {}; mockPrish = null; mockGabimet.length = 0; mockNdarje.length = 0; mockKopje.length = 0; mockIkja.mockClear(); mockBaza = async () => null;
    jest.useFakeTimers({ now: new Date('2026-12-24T09:00:00.000Z') });
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.spyOn(AppState, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined); jest.spyOn(console, 'error').mockImplementation(() => undefined);
    kutia = document.body.appendChild(document.createElement('div'));
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  test('from the line about a copy to the settings, and back to the same sentences', async () => {
    await ndiz(depo());
    await hapVendin({ ku: 'thesari', vendi: 'zemra' });
    await bej(() => mockVendet.thesari.onVendi('koka', 'qetësi'));
    await bej(() => mockVendet.thesari.onKopja());
    expect(mockVendet.cilesimet.teKopja).toBe('thesari');
    mockVendet.thesari = null;
    await bej(() => mockVendet.cilesimet.onMbrapa());
    expect(mockVendet.thesari).toMatchObject({ vendi: 'koka', kerkimi: 'qetësi' });
    await hapVendin({ ku: 'cilesimet' });
    expect(mockVendet.cilesimet.teKopja).toBeUndefined(); // from the figure the settings open at the top
  });

  test('"Shto librin tim": the shelf opens with the list of files, and coming back from the book just added does not open it again', async () => {
    await ndiz(depo({ pref: { hapatEPare: null } }));
    expect(kutia.textContent).toContain('[hapat]');
    await bej(() => mockVendet.hapat.onBiblioteka());
    expect(mockVendet.biblioteka.shto).toBe(true);
    await bej(() => mockVendet.biblioteka.onHap('L1'));
    expect(mockVendet.lexuesi.liberId).toBe('L1');
    mockVendet.biblioteka = null;
    await bej(() => mockVendet.lexuesi.onMbyll());
    expect(mockVendet.biblioteka.shto).toBeUndefined();
  });

  test('after a reading the way to the drop: from the shelf there is one, from the figure closing the book is the way', async () => {
    await ndiz(depo());
    await bej(() => mockBota.onHap({ lloji: 'liber', liberId: 'L1' }));
    expect(mockVendet.lexuesi.onFigura).toBeUndefined();
    await bej(() => mockVendet.lexuesi.onMbyll());
    await hapVendin({ ku: 'biblioteka' });
    await bej(() => mockVendet.biblioteka.onHap('L1'));
    await bej(() => mockVendet.lexuesi.onFigura());
    expect(mockBota.neSkene).toBe(true);
  });

  test('seventy ideas wait: the sky has the first of them and Rruga says five; with the portion done neither says a word', async () => {
    const sot = Array.from({ length: 70 }, (_, i) => rikujtim(i));
    await ndiz(depo({ sot }));
    expect(mockBota.teDhenat.ideja).toEqual({ teksti: 'Fjalia 0', vendi: 'zemra' });
    await hapVendin({ ku: 'rruga' });
    expect(mockVendet.rruga.sotPret).toBe(5);
    await act(async () => { rrenja.unmount(); });
    await ndiz(depo({ sot, pref: { porcioni: { dita: '2026-12-24', bere: 5, leje: 5 } } }));
    expect(mockBota.teDhenat.ideja).toBeNull();
    await hapVendin({ ku: 'rruga' });
    expect(mockVendet.rruga.sotPret).toBe(0);
  });

  test('the very first drop is told apart from the others', async () => {
    const pare = { ide: 0, mbaruar: null, damare: 0, veprime: 0, kur: '2026-12-24T08:00:00.000Z', baza: 'qetesi' };
    await ndiz(depo({ idete: [{ kur: '2026-12-24T08:30:00.000Z', vendi: 'zemra' }], pref: { figura: pare } }));
    expect(mockBota.ngjarja.rreshti.teksti).toBe('e para');
    await act(async () => { rrenja.unmount(); });
    await ndiz(depo({ idete: [{ kur: '2026-12-20T08:30:00.000Z', vendi: 'koka' }, { kur: '2026-12-24T08:30:00.000Z', vendi: 'zemra' }], pref: { figura: { ...pare, ide: 1 } } }));
    expect(mockBota.ngjarja.rreshti.teksti).toBe('tjetër');
  });

  test('a place that falls: only that place, written down, with the way back and a second try', async () => {
    await ndiz(depo());
    mockPrish = 'biblioteka';
    await hapVendin({ ku: 'biblioteka' });
    expect(kutia.textContent).toContain('Ky vend nuk u hap.');
    expect(mockGabimet).toEqual([['biblioteka', 'biblioteka ra']]);
    expect(mockBota.neSkene).toBe(false); // the figure is still there
    mockPrish = null;
    await prek('Provo përsëri');
    expect(kutia.textContent).toContain('[biblioteka]');
    mockPrish = 'biblioteka';
    await hapVendin({ ku: 'biblioteka' });
    await bej(() => mockVendet.koka.onMbrapa());
    expect(kutia.textContent).not.toContain('nuk u hap');
    await hapVendin({ ku: 'thesari' });
    expect(kutia.textContent).toContain('[thesari]'); // a place that fell does not leave the next one behind the shield
  });

  test('everything falls: the splash goes, the work can be saved, and the app can be tried again', async () => {
    const d = depo();
    await ndiz(d);
    mockIkja.mockClear();
    mockPrish = 'bota';
    await hapVendin({ ku: 'bota' });
    expect(kutia.textContent).toContain('Ngjyhja u ndal');
    expect(mockGabimet).toEqual([['aplikacioni', 'figura ra']]);
    expect(mockIkja).toHaveBeenCalled();
    await prek('Ruaj një kopje');
    expect(mockKopje).toEqual([d]);
    mockPrish = null;
    await prek('Provo përsëri');
    expect(kutia.textContent).not.toContain('Ngjyhja u ndal');
  });

  test('the store does not open twice in a row: the file with the data can be taken out; a store that opens has nothing of this', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    try {
      let mire = false;
      mockHap = async () => { if (mire) return depo(); throw new GabimDepoje('Rafti nuk u hap. Provo përsëri.'); };
      await ndiz(null);
      await hapVendin({ ku: 'biblioteka' });
      expect(kutia.textContent).toContain('Rafti nuk u hap.');
      expect(kutia.textContent).not.toContain('Ruaj skedarin');
      await prek('Provo përsëri');
      expect(mockGabimet.map((x) => x[0])).toEqual(['baza', 'baza']);
      await prek('Ruaj skedarin e të dhënave');
      expect(kutia.textContent).toContain('nuk u gjet asnjë skedar'); // no file: it says so instead of an empty list
      mockBaza = async () => ({ uri: 'file:///c/n.zip', emri: 'n.zip', mime: 'application/zip' });
      await prek('Ruaj skedarin e të dhënave');
      expect(mockNdarje).toEqual([{ uri: 'file:///c/n.zip', emri: 'n.zip', mime: 'application/zip' }]);
      expect(kutia.textContent).not.toContain('nuk u gjet');
      mire = true;
      await prek('Provo përsëri');
      expect(kutia.textContent).toContain('[biblioteka]');
    } finally { Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' }); }
  });
});
