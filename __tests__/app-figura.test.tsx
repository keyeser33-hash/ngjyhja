// The shell and the figure's screen together, as they run (App.tsx, EkraniBota.tsx), with a store and a scene that only answer: what the page is
// told, in what order, and when something counts as seen (rules 48 and 105 to 109). The page's own half is in bota-ura-faqja and bota-ura-mendimet.
import React, { act } from 'react';
import { AccessibilityInfo, AppState, Platform } from 'react-native';
import type { FiguraEPare } from '../src/kontrata/figura';
import type { MesazhNgaSkena, MesazhPerSkenen, Vendi } from '../src/kontrata/mesazhet';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockDergesat: MesazhPerSkenen[] = [];
let mockSkena: any = null;
jest.mock('../src/bota/SkenaBota', () => {
  const R = require('react');
  return { SkenaBota: (p: any) => { mockSkena = p; R.useImperativeHandle(p.ref, () => ({ dergo: (m: any) => mockDergesat.push(m) }), []); return null; } };
});
const mockDridhjet: string[] = [];
jest.mock('../src/kontrata/dridhja', () => ({ dridh: async (l: string) => { mockDridhjet.push(l); } }));
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
let mockLexues = false;
jest.mock('../src/kontrata/levizja', () => ({ ...jest.requireActual('../src/kontrata/levizja'), useLexuesiIEkranit: () => mockLexues }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-splash-screen', () => ({ preventAutoHideAsync: async () => true, hideAsync: async () => true }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => { const { View } = require('react-native'); return { SafeAreaProvider: ({ children }: any) => children, SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }; });
let mockVendet: any = {};
jest.mock('../src/ekranet', () => {
  const bej = (emri: string) => (p: any) => { mockVendet[emri] = p; return null; };
  return { EkraniBiblioteka: bej('biblioteka'), EkraniCilesimet: bej('cilesimet'), EkraniFusha: bej('fusha'), EkraniHapatEPare: bej('hapat'), EkraniHistoria: bej('historia'), EkraniPamja: bej('pamja'), EkraniPlani: bej('plani'),
    EkraniRaftiFalas: bej('rafti'), EkraniRruga: bej('rruga'), EkraniSot: bej('sot'), EkraniThesari: bej('thesari'), Koka: () => null, MberritjaELibrit: bej('mberritja'), libriNeDore: () => null, ndajSkedarin: async () => undefined, ruajNjeKopje: async () => undefined };
});
jest.mock('../src/lexuesi', () => ({ EkraniLexuesi: (p: any) => { mockVendet.lexuesi = p; return null; } }));
jest.mock('../src/rafti', () => ({ krijoRaftinFalas: () => ({}), krijoShkarkimet: () => ({ degjo: () => () => undefined }) }));
jest.mock('../src/kujtesa', () => ({ krijoKujtesen: () => ({ gjendja: async () => 'ok' }), sinkronizoKujtesen: async () => 'ok' }));
let mockDepo: any;
jest.mock('../src/te-dhenat', () => ({ hapDepon: async () => mockDepo, bazaPerRuajtje: async () => null, krijoRegjistrin: () => ({ shto: () => undefined, lista: async () => [], pastro: async () => undefined }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip; // react-dom draws it; the logic under the other presets has its own tests

const VONESA = 8; // each call to the store takes this long
const pas = <T,>(f: () => T): Promise<T> => new Promise((z) => { setTimeout(() => z(f()), VONESA); });
function depo(o: any = {}): any {
  const gj: any = { tehequrit: [], idete: [], veprimet: [], seancat: [], librat: [], planet: [], sot: [], seancatSot: [], shkrime: [], ...o, pref: { tingulli: false, dridhjet: true, hapatEPare: 'x', figura: o.pare ?? null } };
  return {
    gj,
    merrGjurmetELeximit: () => pas(() => ({ seancat: [...gj.seancat], idete: [...gj.idete], veprimet: [...gj.veprimet], mbaruar: [...gj.tehequrit, ...gj.librat.flatMap((r: any) => (r.liber.mbaruar ? [r.liber.mbaruar] : []))].sort() })),
    merrPreferencat: () => pas(() => ({ ...gj.pref })),
    ndryshoPreferencat: (n: any) => pas(() => ({ ...gj.pref })).then(() => pas(() => { gj.pref = { ...gj.pref, ...n }; if (n.figura) gj.shkrime.push(n.figura); return gj.pref; })), // reads, then writes: two calls, as on the phone
    listoLibrat: () => pas(() => gj.librat), listoVazot: () => pas(() => []), listoPlanet: () => pas(() => gj.planet), listoIdete: () => pas(() => []),
    rikujtimet: () => pas(() => ({ sot: gj.sot })), listoSeancat: () => pas(() => gj.seancatSot), merrQellimin: () => pas(() => 30), plotesoTitujt: () => pas(() => 0),
  };
}
let degjues: ((s: string) => void)[] = [];
let rrenja: any;
async function kalo(ms: number): Promise<void> { for (let i = 0; i < ms; i += 4) await act(async () => { jest.advanceTimersByTime(4); await Promise.resolve(); await Promise.resolve(); }); }
async function ndiz(d: any): Promise<void> {
  mockDepo = d; mockDergesat.length = 0; mockThene.length = 0; mockDridhjet.length = 0; degjues = []; mockVendet = {};
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: any) => { degjues.push(f); return { remove: () => { degjues = degjues.filter((x) => x !== f); } }; }) as any);
  const App = require('../App').default, { createRoot } = require('react-dom/client');
  rrenja = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => { rrenja.render(<App />); });
  await kalo(100);
}
const thote = async (m: MesazhNgaSkena) => { await act(async () => { mockSkena.onMesazh(m); }); };
const gati = (varianti: 'plote' | 'pa3d' = 'plote') => thote({ t: 'gati', varianti });
const kthehu = async () => { await act(async () => { degjues.forEach((f) => f('background')); }); await act(async () => { degjues.forEach((f) => f('active')); }); };
const lloji = <T extends MesazhPerSkenen['t']>(t: T) => mockDergesat.filter((m): m is Extract<MesazhPerSkenen, { t: T }> => m.t === t);
const ide = (kur: string, vendi: Vendi = 'zemra') => ({ kur, vendi });
const PARE: FiguraEPare = { ide: 1, mbaruar: null, damare: 0, veprime: 0, kur: '2026-12-22T08:00:00.000Z', baza: 'qetesi' };
const TANI = '2026-12-22T09:00:00.000Z';
const LIBRI = { liber: { id: 'L1', titulli: 'Libri A', mbaruar: '2026-12-22T08:30:00.000Z', skedari: 'x', lloji: 'epub' }, pozicioni: null };
const ME_IDE = { seancat: ['2026-12-22T08:30:00.000Z'], idete: [ide('2026-12-21T09:00:00.000Z', 'koka'), ide('2026-12-22T08:20:00.000Z')], pare: PARE };
const ME_VEPRIM = { seancat: ['2026-12-22T08:00:00.000Z'], idete: [ide('2026-12-21T09:00:00.000Z', 'koka')], veprimet: ['2026-12-22T08:10:00.000Z'], planet: [{ plan: { kryer: '2026-12-22T08:10:00.000Z', veprimi: 'Ec 20 minuta' } }], pare: PARE };

ueb('the shell and the figure together', () => {
  beforeEach(() => {
    mockLexues = false;
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.useFakeTimers({ now: new Date(TANI) });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); jest.useRealTimers(); });

  test('an idea caught while the figure was away: it comes back as it was, then the event, and only the page\'s answer makes it seen', async () => {
    const d = depo(ME_IDE);
    await ndiz(d); await gati(); await kalo(1000);
    expect(lloji('boja').map((m) => m.pikat)).toEqual([['koka']]);
    expect(lloji('ngjarja')).toEqual([]);
    await kalo(200);
    expect(lloji('ngjarja')).toEqual([{ t: 'ngjarja', bien: [{ vendi: 'zemra', mbetet: true }], avull: true, ari: false, castja: 'frymezim', pas: { pikat: ['koka', 'zemra'], baza: 'qetesi', damare: 0, unaza: 0 } }]);
    await kalo(2000);
    expect(d.gj.pref.figura).toEqual(PARE); // the page has not said that it begins
    await thote({ t: 'luan', cka: 'ngjarja' }); await kalo(100);
    expect(d.gj.pref.figura).toEqual({ ide: 2, mbaruar: null, damare: 0, veprime: 0, kur: expect.any(String), baza: 'qetesi', parakohe: [] });
    expect(lloji('boja').map((m) => m.pikat)).toEqual([['koka'], ['koka', 'zemra']]);
    await kthehu(); await kalo(3000);
    expect(lloji('ngjarja')).toHaveLength(1);
  });

  test('the very first reading with many sentences: they are still told where they went, though the figure plays only the last ones', async () => {
    const idete = Array.from({ length: 7 }, (_, k) => ide(`2026-12-22T08:2${k}:00.000Z`));
    await ndiz(depo({ seancat: ['2026-12-22T08:30:00.000Z'], idete, pare: { ...PARE, ide: 0 } })); await gati(); await kalo(1200);
    await thote({ t: 'luan', cka: 'ngjarja' }); await kalo(100);
    expect(mockThene).toContain('Fjalitë e tua u bënë pika te figura.');
  });

  test('the page starts again before it could show the event: the next page shows it', async () => {
    await ndiz(depo(ME_IDE)); await gati(); await kalo(1200);
    await act(async () => { mockSkena.onRinis(); });
    await gati(); await kalo(1200);
    expect(lloji('ngjarja')).toHaveLength(2);
  });

  test('back from the phone\'s home screen at the very moment of the event: it is shown once', async () => {
    for (const [ne, vonesa] of [[1080, 0], [1100, 0], [1120, 0], [1140, 0], [1092, 24], [1100, 60], [1100, 100], [1140, 24]]) { // `vonesa`: the page answers this much later
      const d = depo(ME_IDE);
      await ndiz(d); await gati();
      let dhene = 0, pergjigje = -1;
      for (let t = 0; t < 4000; t += 4) {
        await kalo(4);
        if (t === ne) await kthehu();
        if (lloji('ngjarja').length > dhene) { dhene++; pergjigje = t + vonesa; }
        if (t === pergjigje) await thote({ t: 'luan', cka: 'ngjarja' });
      }
      expect(d.gj.pref.figura.ide).toBe(2);
      expect([ne, dhene, lloji('boja').map((m) => m.pikat.length)]).toEqual([ne, 1, [1, 2]]); // and the old ink never comes back
      await act(async () => { rrenja.unmount(); });
    }
    await ndiz(depo());
  });

  test('thoughts out of the figure: the event waits until they are in again', async () => {
    await ndiz(depo(ME_VEPRIM)); await gati(); await kalo(600);
    await thote({ t: 'dalja', cka: 'mendimet' }); await kalo(6000);
    expect(lloji('ngjarja')).toEqual([]);
    await thote({ t: 'dalja', cka: 'asgje' }); await kalo(1200);
    expect(lloji('ngjarja')).toHaveLength(1);
    await thote({ t: 'luan', cka: 'ngjarja' });
    expect(lloji('qielli').at(-1)?.fjalia).toMatchObject({ teksti: 'Ec 20 minuta', poshte: 'E bëre. Boja ra te Duart.', vendi: 'duart' });
    expect(mockThene).toEqual(['Ec 20 minuta. E bëre. Boja ra te Duart.']);
  });

  test('a finished book with an idea: the Kremtim counts as seen, and the phone vibrates, only when it begins', async () => {
    const d = depo({ ...ME_IDE, librat: [LIBRI] });
    await ndiz(d); await gati(); await kalo(1200);
    expect(lloji('ngjarja')[0]).toMatchObject({ castja: 'kremtim', bien: [{ vendi: 'zemra', mbetet: true }] });
    await thote({ t: 'luan', cka: 'ngjarja' }); await kalo(100);
    expect(d.gj.pref.figura).toMatchObject({ ide: 2, mbaruar: null });
    expect(mockDridhjet).toEqual([]);
    expect(lloji('figura').map((m) => m.unaza)).toEqual([0]); // its ring comes with it
    // a book opened before it begins does not lose it
    await thote({ t: 'hap', cka: 'rruga' }); await kalo(2000);
    expect(lloji('perpara').at(-1)?.aktiv).toBe(false);
    await act(async () => { mockVendet.rruga.onMbrapa(); }); await kalo(2000);
    expect(lloji('ngjarja').at(-1)).toMatchObject({ castja: 'kremtim', bien: [] });
    await thote({ t: 'luan', cka: 'ngjarja' }); await thote({ t: 'luan', cka: 'kremtim' }); await kalo(100);
    expect(mockDridhjet).toEqual(['kremtim']);
    expect(d.gj.pref.figura).toMatchObject({ ide: 2, mbaruar: LIBRI.liber.mbaruar });
    expect(lloji('ngjarja')).toHaveLength(2);
    expect(lloji('figura').map((m) => m.unaza)).toEqual([0, 1]);
  });

  test('a finished book taken off the shelf: its ring is there; one that left before its Kremtim still gets it, without a sentence about another book', async () => {
    const d = depo({ ...ME_IDE, librat: [], tehequrit: ['2026-12-01T08:00:00.000Z'], pare: { ...PARE, ide: 2, mbaruar: '2026-12-01T08:00:00.000Z', kur: '2026-12-22T08:55:00.000Z' } });
    await ndiz(d); await gati(); await kalo(1300);
    expect([lloji('figura').map((m) => m.unaza), lloji('ngjarja')]).toEqual([[1], []]);
    d.gj.librat = [{ ...LIBRI, liber: { ...LIBRI.liber, mbaruar: '2026-11-01T08:00:00.000Z' } }]; d.gj.tehequrit.push('2026-12-22T08:50:00.000Z');
    await kthehu(); await kalo(1300);
    expect(lloji('ngjarja').map((m) => [m.castja, m.pas.unaza])).toEqual([['kremtim', 3]]);
    expect(JSON.stringify(mockDergesat)).not.toContain('E mbarove');
  });

  test('a place opened between the event and the page\'s answer: what the page has begun counts as seen', async () => {
    const d = depo(ME_IDE);
    await ndiz(d); await gati(); await kalo(1200);
    await thote({ t: 'hap', cka: 'rruga' });
    await thote({ t: 'luan', cka: 'ngjarja' }); await kalo(200);
    expect(d.gj.pref.figura.ide).toBe(2);
    await act(async () => { mockVendet.rruga.onMbrapa(); }); await kalo(3000);
    expect(lloji('ngjarja')).toHaveLength(1);
  });

  test('a read mark taken back before its Kremtim: the book celebrated weeks ago is not celebrated again', async () => {
    const vjeter = { liber: { ...LIBRI.liber, id: 'L0', titulli: 'Libri i vjetër', mbaruar: '2026-12-01T08:00:00.000Z' }, pozicioni: null };
    const d = depo({ ...ME_IDE, librat: [LIBRI, vjeter], pare: { ...PARE, mbaruar: vjeter.liber.mbaruar } });
    await ndiz(d); await gati(); await kalo(1200);
    expect(lloji('ngjarja')[0]).toMatchObject({ castja: 'kremtim' });
    await thote({ t: 'luan', cka: 'ngjarja' }); await kalo(100);
    expect(d.gj.pref.figura).toMatchObject({ ide: 2, mbaruar: vjeter.liber.mbaruar });
    d.gj.librat = [vjeter];
    await thote({ t: 'hap', cka: 'rruga' }); await kalo(100);
    await act(async () => { mockVendet.rruga.onMbrapa(); }); await kalo(3000);
    expect(lloji('ngjarja')).toHaveLength(1);
  });

  test('an action once marked done with the clock ahead: the sky speaks of the one done now', async () => {
    const gabim = '2027-03-01T08:00:00.000Z';
    const d = depo({ ...ME_VEPRIM, veprimet: [...ME_VEPRIM.veprimet, gabim], planet: [{ plan: { kryer: gabim, veprimi: 'I vjetër' } }, ...ME_VEPRIM.planet], pare: { ...PARE, veprime: 1 } });
    await ndiz(d); await gati(); await kalo(1200);
    await thote({ t: 'luan', cka: 'ngjarja' });
    expect(lloji('qielli').at(-1)?.fjalia).toMatchObject({ teksti: 'Ec 20 minuta' });
  });

  test('no 3D, or a figure that did not open: the words are said and shown in the list, and all of it counts as seen', async () => {
    for (const si of ['pa3d', 'gabim']) {
      const d = depo({ ...ME_VEPRIM, librat: [] });
      await ndiz(d);
      if (si === 'gabim') await act(async () => { mockSkena.onGabim(); }); else await gati('pa3d');
      await kalo(1200);
      expect([si, mockThene.at(-1)]).toEqual([si, 'Ec 20 minuta. E bëre. Boja ra te Duart.']);
      expect(document.body.textContent).toContain('Ec 20 minuta');
      await kalo(100);
      expect(d.gj.pref.figura.veprime).toBe(1);
      await act(async () => { rrenja.unmount(); });
    }
    const d = depo({ ...ME_IDE, librat: [LIBRI] }); // the sentence about a finished book belongs to its day, also here
    await ndiz(d); await act(async () => { mockSkena.onGabim(); }); await kalo(1300);
    expect(d.gj.pref.figura.mbaruar).toBe(LIBRI.liber.mbaruar);
    expect(mockDridhjet).toEqual(['kremtim']);
  });

  test('the first start is a book from another app: the first steps wait behind it, and show when the reader comes to the figure', async () => {
    const d = depo(); d.gj.pref.hapatEPare = null;
    await ndiz(d); await gati();
    expect(mockVendet.hapat).toBeDefined();
    mockVendet = { mberritja: mockVendet.mberritja };
    await act(async () => { mockVendet.mberritja.onHap('L1'); }); await kalo(200);
    expect(mockVendet.lexuesi).toMatchObject({ liberId: 'L1', hera: 1 });
    expect(mockVendet.hapat).toBeUndefined(); expect(d.gj.pref.hapatEPare).toBeNull();
    await act(async () => { mockVendet.mberritja.onHap('L1'); }); await kalo(20); // sent once more: the reader hears of it
    expect(mockVendet.lexuesi.hera).toBe(2);
    await act(async () => { mockVendet.lexuesi.onMbyll(); }); await kalo(200);
    expect(mockVendet.hapat).toBeDefined(); expect(d.gj.pref.hapatEPare).toBeNull();
    // the app ended while the book was open: the steps still belong to this reader, though the shelf is not empty any more
    await act(async () => { mockVendet.mberritja.onHap('L1'); }); await kalo(200);
    await act(async () => { rrenja.unmount(); });
    d.gj.librat = [{ ...LIBRI, liber: { ...LIBRI.liber, mbaruar: null } }];
    await ndiz(d); await gati();
    expect(mockVendet.hapat).toBeDefined(); expect(d.gj.pref).toMatchObject({ hapatEPare: null, hapatPresin: true });
    await act(async () => { rrenja.unmount(); });
    const iVjeter = depo({ librat: d.gj.librat }); iVjeter.gj.pref.hapatEPare = null; // an older build: books, and no word about the steps
    await ndiz(iVjeter); await gati(); await kalo(50);
    expect(mockVendet.hapat).toBeUndefined(); expect(iVjeter.gj.pref.hapatEPare).toEqual(expect.any(String));
    await act(async () => { rrenja.unmount(); });
    await ndiz(d); await gati();
    await act(async () => { mockVendet.hapat.onMbaro(); }); await kalo(20); // closed there: the steps themselves write that they were seen
    mockVendet.hapat = undefined;
    await act(async () => { mockVendet.mberritja.onHap('L2'); }); await kalo(200);
    await act(async () => { mockVendet.lexuesi.onMbyll(); }); await kalo(200);
    expect(mockVendet.hapat).toBeUndefined();
  });

  test('another app sends the book that is open at a sentence: the page stays, and hears of it', async () => {
    await ndiz(depo()); await gati(); await thote({ t: 'hap', cka: 'thesari' }); await kalo(20);
    await act(async () => { mockVendet.thesari.onHapTe('L1', { cfi: 'k60' }); }); await kalo(20);
    await act(async () => { mockVendet.mberritja.onHap('L1'); }); await kalo(20);
    expect(mockVendet.lexuesi).toMatchObject({ liberId: 'L1', te: { cfi: 'k60' }, hera: 1 });
    await act(async () => { mockVendet.mberritja.onHap('L2'); }); await kalo(20);
    expect(mockVendet.lexuesi.liberId).toBe('L2'); expect(mockVendet.lexuesi.te).toBeUndefined();
  });

  test('with a screen reader the list says today\'s minutes, and that the goal is reached, once', async () => {
    mockLexues = true;
    const seance = (min: number) => [{ id: 's', liberId: 'L', filloi: '2026-12-22T07:00:00.000Z', mbaroi: '2026-12-22T08:00:00.000Z', sekonda: min * 60 }];
    const d = depo({ seancatSot: seance(12) });
    await ndiz(d); await gati(); await kalo(100);
    expect(document.querySelector('[aria-label="Rruga. Sot 12 nga 30 minuta."]')).not.toBeNull();
    d.gj.seancatSot = seance(31);
    await kthehu(); await kalo(200); await kthehu(); await kalo(200);
    expect(mockThene.filter((t) => t.includes('qëllimi u arrit'))).toEqual(['Sot 31 nga 30 minuta, qëllimi u arrit.']);
  });

  test('after a reading the head is bowed for twenty minutes, then the figure is calm again, though nothing was touched', async () => {
    const d = depo({ seancat: ['2026-12-22T08:41:00.000Z'], pare: { ...PARE, ide: 0 } }); // nineteen minutes ago
    await ndiz(d); await gati(); await kalo(200);
    expect(lloji('figura').map((m) => m.baza)).toEqual(['perqendrim']);
    await kalo(62_000);
    expect(lloji('figura').map((m) => m.baza)).toEqual(['perqendrim', 'qetesi']);
  });

  test('how the figure stood is remembered while it is looked at: ice seen today stands there until the idea of the return falls', async () => {
    const d = depo({ seancat: ['2026-12-10T08:00:00.000Z'], idete: [ide('2026-12-10T08:00:00.000Z', 'koka')], pare: { ...PARE, kur: '2026-12-10T09:00:00.000Z' } });
    await ndiz(d); await gati(); await kalo(200);
    expect(d.gj.pref.figura).toMatchObject({ baza: 'pritje' });
    await thote({ t: 'hap', cka: 'rruga' }); await kalo(100);
    d.gj.seancat.push('2026-12-22T09:00:00.000Z'); d.gj.idete.push(ide(new Date().toISOString(), 'barku'));
    await act(async () => { mockVendet.rruga.onMbrapa(); }); await kalo(1300);
    expect(lloji('figura').map((m) => [m.baza, m.damare])).toEqual([['pritje', 0]]);
    expect(lloji('ngjarja')).toEqual([expect.objectContaining({ ari: true, pas: { pikat: ['koka', 'barku'], baza: 'perqendrim', damare: 1, unaza: 0 } })]);
  });

  // 1.11.0: the look chosen by hand (rules 144 and 145).
  const gjendjet = () => (mockDergesat as any[]).filter((m) => m.t === 'gjendja').map((m) => m.gjendja);
  const teShtepia = async () => { await thote({ t: 'hap', cka: 'cilesimet' }); await kalo(100); await act(async () => { mockVendet.cilesimet.onPamja(); }); await kalo(100); };

  test('what was chosen is told at every start of the page, and nothing before the store has answered', async () => {
    const d = depo(ME_IDE);
    d.gj.pref.pamja = { lenda: 's', ora: 19 };
    await ndiz(d); await gati(); await kalo(200);
    expect([lloji('lenda').map((m) => m.lenda), lloji('ora').map((m) => m.ore), gjendjet()]).toEqual([['s'], [19], [null]]);
    await act(async () => { mockSkena.onRinis(); }); await gati(); await kalo(200);
    expect([lloji('lenda').map((m) => m.lenda), lloji('ora').map((m) => m.ore)]).toEqual([['s', 's'], [19, 19]]);
  });

  test('a choice shows at once, is kept, and the settings say it; the state is only for now', async () => {
    const d = depo({ pare: { ...PARE, ide: 0 } });
    await ndiz(d); await gati(); await kalo(200); await teShtepia();
    expect(mockVendet.pamja).toMatchObject({ pamja: { lenda: null, ora: null }, gjendja: null, gabimi: null, paFigure: false });
    await act(async () => { mockVendet.pamja.onPamja({ lenda: 'r', ora: null }); mockVendet.pamja.onGjendja('pritje'); }); await kalo(100);
    expect(lloji('lenda').at(-1)?.lenda).toBe('r');
    expect(gjendjet().at(-1)).toBe('pritje');
    expect(d.gj.pref.pamja).toEqual({ lenda: 'r', ora: null });
    await act(async () => { mockVendet.pamja.onMbrapa(); }); await kalo(100);
    expect(mockVendet.cilesimet.rreshtiIPamjes).toBe('Pritje · Rubin');
    // a Kremtim plays once and the sheet stands again on what was chosen before it
    await act(async () => { mockVendet.cilesimet.onPamja(); }); await kalo(100);
    await act(async () => { mockVendet.pamja.onGjendja('kremtim'); }); await kalo(5000);
    expect(mockVendet.pamja.gjendja).toBe('kremtim');
    await kalo(5200);
    expect(mockVendet.pamja.gjendja).toBe('pritje');
    expect(gjendjet().slice(-2)).toEqual(['kremtim', 'pritje']);
  });

  test('a choice that cannot be kept says so and still shows', async () => {
    const d = depo({ pare: { ...PARE, ide: 0 } });
    await ndiz(d); await gati(); await kalo(200); await teShtepia();
    d.ndryshoPreferencat = () => pas(() => 0).then(() => { throw new Error('plot'); });
    await act(async () => { mockVendet.pamja.onPamja({ lenda: 'r', ora: null }); }); await kalo(100);
    expect(mockVendet.pamja).toMatchObject({ pamja: { lenda: 'r', ora: null }, gabimi: expect.stringContaining('nuk u ruajt') });
  });

  test('reading, or something new in the figure, ends the chosen state', async () => {
    const d = depo({ pare: { ...PARE, ide: 0 } });
    await ndiz(d); await gati(); await kalo(200); await teShtepia();
    await act(async () => { mockVendet.pamja.onGjendja('frymezim'); }); await kalo(100);
    await act(async () => { mockVendet.pamja.onMbrapa(); }); await kalo(50);
    await act(async () => { mockVendet.cilesimet.onMbrapa(); }); await kalo(200);
    d.gj.idete.push(ide(new Date().toISOString()));
    await kthehu(); await kalo(1500);
    expect(gjendjet().at(-1)).toBe('frymezim');
    await thote({ t: 'luan', cka: 'ngjarja' }); await kalo(100);
    expect(gjendjet().at(-1)).toBeNull();
    await teShtepia();
    await act(async () => { mockVendet.pamja.onGjendja('pritje'); }); await kalo(50);
    await act(async () => { mockVendet.mberritja.onHap('L1'); }); await kalo(100); // a book opens over it
    await act(async () => { mockVendet.lexuesi.onMbyll(); }); await kalo(100); await gati(); await kalo(200);
    expect(gjendjet().at(-1)).toBeNull();
  });
});
