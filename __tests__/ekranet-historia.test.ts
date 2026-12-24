import type { Ide, Liber, Seanca } from '../src/kontrata/modeli';
import type { VazoNeFushe } from '../src/kontrata/plani';
import { JAVE_NE_HISTORI } from '../src/kontrata/plani';
import {
  dataNeGjinore, emratEHequr, emriIMuajit, etiketaEJaves, etiketatEMuajve, historiaEshteBosh, javetEHistorise, muajtEHistorise, numratEHistorise,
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
function va(id: string, liberId: string | null, titulli: string, mbaruar: Date | null = null): VazoNeFushe {
  return { vazo: { id, fusha: 'mendja', nendarja: 'qetesia', liberId, titulli, autori: null, celesiFalas: null, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: mbaruar === null ? null : mbaruar.toISOString() }, liberId };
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
  test('under the bars: a month is named once, below its first week', () => {
    const j = (d: string) => ({ nga: new Date(`${d}T12:00:00`) });
    expect(etiketatEMuajve([j('2026-10-26'), j('2026-11-02'), j('2026-11-09'), j('2026-11-30'), j('2026-12-07')])).toEqual(['', 'nën', '', '', 'dhj']);
    expect(etiketatEMuajve([j('2026-10-19'), j('2026-10-26'), j('2026-11-02')])).toEqual(['tet', '', 'nën']);
    expect(etiketatEMuajve([])).toEqual([]);
    expect(etiketatEMuajve(javetEHistorise([], SOT)).filter((x) => x !== '')).toHaveLength(3);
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
  test('a finished book removed from the shelf still counts through its pot, once', () => {
    const kur = new Date(2026, 11, 2, 9);
    const vazot = [va('p1', null, 'Libri i hequr', kur)];
    const m = muajtEHistorise([], [], [], vazot);
    expect(m.map((x) => x.celesi)).toEqual(['2026-12']);
    expect(m[0].mbaruar.map(rreshtiIMbaruar)).toEqual(['Libri i hequr · E mbarove më 2 dhj']);
    // Same book still on the shelf (with its own mark) and a pot copy: one row, the book's.
    const meLiber = muajtEHistorise([], [li('l1', 'Meditations', kur)], [], [va('p2', 'l1', 'Meditations', kur)]);
    expect(meLiber[0].mbaruar).toHaveLength(1);
    // A pot not marked read adds nothing.
    expect(muajtEHistorise([], [], [], [va('p3', null, 'Pa mbaruar')])).toEqual([]);
  });
  test('sessions of a removed book show the pot title when a pot still holds it', () => {
    const m = muajtEHistorise([se(2026, 12, 1, 600, 'l9'), se(2026, 12, 1, 300, 'l8')], [], [], [va('p1', 'l9', 'Titulli në vazo')]);
    expect(m[0].libra.map((x) => x.titulli)).toEqual(['Titulli në vazo', 'Libër i hequr nga rafti']);
    expect(m[0].libra.every((x) => x.eHequr)).toBe(true);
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
  test('books read: shelf marks plus removed books kept by their pots, never twice', () => {
    const libra = [li('l1', 'A', new Date(2026, 11, 4))];
    const vazot = [va('p1', 'l1', 'A', new Date(2026, 11, 4)), va('p2', null, 'B', new Date(2026, 10, 1)), va('p3', 'zzz', 'C', new Date(2026, 9, 1)), va('p4', null, 'D')];
    expect(numratEHistorise([], libra, 0, 0, SOT, vazot).libraTeLexuar).toBe(3);
    expect(numratEHistorise([], libra, 0, 0, SOT).libraTeLexuar).toBe(1);
  });
  test('the clock is Europe/Tirane in every run (jest.config.js), so local-time tests really test local time', () => {
    expect(process.env.TZ).toBe('Europe/Tirane');
    // 23:30 on 30 Nov in Tirane (UTC+1) is 22:30 UTC, still November in both; 00:30 on 1 Dec local is 23:30 UTC on 30 Nov.
    const r = numratEHistorise([se(2026, 12, 1, 600, 'l1', 0)], [], 0, 0, SOT);
    expect(r.keteMuaj).toBe(10);
    expect(new Date(2026, 11, 1, 0, 30).toISOString()).toBe('2026-11-30T23:30:00.000Z');
  });
  test('month starts on the local first, not UTC', () => {
    const r = numratEHistorise([se(2026, 11, 30, 6000, 'l1', 23), se(2026, 12, 1, 600, 'l1', 0)], [], 0, 0, SOT);
    expect(r.keteMuaj).toBe(10);
  });
});

describe('Historia: a book taken off the shelf keeps its name (rule 126)', () => {
  const seancat = [se(2026, 12, 3, 600, 'ikur'), se(2026, 12, 3, 300, 'pa-emer')];
  test('the name comes from its sentences or actions; without one it stays unnamed', () => {
    const emrat = emratEHequr([{ liberId: 'ikur', titulliLibrit: 'Meditime' }, { liberId: 'pa-emer', titulliLibrit: null }, { liberId: null, titulliLibrit: 'x' }]);
    const [m] = muajtEHistorise(seancat, [], [], [], emrat);
    expect(m.libra.map((l) => [l.titulli, l.eHequr])).toEqual([['Meditime', true], ['Libër i hequr nga rafti', true]]);
  });
  test('a finished book that left the shelf stays in its month and in the number, as its ring stays on the figure', () => {
    const teHequr = [{ id: 'ikur', kur: new Date(2026, 11, 4, 9).toISOString() }, { id: 'pa-emer', kur: new Date(2026, 9, 1, 9).toISOString() }, { id: 'x', kur: 'jo' }, { id: 'kthyer', kur: new Date(2026, 11, 5, 9).toISOString() }];
    const m = muajtEHistorise([], [li('kthyer', 'Prapë këtu')], [], [], new Map([['ikur', 'Meditime']]), teHequr);
    expect(m.map((x) => [x.celesi, x.mbaruar.map(rreshtiIMbaruar)])).toEqual([['2026-12', ['Meditime · E mbarove më 4 dhj', 'Prapë këtu · E mbarove më 5 dhj']], ['2026-10', ['Libër i hequr nga rafti · E mbarove më 1 tet']]]);
    expect(numratEHistorise([], [], 0, 0, SOT, [], 2).libraTeLexuar).toBe(2);
    // added again and not read again yet, with a place in the plan that still says it was read
    const vazo = va('p', 'kthyer', 'Prapë këtu', new Date(2026, 11, 5, 9));
    expect(muajtEHistorise([], [li('kthyer', 'Prapë këtu')], [], [vazo])[0].mbaruar).toHaveLength(1);
    expect(muajtEHistorise([], [li('kthyer', 'Prapë këtu', new Date(2026, 11, 20, 9))], [], [vazo])[0].mbaruar.map(rreshtiIMbaruar)).toEqual(['Prapë këtu · E mbarove më 20 dhj']);
  });
  test('a free book that an older version brought back under another id is one book, in one row', () => {
    const l = { ...li('re', 'Alice'), burimi: 'gutenberg:11' };
    const [m] = muajtEHistorise([se(2026, 12, 3, 600, 'vjeter'), se(2026, 12, 4, 300, 're')], [l], [], [], new Map(), [{ id: 'vjeter', kur: new Date(2026, 11, 4, 9).toISOString(), burimi: 'gutenberg:11' }]);
    expect(m.libra.map((x) => [x.titulli, x.eHequr, x.sekonda])).toEqual([['Alice', false, 900]]);
    expect(m.mbaruar.map(rreshtiIMbaruar)).toEqual(['Alice · E mbarove më 4 dhj']);
  });
  test('the shelf\'s own title wins while the book is there', () => {
    const [m] = muajtEHistorise([seancat[0]], [li('ikur', 'I riu')], [], [], new Map([['ikur', 'I vjetri']]));
    expect(m.libra[0]).toMatchObject({ titulli: 'I riu', eHequr: false });
  });
});
