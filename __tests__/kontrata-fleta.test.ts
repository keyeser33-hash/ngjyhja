// Facts: the sheet every place opens in (src/kontrata/pamja/fletaEVendit.tsx: where it stands, and where a letting go takes it), and the
// reading-time helpers it shares with the figure (src/kontrata/ndihmese.ts: sekondatSipasDites, minutatNgaSekondat).
import { pasTerheqjes, vendetEFletes } from '../src/kontrata/pamja/fletaEVendit';
import { minutatNgaSekondat, sekondatSipasDites } from '../src/kontrata/ndihmese';
import type { Seanca } from '../src/kontrata/modeli';

// Small phone: 667 points high, 20 at the top (safe area). Half open: 227 from the top, the sheet at least 440 tall.
const SMALL = { lartesia: 667, siper: 20 };
// Large phone: 932 points high, 59 at the top. Half open: 354 from the top.
const LARGE = { lartesia: 932, siper: 59 };

describe('vendetEFletes (where the sheet stands)', () => {
  test('a small phone: the sheet at half is 227 from the top, and it is at least 440 tall so its last rows are reachable', () => {
    const v = vendetEFletes(SMALL.lartesia, SMALL.siper);
    expect(v).toEqual({ plote: 24, gjysme: 227 });
    expect(SMALL.lartesia - v.gjysme).toBeGreaterThanOrEqual(440);
  });

  test('a large phone: half open takes about 62% of the screen and leaves the figure in the rest', () => {
    const v = vendetEFletes(LARGE.lartesia, LARGE.siper);
    expect(v).toEqual({ plote: 63, gjysme: 354 });
    expect((LARGE.lartesia - v.gjysme) / LARGE.lartesia).toBeCloseTo(0.62, 2);
  });

  test('the top of the sheet sits below the safe area, never above it, for every safe area a phone has', () => {
    for (const siper of [0, 20, 44, 47, 59, 80]) {
      for (const lartesia of [667, 812, 932, 1000]) {
        const v = vendetEFletes(lartesia, siper);
        expect(v.plote).toBeGreaterThan(siper);
        expect(v.gjysme).toBeGreaterThanOrEqual(v.plote);
      }
    }
  });

  test('a very short screen: half open is the same as full, it never goes above the top', () => {
    const v = vendetEFletes(300, 0);
    expect(v.gjysme).toBe(v.plote);
    expect(v.gjysme).toBeGreaterThanOrEqual(0);
  });

  test('a screen of no height (0) does not break the sheet', () => {
    const v = vendetEFletes(0, 0);
    expect(v.gjysme).toBeGreaterThanOrEqual(v.plote);
    expect(Number.isFinite(v.plote)).toBe(true);
  });

  test('a safe area that is not a number does not put the sheet off the screen (it would vanish)', () => {
    const v = vendetEFletes(SMALL.lartesia, Number.NaN);
    expect(Number.isFinite(v.plote)).toBe(true);
    expect(Number.isFinite(v.gjysme)).toBe(true);
  });
});

describe('pasTerheqjes: a slow drag, from half', () => {
  const v = vendetEFletes(SMALL.lartesia, SMALL.siper); // plote 24, gjysme 227; middle 125.5; closes below 317
  const v2 = vendetEFletes(LARGE.lartesia, LARGE.siper); // plote 63, gjysme 354; middle 208.5; closes below 444

  test('dragged up past the middle it goes to full; dragged up only a little it stays at half', () => {
    expect(pasTerheqjes('gjysme', 200, -0.2, v)).toBe('gjysme');
    expect(pasTerheqjes('gjysme', 126, -0.2, v)).toBe('gjysme');
    expect(pasTerheqjes('gjysme', 125, -0.2, v)).toBe('plote');
  });

  test('on a small phone, let go at 317 it stays at half, at 318 it closes', () => {
    expect(pasTerheqjes('gjysme', 317, 0.1, v)).toBe('gjysme');
    expect(pasTerheqjes('gjysme', 318, 0.1, v)).toBe('mbyllur');
  });

  test('on a large phone, let go at 444 it stays at half, at 445 it closes', () => {
    expect(pasTerheqjes('gjysme', 444, 0.1, v2)).toBe('gjysme');
    expect(pasTerheqjes('gjysme', 445, 0.1, v2)).toBe('mbyllur');
  });

  test('a slow drag down that stays above the closing line goes back to half', () => {
    expect(pasTerheqjes('gjysme', 300, 0.3, v)).toBe('gjysme');
  });
});

describe('pasTerheqjes: a slow drag, from full', () => {
  const v = vendetEFletes(SMALL.lartesia, SMALL.siper);
  const v2 = vendetEFletes(LARGE.lartesia, LARGE.siper);

  test('on a small phone, let go above the middle it stays full, below it goes to half', () => {
    expect(pasTerheqjes('plote', 125, 0, v)).toBe('plote');
    expect(pasTerheqjes('plote', 126, 0, v)).toBe('gjysme');
  });

  test('on a large phone the middle is 208, so a sheet let go at 209 is at half', () => {
    expect(pasTerheqjes('plote', 208, 0, v2)).toBe('plote');
    expect(pasTerheqjes('plote', 209, 0, v2)).toBe('gjysme');
  });

  test('dragged down a little from full, it lands on half, not closed', () => {
    expect(pasTerheqjes('plote', 200, 0.2, v)).toBe('gjysme');
  });

  test('dragged down past the closing line from full (too far below half) it closes', () => {
    expect(pasTerheqjes('plote', 400, 0.2, v)).toBe('mbyllur');
  });
});

describe('pasTerheqjes: a quick flick', () => {
  const v = vendetEFletes(SMALL.lartesia, SMALL.siper);
  const v2 = vendetEFletes(LARGE.lartesia, LARGE.siper);

  test('a quick flick up goes to full from half, wherever the sheet was let go', () => {
    expect(pasTerheqjes('gjysme', 300, -0.8, v)).toBe('plote');
    expect(pasTerheqjes('gjysme', 227, -1.5, v2)).toBe('plote');
  });

  test('a quick flick up from full stays at full', () => {
    expect(pasTerheqjes('plote', 100, -0.9, v)).toBe('plote');
  });

  test('the flick up needs a speed above half a point per millisecond: exactly that is still a slow drag', () => {
    expect(pasTerheqjes('gjysme', 300, -0.5, v)).toBe('gjysme');
    expect(pasTerheqjes('gjysme', 300, -0.51, v)).toBe('plote');
  });

  test('a quick flick down from half closes it, on either phone', () => {
    expect(pasTerheqjes('gjysme', 230, 1.2, v)).toBe('mbyllur');
    expect(pasTerheqjes('gjysme', 230, 1.2, v2)).toBe('mbyllur');
  });

  test('the flick down needs more than 0.9 point per millisecond: exactly that is still a slow drag', () => {
    expect(pasTerheqjes('gjysme', 300, 0.9, v)).toBe('gjysme');
    expect(pasTerheqjes('gjysme', 300, 0.91, v)).toBe('mbyllur');
  });

  test('a quick flick down from full goes to half when the sheet is still far above half, and closes when it is near it', () => {
    // far above half: the line is gjysme - 90 = 137 on a small phone
    expect(pasTerheqjes('plote', 100, 1.0, v)).toBe('gjysme');
    expect(pasTerheqjes('plote', 136, 1.0, v)).toBe('gjysme');
    expect(pasTerheqjes('plote', 200, 1.0, v)).toBe('mbyllur');
  });

  test('a quick flick down from full is closed on a large phone when the sheet is not far above half', () => {
    // gjysme 354, line 264
    expect(pasTerheqjes('plote', 263, 1.0, v2)).toBe('gjysme');
    expect(pasTerheqjes('plote', 264, 1.0, v2)).toBe('mbyllur');
  });
});
describe('sekondatSipasDites (reading seconds per local day)', () => {
  let n = 0;
  function se(y: number, m: number, d: number, h: number, min: number, sekonda: number): Seanca {
    const mbaroi = new Date(y, m - 1, d, h, min, 0).toISOString();
    return { id: `s${n++}`, liberId: 'l1', filloi: mbaroi, mbaroi, sekonda, ngaPerqind: 0, deriPerqind: 0, ide: 0 };
  }

  test('no sessions: no days', () => {
    expect(sekondatSipasDites([])).toEqual({});
  });

  test('sessions are summed by the day they ended on', () => {
    const r = sekondatSipasDites([se(2026, 12, 6, 10, 0, 600), se(2026, 12, 6, 21, 0, 300), se(2026, 12, 7, 9, 0, 120)]);
    expect(r).toEqual({ '2026-12-06': 900, '2026-12-07': 120 });
  });

  test('the day is the phone\'s local day, not the UTC day: a session ending at 00:30 local is on that local day', () => {
    const s = se(2026, 12, 6, 0, 30, 600);
    expect(s.mbaroi.startsWith('2026-12-05')).toBe(true); // UTC is still the day before
    expect(sekondatSipasDites([s])).toEqual({ '2026-12-06': 600 });
  });

  test('a session ending just before the local midnight belongs to that day, one ending just after to the next', () => {
    const r = sekondatSipasDites([se(2026, 12, 31, 23, 59, 60), se(2027, 1, 1, 0, 1, 60)]);
    expect(r).toEqual({ '2026-12-31': 60, '2027-01-01': 60 });
  });

  test('days are written with two digits for month and day, so they sort as text', () => {
    expect(sekondatSipasDites([se(2026, 1, 5, 12, 0, 60)])).toEqual({ '2026-01-05': 60 });
  });

  test('a session with a bad date is skipped and leaves no day behind', () => {
    const bad: Seanca = { id: 'x', liberId: 'l1', filloi: 'nuk-eshte-date', mbaroi: 'nuk-eshte-date', sekonda: 600, ngaPerqind: 0, deriPerqind: 0, ide: 0 };
    expect(sekondatSipasDites([bad])).toEqual({});
  });

  test('bad seconds add nothing to the day: a negative, a NaN, an infinite or a text value', () => {
    const ok = se(2026, 12, 6, 10, 0, 600);
    const bad = [-50, Number.NaN, Number.POSITIVE_INFINITY, '600' as unknown as number].map((s) => se(2026, 12, 6, 11, 0, s));
    expect(sekondatSipasDites([ok, ...bad])['2026-12-06']).toBe(600);
  });
});

describe('minutatNgaSekondat (whole minutes, rounded down)', () => {
  test('under a minute is 0; a minute and above counts whole minutes', () => {
    expect(minutatNgaSekondat(0)).toBe(0);
    expect(minutatNgaSekondat(59)).toBe(0);
    expect(minutatNgaSekondat(60)).toBe(1);
    expect(minutatNgaSekondat(119)).toBe(1);
    expect(minutatNgaSekondat(3599)).toBe(59);
    expect(minutatNgaSekondat(3600)).toBe(60);
  });

  test('a fraction of a second is never rounded up into a minute', () => {
    expect(minutatNgaSekondat(59.99)).toBe(0);
    expect(minutatNgaSekondat(120.5)).toBe(2);
  });

  test('a negative, NaN, infinite or non-number value is 0 minutes', () => {
    for (const v of [-60, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, '600' as unknown as number, undefined as unknown as number]) {
      expect(minutatNgaSekondat(v)).toBe(0);
    }
  });
});
