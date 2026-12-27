import type { PlanNeRruge } from '../src/kontrata/depo';
import type { Ide, Plan } from '../src/kontrata/modeli';
import { afatiNga } from '../src/kontrata/ndihmese';
import {
  afatiPerRuajtje, afatiPerZgjedhjen, deriNeDite, emriIDites, guraEVeprimeve, mbrapaNeFleteVeprimi, mbrapaNeRruge, mbushjaEGurit, permbledhjaERruges, tekstiIAfatit, tekstiIGurit,
  vendiPerVeprim, zgjedhjaFillestare, PA_LIBER, LIBER_I_HEQUR,
} from '../src/ekranet/logjika';

const ide = (id: string, liberId: string, o: Partial<Ide> = {}): Ide => ({ id, liberId, vendi: 'duart', teksti: 'Fjali.', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z', ...o });
function pl(id: string, o: { ide?: Ide | null; liberId?: string | null; titulli?: string | null; kryer?: boolean; afati?: string | null } = {}): PlanNeRruge {
  const i = o.ide === undefined ? ide('i' + id, 'l1') : o.ide;
  const plan: Plan = { id, ideId: 'i' + id, veprimi: 'V' + id, afati: o.afati ?? null, kryer: o.kryer ? '2026-12-05T10:00:00.000Z' : null, siShkoi: null };
  return { plan, ide: i, liberId: o.liberId === undefined ? (i ? i.liberId : null) : o.liberId, titulliLibrit: o.titulli === undefined ? 'Meditime' : o.titulli };
}
const lokal = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h, 0, 0, 0);
const fundiDites = (y: number, m: number, d: number) => new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();

describe('stones', () => {
  test('one stone per book, newest action first, open before done', () => {
    const g = guraEVeprimeve([
      pl('1', { ide: ide('a', 'B'), titulli: 'Beta', kryer: true }),
      pl('2', { ide: ide('b', 'A'), titulli: 'Alfa' }),
      pl('3', { ide: ide('c', 'B'), titulli: 'Beta' }),
    ]);
    expect(g.map((x) => x.titulli)).toEqual(['Beta', 'Alfa']);
    expect(g[0].veprimet.map((v) => v.plan.id)).toEqual(['3', '1']);
    expect(g[0]).toMatchObject({ kryera: 1, gjithsej: 2, pjesa: 0.5 });
    expect(tekstiIGurit(g[0])).toBe('1 nga 2');
  });
  test('grouped by the stored book: a removed idea keeps its book stone; only no-book actions go under "Pa libër"', () => {
    const g = guraEVeprimeve([
      pl('1', { ide: null, liberId: 'L', titulli: 'Libri' }),
      pl('2', { ide: ide('b', 'L'), titulli: 'Libri', kryer: true }),
      pl('3', { ide: null, liberId: null, titulli: null }),
      pl('4', { ide: null, liberId: 'X', titulli: null }),
    ]);
    expect(g.map((x) => x.titulli)).toEqual(['Libri', PA_LIBER, LIBER_I_HEQUR]);
    expect(g[0]).toMatchObject({ liberId: 'L', gjithsej: 2, kryera: 1 });
    expect(g[1].liberId).toBeNull();
    expect(g[2].liberId).toBe('X');
    expect(guraEVeprimeve([])).toEqual([]);
  });
  test('fill height', () => {
    expect(mbushjaEGurit(0, 56)).toBe(0);
    expect(mbushjaEGurit(0.01, 56)).toBe(3);
    expect(mbushjaEGurit(1, 56)).toBe(56);
    expect(mbushjaEGurit(NaN, 56)).toBe(0);
  });
});

describe('summary', () => {
  const l = (h: number, k: number) => [...Array(h)].map((_, i) => pl('h' + i)).concat([...Array(k)].map((_, i) => pl('k' + i, { kryer: true })));
  test('wording', () => {
    expect(permbledhjaERruges(l(3, 5))).toBe('3 veprime të hapura · 5 të bëra');
    expect(permbledhjaERruges(l(1, 1))).toBe('1 veprim i hapur · 1 i bërë');
    expect(permbledhjaERruges(l(0, 2))).toBe('0 veprime të hapura · 2 të bëra');
  });
});

describe('deadline text (local days)', () => {
  const tani = lokal(2026, 12, 6); // Sunday
  const hene = lokal(2026, 12, 7), e = (d: Date, k = false) => tekstiIAfatit(afatiNga('sot', d), k, d);
  test('none and bad', () => {
    expect(tekstiIAfatit(null, false, tani)).toBe('');
    expect(tekstiIAfatit('jo datë', false, tani)).toBe('');
  });
  test('today, tomorrow, further, past', () => {
    expect(e(tani)).toBe('deri sot');
    expect(tekstiIAfatit(fundiDites(2026, 12, 7), false, tani)).toBe('deri nesër');
    expect(tekstiIAfatit(fundiDites(2026, 12, 12), false, tani)).toBe('deri më 12 dhj');
    expect(tekstiIAfatit(fundiDites(2026, 12, 3), false, tani)).toBe('afati ishte më 3 dhj');
    expect(tekstiIAfatit(fundiDites(2026, 12, 3), true, tani)).toBe('');
  });
  test('weekday names in the rest of the week (from Monday)', () => {
    const exp = ['deri sot', 'deri nesër', 'deri të mërkurën', 'deri të enjten', 'deri të premten', 'deri të shtunën', 'deri të dielën'];
    exp.forEach((t, i) => expect(tekstiIAfatit(fundiDites(2026, 12, 7 + i), false, hene)).toBe(t));
    expect(tekstiIAfatit(fundiDites(2026, 12, 8), false, lokal(2026, 12, 7))).toBe('deri nesër');
    expect(tekstiIAfatit(fundiDites(2026, 12, 14), false, hene)).toBe('deri më 14 dhj');
  });
  test('all seven weekday names, in Albanian', () => {
    // 2026-11-29 is a Sunday.
    const exp = ['deri të dielën', 'deri të hënën', 'deri të martën', 'deri të mërkurën', 'deri të enjten', 'deri të premten', 'deri të shtunën'];
    exp.forEach((t, i) => expect(deriNeDite(lokal(2026, 11, 29 + i))).toBe(t));
    ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'].forEach((t, i) => expect(emriIDites(lokal(2026, 11, 29 + i))).toBe(t));
  });
  test('this week ends on Sunday: next Monday is dated, not named', () => {
    expect(tekstiIAfatit(fundiDites(2026, 12, 9), false, lokal(2026, 12, 6))).toBe('deri më 9 dhj');
    expect(tekstiIAfatit(fundiDites(2026, 12, 3), false, lokal(2026, 12, 1))).toBe('deri të enjten');
  });
});

describe('chip choice', () => {
  const tani = lokal(2026, 12, 7); // Monday
  test('matches the same local day', () => {
    expect(zgjedhjaFillestare(null, tani)).toBe('pa');
    expect(zgjedhjaFillestare(afatiNga('sot', tani), tani)).toBe('sot');
    expect(zgjedhjaFillestare(afatiNga('neser', tani), tani)).toBe('neser');
    expect(zgjedhjaFillestare(afatiNga('javen', tani), tani)).toBe('javen');
    expect(zgjedhjaFillestare(fundiDites(2026, 12, 3), tani)).toBe('mbaj');
  });
  test('keep returns the stored deadline', () => {
    expect(afatiPerZgjedhjen('mbaj', 'x', tani)).toBe('x');
    expect(afatiPerZgjedhjen('pa', 'x', tani)).toBeNull();
    expect(afatiPerZgjedhjen('sot', null, tani)).toBe(afatiNga('sot', tani));
  });
});

describe('saving a deadline', () => {
  const tani = lokal(2026, 12, 7);
  test('untouched chips keep the stored deadline exactly, even if it matches a chip', () => {
    const ruajtur = afatiNga('neser', lokal(2026, 12, 6)); // tomorrow when it was saved: today now
    expect(afatiPerRuajtje(zgjedhjaFillestare(ruajtur, tani), false, ruajtur, tani)).toBe(ruajtur);
    expect(afatiPerRuajtje('sot', false, fundiDites(2026, 12, 3), tani)).toBe(fundiDites(2026, 12, 3));
    expect(afatiPerRuajtje('pa', false, null, tani)).toBeNull();
  });
  test('a touched chip is computed from the one "now"', () => {
    expect(afatiPerRuajtje('neser', true, fundiDites(2026, 12, 3), tani)).toBe(afatiNga('neser', tani));
    expect(afatiPerRuajtje('pa', true, fundiDites(2026, 12, 3), tani)).toBeNull();
    expect(afatiPerRuajtje('mbaj', true, fundiDites(2026, 12, 3), tani)).toBe(fundiDites(2026, 12, 3));
  });
});

describe('back and open-in-book', () => {
  test('back closes the open sheet first, unless busy', () => {
    expect(mbrapaNeRruge(null, false)).toEqual({ konsumo: false, mbyll: false });
    const f = { lloji: 'sishkoi' as const, plan: pl('1').plan };
    expect(mbrapaNeRruge(f, false)).toEqual({ konsumo: true, mbyll: true });
    expect(mbrapaNeRruge(f, true)).toEqual({ konsumo: true, mbyll: false });
    expect(mbrapaNeFleteVeprimi(false)).toEqual({ konsumo: true, mbyll: true });
    expect(mbrapaNeFleteVeprimi(true)).toEqual({ konsumo: true, mbyll: false });
  });
  test('Hap te libri needs idea, book and a place', () => {
    expect(vendiPerVeprim(pl('1', { ide: ide('a', 'l1', { faqja: 4 }) }))).toEqual({ faqja: 4, ide: 'a' });
    expect(vendiPerVeprim(pl('1', { ide: ide('a', 'l1', { cfi: 'c' }) }))).toEqual({ cfi: 'c' });
    expect(vendiPerVeprim(pl('1'))).toBeNull();
    expect(vendiPerVeprim(pl('1', { ide: null }))).toBeNull();
    expect(vendiPerVeprim(pl('1', { ide: ide('a', 'l1', { faqja: 4 }), titulli: null }))).toBeNull();
  });
});
