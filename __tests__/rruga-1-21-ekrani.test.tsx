// 1.21.0, Rruga and "Ktheje në veprim" as the reader meets them, on the web build with a stand-in for the store.
import React, { act } from 'react';
import { AccessibilityInfo, Keyboard, Platform } from 'react-native';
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
    expect(hapurTe).toEqual(['l2', { faqja: 4, ide: 'i-b' }]);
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

  /** The box that scrolls, and the news that its content was measured. */
  const kutiaQeRreshqet = () => { let e: any = gjithe(/^Guri i librit/)[0]; while (e && !['auto', 'scroll'].includes(getComputedStyle(e).overflowY)) e = e.parentElement; return e as HTMLElement; };
  const uMat = async () => { await act(async () => { (kutiaQeRreshqet().firstElementChild as any).__reactLayoutHandler({ nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 9000 } } }); }); await kalo(); };

  test('back from a book the page goes to where it stood, once, with the rows down to there already drawn', async () => {
    const shkoi = jest.fn();
    (HTMLElement.prototype as any).scroll = shkoi;
    try {
      const d = depoE(Array.from({ length: 80 }, (_, k) => pl(`p${k}`, { liberId: `l${k}` })));
      await vizato(rruga(d));
      const nisja = gjithe(/^Guri i librit/).length;
      await uMat();
      expect(shkoi).not.toHaveBeenCalled(); // from the figure the page stays at its beginning
      await vizato(<></>);
      await vizato(rruga(d, { kthimi: { guri: 'l30', y: 1200 } }));
      expect(gjithe(/^Guri i librit/).length).toBeGreaterThanOrEqual(Math.max(nisja, 1200 / 52));
      expect(shkoi).not.toHaveBeenCalled(); // nothing to stand on yet
      await uMat();
      expect(shkoi.mock.calls).toEqual([[expect.objectContaining({ top: 1200 })]]);
      await uMat(); // a stone the reader opens later changes the height, not the place
      expect(shkoi).toHaveBeenCalledTimes(1);
    } finally { delete (HTMLElement.prototype as any).scroll; }
  });

  test('the shell hears where the page stands once the scroll is quiet, and at once when a book is opened', async () => {
    const thene: KthimiNeRruge[] = [];
    await vizato(rruga(depoE([pl('a'), pl('b', { liberId: 'l2' })]), { onKthimi: (k: KthimiNeRruge) => thene.push(k) }));
    const rreshqit = async (y: number) => { const e = kutiaQeRreshqet(); e.scrollTop = y; await act(async () => { e.dispatchEvent(new Event('scroll')); }); };
    const para = thene.length;
    await rreshqit(300);
    await kalo(100);
    expect(thene).toHaveLength(para);
    await kalo(200);
    expect(thene.slice(para)).toEqual([{ guri: 'l1', y: 300 }]);
    await rreshqit(420);
    await prek('Më shumë për «Veprimi a»'); await prek('Hap te libri');
    expect(thene.at(-1)).toEqual({ guri: 'l1', y: 420 });
  });

  test('back from a book the stones stand in the order they had, also when the last open action of one was just ticked', async () => {
    const d = depoE([pl('a', { liberId: 'l1' }), pl('b', { liberId: 'l2', afati: fund(16) }), pl('c', { liberId: 'l3' })]);
    let mbajtur: any;
    const o = { onKthimi: (k: KthimiNeRruge) => { mbajtur = k; } };
    const gurat = () => gjithe(/^Guri i librit/).map((x) => x.getAttribute('aria-label')!.slice(20, 22));
    await vizato(rruga(d, o));
    await prek(/^Guri i librit Libri l2/);
    await prek('Ende pa bërë: Veprimi b'); await prek('Më vonë');
    expect(gurat()).toEqual(['l1', 'l2', 'l3']);
    await vizato(<></>);
    await vizato(rruga(d, { ...o, kthimi: mbajtur }));
    expect(gurat()).toEqual(['l1', 'l2', 'l3']);
    expect(veprimet()).toEqual(['Veprimi b', 'Veprimi b']); // still in "Për këtë javë", and under its open stone
    await vizato(<></>);
    await vizato(rruga(d)); // a new visit: what is done goes last
    expect(gurat()).toEqual(['l1', 'l3', 'l2']);
    await vizato(<></>);
    jest.setSystemTime(new Date(2026, 11, 17, 0, 5));
    await vizato(rruga(d, { kthimi: mbajtur })); // the book was closed after midnight
    expect(gurat()).toEqual(['l1', 'l3', 'l2']);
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

  describe('the sentence behind an action', () => {
    const tekstet = () => [...kutia.querySelectorAll<any>('div')].filter((x) => x.textContent === FJALI && x.__reactLayoutHandler);
    const mat = async (e: any, height: number, width = 300) => { await act(async () => { e.__reactLayoutHandler({ nativeEvent: { layout: { width, height } } }); }); };
    const rreshta = () => getComputedStyle(tekstet()[0]).getPropertyValue('-webkit-line-clamp');

    test('that goes on after three lines opens whole in place, and closes', async () => {
      let mbajtur: any;
      const o = { onKthimi: (k: KthimiNeRruge) => { mbajtur = k; } };
      await vizato(rruga(depoE([pl('a')]), o));
      expect(gjithe(FJALI)).toHaveLength(0); // not measured, or short: only a text
      await mat(tekstet()[0], 63);
      expect(tekstet()).toHaveLength(2); // the three lines are full: a hidden copy with a fourth one tells whether it goes on
      expect(tekstet()[1].getAttribute('aria-hidden')).toBe('true');
      await mat(tekstet()[1], 84);
      expect(tekstet()).toHaveLength(1);
      expect(rreshta()).toBe('3');
      await prek(FJALI);
      expect(rreshta()).toBe('');
      await vizato(<></>); // the row goes away (scrolled far, or a book was opened) and comes back: still open, and it can be closed
      await vizato(rruga(depoE([pl('a')]), { ...o, kthimi: mbajtur }));
      expect(rreshta()).toBe('');
      await mat(tekstet()[0], 126);
      await prek(FJALI);
      expect(rreshta()).toBe('3');
      await mat(tekstet()[0], 63);
      expect(gjithe(FJALI)).toHaveLength(1);
    });

    test('that fits exactly in three lines is no button: there is nothing more to show', async () => {
      await vizato(rruga(depoE([pl('a')])));
      await mat(tekstet()[0], 63);
      await mat(tekstet()[1], 63);
      expect(tekstet()).toHaveLength(1);
      expect(gjithe(FJALI)).toHaveLength(0);
      await mat(tekstet()[0], 63); // told again at the same width: not measured again
      expect(tekstet()).toHaveLength(1);
    });
  });

  describe('a field stays in sight above the keyboard', () => {
    /** The window as the keyboard leaves it (on the web it gets lower). */
    const dritare = async (w: number, h: number) => {
      for (const [k, v] of [['clientWidth', w], ['clientHeight', h]] as const) Object.defineProperty(document.documentElement, k, { configurable: true, value: v });
      await act(async () => { window.dispatchEvent(new Event('resize')); });
    };
    afterEach(async () => { for (const k of ['clientWidth', 'clientHeight']) delete (document.documentElement as any)[k]; await act(async () => { window.dispatchEvent(new Event('resize')); }); });
    const fusha = () => kutia.querySelector<HTMLElement>('textarea,input')!;
    /** Does this text come before the field? */
    const para = (t: string) => { const e = [...kutia.querySelectorAll<HTMLElement>('div')].filter((x) => x.textContent === t).at(-1)!; return (e.compareDocumentPosition(fusha()) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0; };

    test('"Ktheje në veprim": with room the place and the other action stand over it, without room under it; the field keeps what was written', async () => {
      const { FletaEVeprimit } = require('../src/ekranet/FletaEVeprimit');
      await dritare(390, 760);
      await vizato(<FletaEVeprimit depo={depoE([pl('a')]) as any} ide={{ id: 'i-a', teksti: FJALI, vendi: 'duart' }} onMbyll={() => undefined} />);
      expect([para('Duart'), para('Ka tashmë: «Veprimi a».')]).toEqual([true, true]);
      const f = fusha();
      await shkruaj('Hap dritaren');
      await dritare(320, 260);
      expect([para('Duart'), para('Ka tashmë: «Veprimi a».')]).toEqual([false, false]);
      expect(fusha()).toBe(f); // the same field, so the writing goes on
      expect((f as HTMLInputElement).value).toBe('Hap dritaren');
    });

    test('"Si shkoi?": the action stands over the field with room, under it without', async () => {
      await dritare(390, 760);
      const d = depoE([pl('a', { veprimi: 'Të shkruaj një letër të gjatë për gjyshen' })]);
      await vizato(rruga(d));
      await prek(/^Ende pa bërë/);
      expect(para('Të shkruaj një letër të gjatë për gjyshen')).toBe(true);
      const f = fusha();
      await dritare(320, 300);
      expect(para('Të shkruaj një letër të gjatë për gjyshen')).toBe(false);
      expect(fusha()).toBe(f);
    });

    test('on a phone the room ends where the keyboard begins, also for one that is already up', async () => {
      const { useVendiMbiTastiere } = require('../src/ekranet/mbiTastiere');
      const degjues: Record<string, (e: any) => void> = {};
      const k = (screenY: number, height: number) => ({ screenX: 0, screenY, width: 375, height });
      jest.replaceProperty(Platform, 'OS', 'ios' as any);
      jest.spyOn(Keyboard, 'addListener').mockImplementation(((n: string, f: any) => { degjues[n] = f; return { remove() {} }; }) as any);
      (Keyboard as any).metrics = () => k(407, 260);
      try {
        await dritare(375, 667);
        let vendi = 0;
        const Prova = () => { vendi = useVendiMbiTastiere().lartesia; return null; };
        await vizato(<Prova />);
        expect(vendi).toBe(407 - 24);
        await act(async () => { degjues.keyboardWillHide({}); });
        expect(vendi).toBe(667 - 24);
        await act(async () => { degjues.keyboardWillShow({ endCoordinates: k(0, 300) }); }); // less motion on the iPhone: no place, only a height
        expect(vendi).toBe(367 - 24);
      } finally { delete (Keyboard as any).metrics; }
    });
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
