import type { Seanca } from '../src/kontrata/modeli';
import type { RikujtimetESotme } from '../src/kontrata/depo';
import {
  BOSH_PA_IDE, BOSH_TE_MESUARA, DITE_PARA_JAVES, diteRresht, henaEJaves, ideaESotme, lartesiaEShtylles, mbrapaNeQellim, minutatESotme, ngaPerSeancat,
  pasRikujtimitLista, pjesaEQellimit, shtyllatEJaves, tekstiBoshIIdeve, tekstiDiteveRresht, tekstiQellimit, vendiPerRikujtim,
} from '../src/ekranet/logjika';

let n = 0;
function se(y: number, m: number, d: number, sekonda = 600, ore = 10): Seanca {
  const mbaroi = new Date(y, m - 1, d, ore, 0, 0).toISOString();
  return { id: `s${n++}`, liberId: 'l1', filloi: mbaroi, mbaroi, sekonda, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 };
}
function ide(id: string, o: object = {}): RikujtimetESotme['sot'][number] {
  return {
    ide: { id, liberId: 'l1', vendi: 'koka', teksti: 'Fjalia', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z' },
    titulliLibrit: 'Libri', rikujtim: { ideId: id, hapi: 0, radhaTjeter: '2026-12-02T10:00:00.000Z' }, ...o,
  };
}
const SOT = new Date(2026, 11, 6, 15, 0, 0); // Sunday 6 Dec 2026

describe('Sot: minutes, goal, streak', () => {
  test('minutes today sum sessions of the local day, rounded down', () => {
    expect(minutatESotme([se(2026, 12, 6, 600), se(2026, 12, 6, 650), se(2026, 12, 5, 3000)], SOT)).toBe(20);
    expect(minutatESotme([], SOT)).toBe(0);
    expect(minutatESotme([se(2026, 12, 6, 59)], SOT)).toBe(0);
  });
  test('goal text and fraction', () => {
    expect(tekstiQellimit(12, 20)).toBe('12 nga 20 min');
    expect(pjesaEQellimit(12, 20)).toBeCloseTo(0.6);
    expect(pjesaEQellimit(40, 20)).toBe(1);
    expect(pjesaEQellimit(5, 0)).toBe(0);
  });
  test('streak text only from 2 days', () => {
    expect(tekstiDiteveRresht(0)).toBeNull();
    expect(tekstiDiteveRresht(1)).toBeNull();
    expect(tekstiDiteveRresht(3)).toBe('3 ditë rresht');
  });
  test('streak counts today and the days before', () => {
    expect(diteRresht([se(2026, 12, 6), se(2026, 12, 5), se(2026, 12, 4)], SOT)).toBe(3);
  });
  test('today not read yet does not break a streak ending yesterday', () => {
    expect(diteRresht([se(2026, 12, 5), se(2026, 12, 4)], SOT)).toBe(2);
  });
  test('a missing day restarts the count', () => {
    expect(diteRresht([se(2026, 12, 6), se(2026, 12, 4), se(2026, 12, 3)], SOT)).toBe(1);
    expect(diteRresht([se(2026, 12, 3), se(2026, 12, 2)], SOT)).toBe(0);
    expect(diteRresht([], SOT)).toBe(0);
  });
  test('streak crosses a month and a year boundary', () => {
    const tani = new Date(2026, 0, 2, 9, 0, 0);
    expect(diteRresht([se(2026, 1, 2), se(2026, 1, 1), se(2025, 12, 31), se(2025, 12, 30)], tani)).toBe(4);
    const mars = new Date(2026, 2, 1, 9, 0, 0);
    expect(diteRresht([se(2026, 2, 28), se(2026, 2, 27)], mars)).toBe(2);
  });
  test('two sessions on one day count as one day; late evening stays on its local day', () => {
    expect(diteRresht([se(2026, 12, 5, 600, 8), se(2026, 12, 5, 600, 23), se(2026, 12, 4)], SOT)).toBe(2);
    expect(minutatESotme([se(2026, 12, 6, 600, 23)], SOT)).toBe(10);
  });
});

describe('Sot: the week', () => {
  test('Monday of the week, also for a Sunday and a Monday', () => {
    expect(henaEJaves(SOT).getDate()).toBe(30); // Mon 30 Nov
    expect(henaEJaves(SOT).getMonth()).toBe(10);
    expect(henaEJaves(new Date(2026, 11, 7, 1, 0, 0)).getDate()).toBe(7);
  });
  test('seven bars Monday..Sunday with minutes and today marked', () => {
    const sh = shtyllatEJaves([se(2026, 11, 30, 1200), se(2026, 12, 6, 300), se(2026, 11, 29, 3000)], SOT);
    expect(sh.map((x) => x.etiketa).join(' ')).toBe('H M M E P S D');
    expect(sh.map((x) => x.minuta)).toEqual([20, 0, 0, 0, 0, 0, 5]);
    expect(sh.map((x) => x.sot)).toEqual([false, false, false, false, false, false, true]);
    expect(sh[0].dita).toBe('2026-11-30');
  });
  test('bar height: none for 0, a sliver for little, full for the largest', () => {
    expect(lartesiaEShtylles(0, 20)).toBe(0);
    expect(lartesiaEShtylles(1, 100)).toBeCloseTo(0.06);
    expect(lartesiaEShtylles(20, 20)).toBe(1);
  });
  test('session read-back starts DITE_PARA_JAVES days before the week (far enough that a long streak is never cut)', () => {
    const nga = new Date(ngaPerSeancat(SOT));
    const pritur = new Date(2026, 10, 30 - DITE_PARA_JAVES);
    expect(DITE_PARA_JAVES).toBeGreaterThanOrEqual(365);
    expect(nga.getFullYear()).toBe(pritur.getFullYear());
    expect(nga.getMonth()).toBe(pritur.getMonth());
    expect(nga.getDate()).toBe(pritur.getDate());
  });
});

describe('Sot: the idea of the day', () => {
  test('first due idea, with the count only when several', () => {
    expect(ideaESotme({ sot: [], tjetra: null, kaIde: false })).toBeNull();
    expect(ideaESotme({ sot: [ide('a')], tjetra: null, kaIde: true })?.numri).toBeNull();
    const r = ideaESotme({ sot: [ide('a'), ide('b'), ide('c')], tjetra: null, kaIde: true });
    expect(r?.ide.ide.id).toBe('a');
    expect(r?.numri).toBe('1 nga 3');
  });
  test('empty texts', () => {
    expect(tekstiBoshIIdeve({ sot: [], tjetra: null, kaIde: false })).toBe(BOSH_PA_IDE);
    expect(tekstiBoshIIdeve({ sot: [], tjetra: null, kaIde: true })).toBe(BOSH_TE_MESUARA); // every idea learnt: not the first-idea invitation
    expect(BOSH_PA_IDE).toBe('Kap fjalinë e parë gjatë leximit dhe ajo do të të presë këtu.');
    expect(tekstiBoshIIdeve({ sot: [], tjetra: new Date(2026, 11, 12, 12).toISOString(), kaIde: true })).toBe('Asnjë ide për sot. E radhës vjen më 12 dhj.');
  });
  test('after a review the idea leaves the list', () => {
    const r = pasRikujtimitLista({ sot: [ide('a'), ide('b')], tjetra: null, kaIde: true }, 'a');
    expect(r.sot.map((x) => x.ide.id)).toEqual(['b']);
  });
  test('open-in-book target: page, cfi, or none when the book is gone', () => {
    expect(vendiPerRikujtim(ide('a', { ide: { ...ide('a').ide, faqja: 7 } }))).toEqual({ faqja: 7 });
    expect(vendiPerRikujtim(ide('a', { ide: { ...ide('a').ide, cfi: 'epubcfi(/6/2)' } }))).toEqual({ cfi: 'epubcfi(/6/2)' });
    expect(vendiPerRikujtim(ide('a', { titulliLibrit: null, ide: { ...ide('a').ide, faqja: 7 } }))).toBeNull();
  });
  test('goal sheet back: consumed while open, closes unless saving', () => {
    expect(mbrapaNeQellim(false, false)).toEqual({ konsumo: false, mbyll: false });
    expect(mbrapaNeQellim(true, false)).toEqual({ konsumo: true, mbyll: true });
    expect(mbrapaNeQellim(true, true)).toEqual({ konsumo: true, mbyll: false });
  });
});
