import { ndryshimiIFigures, rreshtatEFigures, rreshtiIGurit } from '../src/ekranet/logjikaECilesimeve';

describe('rreshtiIGurit', () => {
  test('the scene counts drops, not ideas: its numbers never reach the reader, the sentence keeps its meaning', () => {
    const para = rreshtiIGurit({ emri: 'Ujë.', pershkrimi: 'Ende pa gur. Kristal pas 17 ideve (edhe 13).' });
    expect(para?.pershkrimi).toBe('Ende pa gur. Kristali vjen kur të kesh mbledhur më shumë ide.');
    expect(para?.etiketa).not.toMatch(/\d/);
    const pas = rreshtiIGurit({ emri: 'Ujë dhe kristal.', pershkrimi: 'Sepse kape 17 idetë e para. Guri rritet nga baza me çdo ide; koka dhe zemra mbeten ujë.' });
    expect(pas?.pershkrimi).toBe('Sepse kape idetë e para. Guri rritet nga baza me çdo ide; koka dhe zemra mbeten ujë.');
  });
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
