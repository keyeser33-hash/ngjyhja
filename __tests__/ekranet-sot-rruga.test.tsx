// Sot, Rruga and Historia as the reader meets them (rules 126, 134 to 136), on the web build with a stand-in for the store.
import React, { act } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import type { IdePerRikujtim, PlanNeRruge } from '../src/kontrata/depo';
import type { Rikujtim } from '../src/kontrata/modeli';
import type { Porcioni } from '../src/kontrata/porcioni';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const mockThene: string[] = [];
jest.mock('../src/kontrata/zeri', () => ({ ...jest.requireActual('../src/kontrata/zeri'), thuaj: (t: any) => { if (t) mockThene.push(t); } }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

const ueb = Platform.OS === 'web' && typeof document !== 'undefined' ? describe : describe.skip;
let rrenja: any, kutia: HTMLElement;
const kalo = async (ms = 20) => { for (let i = 0; i < ms; i += 10) await act(async () => { jest.advanceTimersByTime(10); for (let j = 0; j < 12; j++) await Promise.resolve(); }); };
const vizato = async (e: any) => { await act(async () => { rrenja.render(e); }); await kalo(); };
const gjithe = (etiketa: string) => [...kutia.querySelectorAll<HTMLElement>('[aria-label]')].filter((x) => x.getAttribute('aria-label') === etiketa);
const prek = async (etiketa: string, pritja = 460) => { const e = gjithe(etiketa)[0]; if (!e) throw new Error(`mungon "${etiketa}": ${kutia.textContent}`); await act(async () => { e.click(); }); await kalo(pritja); }; // what has just come takes no touch for 450 ms
const sheh = (t: string) => kutia.textContent!.includes(t);

const ide = (k: number): IdePerRikujtim => ({
  ide: { id: `i${k}`, liberId: 'l1', vendi: 'koka', teksti: `Fjalia ${k}.`, shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z' },
  titulliLibrit: 'Meditime', rikujtim: { ideId: `i${k}`, hapi: 0, radhaTjeter: '2026-12-02T10:00:00.000Z' },
});

/** A store that remembers review states, so what is due follows from them. */
function depoE(n: number, o: { pref?: Porcioni; prefPrishet?: boolean; fillimi?: IdePerRikujtim[] } = {}) {
  const te = o.fillimi ?? Array.from({ length: n }, (_, k) => ide(k));
  const gjendja = new Map<string, Rikujtim>(te.map((x) => [x.ide.id, x.rikujtim]));
  const d = {
    porcioni: o.pref, shkrime: [] as Rikujtim[], deshton: false,
    listoSeancat: async () => [], merrQellimin: async () => 20,
    rikujtimet: async (tani: string) => ({ sot: te.filter((x) => { const r = gjendja.get(x.ide.id)!.radhaTjeter; return r !== null && r <= tani; }).map((x) => ({ ...x, rikujtim: gjendja.get(x.ide.id)! })), tjetra: null, kaIde: true }),
    ruajRikujtimin: async (r: Rikujtim) => { if (d.deshton) throw new Error('disku'); d.shkrime.push(r); gjendja.set(r.ideId, r); },
    merrPreferencat: async () => { if (o.prefPrishet) throw new Error('disku'); return { porcioni: d.porcioni }; },
    ndryshoPreferencat: async (x: { porcioni: Porcioni }) => { if (o.prefPrishet) throw new Error('disku'); d.porcioni = x.porcioni; return x; },
  };
  return d;
}

ueb('1.10.0', () => {
  beforeEach(() => {
    mockThene.length = 0;
    jest.useFakeTimers({ now: new Date('2026-12-24T09:00:00.000Z') });
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((() => ({ remove() {} })) as any);
    kutia = document.body.appendChild(document.createElement('div'));
    rrenja = require('react-dom/client').createRoot(kutia);
  });
  afterEach(async () => { await act(async () => { rrenja.unmount(); }); kutia.remove(); jest.useRealTimers(); jest.restoreAllMocks(); });

  const sot = (depo: any) => { const { EkraniSot } = require('../src/ekranet/EkraniSot'); return <EkraniSot depo={depo} vazhdo={null} onVazhdo={() => undefined} onHapTe={() => undefined} onHistoria={() => undefined} onMbrapa={() => undefined} pikat={null} />; };
  const ZHBEJ = 'Zhbëj përgjigjen';

  test('five answers, then "Mjafton për sot"; "Edhe pak" gives five more', async () => {
    const d = depoE(12);
    await vizato(sot(d));
    expect(sheh('1 nga 5')).toBe(true);
    for (let k = 0; k < 5; k++) await prek(k % 2 ? 'Përsërite' : 'E mbaj mend');
    expect(sheh('Mjafton për sot.')).toBe(true);
    expect(gjithe('E mbaj mend')).toHaveLength(0);
    expect(d.porcioni).toMatchObject({ bere: 5, leje: 5 });
    await prek('Edhe pak');
    expect(sheh('6 nga 10')).toBe(true);
    expect(sheh('Fjalia 5.')).toBe(true);
    expect(d.porcioni).toMatchObject({ bere: 5, leje: 10 });
  });

  test('"Zhbëj" puts the review state back, the idea first and the portion one back', async () => {
    const d = depoE(3);
    await vizato(sot(d));
    await prek('E mbaj mend');
    expect(sheh('Kthehet më 31\u00a0dhj.')).toBe(true);
    expect(mockThene.at(-1)).toMatch(/^Kthehet më 31 dhj\. Zhbëj: butoni lart, te titulli\. Ideja tjetër, 2 nga 3\. /); // one announcement, so that nothing cuts it
    await prek(ZHBEJ);
    expect(d.shkrime[1]).toEqual(ide(0).rikujtim);
    expect(sheh('Fjalia 0.')).toBe(true);
    expect(sheh('1 nga 3')).toBe(true);
    expect(d.porcioni).toMatchObject({ bere: 0 });
    expect(gjithe(ZHBEJ)).toHaveLength(0);
  });

  test('"Zhbëj" stands five seconds, and only for the last answer', async () => {
    const d = depoE(3);
    await vizato(sot(d));
    await prek('E mbaj mend');
    await kalo(4000);
    await prek('E mbaj mend');
    await kalo(4000);
    await prek(ZHBEJ);
    expect(d.shkrime[2].ideId).toBe('i1');
    await prek('E mbaj mend');
    await kalo(5100);
    expect(gjithe(ZHBEJ)).toHaveLength(0);
  });

  test('after the last answer of the last idea it can still be undone', async () => {
    const d = depoE(1);
    await vizato(sot(d));
    await prek('E mbaj mend');
    await prek(ZHBEJ);
    expect(sheh('Fjalia 0.')).toBe(true);
  });

  test('the fourth "E mbaj mend" says it is learnt', async () => {
    const i = ide(0);
    await vizato(sot(depoE(0, { fillimi: [{ ...i, rikujtim: { ...i.rikujtim, hapi: 3 } }] })));
    await prek('E mbaj mend');
    expect(sheh('E mësove. Fjalia mbetet te\u00a0Thesari.')).toBe(true);
    expect(mockThene.join(' ')).toContain('E mësove. Fjalia mbetet te Thesari.');
    expect(gjithe(ZHBEJ)).toHaveLength(1);
  });

  test('a failed undo says so and can be tried again', async () => {
    const d = depoE(2);
    await vizato(sot(d));
    await prek('E mbaj mend');
    d.deshton = true;
    await prek(ZHBEJ);
    expect(sheh('Nuk u zhbë.')).toBe(true);
    d.deshton = false;
    await prek(ZHBEJ);
    expect(sheh('Fjalia 0.')).toBe(true);
  });

  test('a failed answer counts nothing', async () => {
    const d = depoE(2);
    await vizato(sot(d));
    d.deshton = true;
    await prek('E mbaj mend');
    expect(d.porcioni).toBeUndefined();
    expect(gjithe(ZHBEJ)).toHaveLength(0);
  });

  test('preferences that cannot be read or written: the review and its portion still work', async () => {
    await vizato(sot(depoE(8, { prefPrishet: true })));
    for (let k = 0; k < 5; k++) await prek('E mbaj mend');
    expect(sheh('Mjafton për sot.')).toBe(true);
  });

  test('a stored portion is honoured, and leaving during a write still counts it', async () => {
    const d = depoE(9, { pref: { dita: '2026-12-24', bere: 2, leje: 5 } });
    let zgjidh!: () => void;
    const ruaj = d.ruajRikujtimin;
    d.ruajRikujtimin = (r) => new Promise<void>((a) => { zgjidh = () => { void ruaj(r).then(a); }; });
    await vizato(sot(d));
    expect(sheh('3 nga 5')).toBe(true);
    await prek('E mbaj mend');
    await vizato(<></>);
    await act(async () => { zgjidh(); });
    await kalo();
    expect(d.porcioni).toMatchObject({ bere: 3 });
  });

  test('a removed book keeps its name and offers no "Hap te libri"', async () => {
    const i = { ...ide(0), hequr: true as const };
    await vizato(sot(depoE(0, { fillimi: [{ ...i, ide: { ...i.ide, faqja: 3 } }] })));
    expect(sheh('Meditime')).toBe(true);
    expect(gjithe('Hap te libri')).toHaveLength(0);
  });

  test('Rruga: what is due this week stands on top and stays there when ticked', async () => {
    const lista: PlanNeRruge[] = [['larg', null], ['Telefono Benin', new Date(2026, 11, 24, 23).toISOString()]].map(([v, afati], k) => ({
      plan: { id: `p${k}`, ideId: `i${k}`, veprimi: v as string, afati, kryer: null, siShkoi: null }, ide: null, liberId: `l${k}`, titulliLibrit: `Libri ${k}`,
    }));
    const depo = {
      listoPlanet: async () => lista.map((p) => ({ ...p, plan: { ...p.plan } })),
      shenoKryer: async (id: string, kryer: string | null) => { lista.find((p) => p.plan.id === id)!.plan.kryer = kryer; },
    };
    const { EkraniRruga } = require('../src/ekranet/EkraniRruga');
    await vizato(<EkraniRruga depo={depo as any} onHapTe={() => undefined} onMbrapa={() => undefined} onThesari={() => undefined} sot={null} sotPret={0} onSot={() => undefined} />);
    expect(sheh('Për këtë javë')).toBe(true);
    // the stone with the open action of this week is the first one and open: the action shows in the section and in its stone
    expect(gjithe('Ende pa bërë: Telefono Benin')).toHaveLength(1);
    await prek('Ende pa bërë: Telefono Benin');
    expect(sheh('Për këtë javë')).toBe(true);
    expect(gjithe('E bërë: Telefono Benin').length).toBeGreaterThan(0);
  });
});
