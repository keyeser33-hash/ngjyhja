// The figure's words and the reader's own sentences in the body (src/bota/logjikaEMendimeve.ts), and the weekday name (emriIDites, src/ekranet/logjika.ts).
// The bottom card, the percent label, the "SOT" label and the side-button labels went with the menu on 22 Dec 2026: their intent is tested here
// through libriIMendimit (the book thought and its percent) and emratEMendimeve (the five names and their small lines).
import { emriIDites } from '../src/ekranet/logjika';
import {
  TITULLI_MAKS, emratEMendimeve, libriIMendimit, prit, trupiIFigures, veprimiITrupit, type TeDhenatEFigures,
} from '../src/bota/logjikaEMendimeve';
import type { IdeNeThesar, PlanNeRruge } from '../src/kontrata/depo';
import type { Vendi } from '../src/kontrata/mesazhet';
import type { Pozicioni } from '../src/kontrata/modeli';

function poz(perqind: number): Pozicioni {
  return { liberId: 'L1', faqja: 12, cfi: null, perqind, ndryshuar: '2026-11-29T10:00:00.000Z' };
}

/** A reader in the middle of "Meditime", with three books on the shelf and nothing else; override what a test needs. */
function figura(o: Partial<TeDhenatEFigures> = {}): TeDhenatEFigures {
  return { vazhdo: null, libra: 3, sot: null, ideja: null, baza: 'qetesi', pasKremtimit: null, ...o };
}
const VAZHDO = { liber: { id: 'L1', titulli: 'Meditime' }, pozicioni: poz(0.38) };

describe('emriIDites', () => {
  test('gives the Albanian weekday for all seven days, Sunday first', () => {
    const emrat = [0, 1, 2, 3, 4, 5, 6].map((k) => emriIDites(new Date(2026, 0, 4 + k)));
    expect(emrat).toEqual(['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë']);
  });

  test('an invalid date gives an empty string', () => {
    expect(emriIDites(new Date('jo-date'))).toBe('');
  });
});

describe('libriIMendimit: the book the figure names', () => {
  test('a book to continue: its title, the percent under it, "Lësho për ta lexuar", and a touch opens that book', () => {
    expect(libriIMendimit(figura({ vazhdo: VAZHDO }))).toEqual({
      emri: 'Meditime',
      poshte: '38%',
      lesho: 'Lësho për ta lexuar',
      veprimi: { lloji: 'liber', liberId: 'L1' },
    });
  });

  test.each([
    [0.376, '38%'],
    [0, '0%'],
    [1, '100%'],
    [1.6, '100%'],
    [-0.4, '0%'],
  ])('a position of %p is read as %s', (perqind, linja) => {
    expect(libriIMendimit(figura({ vazhdo: { ...VAZHDO, pozicioni: poz(perqind) } })).poshte).toBe(linja);
  });

  test('a position that is not a number, or no position at all, leaves the line under the title empty', () => {
    expect(libriIMendimit(figura({ vazhdo: { ...VAZHDO, pozicioni: poz(Number.NaN) } })).poshte).toBe('');
    expect(libriIMendimit(figura({ vazhdo: { ...VAZHDO, pozicioni: poz(Number.POSITIVE_INFINITY) } })).poshte).toBe('');
    expect(libriIMendimit(figura({ vazhdo: { ...VAZHDO, pozicioni: null } })).poshte).toBe('');
  });

  test('the title is trimmed, and a blank title becomes "Pa titull"', () => {
    expect(libriIMendimit(figura({ vazhdo: { liber: { id: 'L1', titulli: '  Libri  ' }, pozicioni: null } })).emri).toBe('Libri');
    expect(libriIMendimit(figura({ vazhdo: { liber: { id: 'L1', titulli: '   ' }, pozicioni: poz(0.5) } })).emri).toBe('Pa titull');
  });

  test('a long title is cut at a word with "…" and never runs past the limit', () => {
    const emri = libriIMendimit(figura({ vazhdo: { liber: { id: 'L1', titulli: 'Një libër me një titull shumë shumë të gjatë që nuk ka të sjellë fund fare' }, pozicioni: null } })).emri;
    expect(emri.length).toBeLessThanOrEqual(TITULLI_MAKS);
    expect(emri.endsWith('…')).toBe(true);
  });

  test('one word longer than the limit is cut inside the word, not left whole', () => {
    const emri = libriIMendimit(figura({ vazhdo: { liber: { id: 'L1', titulli: 'a'.repeat(80) }, pozicioni: null } })).emri;
    expect(emri).toBe(`${'a'.repeat(TITULLI_MAKS - 1)}…`);
  });

  test('a shelf with books and nothing started: "Hap një libër", and a touch goes to the shelf', () => {
    expect(libriIMendimit(figura({ libra: 3 }))).toEqual({
      emri: 'Hap një libër',
      poshte: '',
      lesho: 'Lësho për të hapur raftin',
      veprimi: { lloji: 'vend', vendi: { ku: 'biblioteka' } },
    });
  });

  test('an empty shelf: "Shto librin e parë", and a touch goes to the shelf', () => {
    expect(libriIMendimit(figura({ libra: 0 })).emri).toBe('Shto librin e parë');
    expect(libriIMendimit(figura({ libra: 0 })).veprimi).toEqual({ lloji: 'vend', vendi: { ku: 'biblioteka' } });
  });

  test('until the store has answered, the shelf is not called empty', () => {
    expect(libriIMendimit(figura({ libra: null })).emri).toBe('Hap një libër');
  });

  test('after a finished book, the next one from the plan is the thought', () => {
    expect(libriIMendimit(figura({ pasKremtimit: { titulli: 'Kanuni', iRadhes: { liberId: 'L2', titulli: 'Rruga' } } }))).toEqual({
      emri: 'Rruga',
      poshte: 'libri i radhës',
      lesho: 'Lësho për ta lexuar',
      veprimi: { lloji: 'liber', liberId: 'L2' },
    });
  });

  test('after a finished book with no next one: "Zgjidh librin e radhës", and a touch goes to the shelf', () => {
    const l = libriIMendimit(figura({ pasKremtimit: { titulli: 'Kanuni', iRadhes: null } }));
    expect(l.emri).toBe('Zgjidh librin e radhës');
    expect(l.veprimi).toEqual({ lloji: 'vend', vendi: { ku: 'biblioteka' } });
  });

  test('a finished book comes before the book still in progress', () => {
    expect(libriIMendimit(figura({ vazhdo: VAZHDO, pasKremtimit: { titulli: 'Kanuni', iRadhes: null } })).emri).toBe('Zgjidh librin e radhës');
  });
});

describe('emratEMendimeve: the five names under the thoughts', () => {
  test('the five names are the scene\'s, in its order: Rruga, Biblioteka, the book, Thesari, Cilësimet', () => {
    const e = emratEMendimeve(figura({ vazhdo: VAZHDO }), 4);
    expect([e.rruga.emri, e.biblioteka.emri, e.libri.emri, e.thesari.emri, e.cilesimet.emri]).toEqual(['Rruga', 'Biblioteka', 'Meditime', 'Thesari', 'Cilësimet']);
  });

  test('Rruga shows minutes read of the goal, and nothing while the goal or the day is not known', () => {
    expect(emratEMendimeve(figura({ sot: { minuta: 12, qellimi: 20 } }), 0).rruga.poshte).toBe('12 nga 20 min');
    expect(emratEMendimeve(figura({ sot: null }), 0).rruga.poshte).toBe('');
    expect(emratEMendimeve(figura({ sot: { minuta: 3, qellimi: 0 } }), 0).rruga.poshte).toBe('');
  });

  test('Biblioteka counts the books in the singular for one and the plural for more; none and unknown show no number', () => {
    expect(emratEMendimeve(figura({ libra: 1 }), 0).biblioteka.poshte).toBe('1 libër');
    expect(emratEMendimeve(figura({ libra: 2 }), 0).biblioteka.poshte).toBe('2 libra');
    expect(emratEMendimeve(figura({ libra: 0 }), 0).biblioteka.poshte).toBe('');
    expect(emratEMendimeve(figura({ libra: null }), 0).biblioteka.poshte).toBe('');
  });

  test('Thesari counts the caught ideas, and shows no number for none or when the count is not known', () => {
    expect(emratEMendimeve(figura(), 1).thesari.poshte).toBe('1 ide');
    expect(emratEMendimeve(figura(), 7).thesari.poshte).toBe('7 ide');
    expect(emratEMendimeve(figura(), 0).thesari.poshte).toBe('');
    expect(emratEMendimeve(figura(), null).thesari.poshte).toBe('');
  });

  test('Cilësimet never has a small line', () => {
    expect(emratEMendimeve(figura({ vazhdo: VAZHDO, libra: 5 }), 9).cilesimet.poshte).toBe('');
  });
});

describe('prit: a sentence cut to a limit, at a word, with "…"', () => {
  test('whitespace runs become one space and the ends are trimmed', () => {
    expect(prit('  Kapa \n\t  e  parë ', 44)).toBe('Kapa e parë');
  });

  test('a text within the limit is kept as it is, also at exactly the limit', () => {
    expect(prit('Kjo është fjali e shkurtër.', 44)).toBe('Kjo është fjali e shkurtër.');
    expect(prit('abcdefghij', 10)).toBe('abcdefghij');
  });

  test('a longer text is cut at a word and ends with "…", never longer than the limit', () => {
    expect(prit('uno due tre quattro cinque', 12)).toBe('uno due…');
  });

  test('when the first word is short, the cut stays inside the word instead of leaving almost nothing', () => {
    expect(prit('a bbbbbbbbbbbbbbbbbbbb', 10)).toBe('a bbbbbbb…');
  });

  test('one word longer than the limit is cut inside the word', () => {
    expect(prit('x'.repeat(30), 10)).toBe(`${'x'.repeat(9)}…`);
  });

  test('a blank text stays empty', () => {
    expect(prit('   ', 44)).toBe('');
  });
});

describe('veprimiITrupit: what a second touch on a place of the body opens', () => {
  test.each([
    ['koka', 0, 0, null],
    ['koka', 0, 3, null],
    ['zemra', 2, 0, { lloji: 'vend', vendi: { ku: 'thesari', vendi: 'zemra' } }],
    ['duart', 0, 1, { lloji: 'vend', vendi: { ku: 'rruga' } }],
    ['duart', 0, 0, null],
    ['duart', 1, 1, { lloji: 'vend', vendi: { ku: 'thesari', vendi: 'duart' } }],
  ] as const)('%s with %d sentences and %d done actions', (vendi, ide, veprime, want) => {
    expect(veprimiITrupit(vendi, ide, veprime)).toEqual(want);
  });
});

describe('trupiIFigures: the reader\'s own sentences in the four places of the body', () => {
  function ide(id: string, vendi: Vendi, teksti: string, kapur: string): IdeNeThesar {
    return { ide: { id, liberId: 'L1', vendi, teksti, shenimi: null, faqja: null, cfi: null, kapur }, titulliLibrit: 'Meditime', autoriLibrit: null };
  }
  function veprim(id: string, veprimi: string, kryer: string | null): PlanNeRruge {
    return { plan: { id, ideId: 'I1', veprimi, afati: null, kryer, siShkoi: null }, ide: null, liberId: 'L1', titulliLibrit: 'Meditime' };
  }

  test('with nothing caught and nothing done, every place says so and opens nothing', () => {
    const t = trupiIFigures([], []);
    for (const [vendi, emri] of [['koka', 'Koka'], ['zemra', 'Zemra'], ['barku', 'Barku'], ['duart', 'Duart']] as const) {
      expect([vendi, t.vendet[vendi].numri, t.vendet[vendi].fjalite, t.vendet[vendi].poshte, t.vendet[vendi].veprimi, t.hapjet[vendi]])
        .toEqual([vendi, 0, [], `Ende asnjë fjali te ${emri}.`, '', null]);
    }
  });

  test('the newest sentences come first, at most four show, and the count is all of them', () => {
    const ideat = [1, 2, 3, 4, 5, 6].map((d) => ide(`I${d}`, 'zemra', `Fjali ${d}`, `2026-12-0${d}T10:00:00.000Z`));
    const z = trupiIFigures(ideat, []).vendet.zemra;
    expect(z.fjalite).toEqual(['Fjali 6', 'Fjali 5', 'Fjali 4', 'Fjali 3']);
    expect(z.numri).toBe(6);
    expect(z.poshte).toBe('6 fjali te Zemra.');
  });

  test('a long sentence is cut to 92 characters at a word, with "…"', () => {
    const z = trupiIFigures([ide('I1', 'koka', 'fjali '.repeat(60), '2026-12-01T10:00:00.000Z')], []).vendet.koka;
    expect(z.fjalite[0].length).toBeLessThanOrEqual(92);
    expect(z.fjalite[0].endsWith('…')).toBe(true);
  });

  test('a sentence stays in its own place: nothing caught in Koka shows under Barku', () => {
    const t = trupiIFigures([ide('I1', 'koka', 'Heshtja e mëngjesit', '2026-12-01T10:00:00.000Z')], []);
    expect(t.vendet.barku.numri).toBe(0);
    expect(t.vendet.barku.fjalite).toEqual([]);
    expect(t.vendet.koka.fjalite).toEqual(['Heshtja e mëngjesit']);
  });

  test('Duart counts what was done too, newest first among the sentences, and says so in its line', () => {
    const t = trupiIFigures(
      [ide('I1', 'duart', 'Lexo çdo mëngjes', '2026-12-05T10:00:00.000Z')],
      [veprim('P1', 'Shkruaj një faqe', '2026-12-02T10:00:00.000Z'), veprim('P2', 'Pesë minuta ushtrim', '2026-12-09T10:00:00.000Z'), veprim('P3', 'Hapi i hapur', null)],
    );
    expect(t.vendet.duart.numri).toBe(3);
    expect(t.vendet.duart.fjalite).toEqual(['Pesë minuta ushtrim', 'Lexo çdo mëngjes', 'Shkruaj një faqe']);
    expect(t.vendet.duart.poshte).toBe('1 fjali dhe 2 veprime të bëra te Duart.');
  });

  test('a done action without any sentence opens Rruga from Duart; with a sentence Duart opens Thesari', () => {
    const vetem = trupiIFigures([], [veprim('P1', 'Shkruaj një faqe', '2026-12-02T10:00:00.000Z')]);
    expect(vetem.hapjet.duart).toEqual({ lloji: 'vend', vendi: { ku: 'rruga' } });
    expect(vetem.vendet.duart.veprimi).toBe('Hape te Rruga');
    const me = trupiIFigures([ide('I1', 'duart', 'Lexo', '2026-12-05T10:00:00.000Z')], [veprim('P1', 'Shkruaj', '2026-12-02T10:00:00.000Z')]);
    expect(me.hapjet.duart).toEqual({ lloji: 'vend', vendi: { ku: 'thesari', vendi: 'duart' } });
    expect(me.vendet.duart.veprimi).toBe('Hape fjalinë te Thesari');
  });

  test('a place with sentences opens Thesari at that place; an empty place opens nothing', () => {
    const t = trupiIFigures([ide('I1', 'koka', 'Heshtja', '2026-12-01T10:00:00.000Z')], []);
    expect(t.hapjet.koka).toEqual({ lloji: 'vend', vendi: { ku: 'thesari', vendi: 'koka' } });
    expect(t.vendet.koka.veprimi).toBe('Hape te Thesari');
    expect(t.hapjet.zemra).toBeNull();
    expect(t.vendet.zemra.veprimi).toBe('');
  });
});
