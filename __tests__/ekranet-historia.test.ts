import type { Ide, Liber, Seanca } from '../src/kontrata/modeli';
import { JAVE_NE_HISTORI } from '../src/kontrata/plani';
import {
  dataNeGjinore, emriIMuajit, etiketaEJaves, etiketaESipermeJaves, historiaEshteBosh, javetEHistorise, muajtEHistorise, numratEHistorise,
  permbledhjaEGrafikut, rreshtiILibrit, rreshtiIMbaruar, tekstiKohes, tekstiKohesNgaSekondat,
} from '../src/ekranet/logjikaEHistorise';

let n = 0;
function se(y: number, m: number, d: number, sekonda: number, liberId = 'l1', ore = 10): Seanca {
  const mbaroi = new Date(y, m - 1, d, ore, 0, 0).toISOString();
  return { id: `s${n++}`, liberId, filloi: mbaroi, mbaroi, sekonda, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 };
}
function li(id: string, titulli: string, mbaruar: Date | null = null): Liber {
  return { id, titulli, mbaruar: mbaruar === null ? null : mbaruar.toISOString() } as unknown as Liber;
}
function ide(id: string, liberId: string, kapur: Date): Ide {
  return { id, liberId, vendi: 'koka', teksti: 'F', shenimi: null, faqja: null, cfi: null, kapur: kapur.toISOString() };
}
const SOT = new Date(2026, 11, 6, 15, 0, 0); // Sunday 6 Dec 2026; its week starts Mon 30 Nov

describe('Historia: time text', () => {
  test('whole minutes, hours', () => {
    expect(tekstiKohes(130)).toBe('2 orë 10 min');
    expect(tekstiKohes(180)).toBe('3 orë');
    expect(tekstiKohes(45)).toBe('45 min');
    expect(tekstiKohes(0)).toBe('0 min');
    expect(tekstiKohes(Number.NaN)).toBe('0 min');
  });
  test('seconds are cut, never rounded up', () => {
    expect(tekstiKohesNgaSekondat(119)).toBe('1 min');
    expect(tekstiKohesNgaSekondat(3599)).toBe('59 min');
    expect(tekstiKohesNgaSekondat(30)).toBe('nën 1 min');
    expect(tekstiKohesNgaSekondat(0)).toBe('0 min');
  });
  test('bar label cuts tenths of an hour', () => {
    expect(etiketaESipermeJaves(0)).toBe('');
    expect(etiketaESipermeJaves(45)).toBe('45m');
    expect(etiketaESipermeJaves(60)).toBe('1o');
    expect(etiketaESipermeJaves(119)).toBe('1,9o');
    expect(etiketaESipermeJaves(125)).toBe('2o');
  });
  test('Albanian names', () => {
    expect(emriIMuajit('2026-12')).toBe('Dhjetor 2026');
    expect(dataNeGjinore(new Date(2026, 10, 25))).toBe('25 nëntorit');
  });
});

describe('Historia: weeks', () => {
  test('12 weeks, Monday start, oldest first, last is current', () => {
    const j = javetEHistorise([], SOT);
    expect(j).toHaveLength(JAVE_NE_HISTORI);
    expect(j[11].dita).toBe('2026-11-30');
    expect(j[11].eKetije).toBe(true);
    expect(j[0].dita).toBe('2026-09-14');
    expect(j.filter((x) => x.eKetije)).toHaveLength(1);
  });
  test('Sunday belongs to the week that began on Monday, Monday to the next', () => {
    const j = javetEHistorise([se(2026, 12, 6, 600), se(2026, 11, 30, 300), se(2026, 11, 29, 1200, 'l1', 23)], SOT);
    expect(j[11].minuta).toBe(15);
    expect(j[10].dita).toBe('2026-11-23');
    expect(j[10].minuta).toBe(20);
  });
  test('seconds are summed per week then cut', () => {
    const j = javetEHistorise([se(2026, 12, 1, 50), se(2026, 12, 2, 50), se(2026, 12, 3, 50)], SOT);
    expect(j[11].minuta).toBe(2);
  });
  test('sessions older than 12 weeks and bad data are ignored', () => {
    const bad = { ...se(2026, 12, 1, 600), mbaroi: 'nuk-eshte-date' };
    const j = javetEHistorise([se(2026, 1, 5, 6000), bad, { ...se(2026, 12, 1, 600), sekonda: Number.NaN }], SOT);
    expect(j.every((x) => x.minuta === 0)).toBe(true);
  });
  test('summary names the busiest week; a tie goes to the latest; none says nothing', () => {
    expect(permbledhjaEGrafikut(javetEHistorise([], SOT))).toBeNull();
    const j = javetEHistorise([se(2026, 11, 25, 3 * 3600), se(2026, 12, 2, 600)], SOT);
    expect(permbledhjaEGrafikut(j)).toBe('Më shumë: java e 23 nëntorit, 3 orë');
    const t = javetEHistorise([se(2026, 11, 25, 600), se(2026, 12, 2, 600)], SOT);
    expect(permbledhjaEGrafikut(t)).toBe('Më shumë: java e 30 nëntorit, 10 min');
    expect(etiketaEJaves(j[11])).toBe('Java e 30 nëntorit, 10 min, kjo javë');
    expect(etiketaEJaves(j[0])).toBe('Java e 14 shtatorit, pa lexim');
  });
});

describe('Historia: months', () => {
  const libra = [li('l1', 'Meditations', new Date(2026, 11, 4, 9)), li('l2', 'Walden', new Date(2026, 10, 20, 9)), li('l3', 'Pa lexuar')];
  test('newest first, per book time, ideas of that month, finished books', () => {
    const seancat = [se(2026, 12, 1, 3600, 'l1'), se(2026, 12, 2, 4500, 'l1'), se(2026, 11, 10, 600, 'l2'), se(2026, 11, 30, 23, 'l1', 23)];
    const idete = [ide('a', 'l1', new Date(2026, 11, 1, 8)), ide('b', 'l1', new Date(2026, 11, 3, 8)), ide('c', 'l1', new Date(2026, 10, 3, 8))];
    const m = muajtEHistorise(seancat, libra, idete);
    expect(m.map((x) => x.celesi)).toEqual(['2026-12', '2026-11']);
    expect(m[0].libra).toHaveLength(1);
    expect(rreshtiILibrit(m[0].libra[0])).toBe('Meditations · 2 orë 15 min · 2 ide');
    expect(m[0].mbaruar.map(rreshtiIMbaruar)).toEqual(['Meditations · E mbarove më 4 dhj']);
    expect(m[1].libra.map((x) => x.titulli)).toEqual(['Walden', 'Meditations']);
    expect(rreshtiILibrit(m[1].libra[1])).toBe('Meditations · nën 1 min · 1 ide');
    expect(m[1].mbaruar[0].titulli).toBe('Walden');
  });
  test('a late-night session counts in its local month', () => {
    const m = muajtEHistorise([se(2026, 11, 30, 600, 'l1', 23)], [], []);
    expect(m.map((x) => x.celesi)).toEqual(['2026-11']);
  });
  test('removed book stays by its sessions', () => {
    const m = muajtEHistorise([se(2026, 12, 1, 600, 'zhdukur')], [], []);
    expect(m[0].libra[0].titulli).toBe('Libër i hequr nga rafti');
    expect(m[0].libra[0].eHequr).toBe(true);
  });
  test('a month with only a finished book still shows; no ideas means no ideas text', () => {
    const m = muajtEHistorise([], libra, []);
    expect(m.map((x) => x.celesi)).toEqual(['2026-12', '2026-11']);
    expect(m[0].libra).toEqual([]);
    expect(rreshtiILibrit({ liberId: 'x', titulli: 'T', eHequr: false, sekonda: 600, ide: 0 })).toBe('T · 10 min');
  });
  test('empty only without sessions and finished books', () => {
    expect(historiaEshteBosh([], muajtEHistorise([], [li('a', 'A')], []))).toBe(true);
    expect(historiaEshteBosh([], muajtEHistorise([], libra, []))).toBe(false);
    expect(historiaEshteBosh([se(2026, 12, 1, 5)], [])).toBe(false);
  });
});

describe('Historia: top numbers', () => {
  test('week, month, books read, ideas, actions', () => {
    const libra = [li('l1', 'A', new Date(2026, 11, 4)), li('l2', 'B', new Date(2026, 5, 4)), li('l3', 'C')];
    const seancat = [se(2026, 12, 2, 1199), se(2026, 12, 1, 1), se(2026, 11, 29, 6000), se(2026, 12, 6, 61, 'l1', 23)];
    const r = numratEHistorise(seancat, libra, 41, 6, SOT);
    expect(r).toEqual({ keteJave: 21, keteMuaj: 21, libraTeLexuar: 2, ide: 41, veprimeTeBera: 6 });
  });
  test('month starts on the local first, not UTC', () => {
    const r = numratEHistorise([se(2026, 11, 30, 6000, 'l1', 23), se(2026, 12, 1, 600, 'l1', 0)], [], 0, 0, SOT);
    expect(r.keteMuaj).toBe(10);
  });
});
