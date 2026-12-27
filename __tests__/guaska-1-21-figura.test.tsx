// 1.23.0, the screen of the figure over a stand-in for the scene's page: what ended after its place was closed waits for its turn in the sky, a store
// that did not open is said, and the list that fades away still answers the finger that is already on its way.
import React, { act } from 'react';
import { AccessibilityInfo, Animated, Platform } from 'react-native';
import type { LajmiIFigures, TeDhenatEFigures } from '../src/bota/logjikaEMendimeve';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockSkena: any = null;
const mockDergesat: any[] = [], mockThene: string[] = [];
jest.mock('../src/bota/SkenaBota', () => { const R = require('react'); return { SkenaBota: (p: any) => { mockSkena = p; R.useImperativeHandle(p.ref, () => ({ dergo: (m: any) => mockDergesat.push(m) }), []); return null; } }; });
jest.mock('../src/kontrata/dridhja', () => ({ dridh: async () => undefined }));
jest.mock('../src/kontrata/zeri', () => { const V = require('react'); return { ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); }, useThene: (t: any) => { V.useEffect(() => { if (t) mockThene.push(t); }, [t]); } }; });
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 24, bottom: 34, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms: number) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); await Promise.resolve(); }); };
const BOSH: TeDhenatEFigures = { vazhdo: null, libra: 2, sot: { minuta: 0, qellimi: 20 }, ideja: null, baza: 'qetesi', pasKremtimit: null };
let hapur: any[] = [];
/** The shell's part: it keeps the news until they are said. */
function Guaska(p: { lajmet?: LajmiIFigures[]; teDhenat?: Partial<TeDhenatEFigures>; aktiv?: boolean; ngjarja?: any }) {
  const { EkraniBota } = require('../src/bota/EkraniBota');
  const [thene, setThene] = React.useState<readonly LajmiIFigures[]>([]);
  const lajmet = React.useMemo(() => (p.lajmet ?? []).filter((l) => !thene.includes(l)), [p.lajmet, thene]);
  const onLajmet = React.useCallback((x: readonly LajmiIFigures[]) => setThene((y) => [...y, ...x]), []);
  const kot = React.useCallback(() => undefined, []);
  const teDhenat = React.useMemo(() => ({ ...BOSH, ...p.teDhenat }), [p.teDhenat]);
  return <EkraniBota teDhenat={teDhenat} trupi={null} ideteGjithsej={0} aktiv={p.aktiv ?? true} neSkene mbuluar={false} ngritja={new Animated.Value(0)} figura={null} ngjarja={p.ngjarja ?? null} onNgjarja={kot}
    lajmet={lajmet} onLajmet={onLajmet} dridhjet={false} pamja={null} gjendja={null} diag={false} onHap={(v: any) => hapur.push(v)} onDrita={kot} onPaFigure={kot} onGabim={kot} />;
}
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); };
const gati = async (varianti = 'plote') => { await act(async () => { mockSkena.onMesazh({ t: 'gati', varianti }); }); };
const qielli = () => mockDergesat.filter((m) => m.t === 'qielli').map((m) => m.fjalia?.teksti ?? null);
const A: LajmiIFigures = { teksti: '«A» u shtua në raft.', gabim: false, liber: true };
const B: LajmiIFigures = { teksti: '«B» nuk u shkarkua. Nuk ka internet.', gabim: true };

ueb('the figure', () => {
  beforeEach(() => {
    mockDergesat.length = 0; mockThene.length = 0; hapur = [];
    jest.useFakeTimers({ now: new Date('2026-12-24T09:00:00.000Z') });
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockImplementation(async () => false);
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  test('the news stand in the sky one after another, six seconds each, and are said', async () => {
    const lajmet = [B, A];
    await vizato(<Guaska lajmet={lajmet} />); await gati(); await kalo(1500);
    expect(mockThene).toEqual(['«B» nuk u shkarkua. Nuk ka internet.']);
    await kalo(5000);
    expect(mockThene).toHaveLength(1);
    await kalo(2500);
    expect(mockThene).toEqual(['«B» nuk u shkarkua. Nuk ka internet.', '«A» u shtua në raft.']);
    await kalo(9000);
    expect(mockThene).toHaveLength(2);
    expect(qielli().filter((t) => t !== null && /«[AB]»/.test(t)).length).toBeGreaterThanOrEqual(2);
    expect(qielli().pop()).not.toMatch(/«[AB]»/); // and then the sky is as on any other day
  });

  test('not under a place, nor over an event, nor in the place of a finished book', async () => {
    const lajmet = [A], teDhenat = { pasKremtimit: { titulli: 'Libri', iRadhes: null } };
    await vizato(<Guaska lajmet={lajmet} aktiv={false} />); await gati(); await kalo(3000);
    await vizato(<Guaska lajmet={lajmet} teDhenat={teDhenat} />); await kalo(3000);
    expect(mockThene).toEqual([]);
    await vizato(<Guaska lajmet={lajmet} />); await kalo(1500);
    expect(mockThene).toEqual(['«A» u shtua në raft.']);
  });

  test('the store did not open: it stands in the sky and is said, with the way to try again', async () => {
    const teDhenat = { libra: null, sot: null, raftiNukUHap: true };
    await vizato(<Guaska teDhenat={teDhenat} />); await gati(); await kalo(7000);
    expect(mockThene).toContain('Rafti nuk u hap.');
    expect(mockDergesat.filter((m) => m.t === 'qielli').pop().fjalia).toMatchObject({ teksti: 'Rafti nuk u hap.', poshte: 'Provo përsëri' });
  });

  test('a touch on a row while the list fades opens its place, and the rows do not jump meanwhile', async () => {
    jest.spyOn(Animated, 'timing').mockImplementation(((_v: any, c: any) => { let t: any; return { start: (f: any) => { t = setTimeout(() => f?.({ finished: true }), c.duration); }, stop: () => clearTimeout(t), reset: () => undefined }; }) as any); // under Jest a movement ends at once
    await vizato(<Guaska />); await kalo(3000); // the scene is slow: the plain list stands here
    const rreshti = () => [...kutia.querySelectorAll<HTMLElement>('[role="button"]')].find((x) => /Biblioteka/.test(x.getAttribute('aria-label') ?? x.textContent ?? ''));
    expect(kutia.textContent).toContain('Po hapet bota…');
    expect(rreshti()).toBeDefined();
    await gati(); await kalo(40);
    expect(kutia.textContent).toContain('Po hapet bota…');
    let e: HTMLElement | null = rreshti()!;
    while (e && e !== kutia) { expect(getComputedStyle(e).pointerEvents).not.toBe('none'); expect(e.className).not.toMatch(/pointerEvents-(none|1ewcgjf)/); e = e.parentElement; }
    await act(async () => { rreshti()!.click(); });
    expect(hapur).toEqual([{ lloji: 'vend', vendi: { ku: 'biblioteka' } }]);
    await kalo(1500);
    expect(rreshti()).toBeUndefined();
  });
});
