import { ndryshimiIFigures, rreshtatEFigures, rreshtiIGurit } from '../src/ekranet/logjikaECilesimeve';
import type { Vendi } from '../src/kontrata/mesazhet';

describe('rreshtiIGurit: the numbers are the reader\'s own drops', () => {
  const V: Vendi[] = ['koka', 'zemra', 'barku', 'duart'];
  const barabar = (n: number) => Array.from({ length: n }, (_, k) => V[k % 4]);
  const vetem = (n: number, v: Vendi = 'koka') => Array.from({ length: n }, () => v);

  test('nothing until the store has answered', () => { expect(rreshtiIGurit(null)).toBeNull(); });
  test('before the crystal: how many there are, and how many are missing', () => {
    expect(rreshtiIGurit([])).toEqual({ titulli: 'Guri yt: ende ujë', pershkrimi: 'Çdo ide që kap dhe çdo veprim që kryen lë një pikë bojë. Kristali vjen me pikën e 17-të.' });
    expect(rreshtiIGurit(vetem(1))?.pershkrimi).toBe('Ke 1 pikë bojë, një për çdo ide dhe për çdo veprim të kryer. Kristali vjen me pikën e 17-të: edhe 16.');
    expect(rreshtiIGurit(barabar(16))?.pershkrimi).toContain('Ke 16 pika bojë');
    expect(rreshtiIGurit(barabar(16))?.pershkrimi).toContain('edhe 1.');
  });
  test('the crystal comes with the seventeenth drop, also when all are in one place', () => {
    for (const p of [vetem(17), barabar(17)]) expect(rreshtiIGurit(p)).toEqual({ titulli: 'Guri yt: ujë dhe kristal', pershkrimi: 'Erdhi me pikën e 17-të. Pas 24 pikave guri merr ngjyrën e vendit që kryeson: edhe 7.' });
  });
  test('no place leads: it says so, and what the diamond needs', () => {
    expect(rreshtiIGurit(barabar(30))?.pershkrimi).toBe('Asnjë vend nuk kryeson ende. Kur njëri merr kryet, guri merr ngjyrën e tij. Diamanti vjen kur të katër vendet të jenë në ekuilibër, pas 44 pikave: edhe 14.');
  });
  test.each([['koka', 'safir', 'Koka kryeson.'], ['zemra', 'rubin', 'Zemra kryeson.'], ['barku', 'topaz', 'Barku kryeson.'], ['duart', 'smerald', 'Duart kryesojnë.']] as const)('%s leads: %s', (v, gur, fjalia) => {
    const g = rreshtiIGurit([...vetem(20, v), ...barabar(4)]);
    expect(g?.titulli).toBe(`Guri yt: ujë dhe ${gur}`);
    expect(g?.pershkrimi.startsWith(`${fjalia} Diamanti vjen`)).toBe(true);
  });
  test('the place with the least ink is named; past 44 drops nothing more is counted', () => {
    const g = rreshtiIGurit([...vetem(40), ...vetem(12, 'zemra'), ...vetem(12, 'duart')]);
    expect(g?.pershkrimi).toBe('Koka kryeson. Diamanti vjen kur të katër vendet të jenë në ekuilibër. Më pak bojë ka te Barku.');
  });
  test('four places in balance: the diamond', () => {
    expect(rreshtiIGurit(barabar(44))).toEqual({ titulli: 'Guri yt: ujë dhe diamant', pershkrimi: 'Të katër vendet arritën ekuilibrin.' });
  });
});

describe('the Figura settings', () => {
  test('two switches with their labels, sound off and vibrations on by default values', () => {
    const r = rreshtatEFigures({ tingulli: false, dridhjet: true });
    expect(r.map((x) => [x.fusha, x.etiketa, x.ndezur])).toEqual([['tingulli', 'Tingulli i figurës', false], ['dridhjet', 'Dridhjet e lehta', true]]);
    expect(r[0].shpjegimi).toContain('Nëse nuk dëgjohet, prek figurën');
  });
  test('each switch saves only its own preference', () => {
    expect(ndryshimiIFigures('tingulli', true)).toEqual({ tingulli: true });
    expect(ndryshimiIFigures('dridhjet', false)).toEqual({ dridhjet: false });
  });
});
