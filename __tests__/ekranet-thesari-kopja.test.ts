// The line about a copy (rule 128): when it speaks, and when it stays quiet.
import { rreshtiIKopjes } from '../src/ekranet/logjikaEThesarit';

const tani = new Date(2026, 11, 24, 12);
const me = (n: number, kur: Date = new Date(2026, 11, 20, 12)) => Array.from({ length: n }, (_, i) => ({ ide: { id: `${kur.getTime()}-${i}`, kapur: kur.toISOString() } as any }));
const prefs = (kopjaEFundit: Date | null, kopjaMeVone?: Date) => ({ kopjaEFundit: kopjaEFundit?.toISOString() ?? null, ...(kopjaMeVone ? { kopjaMeVone: kopjaMeVone.toISOString() } : {}) });
const para = (dite: number) => new Date(tani.getTime() - dite * 86400000);

describe('never a copy', () => {
  test('from twenty sentences on', () => {
    expect(rreshtiIKopjes(me(19), prefs(null), tani)).toBeNull();
    expect(rreshtiIKopjes(me(20), prefs(null), tani)).toBe('Ke 20 fjali dhe asnjë kopje.');
    expect(rreshtiIKopjes(me(5000), prefs(null), tani)).toBe('Ke 5000 fjali dhe asnjë kopje.');
  });
  test('nothing is claimed with an empty list or with preferences that could not be read', () => {
    expect(rreshtiIKopjes([], prefs(null), tani)).toBeNull();
    expect(rreshtiIKopjes(me(40), null, tani)).toBeNull();
  });
});

describe('an old copy', () => {
  test('older than 30 days and something new since: the day of the copy and how many are new', () => {
    const idete = [...me(3, new Date(2026, 9, 1, 12)), ...me(6)];
    expect(rreshtiIKopjes(idete, prefs(new Date(2026, 10, 3, 12)), tani)).toBe('Kopja e fundit është e 3 nëntorit. Ke 6 fjali të reja.');
    expect(rreshtiIKopjes(me(1), prefs(new Date(2025, 10, 3, 12)), tani)).toBe('Kopja e fundit është e 3 nëntorit 2025. Ke 1 fjali të re.');
  });
  test('a fresh copy, or nothing new since the old one, says nothing', () => {
    expect(rreshtiIKopjes(me(30), prefs(para(30)), tani)).toBeNull();
    expect(rreshtiIKopjes(me(30, para(60)), prefs(para(40)), tani)).toBeNull();
  });
  test('a date still to come (the clock was wrong) is not trusted, and is not told as no copy at all', () => {
    expect(rreshtiIKopjes(me(20), prefs(para(-400)), tani)).toBe('Data e kopjes së fundit nuk dihet. Ruaj një të re.');
    expect(rreshtiIKopjes(me(19), prefs(para(-400)), tani)).toBeNull(); // as with no copy: little to lose yet
    expect(rreshtiIKopjes(me(30), prefs(para(-0.5)), tani)).toBeNull(); // another time zone, not a wrong clock
  });
});

describe('closed', () => {
  test('for 30 days, then it may speak again', () => {
    expect(rreshtiIKopjes(me(30), prefs(null, para(29)), tani)).toBeNull();
    expect(rreshtiIKopjes(me(30), prefs(null, para(31)), tani)).not.toBeNull();
  });
  test('a date far ahead (a wrong clock) does not silence it for good', () => {
    expect(rreshtiIKopjes(me(30), prefs(null, para(-400)), tani)).not.toBeNull();
  });
});
