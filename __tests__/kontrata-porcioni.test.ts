// Rule 134: one day asks for five ideas at most, and every place that counts them says the same number.
import { PORCIONI_I_DITES, edhePak, pasPergjigjes, pasZhberjes, porcioniISotem, porcioniIVlefshem, saPerSot, type Porcioni } from '../src/kontrata/porcioni';

const TANI = new Date(2026, 11, 24, 21, 0);
const NESER = new Date(2026, 11, 25, 8, 0);

test('two weeks away: five are asked for, and after them nothing, however many wait', () => {
  let p: Porcioni | null = null, neRadhe = 73;
  const pashe: number[] = [];
  while (saPerSot(neRadhe, p, TANI) > 0) { pashe.push(saPerSot(neRadhe, p, TANI)); p = pasPergjigjes(p, TANI); neRadhe--; }
  expect(pashe).toEqual([5, 4, 3, 2, 1]);
  expect(neRadhe).toBe(68);
  expect(saPerSot(neRadhe, p, NESER)).toBe(5); // a new day, a new portion
});

test('fewer than a portion: exactly those', () => {
  expect(saPerSot(2, null, TANI)).toBe(2);
  expect(saPerSot(0, null, TANI)).toBe(0);
});

test('"Edhe pak" gives five more from where the reader is, also twice in a row by mistake', () => {
  let p = porcioniISotem(null, TANI);
  for (let i = 0; i < 5; i++) p = pasPergjigjes(p, TANI);
  p = edhePak(p, TANI);
  expect(saPerSot(68, p, TANI)).toBe(5);
  expect(saPerSot(3, p, TANI)).toBe(3);
  expect(saPerSot(68, edhePak(p, TANI), TANI)).toBe(10);
});

test('an undone answer gives its place back and never more than that', () => {
  const p = pasPergjigjes(null, TANI);
  expect(pasZhberjes(p, TANI)).toEqual({ dita: '2026-12-24', bere: 0, leje: PORCIONI_I_DITES });
  expect(pasZhberjes(pasZhberjes(p, TANI), TANI).bere).toBe(0);
  expect(pasZhberjes(p, NESER)).toEqual({ dita: '2026-12-25', bere: 0, leje: PORCIONI_I_DITES }); // answered before midnight, undone after it
});

test('a stored value that is no portion is none, and an odd number never locks the review', () => {
  for (const x of [null, undefined, 5, 'x', {}, { dita: 'sot', bere: 1, leje: 5 }, { dita: 7 }]) expect(porcioniIVlefshem(x)).toBeNull();
  expect(porcioniIVlefshem({ dita: '2026-12-24', bere: -3, leje: 0 })).toEqual({ dita: '2026-12-24', bere: 0, leje: 5 });
  expect(porcioniIVlefshem({ dita: '2026-12-24', bere: 2.5, leje: NaN })).toEqual({ dita: '2026-12-24', bere: 0, leje: 5 });
  expect(porcioniIVlefshem({ dita: '2026-12-24', bere: 5, leje: 10 })).toEqual({ dita: '2026-12-24', bere: 5, leje: 10 });
});
