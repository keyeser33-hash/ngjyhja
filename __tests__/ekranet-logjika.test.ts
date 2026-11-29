import {
  MESAZHET,
  NGJYRAT_E_SHISHEVE,
  TEKSTET_E_VENDEVE,
  confirmimiIHeqjes,
  gjeresiaECelules,
  kolonatERafit,
  lartesiaEBlozes,
  ndajNeRreshta,
  ngjyraEShishes,
  numriIKolonave,
  permasatEShishes,
  perqindjaPerKarten,
  perqindjaTekst,
  pjesaELexuar,
} from '../src/ekranet/logjika';
import { NGJYRA } from '../src/kontrata/tema';
import type { Pozicioni } from '../src/kontrata/modeli';

function poz(perqind: number): Pozicioni {
  return { liberId: 'a', faqja: 1, cfi: null, perqind, ndryshuar: '2026-11-29T10:00:00.000Z' };
}

describe('percent text', () => {
  test('"38%" for a book that was opened at 38%', () => {
    expect(perqindjaTekst(poz(0.38))).toBe('38%');
  });

  test('"pa nisur" for a book never opened', () => {
    expect(perqindjaTekst(null)).toBe('pa nisur');
  });

  test('NaN counts as 0 and reads "0%"', () => {
    expect(perqindjaTekst(poz(Number.NaN))).toBe('0%');
  });

  test('above 1 reads "100%"', () => {
    expect(perqindjaTekst(poz(1.4))).toBe('100%');
  });

  test('the card text is a whole percent, and 0 when there is no position', () => {
    expect(perqindjaPerKarten(poz(0.38))).toBe('38%');
    expect(perqindjaPerKarten(null)).toBe('0%');
  });

  test('pjesaELexuar keeps a fraction inside 0..1 and turns odd values into 0', () => {
    expect(pjesaELexuar(poz(0.25))).toBe(0.25);
    expect(pjesaELexuar(poz(-3))).toBe(0);
    expect(pjesaELexuar(poz(Number.NaN))).toBe(0);
    expect(pjesaELexuar(null)).toBe(0);
  });
});

describe('lartesiaEBlozes (ink height in a bottle)', () => {
  test('an empty book has no ink', () => {
    expect(lartesiaEBlozes(0, 60)).toBe(0);
  });

  test('a finished book fills the whole bottle', () => {
    expect(lartesiaEBlozes(1, 60)).toBe(60);
  });

  test('half read is half the bottle', () => {
    expect(lartesiaEBlozes(0.5, 60)).toBe(30);
  });

  test('a started book shows at least 3 px', () => {
    expect(lartesiaEBlozes(0.01, 60)).toBe(3);
    expect(lartesiaEBlozes(0.001, 60)).toBe(3);
  });

  test('the ink is never taller than the bottle, even when the bottle is shorter than 3 px', () => {
    expect(lartesiaEBlozes(0.01, 2)).toBe(2);
  });

  test('values above 1 fill the bottle and never go over it', () => {
    expect(lartesiaEBlozes(1.5, 60)).toBe(60);
  });

  test('NaN, negative fractions and an empty bottle give 0', () => {
    expect(lartesiaEBlozes(Number.NaN, 60)).toBe(0);
    expect(lartesiaEBlozes(-0.3, 60)).toBe(0);
    expect(lartesiaEBlozes(0.5, 0)).toBe(0);
  });
});

describe('numriIKolonave', () => {
  test('360 px gives two columns', () => {
    expect(numriIKolonave(360)).toBe(2);
  });

  test('412 px gives three columns', () => {
    expect(numriIKolonave(412)).toBe(3);
  });

  test('the boundary is 400: 399 gives two, 400 gives three', () => {
    expect(numriIKolonave(399)).toBe(2);
    expect(numriIKolonave(400)).toBe(3);
  });
});

describe('gjeresiaECelules', () => {
  test('360 px with two columns: (360 - 2*16 - 12) / 2 = 158', () => {
    expect(gjeresiaECelules(360, 2, 16, 12)).toBe(158);
  });

  test('412 px with three columns: (412 - 2*16 - 2*12) / 3 is rounded down to 118', () => {
    expect(gjeresiaECelules(412, 3, 16, 12)).toBe(118);
  });
});

describe('ngjyraEShishes (colour cycle)', () => {
  test('the four place colours are the ones in the theme', () => {
    expect(NGJYRAT_E_SHISHEVE).toEqual([NGJYRA.koka, NGJYRA.zemra, NGJYRA.barku, NGJYRA.duart]);
  });

  test('the first four books get the four colours in order', () => {
    expect([0, 1, 2, 3].map(ngjyraEShishes)).toEqual([NGJYRA.koka, NGJYRA.zemra, NGJYRA.barku, NGJYRA.duart]);
  });

  test('the cycle repeats after four', () => {
    expect(ngjyraEShishes(4)).toBe(NGJYRA.koka);
    expect(ngjyraEShishes(7)).toBe(NGJYRA.duart);
  });

  test('negative indexes cycle backwards: -1 is the last colour, -4 is the first', () => {
    expect(ngjyraEShishes(-1)).toBe(NGJYRA.duart);
    expect(ngjyraEShishes(-4)).toBe(NGJYRA.koka);
    expect(ngjyraEShishes(-5)).toBe(NGJYRA.duart);
  });

  test('NaN gives the first colour; a fraction is cut down first', () => {
    expect(ngjyraEShishes(Number.NaN)).toBe(NGJYRA.koka);
    expect(ngjyraEShishes(2.9)).toBe(NGJYRA.barku);
  });
});

describe('texts of the places and the messages', () => {
  test('every place has its own sentence', () => {
    expect(Object.keys(TEKSTET_E_VENDEVE).sort()).toEqual(['rruga', 'sot', 'thesari']);
    for (const t of Object.values(TEKSTET_E_VENDEVE)) expect(t.length).toBeGreaterThan(0);
  });

  test('the removal confirmation names the book and says the original file is kept', () => {
    expect(confirmimiIHeqjes('Libri im')).toBe('Ta heq «Libri im» nga rafti? Skedari yt origjinal nuk preket.');
  });

  test('every error message is a non-empty plain sentence', () => {
    for (const v of Object.values(MESAZHET)) expect(v.length).toBeGreaterThan(0);
  });
});

describe('kolonatERafit (shelf columns)', () => {
  test('two columns up to and including 480 px', () => {
    expect(kolonatERafit(320)).toBe(2);
    expect(kolonatERafit(360)).toBe(2);
    expect(kolonatERafit(480)).toBe(2);
  });

  test('three columns above 480 px', () => {
    expect(kolonatERafit(481)).toBe(3);
    expect(kolonatERafit(768)).toBe(3);
  });
});

describe('ndajNeRreshta (shelf rows)', () => {
  // The screen puts the "add" cell first and pads odd counts with a filler; this function only splits the list it gets.
  const lista = (n: number) => Array.from({ length: n }, (_, i) => i);

  test('0 items give no rows', () => {
    expect(ndajNeRreshta(lista(0), 2)).toEqual([]);
  });

  test('1 item (the add cell alone) gives one row with one cell', () => {
    expect(ndajNeRreshta(lista(1), 2)).toEqual([[0]]);
  });

  test('the add cell plus 4 books (5 cells) gives two full rows and a short last row', () => {
    expect(ndajNeRreshta(lista(5), 2)).toEqual([[0, 1], [2, 3], [4]]);
  });

  test('the add cell plus 49 books (50 cells) gives 25 full rows of two', () => {
    const rreshtat = ndajNeRreshta(lista(50), 2);
    expect(rreshtat).toHaveLength(25);
    expect(rreshtat.every((r) => r.length === 2)).toBe(true);
    expect(rreshtat.flat()).toEqual(lista(50));
  });

  test('keeps the order and loses no item for every count', () => {
    for (const n of [0, 1, 5, 50]) {
      for (const k of [2, 3]) {
        expect(ndajNeRreshta(lista(n), k).flat()).toEqual(lista(n));
      }
    }
  });

  test('a row size below 1 is treated as 1', () => {
    expect(ndajNeRreshta(lista(3), 0)).toEqual([[0], [1], [2]]);
  });
});

describe('permasatEShishes (bottle size in a cell)', () => {
  test('the bottle is 58 percent of the cell width', () => {
    expect(permasatEShishes(158).gjeresia).toBe(92);
  });

  test('the bottle height is 1.45 times its width', () => {
    const { gjeresia, lartesia } = permasatEShishes(158);
    expect(lartesia).toBe(133);
    expect(lartesia / gjeresia).toBeCloseTo(1.45, 1);
  });

  test('a positive cell gives positive sizes', () => {
    for (const c of [1, 50, 118, 158, 400]) {
      const { gjeresia, lartesia } = permasatEShishes(c);
      expect(gjeresia).toBeGreaterThan(0);
      expect(lartesia).toBeGreaterThan(0);
    }
  });

  test('a zero or negative cell gives no size rather than a negative one', () => {
    expect(permasatEShishes(0)).toEqual({ gjeresia: 0, lartesia: 0 });
    expect(permasatEShishes(-20)).toEqual({ gjeresia: 0, lartesia: 0 });
  });
});
