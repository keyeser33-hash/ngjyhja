import {
  ETIKETAT_E_ANEVE,
  emriIDites,
  etiketaESotme,
  etiketaPerGjuajtesin,
  PARA_E_VAZHDIMIT,
  karta,
  perqindjaERrumbullakosur,
  tekstiIPerqindjes,
} from '../src/bota/logjika';
import type { Pozicioni } from '../src/kontrata/modeli';

function poz(perqind: number): Pozicioni {
  return { liberId: 'a', faqja: 1, cfi: null, perqind, ndryshuar: '2026-11-29T10:00:00.000Z' };
}

// 2026-01-04 is a Sunday, so each following day is the next weekday.
const DITA_E_DIELES = new Date(2026, 0, 4);

describe('emriIDites', () => {
  test('gives the Albanian weekday for all seven days, Sunday first', () => {
    const emrat = [0, 1, 2, 3, 4, 5, 6].map((k) => emriIDites(new Date(2026, 0, 4 + k)));
    expect(emrat).toEqual(['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë']);
  });

  test('an invalid date gives an empty string', () => {
    expect(emriIDites(new Date('jo-date'))).toBe('');
  });
});

describe('etiketaESotme', () => {
  test('"SOT · e diel" on a Sunday', () => {
    expect(etiketaESotme(DITA_E_DIELES)).toBe('SOT · e diel');
  });

  test('"SOT · e shtunë" on a Saturday', () => {
    expect(etiketaESotme(new Date(2026, 0, 10))).toBe('SOT · e shtunë');
  });

  test('an invalid date gives just "SOT"', () => {
    expect(etiketaESotme(new Date('jo-date'))).toBe('SOT');
  });
});

describe('perqindjaERrumbullakosur', () => {
  test('rounds a 0..1 fraction to a whole percent: 0.376 gives 38', () => {
    expect(perqindjaERrumbullakosur(poz(0.376))).toBe(38);
  });

  test('0 and 1 give 0 and 100', () => {
    expect(perqindjaERrumbullakosur(poz(0))).toBe(0);
    expect(perqindjaERrumbullakosur(poz(1))).toBe(100);
  });

  test('no position gives null', () => {
    expect(perqindjaERrumbullakosur(null)).toBeNull();
  });

  test('NaN and infinite values give null', () => {
    expect(perqindjaERrumbullakosur(poz(Number.NaN))).toBeNull();
    expect(perqindjaERrumbullakosur(poz(Number.POSITIVE_INFINITY))).toBeNull();
  });

  test('a value below 0 gives 0', () => {
    expect(perqindjaERrumbullakosur(poz(-0.4))).toBe(0);
  });

  test('a value above 1 gives 100', () => {
    expect(perqindjaERrumbullakosur(poz(1.6))).toBe(100);
  });
});

describe('tekstiIPerqindjes (the number at the end of the reading bar)', () => {
  test('a book with a position shows its rounded percent', () => {
    expect(tekstiIPerqindjes(poz(0.376))).toBe('38%');
    expect(tekstiIPerqindjes(poz(0))).toBe('0%');
    expect(tekstiIPerqindjes(poz(1))).toBe('100%');
  });

  test('a book never opened, or a broken percent, shows no number', () => {
    expect(tekstiIPerqindjes(null)).toBeNull();
    expect(tekstiIPerqindjes(poz(NaN))).toBeNull();
  });
});

describe('etiketaPerGjuajtesin (screen reader label)', () => {
  test('with a position it names the book and the percent', () => {
    expect(etiketaPerGjuajtesin('Libri', poz(0.376))).toBe('Vazhdo leximin: Libri, 38 përqind');
  });

  test('without a position it names only the book', () => {
    expect(etiketaPerGjuajtesin('Libri', null)).toBe('Vazhdo leximin: Libri');
  });

  test('a blank title is read as "Pa titull"', () => {
    expect(etiketaPerGjuajtesin('  ', null)).toBe('Vazhdo leximin: Pa titull');
  });
});

describe('ETIKETAT_E_ANEVE (accessibility labels of the side buttons)', () => {
  test('each side has its label', () => {
    expect(ETIKETAT_E_ANEVE).toEqual({
      sot: 'Hap Sot',
      thesari: 'Hap Thesarin',
      rruga: 'Hap Rrugën',
      biblioteka: 'Hap Bibliotekën',
    });
  });
});

describe('karta (the bottom card)', () => {
  test('a book to continue gives "Vazhdo aty ku e le" and the title alone; the label keeps the percent', () => {
    expect(PARA_E_VAZHDIMIT).toBe('Vazhdo aty ku e le');
    expect(karta({ liber: { titulli: 'Libri' }, pozicioni: poz(0.376) }, true)).toEqual({
      lloji: 'vazhdo',
      para: 'Vazhdo aty ku e le',
      titulli: 'Libri',
      etiketa: 'Vazhdo leximin: Libri, 38 përqind',
    });
  });

  test('the title is trimmed, and a blank title becomes "Pa titull"', () => {
    expect(karta({ liber: { titulli: '  Libri  ' }, pozicioni: null }, true).titulli).toBe('Libri');
    expect(karta({ liber: { titulli: '   ' }, pozicioni: poz(0.5) }, true).titulli).toBe('Pa titull');
  });

  test('a shelf with books but nothing started gives "Hap një libër"', () => {
    expect(karta(null, true)).toEqual({
      lloji: 'hap',
      para: 'Rafti yt të pret',
      titulli: 'Hap një libër',
      etiketa: 'Hap një libër. Rafti yt të pret',
    });
  });

  test('an empty shelf gives "Shto librin e parë"', () => {
    expect(karta(null, false)).toEqual({
      lloji: 'shto',
      para: null,
      titulli: 'Shto librin e parë',
      etiketa: 'Shto librin e parë',
    });
  });
});
