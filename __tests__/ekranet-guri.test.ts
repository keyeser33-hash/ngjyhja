// Rule 140 on Sot: after 44 drops "Guri yt" says what the diamond still lacks, by the scene's own rule.
import { guriNgaPikat } from '../src/kontrata/boja';
import type { Vendi } from '../src/kontrata/mesazhet';
import { pikaPerDiamantin, rreshtiIGurit } from '../src/ekranet/logjikaEGurit';

const jo = (n: number, v: Vendi): Vendi[] => Array.from({ length: n }, () => v);
const perzier = (k: number, z: number, b: number, d: number): Vendi[] => [...jo(k, 'koka'), ...jo(z, 'zemra'), ...jo(b, 'barku'), ...jo(d, 'duart')];
const diamant = (p: Vendi[]) => guriNgaPikat(p).lloji === 'diamant';

test('one place lags: the smallest number of drops to it, checked against the scene', () => {
  const p = perzier(40, 30, 20, 10);
  const k = pikaPerDiamantin(p, 'duart')!;
  expect(diamant([...p, ...jo(k, 'duart')])).toBe(true);
  expect(diamant([...p, ...jo(k - 1, 'duart')])).toBe(false);
  expect(rreshtiIGurit(p)?.pershkrimi).toBe(`Koka kryeson. Edhe ${k} pika te Duart dhe vjen diamanti.`);
});

test('one drop is said as one', () => {
  const p = perzier(17, 14, 12, 9); // 52 drops never balanced on the way, duart one short of 18 percent
  expect(diamant(p)).toBe(false);
  expect(rreshtiIGurit(p)?.pershkrimi).toContain('Edhe 1 pikë te Duart');
});

test('when one place alone cannot bring it, no number is promised: only who lags most', () => {
  const p = perzier(60, 20, 2, 3);
  expect(pikaPerDiamantin(p, 'barku')).toBeNull();
  expect(rreshtiIGurit(p)?.pershkrimi).toBe('Koka kryeson. Diamanti vjen kur të katër vendet të jenë në ekuilibër. Më pak bojë ka te Barku.');
});

test('years of drops answer at once', () => {
  const p = perzier(3000, 2500, 2000, 0);
  const nga = Date.now();
  expect(rreshtiIGurit(p)?.pershkrimi).toMatch(/Edhe \d+ pika te Duart/);
  expect(Date.now() - nga).toBeLessThan(2000);
});
