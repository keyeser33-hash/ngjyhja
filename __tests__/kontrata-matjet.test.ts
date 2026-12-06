import { KOHA_E_NISJES, merrMatjet, nderpritSkenen, pastroMatjet, rreshtatEMatjeve, shenoButonat, shenoLibrin, shenoSkenen } from '../src/kontrata/matjet';

beforeEach(() => pastroMatjet());

describe('matjet e fazës 10', () => {
  test('before anything happened the lines say so', () => {
    expect(rreshtatEMatjeve(merrMatjet())).toEqual(['Nisja: ende pa matur.', 'Libri: asnjë i hapur që kur u nis aplikacioni.']);
  });
  test('only the first start counts, from the start of the JavaScript', () => {
    shenoButonat(KOHA_E_NISJES + 1400);
    shenoButonat(KOHA_E_NISJES + 9000);
    expect(rreshtatEMatjeve(merrMatjet())[0]).toBe('Nisja (pa sekondat e para të Android-it): 1,4 s deri te butonat, figura ende po hapet.');
    shenoSkenen(KOHA_E_NISJES + 3250);
    shenoSkenen(KOHA_E_NISJES + 12000); // a later restart of the scene is not a start
    expect(rreshtatEMatjeve(merrMatjet())[0]).toBe('Nisja (pa sekondat e para të Android-it): 1,4 s deri te butonat, 3,3 s deri te figura e plotë.');
  });
  test('a first scene left before it was ready is never timed, not even by the next scene', () => {
    shenoButonat(KOHA_E_NISJES + 900);
    nderpritSkenen(); // a book opened over the loading figure, or the scene failed
    shenoSkenen(KOHA_E_NISJES + 612000); // the scene of the return, ten minutes later
    expect(merrMatjet().skena).toBe('nderprere');
    expect(rreshtatEMatjeve(merrMatjet())[0]).toBe('Nisja (pa sekondat e para të Android-it): 0,9 s deri te butonat, figura nuk u mat (u ndërpre para se të hapej).');
  });
  test('leaving after the scene was ready changes nothing', () => {
    shenoSkenen(KOHA_E_NISJES + 3000);
    nderpritSkenen();
    expect(merrMatjet().skena).toBe(3000);
  });
  test('the last book opened replaces the one before', () => {
    shenoLibrin({ ms: 2100, mb: 1.25, lloji: 'pdf' });
    shenoLibrin({ ms: 940, mb: 38.2, lloji: 'epub' });
    expect(rreshtatEMatjeve(merrMatjet())[1]).toBe('Libri i fundit (EPUB, 38,2 MB): u hap në 0,9 s.');
  });
  test('a broken number is ignored, and a copy cannot change the store', () => {
    shenoLibrin({ ms: Number.NaN, mb: 1, lloji: 'pdf' });
    expect(merrMatjet().libri).toBeNull();
    shenoLibrin({ ms: 500, mb: 1, lloji: 'pdf' });
    const m = merrMatjet(); m.libri!.ms = 1;
    expect(merrMatjet().libri!.ms).toBe(500);
  });
  test('a clock before the start never gives a negative time', () => {
    shenoButonat(KOHA_E_NISJES - 50);
    expect(merrMatjet().butonat).toBe(0);
  });
});
