import { ndryshimiIFigures, rreshtatEFigures, rreshtiIGurit } from '../src/ekranet/logjikaECilesimeve';

describe('rreshtiIGurit', () => {
  test('nothing when the scene has shown no stone', () => {
    expect(rreshtiIGurit(null)).toBeNull();
    expect(rreshtiIGurit({ emri: '  ', pershkrimi: 'x' })).toBeNull();
  });
  test('name and description as plain text', () => {
    const r = rreshtiIGurit({ emri: 'Ujë dhe safir.', pershkrimi: 'Sepse   Koka kryeson.' });
    expect(r).toEqual({ emri: 'Ujë dhe safir.', pershkrimi: 'Sepse Koka kryeson.', etiketa: 'Guri yt. Ujë dhe safir. Sepse Koka kryeson.' });
  });
  test('markup is kept as text, never interpreted', () => {
    expect(rreshtiIGurit({ emri: '<b>x</b>', pershkrimi: '' })?.emri).toBe('<b>x</b>');
  });
  test('no description is fine', () => {
    expect(rreshtiIGurit({ emri: 'Ujë.', pershkrimi: '' })?.etiketa).toBe('Guri yt. Ujë.');
  });
});

describe('the Figura settings', () => {
  test('two switches with the design\'s labels, sound off and vibrations on by default values', () => {
    const r = rreshtatEFigures({ tingulli: false, dridhjet: true });
    expect(r.map((x) => [x.fusha, x.etiketa, x.ndezur])).toEqual([['tingulli', 'Tingulli i figurës', false], ['dridhjet', 'Dridhjet e lehta', true]]);
    expect(r[0].shpjegimi).toContain('I fikur derisa ta ndezësh');
  });
  test('each switch saves only its own preference', () => {
    expect(ndryshimiIFigures('tingulli', true)).toEqual({ tingulli: true });
    expect(ndryshimiIFigures('dridhjet', false)).toEqual({ dridhjet: false });
  });
});
