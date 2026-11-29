import {
  AFATI_RUAJTJES_MS,
  PDF_SHKRONJA_MIN,
  SHKRONJA_HAPI,
  SHKRONJA_MAKS,
  SHKRONJA_MIN,
  TEMAT,
  celesiPozicionit,
  duhetRuajtur,
  hapShkronjat,
  krijoPamjen,
  ngaPozicioni,
  ngjyratETemes,
  pozicioniFillestar,
  rregulloShkronjat,
  tekstiMadhesise,
  vendiNeShirit,
  vendiPerShirit,
  zmadhimiPdf,
} from '../src/lexuesi/logjika';
import { NGJYRA } from '../src/kontrata/tema';
import type { Pozicioni } from '../src/kontrata/modeli';

function poz(p: Partial<Pozicioni> = {}): Pozicioni {
  return { liberId: 'a', faqja: null, cfi: null, perqind: 0, ndryshuar: '2026-11-29T10:00:00.000Z', ...p };
}

const VLERAT_E_NGJYRAVE = new Set<string>(Object.values(NGJYRA));

describe('rregulloShkronjat', () => {
  test('rounds to a multiple of 10 inside 80..160', () => {
    expect(rregulloShkronjat(85)).toBe(90);
    expect(rregulloShkronjat(83)).toBe(80);
    expect(rregulloShkronjat(100)).toBe(100);
  });

  test('clamps to the bounds', () => {
    expect(rregulloShkronjat(0)).toBe(SHKRONJA_MIN);
    expect(rregulloShkronjat(25)).toBe(SHKRONJA_MIN);
    expect(rregulloShkronjat(155)).toBe(SHKRONJA_MAKS);
    expect(rregulloShkronjat(900)).toBe(SHKRONJA_MAKS);
  });

  test('anything that is not a finite number gives 100', () => {
    expect(rregulloShkronjat(Number.NaN)).toBe(100);
    expect(rregulloShkronjat(Number.POSITIVE_INFINITY)).toBe(100);
    expect(rregulloShkronjat('120')).toBe(100);
    expect(rregulloShkronjat(undefined)).toBe(100);
  });
});

describe('hapShkronjat (one step)', () => {
  test('an EPUB step is 10 up or down', () => {
    expect(hapShkronjat(100, 1, 'epub')).toBe(100 + SHKRONJA_HAPI);
    expect(hapShkronjat(100, -1, 'epub')).toBe(100 - SHKRONJA_HAPI);
  });

  test('an EPUB stops at the bounds', () => {
    expect(hapShkronjat(SHKRONJA_MAKS, 1, 'epub')).toBe(SHKRONJA_MAKS);
    expect(hapShkronjat(SHKRONJA_MIN, -1, 'epub')).toBe(SHKRONJA_MIN);
  });

  test('a PDF cannot go below 100 (fit to width)', () => {
    expect(hapShkronjat(100, -1, 'pdf')).toBe(PDF_SHKRONJA_MIN);
    expect(hapShkronjat(110, -1, 'pdf')).toBe(PDF_SHKRONJA_MIN);
  });

  test('a PDF goes up to 160', () => {
    expect(hapShkronjat(150, 1, 'pdf')).toBe(SHKRONJA_MAKS);
  });
});

describe('zmadhimiPdf', () => {
  test('100 is fit to width, which is a factor of 1', () => {
    expect(zmadhimiPdf(100)).toBe(1);
  });

  test('each step of 10 adds a quarter of the width', () => {
    expect(zmadhimiPdf(110)).toBeCloseTo(1.25);
    expect(zmadhimiPdf(160)).toBeCloseTo(2.5);
  });

  test('below 100 is treated as 100', () => {
    expect(zmadhimiPdf(80)).toBe(1);
    expect(zmadhimiPdf(90)).toBe(1);
    expect(zmadhimiPdf(Number.NaN)).toBe(1);
  });
});

describe('tekstiMadhesise (the size in the panel)', () => {
  test('an EPUB shows the font size, rounded to the step', () => {
    expect(tekstiMadhesise('epub', 120)).toBe('120%');
    expect(tekstiMadhesise('epub', 85)).toBe('90%');
    expect(tekstiMadhesise('epub', 300)).toBe('160%');
  });

  test('a PDF shows its zoom', () => {
    expect(tekstiMadhesise('pdf', 100)).toBe('100%');
    expect(tekstiMadhesise('pdf', 110)).toBe('125%');
    expect(tekstiMadhesise('pdf', 160)).toBe('250%');
  });
});

describe('vendiNeShirit (the place in the top bar)', () => {
  test('a PDF shows "page / total"', () => {
    expect(vendiNeShirit({ t: 'pozicioni', lloji: 'pdf', faqja: 42, cfi: null, perqind: 0.38, faqeGjithsej: 110 })).toBe('42 / 110');
  });

  test('a PDF without a known total shows the percent', () => {
    expect(vendiNeShirit({ t: 'pozicioni', lloji: 'pdf', faqja: 42, cfi: null, perqind: 0.38, faqeGjithsej: null })).toBe('38%');
    expect(vendiNeShirit({ t: 'pozicioni', lloji: 'pdf', faqja: 42, cfi: null, perqind: 0.38, faqeGjithsej: 0 })).toBe('38%');
  });

  test('an EPUB shows the percent, clamped to 0..1', () => {
    expect(vendiNeShirit({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi: 'c', perqind: 0.38, faqeGjithsej: null })).toBe('38%');
    expect(vendiNeShirit({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi: 'c', perqind: 1.7, faqeGjithsej: null })).toBe('100%');
  });

  test('no position gives an empty text', () => {
    expect(vendiNeShirit(null)).toBe('');
  });
});

describe('ngaPozicioni (where to open the book)', () => {
  test('no saved position opens the start of the book', () => {
    expect(ngaPozicioni(null, 'pdf')).toBeUndefined();
    expect(ngaPozicioni(null, 'epub')).toBeUndefined();
  });

  test('a PDF opens at its saved page', () => {
    expect(ngaPozicioni(poz({ faqja: 7 }), 'pdf')).toEqual({ faqja: 7 });
  });

  test('a PDF page is cut to a whole page, and a page below 1 is ignored', () => {
    expect(ngaPozicioni(poz({ faqja: 7.9 }), 'pdf')).toEqual({ faqja: 7 });
    expect(ngaPozicioni(poz({ faqja: 0 }), 'pdf')).toBeUndefined();
    expect(ngaPozicioni(poz({ faqja: null }), 'pdf')).toBeUndefined();
    expect(ngaPozicioni(poz({ faqja: Number.NaN }), 'pdf')).toBeUndefined();
  });

  test('an EPUB opens at its saved CFI', () => {
    expect(ngaPozicioni(poz({ cfi: 'epubcfi(/6/4)' }), 'epub')).toEqual({ cfi: 'epubcfi(/6/4)' });
  });

  test('an EPUB with no usable CFI is ignored', () => {
    expect(ngaPozicioni(poz({ cfi: '' }), 'epub')).toBeUndefined();
    expect(ngaPozicioni(poz({ cfi: null, faqja: 3 }), 'epub')).toBeUndefined();
  });
});

describe('celesiPozicionit and duhetRuajtur (when to save)', () => {
  test('the key is the page, the CFI and the percent rounded to 1%', () => {
    expect(celesiPozicionit(poz({ faqja: 3, perqind: 0.5 }))).toBe('3||50');
    expect(celesiPozicionit(poz({ cfi: 'c', perqind: 0.2 }))).toBe('|c|20');
  });

  test('a change smaller than 1% gives the same key (nothing new to save)', () => {
    expect(celesiPozicionit(poz({ perqind: 0.501 }))).toBe(celesiPozicionit(poz({ perqind: 0.504 })));
  });

  test('a change of 1% or more gives a new key', () => {
    expect(celesiPozicionit(poz({ perqind: 0.5 }))).not.toBe(celesiPozicionit(poz({ perqind: 0.51 })));
  });

  test('nothing is saved before the book has opened', () => {
    expect(duhetRuajtur({ gati: false, pozicioni: poz({ faqja: 2 }), celesiRuajtur: null, kaluarMs: 5000 })).toBe(false);
  });

  test('nothing is saved without a position', () => {
    expect(duhetRuajtur({ gati: true, pozicioni: null, celesiRuajtur: null, kaluarMs: 5000 })).toBe(false);
  });

  test('the same position is never saved twice', () => {
    const p = poz({ faqja: 2, perqind: 0.2 });
    expect(duhetRuajtur({ gati: true, pozicioni: p, celesiRuajtur: celesiPozicionit(p), kaluarMs: 5000, menjehere: true })).toBe(false);
  });

  test('a new position waits until it has been still for 1 second', () => {
    expect(AFATI_RUAJTJES_MS).toBe(1000);
    const p = poz({ faqja: 2 });
    expect(duhetRuajtur({ gati: true, pozicioni: p, celesiRuajtur: null, kaluarMs: 999 })).toBe(false);
    expect(duhetRuajtur({ gati: true, pozicioni: p, celesiRuajtur: null, kaluarMs: 1000 })).toBe(true);
  });

  test('leaving the screen (menjehere) saves at once', () => {
    const p = poz({ faqja: 2 });
    expect(duhetRuajtur({ gati: true, pozicioni: p, celesiRuajtur: null, kaluarMs: 0, menjehere: true })).toBe(true);
  });

  test('a custom wait is respected', () => {
    const p = poz({ faqja: 2 });
    expect(duhetRuajtur({ gati: true, pozicioni: p, celesiRuajtur: null, kaluarMs: 200 }, 300)).toBe(false);
    expect(duhetRuajtur({ gati: true, pozicioni: p, celesiRuajtur: null, kaluarMs: 300 }, 300)).toBe(true);
  });
});

describe('krijoPamjen (the look message)', () => {
  test('carries the theme colours, the rounded font size, the zoom and the motion setting', () => {
    expect(krijoPamjen({ tema: 'erret', madhesiaShkronjave: 85 }, true)).toEqual({
      t: 'pamja',
      tema: 'erret',
      ngjyrat: ngjyratETemes('erret'),
      shkronjat: 90,
      zmadhimi: 1,
      paAnimacion: true,
    });
  });

  test('the zoom follows the rounded size', () => {
    const m = krijoPamjen({ tema: 'krem', madhesiaShkronjave: 140 }, false);
    expect(m.shkronjat).toBe(140);
    expect(m.zmadhimi).toBeCloseTo(2); // 140 is four 10-point steps above 100: 1 + 4 * 0.25
    expect(m.paAnimacion).toBe(false);
  });
});

describe('pozicioniFillestar (the position before the page reports its own)', () => {
  test('no saved position gives null', () => {
    expect(pozicioniFillestar(null, 'pdf', 10)).toBeNull();
  });

  test('a PDF keeps the page and the total, and drops the CFI', () => {
    expect(pozicioniFillestar(poz({ faqja: 4, cfi: 'x', perqind: 0.3 }), 'pdf', 10)).toEqual({
      t: 'pozicioni', lloji: 'pdf', faqja: 4, cfi: null, perqind: 0.3, faqeGjithsej: 10,
    });
  });

  test('an EPUB keeps the CFI, and drops the page and the total', () => {
    expect(pozicioniFillestar(poz({ faqja: 4, cfi: 'x', perqind: 0.3 }), 'epub', 10)).toEqual({
      t: 'pozicioni', lloji: 'epub', faqja: null, cfi: 'x', perqind: 0.3, faqeGjithsej: null,
    });
  });

  test('the percent is clamped to 0..1', () => {
    expect(pozicioniFillestar(poz({ perqind: 4 }), 'epub', null)?.perqind).toBe(1);
    expect(pozicioniFillestar(poz({ perqind: -1 }), 'epub', null)?.perqind).toBe(0);
  });
});

describe('ngjyratETemes (every theme uses colours from the contract)', () => {
  test('every theme returns colours that exist in src/kontrata/tema.ts', () => {
    for (const { tema } of TEMAT) {
      const n = ngjyratETemes(tema);
      for (const v of Object.values(n)) {
        expect([tema, v, VLERAT_E_NGJYRAVE.has(v)]).toEqual([tema, v, true]);
      }
    }
  });

  test('the three themes are light, dark and sepia', () => {
    expect(ngjyratETemes('krem').fonu).toBe(NGJYRA.krem);
    expect(ngjyratETemes('erret').fonu).toBe(NGJYRA.nate);
    expect(ngjyratETemes('sepia').fonu).toBe(NGJYRA.sepia);
  });

  test('the dark theme has light text', () => {
    expect(ngjyratETemes('erret').teksti).toBe(NGJYRA.vije);
  });

  test('the theme list has the three themes in order', () => {
    expect(TEMAT.map((t) => t.tema)).toEqual(['krem', 'erret', 'sepia']);
  });
});

describe('vendiPerShirit (the place in the top bar, as the screen shows it)', () => {
  test('a PDF shows nothing until its page count is known, never a percent', () => {
    expect(vendiPerShirit({ t: 'pozicioni', lloji: 'pdf', faqja: 3, cfi: null, perqind: 0.02, faqeGjithsej: null })).toBe('');
    expect(vendiPerShirit({ t: 'pozicioni', lloji: 'pdf', faqja: null, cfi: null, perqind: 0, faqeGjithsej: null })).toBe('');
    expect(vendiPerShirit({ t: 'pozicioni', lloji: 'pdf', faqja: 3, cfi: null, perqind: 0.02, faqeGjithsej: 0 })).toBe('');
  });

  test('a PDF with a known count shows "n / N"', () => {
    expect(vendiPerShirit({ t: 'pozicioni', lloji: 'pdf', faqja: 42, cfi: null, perqind: 0.38, faqeGjithsej: 110 })).toBe('42 / 110');
  });

  test('a one-page PDF shows "1 / 1"', () => {
    expect(vendiPerShirit({ t: 'pozicioni', lloji: 'pdf', faqja: 1, cfi: null, perqind: 1, faqeGjithsej: 1 })).toBe('1 / 1');
  });

  test('an EPUB shows its percent', () => {
    expect(vendiPerShirit({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi: 'c', perqind: 0.38, faqeGjithsej: null })).toBe('38%');
    expect(vendiPerShirit({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi: 'c', perqind: 1.7, faqeGjithsej: null })).toBe('100%');
  });

  test('no position gives an empty text', () => {
    expect(vendiPerShirit(null)).toBe('');
  });
});
