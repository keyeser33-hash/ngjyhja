// Places and the way back from them (src/kontrata/navigimi.ts): the names, one step back towards the figure, and how deep a place stands.
// The old directions (DREJTIMI_I_ANES: Sot in front, Thesari left...) went with the bar on 22 Dec 2026; their intent is now in the
// one-step-back and depth rules below.
import { EMRAT_E_ANEVE, njeHapMbrapa, thellesia, type Ana, type Vendndodhja } from '../src/kontrata/navigimi';
import { CILESIMET_BAZE, GabimDepoje, MADHESIA_MAKS_LIBRIT } from '../src/kontrata/depo';

const ANAT: Ana[] = ['sot', 'thesari', 'rruga', 'biblioteka'];

/** Every kind of place the app can stand on, with each shape the optional fields allow (the ones that matter for going back). */
const VENDNDODHJET: Array<[string, Vendndodhja]> = [
  ['the figure', { ku: 'bota' }],
  ['Rruga', { ku: 'rruga' }],
  ['Biblioteka', { ku: 'biblioteka' }],
  ['Sot from the sky', { ku: 'sot' }],
  ['Sot from its row in Rruga', { ku: 'sot', nga: 'rruga' }],
  ['Thesari', { ku: 'thesari' }],
  ['Thesari opened at one body place', { ku: 'thesari', vendi: 'koka' }],
  ['the free shelf', { ku: 'rafti' }],
  ['the plan', { ku: 'plani' }],
  ['one field of the plan', { ku: 'fusha', fusha: 'mendja' }],
  ['the history from the sky', { ku: 'historia' }],
  ['the history from Rruga', { ku: 'historia', nga: 'rruga' }],
  ['Cilësimet', { ku: 'cilesimet' }],
  ['the look of the figure', { ku: 'pamja' }],
  ['a book opened at a caught idea', { ku: 'lexim', liberId: 'L1', te: { faqja: 3 } }],
  ['a book opened at its saved place', { ku: 'lexim', liberId: 'L1' }],
];

describe('navigimi: the four places', () => {
  test('every place has a name', () => {
    for (const a of ANAT) {
      expect(typeof EMRAT_E_ANEVE[a]).toBe('string');
      expect(EMRAT_E_ANEVE[a].length).toBeGreaterThan(0);
    }
  });

  test('the names are the ones the contract gives', () => {
    expect(EMRAT_E_ANEVE).toEqual({ sot: 'Sot', thesari: 'Thesari', rruga: 'Rruga', biblioteka: 'Biblioteka' });
  });
});

describe('njeHapMbrapa: one step back towards the figure', () => {
  test('the four places and the places opened from them go back to the figure', () => {
    expect(njeHapMbrapa({ ku: 'rruga' })).toEqual({ ku: 'bota' });
    expect(njeHapMbrapa({ ku: 'biblioteka' })).toEqual({ ku: 'bota' });
    expect(njeHapMbrapa({ ku: 'thesari' })).toEqual({ ku: 'bota' });
    expect(njeHapMbrapa({ ku: 'thesari', vendi: 'duart' })).toEqual({ ku: 'bota' });
    expect(njeHapMbrapa({ ku: 'cilesimet' })).toEqual({ ku: 'bota' });
  });

  test('Sot opened from the sky goes back to the figure, Sot opened from its row in Rruga goes back to Rruga', () => {
    expect(njeHapMbrapa({ ku: 'sot' })).toEqual({ ku: 'bota' });
    expect(njeHapMbrapa({ ku: 'sot', nga: 'rruga' })).toEqual({ ku: 'rruga' });
  });

  test('the history goes back to Sot, and keeps the row it came from when it was opened from Rruga', () => {
    expect(njeHapMbrapa({ ku: 'historia' })).toEqual({ ku: 'sot' });
    expect(njeHapMbrapa({ ku: 'historia', nga: 'rruga' })).toEqual({ ku: 'sot', nga: 'rruga' });
    expect(njeHapMbrapa({ ku: 'historia', nga: 'bota' })).toEqual({ ku: 'bota' }); // opened from the rings of the figure
    expect(thellesia({ ku: 'historia', nga: 'bota' })).toBe(1);
  });

  test('the free shelf and the plan go back to Biblioteka, one field goes back to the plan', () => {
    expect(njeHapMbrapa({ ku: 'rafti' })).toEqual({ ku: 'biblioteka' });
    expect(njeHapMbrapa({ ku: 'plani' })).toEqual({ ku: 'biblioteka' });
    expect(njeHapMbrapa({ ku: 'fusha', fusha: 'mendja' })).toEqual({ ku: 'plani' });
  });

  test('a book opened at an idea goes back to the figure, from either opening', () => {
    expect(njeHapMbrapa({ ku: 'lexim', liberId: 'L1', te: { faqja: 3 } })).toEqual({ ku: 'bota' });
    expect(njeHapMbrapa({ ku: 'lexim', liberId: 'L1' })).toEqual({ ku: 'bota' });
  });

  test('the figure stays the figure', () => {
    expect(njeHapMbrapa({ ku: 'bota' })).toEqual({ ku: 'bota' });
  });

  test('every chain of places reaches the figure, however deep it started', () => {
    for (const [, start] of VENDNDODHJET) {
      let v: Vendndodhja = start;
      let pas = 0;
      while (v.ku !== 'bota' && pas < 10) { v = njeHapMbrapa(v); pas += 1; }
      expect(v).toEqual({ ku: 'bota' });
      expect(pas).toBeLessThanOrEqual(3);
    }
  });
});

describe('thellesia: how deep a place stands under the figure', () => {
  test('the figure is at depth 0, and so is a book opened at an idea (it never sits in the chain)', () => {
    expect(thellesia({ ku: 'bota' })).toBe(0);
    expect(thellesia({ ku: 'lexim', liberId: 'L1', te: { faqja: 3 } })).toBe(0);
    expect(thellesia({ ku: 'lexim', liberId: 'L1' })).toBe(0);
  });

  test('the first sheets over the figure are at depth 1: Rruga, Biblioteka, Thesari (plain or at a body place), Cilësimet, and Sot from the sky', () => {
    expect(thellesia({ ku: 'rruga' })).toBe(1);
    expect(thellesia({ ku: 'biblioteka' })).toBe(1);
    expect(thellesia({ ku: 'thesari' })).toBe(1);
    expect(thellesia({ ku: 'thesari', vendi: 'koka' })).toBe(1);
    expect(thellesia({ ku: 'cilesimet' })).toBe(1);
    expect(thellesia({ ku: 'sot' })).toBe(1);
  });

  test('Sot opened from its row in Rruga stands one deeper than Rruga: depth 2', () => {
    expect(thellesia({ ku: 'sot', nga: 'rruga' })).toBe(2);
  });

  test('a place inside Biblioteka or the history from the sky stands at depth 2', () => {
    expect(thellesia({ ku: 'rafti' })).toBe(2);
    expect(thellesia({ ku: 'plani' })).toBe(2);
    expect(thellesia({ ku: 'historia' })).toBe(2);
  });

  test('a field of the plan is at depth 3, and the history opened from Rruga is at depth 3 too', () => {
    expect(thellesia({ ku: 'fusha', fusha: 'mendja' })).toBe(3);
    expect(thellesia({ ku: 'historia', nga: 'rruga' })).toBe(3);
  });

  test('going one step back always lowers the depth by one, except for a book opened at an idea, which stays at 0', () => {
    for (const [name, v] of VENDNDODHJET) {
      if (v.ku === 'bota' || v.ku === 'lexim') continue;
      expect([name, thellesia(njeHapMbrapa(v))]).toEqual([name, thellesia(v) - 1]);
    }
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
