// 1.21.0, Rruga and "Ktheje në veprim" as the reader meets them, on the web build with a stand-in for the store.
import React, { act } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { GabimDepoje, type PlanNeRruge } from '../src/kontrata/depo';
import type { Plan } from '../src/kontrata/modeli';
import type { KthimiNeRruge } from '../src/kontrata/navigimi';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
/** How many times a stone or an action was drawn. */
let mockVizatime = 0;
jest.mock('../src/ekranet/logjika', () => { const r = jest.requireActual('../src/ekranet/logjika'); return { ...r, mbushjaEGurit: (...a: any[]) => { mockVizatime++; return r.mbushjaEGurit(...a); }, tekstiIAfatit: (...a: any[]) => { mockVizatime++; return r.tekstiIAfatit(...a); } }; });
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const gjithe = (etiketa: string | RegExp) => [...kutia.querySelectorAll<HTMLElement>('[aria-label],[role=button]')].filter((x) => { const e = x.getAttribute('aria-label') ?? x.textContent ?? ''; return typeof etiketa === 'string' ? e === etiketa : etiketa.test(e); });
const prek = async (etiketa: string | RegExp) => { const e = gjithe(etiketa)[0]; if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(); };
const sheh = (t: string) => kutia.textContent!.includes(t);
const shkruaj = async (t: string) => {
  const f = kutia.querySelector<HTMLInputElement | HTMLTextAreaElement>('textarea,input')!;
  const vendos = Object.getOwnPropertyDescriptor(f.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value')!.set!;
  await act(async () => { vendos.call(f, t); f.dispatchEvent(new Event('input', { bubbles: true })); });
};

const fund = (d: number, m = 12) => new Date(2026, m - 1, d, 23, 59, 59, 999).toISOString();
const FJALI = 'Një zakon i vogël, i bërë çdo ditë, është më i fortë se një vendim i madh i marrë një herë, dhe askush nuk e sheh se si rritet deri në fund.';
function pl(id: string, o: Partial<Plan> & { liberId?: string; pa?: boolean } = {}): PlanNeRruge {
  const { liberId = 'l1', pa, ...plan } = o;
  return {
    plan: { id, ideId: `i-${id}`, veprimi: `Veprimi ${id}`, afati: null, kryer: null, siShkoi: null, ...plan },
    ide: pa ? null : { id: `i-${id}`, liberId, vendi: 'duart', teksti: FJALI, shenimi: null, faqja: 4, cfi: null, kapur: '2026-12-01T10:00:00.000Z' },
    liberId, titulliLibrit: `Libri ${liberId}`,
  };
}
function depoE(lista: PlanNeRruge[]) {
  const d = {
    lista, lexime: 0, shtuar: [] as any[], ndryshuar: [] as any[],
    listoPlanet: async () => { d.lexime++; return d.lista.map((p) => ({ ...p, plan: { ...p.plan } })); },
    shenoKryer: async (id: string, kryer: string | null) => { d.lista.find((p) => p.plan.id === id)!.plan.kryer = kryer; },
    ruajSiShkoi: async (id: string, t: string | null) => { d.lista.find((p) => p.plan.id === id)!.plan.siShkoi = t; },
    fshiPlan: async (id: string) => { d.lista = d.lista.filter((p) => p.plan.id !== id); },
    shtoPlan: async (x: any) => { d.shtuar.push(x); }, ndryshoPlanin: async (id: string, x: any) => { d.ndryshuar.push([id, x]); },
  };
  return d;
}

ueb('1.21.0', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 16, 9) }); // Wednesday
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  const rruga = (depo: any, o: any = {}) => { const { EkraniRruga } = require('../src/ekranet/EkraniRruga'); return <EkraniRruga depo={depo} onHapTe={() => undefined} onMbrapa={() => undefined} onThesari={() => undefined} sot={null} sotPret={0} onSot={() => undefined} {...o} />; };
  /** The actions in sight, in their order: those of the open stone, when nothing is due this week. */
  const veprimet = () => gjithe(/^(Ende pa bërë|E bërë): /).map((x) => x.getAttribute('aria-label')!.replace(/^.*: /, ''));

  test('an action of this week stands once on the first screen; without one the first stone is open', async () => {
    await vizato(rruga(depoE([pl('a', { afati: fund(16) })])));
    expect(veprimet()).toEqual(['Veprimi a']);
    expect(sheh('Për këtë javë')).toBe(true);
    await vizato(<></>);
    await vizato(rruga(depoE([pl('a')])));
    expect(gjithe('Guri i librit Libri l1, 0 nga 1 të bëra')).toHaveLength(1);
    expect(veprimet()).toEqual(['Veprimi a']);
    expect(sheh('Për këtë javë')).toBe(false);
  });

  test('back from a book the same stone is open, and the shell always knows which', async () => {
    const thene: KthimiNeRruge[] = [];
    const d = depoE([pl('a', { liberId: 'l1' }), pl('b', { liberId: 'l2' })]);
    let hapurTe: unknown;
    await vizato(rruga(d, { onKthimi: (k: KthimiNeRruge) => thene.push(k), onHapTe: (...a: unknown[]) => { hapurTe = a; } }));
    expect(thene.at(-1)).toEqual({ guri: 'l1', y: 0 });
    await prek(/^Guri i librit Libri l2/);
    expect(thene.at(-1)).toEqual({ guri: 'l2', y: 0 });
    await prek('Më shumë për «Veprimi b»');
    await prek('Hap te libri');
    expect(hapurTe).toEqual(['l2', { faqja: 4 }]);
    const mbajtur = thene.at(-1)!;
    await vizato(<></>);
    await vizato(rruga(d, { kthimi: mbajtur }));
    expect(veprimet()).toEqual(['Veprimi b']);
    await vizato(<></>);
    await vizato(rruga(d, { kthimi: { guri: null, y: 0 } })); // closed by the reader: nothing opens by itself
    expect(veprimet()).toEqual([]);
    await vizato(<></>);
    await vizato(rruga(d)); // from the figure: from the beginning
    expect(veprimet()).toEqual(['Veprimi a']);
  });

  test('only what is near the screen is drawn', async () => {
    await vizato(rruga(depoE(Array.from({ length: 600 }, (_, k) => pl(`p${k}`, { liberId: `l${k % 200}`, kryer: k % 2 ? '2026-12-01T10:00:00.000Z' : null })))));
    expect(sheh('300 veprime të hapura · 300 të bëra')).toBe(true);
    expect(gjithe(/^Guri i librit/).length).toBeLessThan(20);
  });

  test('"Si shkoi?" does not wait for the list, which already shows the tick; a list that fails to come says so after the sheet', async () => {
    const d = depoE([pl('a'), pl('b')]);
    await vizato(rruga(d));
    let prishet!: (e: Error) => void;
    d.listoPlanet = () => new Promise((_, jo) => { prishet = jo; });
    await prek('Ende pa bërë: Veprimi a');
    expect(gjithe('Si shkoi?').length).toBeGreaterThan(0);
    expect(gjithe('E bërë: Veprimi a')).toHaveLength(1);
    await act(async () => { prishet(new Error('disku')); });
    await kalo();
    expect(sheh('lista nuk u rifreskua')).toBe(false);
    await prek('Më vonë');
    expect(sheh('lista nuk u rifreskua')).toBe(true);
  });

  test('writing in "Si shkoi?" draws nothing behind the sheet again, and "Ruaj" has every letter', async () => {
    const d = depoE([pl('a'), pl('b')]);
    await vizato(rruga(d));
    await prek('Ende pa bërë: Veprimi a');
    mockVizatime = 0;
    for (const t of ['S', 'Sh', 'Shk', 'Shko', 'Shkoi mirë']) await shkruaj(t);
    expect(mockVizatime).toBe(0);
    await prek('Ruaj');
    expect(d.lista[0].plan.siShkoi).toBe('Shkoi mirë');
    expect(sheh('Si shkoi: Shkoi mirë')).toBe(true);
  });

  test('what was written in "Si shkoi?" and not saved is there again; "Anulo" lets it go', async () => {
    const d = depoE([pl('a', { kryer: '2026-12-15T10:00:00.000Z', siShkoi: 'Mirë' })]);
    await vizato(rruga(d));
    const hapeSi = async () => { await prek('Më shumë për «Veprimi a»'); await prek('Si shkoi?'); };
    const fusha = () => kutia.querySelector('textarea')!.value;
    await hapeSi();
    await shkruaj('Mirë, por vonë');
    await prek('Mbyll');
    await hapeSi();
    expect(fusha()).toBe('Mirë, por vonë');
    await prek('Anulo');
    await hapeSi();
    expect(fusha()).toBe('Mirë');
  });

  test('a removal on a full phone says that there is no room, and the action stays', async () => {
    const d = depoE([pl('a')]);
    d.fshiPlan = async () => { throw new GabimDepoje('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.'); };
    await vizato(rruga(d));
    await prek('Më shumë për «Veprimi a»'); await prek('Hiqe veprimin');
    await kalo(400); // the button that removes does not hear a touch at once (rule 209)
    await prek('Hiqe');
    expect(sheh('S’ka vend në telefon.')).toBe(true);
    expect(sheh('Veprimi a')).toBe(true);
  });

  test('midnight with the page open: "deri sot" becomes "afati ishte më", tomorrow becomes today', async () => {
    jest.setSystemTime(new Date(2026, 11, 16, 23, 57));
    await vizato(rruga(depoE([pl('a', { afati: fund(16) }), pl('b', { afati: fund(17) })])));
    expect(sheh('deri sot')).toBe(true);
    expect(sheh('deri nesër')).toBe(true);
    await act(async () => { jest.advanceTimersByTime(4 * 60_000); });
    await kalo();
    expect(sheh('afati ishte më 16 dhj')).toBe(true);
    expect(sheh('deri sot')).toBe(true);
    expect(sheh('deri nesër')).toBe(false);
    expect(kutia.textContent!.indexOf('Veprimi b')).toBeLessThan(kutia.textContent!.indexOf('Veprimi a')); // what is due today comes first
  });

  test('empty: Thesari when there are sentences; else the book in hand, or Biblioteka', async () => {
    const shkuar: string[] = [];
    const o = { onThesari: () => shkuar.push('thesari'), onBiblioteka: () => shkuar.push('biblioteka'), onVazhdo: (id: string) => shkuar.push(id) };
    const vazhdo = { liber: { id: 'l9', titulli: 'Meditime' } };
    await vizato(rruga(depoE([]), { ...o, kaIde: true, vazhdo })); await prek('Hap Thesarin');
    await vizato(rruga(depoE([]), { ...o, kaIde: null, vazhdo })); await prek('Hap Thesarin'); // not known yet: nothing changes
    await vizato(rruga(depoE([]), { ...o, kaIde: false, vazhdo })); await prek('Vazhdo «Meditime»');
    expect(sheh('Kap një fjali gjatë leximit')).toBe(true);
    await vizato(rruga(depoE([]), { ...o, kaIde: false, vazhdo: null })); await prek('Hap Bibliotekën');
    expect(shkuar).toEqual(['thesari', 'thesari', 'l9', 'biblioteka']);
  });

  test('a sentence that fills its lines opens whole in place, and closes', async () => {
    await vizato(rruga(depoE([pl('a')])));
    expect(gjithe(FJALI)).toHaveLength(0); // not measured, or short: only a text
    const teksti = [...kutia.querySelectorAll<any>('div')].find((x) => x.textContent === FJALI && x.__reactLayoutHandler);
    await act(async () => { teksti.__reactLayoutHandler({ nativeEvent: { layout: { height: 63 } } }); });
    const rreshta = () => getComputedStyle([...kutia.querySelectorAll<HTMLElement>('div')].filter((x) => x.textContent === FJALI).at(-1)!).getPropertyValue('-webkit-line-clamp');
    expect(rreshta()).toBe('3');
    await prek(FJALI);
    expect(rreshta()).toBe('');
    await prek(FJALI);
    expect(rreshta()).toBe('3');
  });

  describe('"Ktheje në veprim"', () => {
    const fleta = (depo: any, o: any = {}) => { const { FletaEVeprimit } = require('../src/ekranet/FletaEVeprimit'); return <FletaEVeprimit depo={depo} ide={{ id: 'i-a', teksti: FJALI, vendi: 'duart' }} onMbyll={() => undefined} {...o} />; };

    test('says that the sentence already has an action, only for a new one and only before the writing begins', async () => {
      const d = depoE([pl('a'), pl('b')]);
      await vizato(fleta(d));
      expect(sheh('Ka tashmë: «Veprimi a».')).toBe(true);
      await vizato(<></>);
      await vizato(fleta(d, { plan: d.lista[0].plan }));
      expect(sheh('Ka tashmë')).toBe(false);
      await vizato(<></>);
      let jep!: (l: PlanNeRruge[]) => void;
      d.listoPlanet = () => new Promise((ok) => { jep = ok; });
      await vizato(fleta(d));
      await shkruaj('Shkruaj');
      await act(async () => { jep(d.lista); }); await kalo();
      expect(sheh('Ka tashmë')).toBe(false);
      await vizato(<></>);
      d.listoPlanet = async () => { throw new Error('disku'); };
      await vizato(fleta(d, { ide: { id: 'i-b', teksti: FJALI, vendi: null } }));
      expect(kutia.querySelector('[role=alert]')).toBeNull();
    });

    test('"Sot" is the day of "Ruaj", also when the sheet stood open overnight', async () => {
      jest.setSystemTime(new Date(2026, 11, 15, 21));
      const d = depoE([]);
      await vizato(fleta(d));
      await shkruaj('Hap dritaren');
      await prek('Afati: Sot');
      jest.setSystemTime(new Date(2026, 11, 16, 8));
      await prek('Ruaj');
      expect(d.shtuar).toEqual([{ ideId: 'i-a', veprimi: 'Hap dritaren', afati: fund(16) }]);
    });

    test('an old deadline that is not touched is kept, and its chip has the year', async () => {
      const d = depoE([]);
      const afati = new Date(2025, 11, 20, 23, 59, 59, 999).toISOString();
      await vizato(fleta(d, { plan: { ...pl('a').plan, afati } }));
      expect(gjithe('Afati aktual, 20 dhj 2025')[0].textContent).toBe('Deri më 20 dhj 2025');
      await prek('Ruaj');
      expect(d.ndryshuar).toEqual([['a', { veprimi: 'Veprimi a', afati }]]);
    });

    test('on a Sunday the untouched "Këtë javë" is the next Sunday', async () => {
      jest.setSystemTime(new Date(2026, 11, 27, 22, 30));
      const d = depoE([]);
      await vizato(fleta(d));
      await shkruaj('Hap dritaren'); await prek('Ruaj');
      expect(d.shtuar[0].afati).toBe(new Date(2027, 0, 3, 23, 59, 59, 999).toISOString());
    });
  });
});
