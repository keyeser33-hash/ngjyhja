// 1.21.0, Rruga: the day of a deadline (rule 203), what stands first, what opens by itself, the rows, the empty place (rule 210).
import type { PlanNeRruge } from '../src/kontrata/depo';
import { afatiNga } from '../src/kontrata/ndihmese';
import { afatiPerRuajtje, dataEAfatit, guraEVeprimeve, tekstiIAfatit, zgjedhjaFillestare } from '../src/ekranet/logjika';
import { boshPaFjali, guriINisjes, mePrekjen, renditGurat, renditjaMbiTastiere, rreshtatERruges, tekstiIVeprimeveTeTjera, veprimetEJaves, vleraESotme } from '../src/ekranet/logjikaERruges';

const fund = (y: number, m: number, d: number) => new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
const ora = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);
/** The same day's end on a clock `ore` hours behind this one: what a phone reads after it was carried that many zones to the east. */
const ngaPerendimi = (afati: string, ore: number) => new Date(Date.parse(afati) + ore * 3600_000).toISOString();
const asgje = new Map<string, boolean>();
let koha = 100;
function pl(id: string, afati: string | null, o: { kryer?: boolean; liberId?: string; ideId?: string; veprimi?: string } = {}): PlanNeRruge {
  koha -= 1;
  return { plan: { id, ideId: o.ideId ?? 'i' + id, veprimi: o.veprimi ?? id, afati, kryer: o.kryer ? '2026-12-01T10:00:00.000Z' : null, siShkoi: null }, ide: null, liberId: o.liberId ?? 'l', titulliLibrit: o.liberId ?? 'l' };
}
const id = (l: readonly PlanNeRruge[]) => l.map((p) => p.plan.id);

describe('a deadline is a day, wherever the phone is', () => {
  const tani = ora(2026, 12, 16, 10); // Wednesday
  test.each([1, 2, 3])('%i hours further east the words, the chip and the week stay the same', (ore) => {
    const e = (d: number) => ngaPerendimi(fund(2026, 12, d), ore);
    expect(tekstiIAfatit(e(16), false, tani)).toBe('deri sot');
    expect(tekstiIAfatit(e(17), false, tani)).toBe('deri nesër');
    expect(tekstiIAfatit(e(18), false, tani)).toBe('deri të premten');
    expect(tekstiIAfatit(e(15), false, tani)).toBe('afati ishte më 15 dhj');
    expect(zgjedhjaFillestare(e(16), tani)).toBe('sot');
    expect(zgjedhjaFillestare(e(17), tani)).toBe('neser');
    expect(zgjedhjaFillestare(e(20), tani)).toBe('javen');
    expect(dataEAfatit(e(15), tani)).toBe('15 dhj');
    expect(id(veprimetEJaves([pl('hene', e(21)), pl('diel', e(20)), pl('dje', e(15)), pl('sot', e(16))], tani, asgje))).toEqual(['sot', 'diel', 'dje']);
  });
});

describe('the year of a deadline', () => {
  test('stands on a past one of another year, never on this year\'s', () => {
    expect(tekstiIAfatit(fund(2025, 12, 18), false, ora(2026, 12, 16))).toBe('afati ishte më 18 dhj 2025');
    expect(tekstiIAfatit(fund(2026, 11, 18), false, ora(2026, 12, 16))).toBe('afati ishte më 18 nën');
    expect(tekstiIAfatit(fund(2026, 12, 28), false, ora(2027, 1, 2))).toBe('afati ishte më 28 dhj 2026');
  });
  test('not on the days just ahead, also over the new year', () => {
    expect(tekstiIAfatit(fund(2027, 1, 3), false, ora(2026, 12, 27))).toBe('deri më 3 jan');
    expect(tekstiIAfatit(fund(2027, 12, 17), false, ora(2026, 12, 30))).toBe('deri më 17 dhj 2027');
    expect(dataEAfatit('jo datë', ora(2026, 12, 30))).toBe('');
  });
});

describe('"Këtë javë" chosen on a Sunday', () => {
  const diel = ora(2026, 12, 27, 22);
  test('leaves a week: not today, and the same chip stands when the action is opened again', () => {
    const a = afatiPerRuajtje('javen', true, null, diel) as string;
    expect(tekstiIAfatit(a, false, diel)).toBe('deri më 3 jan');
    expect(tekstiIAfatit(a, false, ora(2026, 12, 28, 9))).toBe('deri të dielën');
    expect(zgjedhjaFillestare(a, diel)).toBe('javen');
    expect(zgjedhjaFillestare(afatiNga('sot', diel), diel)).toBe('sot');
    expect(id(veprimetEJaves([pl('a', a)], diel, asgje))).toEqual([]);
    expect(id(veprimetEJaves([pl('a', a)], ora(2026, 12, 28, 9), asgje))).toEqual(['a']);
  });
});

describe('"Për këtë javë"', () => {
  const merkure = ora(2026, 12, 16, 10);
  test('today and the days that come first, then the passed ones, the latest first', () => {
    const l = [pl('1nen', fund(2026, 11, 1)), pl('diel', fund(2026, 12, 20)), pl('25nen', fund(2026, 11, 25)), pl('sot', fund(2026, 12, 16)), pl('vitin', fund(2025, 12, 20))];
    expect(id(veprimetEJaves(l, merkure, asgje))).toEqual(['sot', 'diel', '25nen', '1nen', 'vitin']);
  });
  test('what is ticked stays where it stood', () => {
    const l = [pl('sot', fund(2026, 12, 16), { kryer: true }), pl('diel', fund(2026, 12, 20))];
    expect(id(veprimetEJaves(l, merkure, mePrekjen(asgje, 'sot', true)))).toEqual(['sot', 'diel']);
  });
  test('no stone opens by itself beside it; without it the first one with something open does', () => {
    expect(guriINisjes([pl('a', fund(2026, 12, 16))], merkure)).toBeNull();
    expect(guriINisjes([pl('b', null, { liberId: 'bere', kryer: true }), pl('a', null, { liberId: 'hapur' })], merkure)).toBe('hapur');
    expect(guriINisjes([pl('d', fund(2026, 12, 16), { kryer: true })], merkure)).toBe('l');
    expect(guriINisjes([], merkure)).toBeNull();
  });
});

describe('the rows of the page', () => {
  const l = [pl('a', fund(2026, 12, 16), { liberId: 'A' }), pl('a2', null, { liberId: 'A' }), pl('b', null, { liberId: 'B' })];
  const gurat = renditGurat(guraEVeprimeve(l), asgje);
  const javes = veprimetEJaves(l, ora(2026, 12, 16), asgje);
  test('this week, the summary, the stones; the open one with its actions, and the path beside them', () => {
    const r = rreshtatERruges(javes, gurat, 'A');
    expect(r.map((x) => x.celesi)).toEqual(['java', 'java-a', 'permbledhja', 'guri-A', 'v-a', 'v-a2', 'guri-B']);
    expect(new Set(r.map((x) => x.celesi)).size).toBe(r.length); // the same action twice, never the same key
    expect(r[4]).toMatchObject({ shtegu: 'vije', mbyll: false });
    expect(r[5]).toMatchObject({ shtegu: 'vije', mbyll: true });
  });
  test('no path under the last stone, no title without actions of this week', () => {
    const r = rreshtatERruges([], gurat, 'B');
    expect(r.map((x) => x.celesi)).toEqual(['permbledhja', 'guri-A', 'guri-B', 'v-b']);
    expect(r[3]).toMatchObject({ shtegu: 'bosh', mbyll: true });
    expect(rreshtatERruges([], gurat, 'nuk është më')).toHaveLength(3);
  });
});

test('the row of Sot: the goal while it is ahead, only the minutes once it is reached', () => {
  expect(vleraESotme({ minuta: 12, qellimi: 20 })).toBe('12 nga 20 min');
  expect(vleraESotme({ minuta: 20, qellimi: 20 })).toBe('20 min');
  expect(vleraESotme({ minuta: 35, qellimi: 20 })).toBe('35 min');
});

test('empty, and no sentence either: the book in hand, or Biblioteka; nothing changes while it is not known', () => {
  expect(boshPaFjali(false, 'Meditime')).toEqual({ teksti: 'Kap një fjali gjatë leximit dhe ktheje në veprim. Çdo veprim i kryer shton bojë te Duart.', veprimi: 'Vazhdo «Meditime»' });
  expect(boshPaFjali(false, null)?.veprimi).toBe('Hap Bibliotekën');
  expect(boshPaFjali(false, '  ')?.veprimi).toBe('Vazhdo «Pa titull»');
  for (const k of [true, null, undefined]) expect(boshPaFjali(k, 'Meditime')).toBeNull();
});

describe('the actions a sentence already has', () => {
  test('the newest open one is named and the others are counted', () => {
    const l = [pl('1', null, { ideId: 'x', kryer: true, veprimi: 'E bërë' }), pl('2', null, { ideId: 'x', veprimi: 'Lexo pesë minuta' }), pl('3', null, { ideId: 'x' }), pl('4', null, { ideId: 'y' })];
    expect(tekstiIVeprimeveTeTjera(l, 'x')).toBe('Ka tashmë: «Lexo pesë minuta» dhe 2 të tjera.');
    expect(tekstiIVeprimeveTeTjera(l.slice(1, 3), 'x')).toBe('Ka tashmë: «Lexo pesë minuta» dhe 1 tjetër.');
    expect(tekstiIVeprimeveTeTjera(l.slice(0, 1), 'x')).toBe('Ke bërë tashmë: «E bërë».');
    expect(tekstiIVeprimeveTeTjera(l, 'z')).toBeNull();
  });
  test('a long one is cut at a word', () => {
    expect(tekstiIVeprimeveTeTjera([pl('1', null, { ideId: 'x', veprimi: 'Pesë minuta lexim para se të hap telefonin, çdo mëngjes, edhe të shtunën' })], 'x')).toBe('Ka tashmë: «Pesë minuta lexim para se të hap telefonin, çdo mëngjes…».');
    expect(tekstiIVeprimeveTeTjera([pl('1', null, { ideId: 'x', veprimi: 'a'.repeat(90) })], 'x')).toBe(`Ka tashmë: «${'a'.repeat(60)}…».`);
  });
});

describe('the sheets with a field above the keyboard', () => {
  /** A phone: width, height, text size, keyboard. The place starts 54 points under the top (24 of the phone's bar), the sheet 24 lower. */
  const vendi = (w: number, h: number, shkalla: number, tastiera: number) => ({ lartesia: h - tastiera - 54 - 24, gjeresia: w - 48, shkalla });
  const KA = 'Ka tashmë: «Të shkruaj një letër të gjatë për gjyshen, para se të bjerë…» dhe 1 tjetër.';
  const veprim = (v: ReturnType<typeof vendi>, sqarimet: string[], gabimi: string | null = null) => renditjaMbiTastiere(v, { fusha: { rreshta: 1, min: 48 }, titulli: { min: 2, maks: 4 }, sqarimet, gabimi });
  const siShkoi = (v: ReturnType<typeof vendi>) => renditjaMbiTastiere(v, { fusha: { rreshta: 2, min: 96 }, titulli: { min: 1, maks: 1 }, sqarimet: ['Të shkruaj një letër të gjatë për gjyshen, para se të bjerë bora'], gabimi: null });

  test('with room everything stands over the field, with as much of the sentence as fits', () => {
    expect(veprim(vendi(390, 844, 1, 0), ['Koka', KA])).toEqual({ rreshta: 4, siper: true, krah: null });
    expect(veprim(vendi(360, 640, 1, 270), ['Koka'])).toEqual({ rreshta: 3, siper: true, krah: null });
    expect(siShkoi(vendi(390, 844, 1, 336))).toEqual({ rreshta: 1, siper: true, krah: null });
  });

  test('without room the explanations go under the field, and stacked buttons stand side by side, their text as large as fits', () => {
    expect(veprim(vendi(320, 568, 1, 253), ['Koka', KA])).toEqual({ rreshta: 2, siper: false, krah: null }); // at text size 1 the two already share a row
    const iMadh = veprim(vendi(360, 740, 2, 290), ['Koka', KA]);
    expect(iMadh).toMatchObject({ rreshta: 2, siper: false });
    expect(iMadh.krah).toBeGreaterThan(1.5);
    expect(iMadh.krah).toBeLessThan(2);
    expect(siShkoi(vendi(360, 640, 1.6, 270))).toMatchObject({ siper: false, krah: 1.6 });
    expect(veprim(vendi(320, 568, 2, 253), ['Koka'])).toMatchObject({ rreshta: 1, siper: false });
  });

  test('a message over the buttons takes its room too', () => {
    expect(veprim(vendi(360, 640, 1, 270), ['Koka'], 'Shkruaj çfarë do të bësh.')).toMatchObject({ siper: false });
  });

  test('a window without a size yet breaks nothing', () => {
    expect(veprim({ lartesia: 0, gjeresia: -48, shkalla: 1 }, ['Koka', KA])).toEqual({ rreshta: 1, siper: false, krah: 1 });
  });
});
