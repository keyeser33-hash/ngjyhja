import { DREJTIMI_I_ANES, EMRAT_E_ANEVE, type Ana } from '../src/kontrata/navigimi';
import { CILESIMET_BAZE, GabimDepoje, MADHESIA_MAKS_LIBRIT } from '../src/kontrata/depo';

const ANAT: Ana[] = ['sot', 'thesari', 'rruga', 'biblioteka'];

describe('navigimi: the four places', () => {
  test('every place has a name', () => {
    for (const a of ANAT) {
      expect(typeof EMRAT_E_ANEVE[a]).toBe('string');
      expect(EMRAT_E_ANEVE[a].length).toBeGreaterThan(0);
    }
  });

  test('every place has a direction', () => {
    for (const a of ANAT) {
      expect(['perpara', 'majtas', 'pas', 'djathtas']).toContain(DREJTIMI_I_ANES[a]);
    }
  });

  test('the four directions are distinct', () => {
    const drejtimet = ANAT.map((a) => DREJTIMI_I_ANES[a]);
    expect(new Set(drejtimet).size).toBe(4);
  });

  test('the layout of version E: Sot in front, Thesari left, Rruga behind, Biblioteka right', () => {
    expect(DREJTIMI_I_ANES).toEqual({ sot: 'perpara', thesari: 'majtas', rruga: 'pas', biblioteka: 'djathtas' });
  });

  test('the names are the ones the contract gives', () => {
    expect(EMRAT_E_ANEVE).toEqual({ sot: 'Sot', thesari: 'Thesari', rruga: 'Rruga', biblioteka: 'Biblioteka' });
  });
});

describe('depo: the storage contract', () => {
  test('GabimDepoje carries the Albanian sentence and the detail', () => {
    const g = new GabimDepoje('Libri nuk u shtua. Provo përsëri.', 'QuotaExceededError');
    expect(g.mesazhi).toBe('Libri nuk u shtua. Provo përsëri.');
    expect(g.detaji).toBe('QuotaExceededError');
  });

  test('GabimDepoje is an Error, named GabimDepoje, whose message is the sentence', () => {
    const g = new GabimDepoje('Libri nuk u hoq. Provo përsëri.', 'x');
    expect(g).toBeInstanceOf(Error);
    expect(g).toBeInstanceOf(GabimDepoje);
    expect(g.name).toBe('GabimDepoje');
    expect(g.message).toBe(g.mesazhi);
  });

  test('the detail is optional', () => {
    const g = new GabimDepoje('Rafti nuk u hap. Provo përsëri.');
    expect(g.detaji).toBeUndefined();
  });

  test('the book size limit is 40 MB', () => {
    expect(MADHESIA_MAKS_LIBRIT).toBe(40 * 1024 * 1024);
  });

  test('the default reading settings are the cream theme at 100% for the text and the PDF zoom', () => {
    expect(CILESIMET_BAZE).toEqual({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100 });
  });
});
