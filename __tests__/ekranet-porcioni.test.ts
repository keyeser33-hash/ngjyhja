// Rules 134 and 135, the pure part: what the idea's place on Sot shows, and the list after "Zhbëj".
import type { IdePerRikujtim, RikujtimetESotme } from '../src/kontrata/depo';
import { MJAFTON_PER_SOT, ditaEIdese, listaPasZhberjes, njoftimiIDites } from '../src/ekranet/logjikaESotit';

const ide = (id: string): IdePerRikujtim => ({
  ide: { id, liberId: 'l1', vendi: 'koka', teksti: `Fjalia ${id}`, shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z' },
  titulliLibrit: 'Libri', rikujtim: { ideId: id, hapi: 0, radhaTjeter: '2026-12-02T10:00:00.000Z' },
});
const lista = (n: number): RikujtimetESotme => ({ sot: Array.from({ length: n }, (_, k) => ide(`i${k}`)), tjetra: null, kaIde: true });
const SOT = new Date(2026, 11, 24, 10);
const porcioni = (bere: number, leje = 5, dita = '2026-12-24') => ({ dita, bere, leje });

test('seventy waiting ideas are five: the count is of the portion', () => {
  expect(ditaEIdese(lista(70), null, SOT)).toMatchObject({ lloji: 'ide', numri: '1 nga 5' });
  expect(ditaEIdese(lista(69), porcioni(1), SOT)).toMatchObject({ lloji: 'ide', numri: '2 nga 5' });
  expect(ditaEIdese(lista(2), porcioni(1), SOT)).toMatchObject({ numri: '2 nga 3' });
  expect(ditaEIdese(lista(1), porcioni(4), SOT)).toMatchObject({ numri: '5 nga 5' });
  expect(ditaEIdese(lista(1), null, SOT)).toMatchObject({ numri: null });
});

test('done with more due: enough for today, said without a number; nothing due at all is something else', () => {
  expect(ditaEIdese(lista(65), porcioni(5), SOT)).toEqual({ lloji: 'mjafton' });
  const f = njoftimiIDites(lista(65), porcioni(5), SOT);
  expect(f.startsWith(MJAFTON_PER_SOT)).toBe(true);
  expect(f).not.toMatch(/\d/);
  expect(ditaEIdese(lista(0), porcioni(5), SOT)).toEqual({ lloji: 'bosh' });
});

test('yesterday\'s portion does not count today; "Edhe pak" gives five more', () => {
  expect(ditaEIdese(lista(9), porcioni(5, 5, '2026-12-23'), SOT)).toMatchObject({ numri: '1 nga 5' });
  expect(ditaEIdese(lista(65), porcioni(5, 10), SOT)).toMatchObject({ numri: '6 nga 10' });
});

test('an undone idea stands first, once', () => {
  expect(listaPasZhberjes(lista(3), ide('i2')).sot.map((x) => x.ide.id)).toEqual(['i2', 'i0', 'i1']);
  expect(listaPasZhberjes({ sot: [], tjetra: null, kaIde: true }, ide('a')).sot).toHaveLength(1);
});
