// 1.23.0, the parts every place is built from, on the web build with a stand-in for the sizes jsdom does not give: the guard against a second touch
// (rules 99 and 209), a sheet that does not fit, its bottom edge, a pair of buttons, a row on a narrow phone, the edge of a text field.
import React, { act } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, Text } from 'react-native';
import { NGJYRA } from '../src/kontrata/tema';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 };
jest.mock('react-native-web/dist/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));
jest.mock('react-native-web/dist/cjs/exports/useWindowDimensions', () => ({ __esModule: true, default: () => mockDritare }));
let mockSkaji = 0;
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 24, bottom: mockSkaji, left: 0, right: 0 }) }));

const { Butoni, Cifti, Fleta, FletaEVendit, Rresht, SkajiPoshte, faqja } = require('../src/kontrata/pamja');
const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement, mePak = false;
/** What jsdom does not measure: `[data-testid]` or a part of it, and its height. */
let larte = (_e: HTMLElement): number => 0;
/** The browser says that one thing has another size now (react-native-web keeps one observer for all). */
let umat: (e: HTMLElement) => void = () => undefined;
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(20); };
const kalo = async (ms: number) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); await Promise.resolve(); }); };
const gjej = (id: string) => kutia.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const butoni = (t: string) => { const e = [...kutia.querySelectorAll<HTMLElement>('[role="button"]')].find((x) => (x.getAttribute('aria-label') ?? x.textContent) === t || x.textContent === t); if (!e) throw new Error(`mungon ${t}`); return e; };
const prek = async (e: HTMLElement) => { await act(async () => { e.click(); }); };
/** The value of a style as the browser holds it, set in line or by a class. */
const stili = (e: HTMLElement, cila: string) => getComputedStyle(e).getPropertyValue(cila);

beforeEach(() => {
  mockDritare = { width: 390, height: 844, scale: 2, fontScale: 1 }; mockSkaji = 0; mePak = false; larte = () => 0;
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockImplementation(async () => mePak);
  (globalThis as any).ResizeObserver = class { constructor(private f: any) { umat = (e) => this.f([{ target: e }]); } observe(e: any) { this.f([{ target: e }]); } unobserve() {} disconnect() {} };
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get(this: HTMLElement) { return larte(this); } });
  kutia = document.body.appendChild(document.createElement('div'));
  rrenja = require('react-dom/client').createRoot(kutia);
});
afterEach(async () => {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks();
  delete (HTMLElement.prototype as any).offsetHeight;
});

function Vendi(p: { celesi?: string | null; plote?: boolean; onPlote?: (v: boolean) => void; onMbyll?: () => void; poshte?: number; y: Animated.Value; children?: any }) {
  return (
    <FletaEVendit celesi={p.celesi ?? ''} lartesia={844} siper={24} poshte={p.poshte ?? 0} plote={p.plote ?? false} onPlote={p.onPlote ?? (() => undefined)} y={p.y}
      onMbyll={p.onMbyll ?? (() => undefined)} onMbuluar={() => undefined} onIku={() => undefined} onErrur={() => undefined}>
      {p.celesi ? p.children ?? <Text>vendi</Text> : null}
    </FletaEVendit>
  );
}

ueb('a second touch belongs to what stood there before', () => {
  test('after a place closes the figure takes no touch for 350 ms, and then it does', async () => {
    const y = new Animated.Value(844);
    await vizato(<Vendi y={y} celesi="thesari" />);
    expect(gjej('roja-e-prekjes')).not.toBeNull();
    await kalo(400);
    expect(gjej('roja-e-prekjes')).toBeNull();
    await vizato(<Vendi y={y} celesi={null} />);
    expect(gjej('roja-e-prekjes')).not.toBeNull(); // the finger that hit ✕ twice
    await kalo(280);
    expect(gjej('roja-e-prekjes')).not.toBeNull();
    await kalo(120);
    expect(gjej('roja-e-prekjes')).toBeNull();
  });
  test('with less motion the sheet is gone at once; the wait is the same', async () => {
    mePak = true;
    const y = new Animated.Value(844);
    await vizato(<Vendi y={y} celesi="thesari" />); await kalo(400);
    await vizato(<Vendi y={y} celesi={null} />); await kalo(40);
    expect(kutia.textContent).toBe('');
    expect(gjej('roja-e-prekjes')).not.toBeNull();
    await kalo(400);
    expect(gjej('roja-e-prekjes')).toBeNull();
  });
  /** The guard, now and after each wait. */
  const roja = async (...pritjet: number[]) => { const g = [gjej('roja-e-prekjes') !== null]; for (const ms of pritjet) { await kalo(ms); g.push(gjej('roja-e-prekjes') !== null); } return g; };
  test('a sheet inside a place too: when it opens, takes another step, gives its room to another and closes; not when only its words change', async () => {
    const y = new Animated.Value(844);
    const me = (f: any) => <Vendi y={y} celesi="biblioteka"><Text>rafti</Text>{f}</Vendi>;
    const F = (p: { hapi?: string; t?: string }) => <Fleta hapi={p.hapi} titulli={p.t ?? 'Meditime'} onMbyll={() => undefined}><Text>{p.hapi}</Text></Fleta>;
    await vizato(me(null)); await kalo(400);
    expect(await roja()).toEqual([false]);
    for (const f of [<F key="a" hapi="veprime" />, <F key="a" hapi="konfirmo" />, <F key="b" hapi="emri" />, null]) {
      await vizato(me(f));
      expect(await roja(280, 80)).toEqual([true, true, false]);
    }
    await vizato(me(<F key="a" hapi="veprime" />)); await kalo(400);
    await vizato(me(<F key="a" hapi="veprime" t="Titull tjetër" />));
    expect(await roja()).toEqual([false]);
  });
  test('a place that rises for a tall sheet: its rows pass under the finger, so the wait begins when it has stopped; with less motion there is nothing to wait for', async () => {
    larte = (e) => (e.textContent!.includes('Zgjedhje') ? (stili(e, 'overflow-y') === 'auto' ? 300 : 520) : 0);
    const Me = ({ fleta }: { fleta: boolean }) => {
      const [plote, setPlote] = React.useState(false);
      return <Vendi y={React.useRef(new Animated.Value(844)).current} celesi="biblioteka" plote={plote} onPlote={setPlote}>{fleta ? <Fleta titulli="Meditime" onMbyll={() => undefined}><Text>Zgjedhje</Text></Fleta> : <Text>rafti</Text>}</Vendi>;
    };
    await vizato(<Me fleta={false} />); await kalo(400);
    await vizato(<Me fleta />);
    expect(butoni('Ngushto')).toBeTruthy();
    expect(await roja(320, 300, 60)).toEqual([true, true, true, false]);
    await act(async () => { rrenja.unmount(); }); rrenja = require('react-dom/client').createRoot(kutia);
    mePak = true;
    await vizato(<Me fleta={false} />); await kalo(400);
    await vizato(<Me fleta />);
    expect(await roja(300, 80)).toEqual([true, true, false]);
  });
  test('a touch on the handle: what the place brings under the finger waits too, both ways; a place made full by the shell does not', async () => {
    const Me = ({ nga }: { nga?: boolean }) => {
      const [plote, setPlote] = React.useState(false);
      return <Vendi y={React.useRef(new Animated.Value(844)).current} celesi="biblioteka" plote={nga || plote} onPlote={setPlote} />;
    };
    await vizato(<Me />); await kalo(400);
    for (const e of [() => butoni('Zgjero'), () => butoni('Ngushto'), () => gjej('mbi-doreze')!]) {
      await prek(e());
      expect(await roja(280, 80)).toEqual([true, true, false]);
    }
    await prek(butoni('Ngushto')); await kalo(400);
    await vizato(<Me nga />);
    expect(await roja()).toEqual([false]);
  });
  test('a red button under the finger that asked for it does not confirm by itself; the others answer at once', async () => {
    const bere: string[] = [];
    const Pyet = ({ rrezik }: { rrezik: boolean }) => <Butoni tekst="Hiqe" lloji={rrezik ? 'rrezik' : 'dytesor'} onPress={() => bere.push(rrezik ? 'hoqi' : 'pyeti')} />;
    await vizato(<Pyet rrezik={false} />);
    await prek(butoni('Hiqe')); await vizato(<Pyet rrezik />);
    await prek(butoni('Hiqe'));
    expect(bere).toEqual(['pyeti']);
    await kalo(360); await prek(butoni('Hiqe'));
    expect(bere).toEqual(['pyeti', 'hoqi']);
  });
});

ueb('the handle', () => {
  test('a finger a little above the edge enlarges the place, it does not close it; not when it is full or holds a sheet', async () => {
    const y = new Animated.Value(844), bere: string[] = [];
    const p = { y, celesi: 'thesari', onPlote: (v: boolean) => bere.push(`plote ${v}`), onMbyll: () => bere.push('mbyll') };
    await vizato(<Vendi {...p} />); await kalo(400);
    const mbi = gjej('mbi-doreze')!;
    expect(parseFloat(stili(mbi, 'height')) + 26).toBeGreaterThanOrEqual(48);
    expect(parseFloat(stili(mbi, 'top')) + parseFloat(stili(mbi, 'height'))).toBe(Math.round(844 * 0.38));
    await prek(mbi);
    expect(bere).toEqual(['plote true']);
    await vizato(<Vendi {...p} plote />);
    expect(gjej('mbi-doreze')).toBeNull();
    await vizato(<Vendi {...p}><Fleta titulli="Një fletë" onMbyll={() => undefined} /></Vendi>);
    expect(gjej('mbi-doreze')).toBeNull();
  });
});

ueb('a sheet inside a place', () => {
  const FLETA_E_GJATE = (e: HTMLElement) => (e.textContent!.includes('Zgjedhje') ? (e.parentElement?.parentElement && stili(e, 'overflow-y') === 'auto' ? 300 : 520) : 0);
  test('what does not fit opens the place fully, once for each opening', async () => {
    const y = new Animated.Value(844), bere: boolean[] = [];
    larte = FLETA_E_GJATE;
    const me = (n: number, hapi = 'a') => <Vendi y={y} celesi="thesari" onPlote={(v) => bere.push(v)}><Fleta titulli="Fjalia" hapi={hapi} onMbyll={() => undefined}><Text>{`Zgjedhje ${n}`}</Text></Fleta></Vendi>;
    await vizato(me(1));
    expect(bere).toEqual([true]);
    await vizato(me(2)); await vizato(me(3, 'b'));
    expect(bere).toEqual([true]); // made small again by the reader, it stays small
  });
  test('what fits leaves the place as it was', async () => {
    const bere: boolean[] = [];
    larte = (e) => (e.textContent!.includes('Zgjedhje') ? 300 : 0);
    await vizato(<Vendi y={new Animated.Value(844)} celesi="thesari" onPlote={(v) => bere.push(v)}><Fleta titulli="Fjalia" onMbyll={() => undefined}><Text>Zgjedhje</Text></Fleta></Vendi>);
    expect(bere).toEqual([]);
  });
  test('content that grows says its size before its room does: the new number is not held against the old room', async () => {
    const bere: boolean[] = [];
    let permbajtja = 217, vendi = 217;
    const eshteVendi = (e: HTMLElement) => stili(e, 'overflow-y') === 'auto';
    larte = (e) => (e.textContent!.includes('Zgjedhje') ? (eshteVendi(e) ? vendi : permbajtja) : 0);
    await vizato(<Vendi y={new Animated.Value(844)} celesi="thesari" onPlote={(v) => bere.push(v)}><Fleta titulli="Fjalia" onMbyll={() => undefined}><Text>Zgjedhje</Text></Fleta></Vendi>);
    const rrjedha = [...kutia.querySelectorAll<HTMLElement>('div')].find((e) => e.textContent!.includes('Zgjedhje') && eshteVendi(e))!;
    const thuajMasen = async (e: HTMLElement) => { await act(async () => { umat(e); jest.advanceTimersByTime(2); await Promise.resolve(); }); };
    permbajtja = 271; await thuajMasen(rrjedha.firstElementChild as HTMLElement);
    vendi = 271; await thuajMasen(rrjedha);
    await kalo(60);
    expect(bere).toEqual([]);
    permbajtja = 600; await thuajMasen(rrjedha.firstElementChild as HTMLElement); await kalo(60);
    expect(bere).toEqual([true]); // and one that truly does not fit still opens the place
  });

  /** The covering layer of the sheet, and the padding that keeps its last thing above the phone's bar. */
  const mbulesa = () => butoni('Mbyll').parentElement!;
  test('it reaches the edge of the screen, and its last thing stands above the phone\'s bar, in a place, by itself and in the reader', async () => {
    mockSkaji = 48;
    const F = (p: { fundi?: boolean }) => <Fleta titulli="Fjalia" onMbyll={() => undefined} fundi={p.fundi ? <Text testID="fundi">Mbaro</Text> : undefined}><Text testID="brenda">Zgjedhje</Text></Fleta>;
    const poshte = (id: string) => parseFloat(stili(gjej(id)!.parentElement!, 'padding-bottom'));
    await vizato(<F />);
    expect([stili(mbulesa(), 'bottom'), poshte('brenda')]).toEqual(['0px', 64]);
    await vizato(<F fundi />);
    expect([poshte('brenda'), poshte('fundi')]).toEqual([16, 64]);
    await vizato(<SkajiPoshte.Provider value={48}><F fundi /></SkajiPoshte.Provider>); // the reader's page already stops above the bar
    expect([stili(mbulesa(), 'bottom'), poshte('fundi')]).toEqual(['-48px', 64]);
    await vizato(<Vendi y={new Animated.Value(844)} celesi="thesari" poshte={48}><F fundi /></Vendi>);
    const fletet = [...kutia.querySelectorAll<HTMLElement>('[aria-label="Mbyll"]')].map((e) => stili(e.parentElement!, 'bottom'));
    expect(fletet).toContain('-48px');
    expect(poshte('fundi')).toBe(64);
  });
});

ueb('a pair and a row', () => {
  test('a pair is of one height, and says "Provo përsëri" in one line on a 320 px phone', async () => {
    await vizato(<Cifti><Butoni tekst="Provo përsëri" onPress={() => undefined} /><Butoni tekst="Mbyll" onPress={() => undefined} /></Cifti>);
    for (const t of ['Provo përsëri', 'Mbyll']) { expect(stili(butoni(t), 'flex-grow')).toBe('1'); expect(stili(butoni(t), 'padding-left')).toBe('12px'); }
  });
  test.each([[320, 1, false], [320, 1.15, false], [320, 1.2, true], [360, 1.3, false], [360, 1.35, true], [390, 1.4, true]])('at %s px with text x%s the value stands under the title: %s', async (width, fontScale, poshte) => {
    mockDritare = { ...mockDritare, width, fontScale };
    await vizato(<Rresht titulli="Dallimi mes të këqijave" vlera="Mbaron sot" />);
    const v = [...kutia.querySelectorAll<HTMLElement>('div')].filter((e) => e.textContent === 'Mbaron sot').pop()!;
    const t = [...kutia.querySelectorAll<HTMLElement>('div')].filter((e) => e.textContent === 'Dallimi mes të këqijave').pop()!;
    expect(v.parentElement === t.parentElement).toBe(poshte);
  });
});

const ngjyra = (c: string): number[] => (c[0] === '#' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g)!.map(Number));
const mbi = (c: string, f: string) => { const [r, g, b, a = 1] = ngjyra(c), s = ngjyra(f); return [r, g, b].map((x, i) => x * a + s[i] * (1 - a)); };
const ndricimi = (c: number[]) => { const [r, g, b] = c.map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const kontrasti = (c: string, f: string) => { const [a, b] = [ndricimi(mbi(c, f)), ndricimi(ngjyra(f))].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };
test('the edge of a text field can be seen: at least 3 to 1 with what is around it and inside it', () => {
  const c = StyleSheet.flatten(faqja.fusheTeksti) as { borderColor: string; backgroundColor: string };
  expect(c.borderColor).toBe(NGJYRA.vijeFushe);
  for (const f of [c.backgroundColor, NGJYRA.nate, NGJYRA.nateLart]) expect(kontrasti(c.borderColor, f)).toBeGreaterThanOrEqual(3);
});
