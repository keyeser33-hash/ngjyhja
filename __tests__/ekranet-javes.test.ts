// Rule 136: "Për këtë javë" in Rruga and the order of the stones.
import type { PlanNeRruge } from '../src/kontrata/depo';
import { guraEVeprimeve } from '../src/ekranet/logjika';
import { mePrekjen, renditGurat, veprimetEJaves } from '../src/ekranet/logjikaERruges';

const fund = (d: number) => new Date(2026, 11, d, 23, 59, 59, 999).toISOString();
function pl(id: string, afati: string | null, o: { kryer?: boolean; liberId?: string } = {}): PlanNeRruge {
  return { plan: { id, ideId: 'i' + id, veprimi: id, afati, kryer: o.kryer ? '2026-12-20T10:00:00.000Z' : null, siShkoi: null }, ide: null, liberId: o.liberId ?? id, titulliLibrit: id };
}
const ENJTE = new Date(2026, 11, 24, 10); // Thursday; the week ends Sunday the 27th
const asgje = new Map<string, boolean>();

test('open actions up to Sunday, the earliest first, then the past ones; none without a deadline, later or done', () => {
  const l = [pl('diel', fund(27)), pl('hene', fund(28)), pl('pa', null), pl('sot', fund(24)), pl('vjeter', fund(3)), pl('bere', fund(24), { kryer: true }), pl('prishur', 'jo datë')];
  expect(veprimetEJaves(l, ENJTE, asgje).map((p) => p.plan.id)).toEqual(['sot', 'diel', 'vjeter']);
  expect(veprimetEJaves([], ENJTE, asgje)).toEqual([]);
});

test('on a Sunday only that day and the past', () => {
  expect(veprimetEJaves([pl('neser', fund(28)), pl('sot', fund(27))], new Date(2026, 11, 27, 22), asgje).map((p) => p.plan.id)).toEqual(['sot']);
});

test('what was just ticked stays in its place; so does its stone', () => {
  const l = [pl('mbyllur', null, { kryer: true }), pl('a', fund(24), { kryer: true }), pl('b', null)];
  const preket = mePrekjen(asgje, 'a', true);
  expect(veprimetEJaves(l, ENJTE, preket).map((p) => p.plan.id)).toEqual(['a']);
  expect(renditGurat(guraEVeprimeve(l), preket).map((g) => g.celesi)).toEqual(['a', 'b', 'mbyllur']);
  expect(renditGurat(guraEVeprimeve(l), asgje).map((g) => g.celesi)).toEqual(['b', 'mbyllur', 'a']);
});

test('a second tick keeps what was first seen; a reopened closed stone does not jump up', () => {
  const x = mePrekjen(mePrekjen(asgje, 'a', false), 'a', true);
  expect(x.get('a')).toBe(false);
  const l = [pl('b', null), pl('c', null, { kryer: true }), pl('a', null)];
  expect(renditGurat(guraEVeprimeve(l), x).map((g) => g.celesi)).toEqual(['b', 'c', 'a']);
});
