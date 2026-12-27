// The app half of what the EPUB page learned to say in 1.23.0: a book locked by its shop, and a place that is not in the file.
import { GABIM_I_KYCUR, gabimiPerLibrin, mesazhiGabimit, mundetProvohet, parsoMesazhin, zgjidhetNeBiblioteke } from '../src/lexuesi/logjika';

test('a book locked by its shop says so, and leads to its sheet instead of a second try', () => {
  expect(mesazhiGabimit('EPUB i kyçur nga shitësi')).toBe(GABIM_I_KYCUR);
  expect(mesazhiGabimit(GABIM_I_KYCUR)).toBe(GABIM_I_KYCUR);
  expect(mundetProvohet(GABIM_I_KYCUR)).toBe(false);
  expect(zgjidhetNeBiblioteke(GABIM_I_KYCUR)).toBe(true);
  expect(gabimiPerLibrin(GABIM_I_KYCUR, false)).toBe(GABIM_I_KYCUR);
  expect(mesazhiGabimit('epub i pavlefshëm')).not.toBe(GABIM_I_KYCUR);
});

test('a place that was not found is a message of its own, and says whether it was the way back', () => {
  expect(parsoMesazhin({ t: 'pa_vend' })).toEqual({ t: 'pa_vend', kthimi: false });
  expect(parsoMesazhin(JSON.stringify({ t: 'pa_vend', si: 'shko' }))).toEqual({ t: 'pa_vend', kthimi: false });
  expect(parsoMesazhin({ t: 'pa_vend', si: 'kthim' })).toEqual({ t: 'pa_vend', kthimi: true });
});
