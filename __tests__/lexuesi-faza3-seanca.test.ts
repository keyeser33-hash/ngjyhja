import {
  SEANCA_IDLE_MS, aktivitet, krijoIdSeance, ndertoSeancen, nisSeancen, plan, sekondatAktive, sfond, tekstetESeances, udhetimiPasPozicionit, UDHETIMI_BOSH,
} from '../src/lexuesi/logjika';

const S = 1000, MIN = 60 * S;

describe('akumulatori i kohes aktive', () => {
  test('counts continuous activity', () => {
    const s = nisSeancen(0);
    expect(sekondatAktive(s, 90 * S)).toBe(90);
  });
  test('stops 5 minutes after the last activity', () => {
    const s = nisSeancen(0);
    expect(sekondatAktive(s, 10 * MIN)).toBe(300);
    expect(SEANCA_IDLE_MS).toBe(300_000);
  });
  test('activity renews the window', () => {
    let s = nisSeancen(0);
    s = aktivitet(s, 4 * MIN);
    expect(sekondatAktive(s, 9 * MIN)).toBe(9 * 60);
    expect(sekondatAktive(s, 20 * MIN)).toBe(9 * 60);
  });
  test('activity after an idle gap counts only from the activity on', () => {
    let s = nisSeancen(0);
    s = aktivitet(s, 20 * MIN); // idle from 5 to 20 min is lost
    expect(sekondatAktive(s, 20 * MIN)).toBe(300);
    expect(sekondatAktive(s, 22 * MIN)).toBe(300 + 120);
  });
  test('background time is not counted, return resumes inside the window', () => {
    let s = nisSeancen(0);
    s = sfond(s, 60 * S);
    expect(sekondatAktive(s, 3 * MIN)).toBe(60);
    s = plan(s, 3 * MIN);
    expect(sekondatAktive(s, 3 * MIN + 30 * S)).toBe(90); // 60 + 30; the window (opened at 0) ends at 5 min
    expect(sekondatAktive(s, 10 * MIN)).toBe(60 + 120); // limit reached at 5 min
  });
  test('return from background after a long absence does not count until a move', () => {
    let s = nisSeancen(0);
    s = sfond(s, 2 * MIN);
    s = plan(s, 60 * MIN);
    expect(sekondatAktive(s, 61 * MIN)).toBe(120);
    s = aktivitet(s, 61 * MIN);
    expect(sekondatAktive(s, 62 * MIN)).toBe(180);
  });
  test('activity while in the background does not add time', () => {
    let s = sfond(nisSeancen(0), 10 * S);
    s = aktivitet(s, 100 * S);
    expect(sekondatAktive(s, 200 * S)).toBe(10);
  });
  test('idle then background then back: time before the limit counts once', () => {
    let s = nisSeancen(0);
    s = sfond(s, 7 * MIN);
    expect(sekondatAktive(s, 7 * MIN)).toBe(300);
  });
  test('a clock that goes back adds nothing and does not break later counting', () => {
    let s = nisSeancen(100 * S);
    expect(sekondatAktive(s, 50 * S)).toBe(0);
    s = aktivitet(s, 50 * S);
    expect(sekondatAktive(s, 160 * S)).toBe(60);
  });
  test('opened in the background counts nothing until plan', () => {
    let s = nisSeancen(0, false);
    expect(sekondatAktive(s, 60 * S)).toBe(0);
    s = plan(s, 60 * S);
    expect(sekondatAktive(s, 90 * S)).toBe(30);
  });
  test('functions are pure: the old state is unchanged', () => {
    const s = nisSeancen(0);
    sfond(s, 100 * S); aktivitet(s, 50 * S);
    expect(s).toEqual({ total: 0, t: 0, aktiv: 0, nePlan: true });
  });
});

describe('udhetimi i seances', () => {
  const m = (perqind: number, faqja: number | null = null) => ({ perqind, faqja });
  test('nga = saved place, deri = last reading position', () => {
    let u = udhetimiPasPozicionit(UDHETIMI_BOSH, m(0.34, 12), { perqind: 0.34, faqja: 12 }, true);
    u = udhetimiPasPozicionit(u, m(0.41, 20), { perqind: 0.34, faqja: 12 }, true);
    expect(u).toEqual({ nga: 0.34, deri: 0.41, ngaFaqja: 12, deriFaqja: 20 });
  });
  test('only a jump: deri stays unset, so the session ends at the saved place', () => {
    const u = udhetimiPasPozicionit(UDHETIMI_BOSH, m(0.8, 40), { perqind: 0.3, faqja: 10 }, false);
    expect(u.nga).toBe(0.3); expect(u.deri).toBeNull();
    const s = ndertoSeancen({ id: 'a', liberId: 'l', filloi: 0, mbaroi: 90 * S, sekonda: 90, udhetimi: u, ide: 0 });
    expect(s.ngaPerqind).toBe(0.3); expect(s.deriPerqind).toBe(0.3);
  });
  test('a jump then real reading: deri is the real position', () => {
    let u = udhetimiPasPozicionit(UDHETIMI_BOSH, m(0.8, 40), { perqind: 0.3, faqja: 10 }, false);
    u = udhetimiPasPozicionit(u, m(0.82, 41), { perqind: 0.3, faqja: 10 }, true);
    expect(u.deri).toBe(0.82);
  });
  test('book never read: nga is the first reported place', () => {
    const u = udhetimiPasPozicionit(UDHETIMI_BOSH, m(0, 1), null, true);
    expect(u.nga).toBe(0);
  });
  test('ndertoSeancen clamps, rounds and writes ISO dates', () => {
    const s = ndertoSeancen({ id: 'a', liberId: 'l', filloi: Date.UTC(2026, 11, 1, 10), mbaroi: Date.UTC(2026, 11, 1, 10, 5), sekonda: 299.9, udhetimi: { nga: -1, deri: 3, ngaFaqja: null, deriFaqja: null }, ide: 2.7 });
    expect(s).toEqual({ id: 'a', liberId: 'l', filloi: '2026-12-01T10:00:00.000Z', mbaroi: '2026-12-01T10:05:00.000Z', sekonda: 299, ngaPerqind: 0, deriPerqind: 1, ide: 2 });
  });
});

describe('tekstet e kartes', () => {
  const u = { nga: 0.34, deri: 0.41, ngaFaqja: 12, deriFaqja: 20 };
  test('epub: minutes, percent, ideas', () => {
    expect(tekstetESeances({ sekonda: 18 * 60 + 10, lloji: 'epub', udhetimi: u, ide: 2 })).toEqual({ koha: '18 min', rruga: 'nga 34% në 41%', ide: '2 ide' });
  });
  test('pdf: pages; no ideas -> omitted', () => {
    expect(tekstetESeances({ sekonda: 75, lloji: 'pdf', udhetimi: u, ide: 0 })).toEqual({ koha: '1 min', rruga: 'nga f. 12 në f. 20', ide: null });
  });
  test('pdf without page numbers falls back to percent; a place that did not move is said once; never under 1 min', () => {
    const t = tekstetESeances({ sekonda: 60, lloji: 'pdf', udhetimi: { nga: 0.1, deri: null, ngaFaqja: null, deriFaqja: null }, ide: 0 });
    expect(t.rruga).toBe('10%'); expect(t.koha).toBe('1 min');
  });
});

test('krijoIdSeance gives distinct v4-shaped ids', () => {
  const a = krijoIdSeance(), b = krijoIdSeance();
  expect(a).not.toBe(b);
  expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
