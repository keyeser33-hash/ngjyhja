// 1.21.0, Sot under the finger: a second touch reaches nothing that has just come, "Zhbëj" stands in the title row, what went wrong says why.
import React, { act } from 'react';
import { AccessibilityInfo, Dimensions, Platform } from 'react-native';
import { GabimDepoje, type IdePerRikujtim } from '../src/kontrata/depo';
import type { Rikujtim, Seanca } from '../src/kontrata/modeli';
import type { Porcioni } from '../src/kontrata/porcioni';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [];
let mockLexues = false;
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('../src/kontrata/levizja', () => ({ ...jest.requireActual('../src/kontrata/levizja'), useLexuesiIEkranit: () => mockLexues }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const gjithe = (etiketa: string | RegExp) => [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].filter((x) => { const t = x.getAttribute('aria-label')!; return typeof etiketa === 'string' ? t === etiketa : etiketa.test(t); });
const prek = async (etiketa: string | RegExp, pas = 20) => { const e = gjithe(etiketa)[0]; if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(pas); };
const sheh = (t: string) => kutia.textContent!.replace(/\u00a0/g, ' ').includes(t); // "3 jan." is held together on the page
const ZHBEJ = 'Zhbëj përgjigjen';
const PA_VEND = 'S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.';

const ide = (k: number, shenimi: string | null = null): IdePerRikujtim => ({
  ide: { id: `i${k}`, liberId: 'l1', vendi: 'koka', teksti: `Fjalia ${k}.`, shenimi, faqja: 3, cfi: null, kapur: '2026-12-01T10:00:00.000Z' },
  titulliLibrit: 'Meditime', rikujtim: { ideId: `i${k}`, hapi: 0, radhaTjeter: '2026-12-02T10:00:00.000Z' },
});
function depoE(te: IdePerRikujtim[], seancat: Seanca[] = []) {
  const gjendja = new Map<string, Rikujtim>(te.map((x) => [x.ide.id, x.rikujtim]));
  const d = {
    porcioni: undefined as Porcioni | undefined, shkrime: [] as Rikujtim[], gabimi: null as unknown, nga: [] as string[], pret: null as Promise<void> | null,
    listoSeancat: async (nga: string) => { d.nga.push(nga); return seancat; }, merrQellimin: async () => 20,
    ruajQellimin: async () => { if (d.gabimi) throw d.gabimi; },
    rikujtimet: async (tani: string) => { if (d.pret) await d.pret; return { sot: te.filter((x) => { const r = gjendja.get(x.ide.id)!.radhaTjeter; return r !== null && r <= tani; }).map((x) => ({ ...x, rikujtim: gjendja.get(x.ide.id)! })), tjetra: null, kaIde: true }; },
    ruajRikujtimin: async (r: Rikujtim) => { if (d.gabimi) throw d.gabimi; d.shkrime.push(r); gjendja.set(r.ideId, r); },
    merrPreferencat: async () => ({ porcioni: d.porcioni }),
    ndryshoPreferencat: async (x: { porcioni: Porcioni }) => { d.porcioni = x.porcioni; return x; },
  };
  return d;
}

ueb('Sot', () => {
  const ekrani = (width: number, fontScale: number) => { jest.spyOn(Dimensions, 'get').mockReturnValue({ width, height: 844, scale: 2, fontScale }); };
  const hapur: string[] = [];
  const historia = jest.fn();
  beforeEach(() => {
    mockThene.length = 0; hapur.length = 0; mockLexues = false; historia.mockClear();
    jest.useFakeTimers({ now: new Date('2026-12-24T09:00:00.000Z') });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    ekrani(390, 1);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });
  const sot = (depo: any) => { const { EkraniSot } = require('../src/ekranet/EkraniSot'); return <EkraniSot depo={depo} vazhdo={null} onVazhdo={() => undefined} onHapTe={(id: string) => hapur.push(id)} onHistoria={historia} onMbrapa={() => undefined} pikat={null} />; };

  test('two quick touches are one answer; after a moment the next one counts', async () => {
    const d = depoE([ide(0), ide(1), ide(2)]);
    await vizato(sot(d));
    await prek('E mbaj mend', 100);
    await prek('E mbaj mend', 200);
    await prek('Përsërite');
    expect(d.shkrime.map((r) => r.ideId)).toEqual(['i0']);
    expect(sheh('2 nga 3')).toBe(true);
    await kalo(200);
    await prek('Përsërite');
    expect(d.shkrime.map((r) => r.ideId)).toEqual(['i0', 'i1']);
  });

  test('nothing in the card takes the second touch: not the book, not the action, not "Zhbëj", not "Edhe pak"', async () => {
    const d = depoE(Array.from({ length: 7 }, (_, k) => ide(k)));
    await vizato(sot(d));
    await prek('E mbaj mend');
    await prek('Hap te libri');
    await prek('Ktheje në veprim');
    await prek(ZHBEJ, 460);
    expect(hapur).toEqual([]);
    expect(gjithe('Mbyll')).toHaveLength(0); // no sheet over the page
    expect(d.shkrime).toHaveLength(1);
    for (let k = 1; k < 5; k++) await prek('E mbaj mend', k < 4 ? 460 : 20);
    await prek('Edhe pak');
    expect(d.porcioni).toMatchObject({ bere: 5, leje: 5 });
    await kalo(460);
    await prek('Edhe pak');
    expect(d.porcioni).toMatchObject({ leje: 10 });
  });

  test('"Zhbëj" works after the moment, and the sentence it brings back waits too', async () => {
    const d = depoE([ide(0), ide(1)]);
    await vizato(sot(d));
    await prek('Përsërite', 460);
    await prek(ZHBEJ, 100);
    expect(sheh('Fjalia 0.')).toBe(true);
    await prek('E mbaj mend');
    expect(d.shkrime).toHaveLength(2); // the answer and its undoing
  });

  test('with a screen reader there is nothing to wait for', async () => {
    mockLexues = true;
    const d = depoE([ide(0), ide(1), ide(2)]);
    await vizato(sot(d));
    await prek('E mbaj mend');
    await prek('E mbaj mend');
    expect(d.shkrime.map((r) => r.ideId)).toEqual(['i0', 'i1']);
  });

  test('the two answers say what they did, and "Zhbëj" stands in the title row, before the sentence', async () => {
    const d = depoE([ide(0), ide(1), ide(2)]);
    await vizato(sot(d));
    await prek('Përsërite', 460);
    expect(sheh('Kthehet nesër.')).toBe(true);
    expect(mockThene.at(-1)).toMatch(/^Kthehet nesër\. Zhbëj: butoni lart, te titulli\. /);
    const kreu = [...kutia.querySelectorAll('[role="heading"]')].find((x) => x.textContent === 'Ideja e ditës')!.parentElement!.parentElement!;
    expect(kreu.contains(gjithe(ZHBEJ)[0])).toBe(true);
    expect(kreu.contains(gjithe('E mbaj mend')[0])).toBe(false);
    await prek('E mbaj mend', 460);
    expect(sheh('Kthehet më 31 dhj.')).toBe(true);
    await kalo(5100);
    expect(gjithe(ZHBEJ)).toHaveLength(0);
  });

  test('after the last answer the page stays as it is while the store is asked again', async () => {
    const d = depoE([ide(0)]);
    await vizato(sot(d));
    d.pret = new Promise(() => undefined);
    await prek('Përsërite', 300);
    expect(sheh('Asnjë ide për sot. E radhës vjen më 25 dhj.')).toBe(true);
    expect(gjithe('Po hapen idetë…')).toHaveLength(0);
    expect(gjithe(ZHBEJ)).toHaveLength(1);
  });

  test.each([['normal text', 390, 1], ['larger text on a small phone', 360, 1.3], ['the largest text', 320, 2]])('the title row has the same room before an answer, after it, when it was not saved and once "Zhbëj" is gone: %s', async (_e, width, fontScale) => {
    ekrani(width, fontScale);
    const poshte = fontScale > 1;
    const kreu = () => [...kutia.querySelectorAll('[role="heading"]')].find((x) => x.textContent === 'Ideja e ditës')!.parentElement!.parentElement!;
    const d = depoE([ide(0), { ...ide(1), rikujtim: { ideId: 'i1', hapi: 4, radhaTjeter: '2026-12-02T10:00:00.000Z' } }, ide(2)]);
    await vizato(sot(d));
    const para = kreu().style.minHeight;
    expect(parseInt(para, 10)).toBeGreaterThanOrEqual(48);
    const njesoj = () => expect(kreu().style.minHeight).toBe(para);
    expect(kreu().textContent).toBe('Ideja e ditës1 nga 3');
    await prek('Përsërite', 460); njesoj();
    // under the title it stands in the place of the count; beside it both are seen
    expect(kreu().textContent!.replace(/\u00a0/g, ' ')).toBe(`Ideja e ditës${poshte ? '' : '2 nga 3'}Kthehet nesër.Zhbëj`);
    await kalo(5100); njesoj();
    expect(kreu().textContent).toBe('Ideja e ditës2 nga 3');
    await prek('E mbaj mend', 460); njesoj();
    expect(kreu().textContent!.replace(/\u00a0/g, ' ')).toContain(fontScale === 2 ? 'E mësove.Zhbëj' : 'E mësove. Fjalia mbetet te Thesari.Zhbëj');
    expect(mockThene.at(-1)).toMatch(/^E mësove\. Fjalia mbetet te Thesari\. /);
    // "Zhbëj" never stands beside the failure of another answer
    d.gabimi = new Error('disku');
    await prek('E mbaj mend'); njesoj();
    expect(kreu().textContent!.replace(/\u00a0/g, ' ')).toBe(`Ideja e ditës${poshte ? '' : '3 nga 3'}Nuk u ruajt. Provo përsëri.`);
    expect(gjithe(ZHBEJ)).toHaveLength(0);
    d.gabimi = null;
    await prek('E mbaj mend', 460); njesoj();
    expect(gjithe(ZHBEJ)).toHaveLength(1);
    await kalo(5100); njesoj();
  });

  test("the reader's own note comes back with the sentence, under the two answers", async () => {
    await vizato(sot(depoE([ide(0, 'Gjyshi e thoshte përmendsh.')])));
    const t = kutia.textContent!;
    expect(t.indexOf('Gjyshi e thoshte')).toBeGreaterThan(t.indexOf('Përsërite'));
    expect(t.indexOf('Gjyshi e thoshte')).toBeLessThan(t.indexOf('Ktheje në veprim'));
  });

  test('a full phone is named as such: for an answer, for its undoing and for the goal', async () => {
    const d = depoE([ide(0), ide(1)]);
    await vizato(sot(d));
    d.gabimi = new GabimDepoje(PA_VEND);
    await prek('E mbaj mend');
    expect(sheh(PA_VEND)).toBe(true);
    // in the title row, so the two answers stay under the finger for another try
    expect(kutia.textContent!.indexOf('S’ka vend')).toBeLessThan(kutia.textContent!.indexOf('Fjalia 0.'));
    expect(gjithe(ZHBEJ)).toHaveLength(0);
    d.gabimi = null;
    await prek('E mbaj mend', 460);
    expect(sheh(PA_VEND)).toBe(false);
    d.gabimi = new GabimDepoje(PA_VEND);
    await prek(ZHBEJ);
    expect(sheh(PA_VEND)).toBe(true);
    await kalo(5100);
    expect(sheh(PA_VEND)).toBe(false);
    await prek(/^Qëllimi, 20 minuta/);
    await prek('30 minuta në ditë');
    // over the choices, which are pressed again, and not in the part under them that never scrolls
    const [gabimi, zgjedhja] = [[...kutia.querySelectorAll('[role="alert"]')].find((x) => x.textContent === PA_VEND)!, gjithe('30 minuta në ditë')[0]];
    expect(gabimi.compareDocumentPosition(zgjedhja) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(gabimi.parentElement!.contains(zgjedhja)).toBe(true);
    expect(gabimi.parentElement!.contains(gjithe('Anulo')[0])).toBe(false);
  });

  test('the next sentence is seen from its beginning when the page stood further down, and only then', async () => {
    const shkoi: any[] = [];
    (HTMLElement.prototype as any).scroll = function (o: any) { shkoi.push(o); };
    const d = depoE([ide(0), ide(1), ide(2)]);
    await vizato(sot(d));
    await prek('E mbaj mend', 460);
    expect(shkoi).toEqual([]);
    let e = gjithe('E mbaj mend')[0];
    while (e.parentElement && !e.classList.toString().includes('overflowY')) e = e.parentElement;
    Object.defineProperty(e, 'scrollTop', { value: 400, configurable: true });
    await act(async () => { e.dispatchEvent(new Event('scroll', { bubbles: true })); });
    await kalo(200);
    // the title is out of sight now: a failure is said over the buttons
    d.gabimi = new GabimDepoje(PA_VEND);
    await prek('E mbaj mend');
    expect(kutia.textContent!.indexOf('S’ka vend')).toBeGreaterThan(kutia.textContent!.indexOf('Fjalia 1.'));
    d.gabimi = null;
    await prek('E mbaj mend', 460);
    expect(shkoi).toHaveLength(1);
    expect(shkoi[0]).toMatchObject({ top: 0 });
    delete (HTMLElement.prototype as any).scroll;
  });

  test('Historia draws the last year first and the older months after it', async () => {
    const seancat = Array.from({ length: 36 }, (_, k): Seanca => { const m = new Date(2026, 11 - k, 5, 10).toISOString(); return { id: `s${k}`, liberId: 'l', filloi: m, mbaroi: m, sekonda: 900, ngaPerqind: 0, deriPerqind: 0, ide: 0 }; });
    const bosh = async () => [];
    const d = { listoSeancat: async () => seancat, listoLibrat: bosh, listoIdete: bosh, listoVazot: bosh, listoPlanet: bosh, numeroPlanetEKryera: async () => 0, merrGjurmetELeximit: async () => null };
    const { EkraniHistoria } = require('../src/ekranet/EkraniHistoria');
    const pare: number[] = []; // how many months stand on the page at each commit
    const muajt = () => [...kutia.querySelectorAll('[role="heading"]')].filter((x) => / 20\d\d$/.test(x.textContent!)).length;
    await vizato(<React.Profiler id="h" onRender={() => pare.push(muajt())}><EkraniHistoria depo={d as any} onMbrapa={() => undefined} /></React.Profiler>);
    expect(pare.filter((n, k) => n > 0 && n !== pare[k - 1])).toEqual([12, 36]);
  });

  test('the title of the week opens the history; the sessions are read from the first one', async () => {
    const mbaroi = new Date('2026-12-24T08:00:00.000Z');
    const d = depoE([], [{ id: 's', liberId: 'l', filloi: mbaroi.toISOString(), mbaroi: mbaroi.toISOString(), sekonda: 3900, ngaPerqind: 0, deriPerqind: 0, ide: 0 }]);
    await vizato(sot(d));
    expect(d.nga).toEqual(['1970-01-01T00:00:00.000Z']);
    expect(sheh('65 min · qëllimi u arrit')).toBe(true);
    await prek('Java, 1 orë 5 min. Hap historinë e leximit');
    expect(historia).toHaveBeenCalledTimes(1);
  });
});
