import { KOHA_E_NISJES, merrMatjet, pastroMatjet, rreshtatEMatjeve, shenoButonat, shenoLibrin, shenoSkenen } from '../src/kontrata/matjet';

beforeEach(() => pastroMatjet());

describe('matjet e fazës 10', () => {
  test('before anything happened the lines say so', () => {
    expect(rreshtatEMatjeve(merrMatjet())).toEqual(['Nisja: ende pa matur.', 'Libri: asnjë i hapur që kur u nis app-i.']);
  });
  test('only the first start counts, from the start of the JavaScript', () => {
    shenoButonat(KOHA_E_NISJES + 1400);
    shenoButonat(KOHA_E_NISJES + 9000);
    expect(rreshtatEMatjeve(merrMatjet())[0]).toBe('Nisja: 1,4 s deri te butonat; figura ende pa u hapur.');
    shenoSkenen(KOHA_E_NISJES + 3250);
    shenoSkenen(KOHA_E_NISJES + 12000); // a later restart of the scene is not a start
    expect(rreshtatEMatjeve(merrMatjet())[0]).toBe('Nisja: 1,4 s deri te butonat, 3,3 s deri te figura e plotë.');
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
