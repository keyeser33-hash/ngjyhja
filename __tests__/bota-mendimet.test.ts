// Facts: the pure logic of the figure without a menu (src/bota/logjikaEMendimeve.ts): what stands under the five thoughts, the one sentence
// in the sky (its order of importance), what lives in each place of the body, and what a touch on any of them opens.
import type { IdeNeThesar, PlanNeRruge } from '../src/kontrata/depo';
import type { Ide, Id } from '../src/kontrata/modeli';
import type { HapjaNgaFigura, Mendimi, Vendi } from '../src/kontrata/mesazhet';
import { FJALI_NE_TRUP, GJATESIA_MAKS_NE_QIELL, MENDIMET } from '../src/kontrata/mesazhet';
import {
  TEKSTI_I_DAMARIT,
  TEKSTI_I_PRITJES,
  TITULLI_MAKS,
  emratEMendimeve,
  hapjaNgaFigura,
  libriIMendimit,
  prit,
  qielliIFigures,
  trupiIFigures,
  veprimiITrupit,
} from '../src/bota/logjikaEMendimeve';
import type { TeDhenatEFigures } from '../src/bota/logjikaEMendimeve';

const VENDET: Vendi[] = ['koka', 'zemra', 'barku', 'duart'];
const DAMARI = { teksti: TEKSTI_I_DAMARIT, poshte: '', vendi: null };

const bosh = (over: Partial<TeDhenatEFigures> = {}): TeDhenatEFigures => ({
  vazhdo: null, libra: 3, sot: null, ideja: null, baza: 'qetesi', pasKremtimit: null, ...over,
});

const lloji = (liberId: Id): { lloji: 'liber'; liberId: Id } => ({ lloji: 'liber', liberId });
const vend = (ku: string, vendi?: Vendi): unknown => ({ lloji: 'vend', vendi: vendi ? { ku, vendi } : { ku } });

function ide(id: Id, vendi: Vendi, teksti: string, kapur: string, liberId: Id = 'L1'): IdeNeThesar {
  return { ide: { id, liberId, vendi, teksti, shenimi: null, faqja: null, cfi: null, kapur } as Ide, titulliLibrit: 'Libri', autoriLibrit: null };
}

function plan(id: Id, veprimi: string, kryer: string | null): PlanNeRruge {
  return { plan: { id, ideId: `I-${id}`, veprimi, afati: null, kryer, siShkoi: null }, ide: null, liberId: null, titulliLibrit: null };
}

describe('prit (cut a text at a word, with an ellipsis)', () => {
  test('a short text is only trimmed and its spaces are made single', () => {
    expect(prit('  a \n\t b  ', 20)).toBe('a b');
    expect(prit('Libri', 44)).toBe('Libri');
  });

  test('a text exactly as long as the limit is not cut', () => {
    expect(prit('a'.repeat(10), 10)).toBe('a'.repeat(10));
  });

  test('a long text is cut at the last whole word that fits, with an ellipsis', () => {
    expect(prit('Libri i gjatë për tregimin e parë', 20)).toBe('Libri i gjatë për…');
  });

  test('a text with no space in it is cut at the limit', () => {
    expect(prit('a'.repeat(50), 10)).toBe(`${'a'.repeat(9)}…`);
  });

  test('a dash or comma counts as a place to cut too', () => {
    expect(prit('abc-def ghi', 8)).toBe('abc-def…');
  });

  test('never longer than the limit, whatever the text (checked for many limits)', () => {
    const tekste = [
      'Ky është një frazë shumë e gjatë për të provuar prerjen',
      'x'.repeat(100),
      'a, b; c. d – e-f g h i j k l m n o p',
      '   shumë    hapësira    mes    fjalëve   ',
    ];
    for (const t of tekste) {
      for (let maks = 2; maks <= 40; maks++) expect(prit(t, maks).length).toBeLessThanOrEqual(maks);
    }
  });

  test('an empty text, or one of spaces only, gives an empty text', () => {
    expect(prit('', 10)).toBe('');
    expect(prit('   \n\t  ', 10)).toBe('');
  });
});

describe('libriIMendimit (the book thought)', () => {
  test('after a finished book, the next one from the plan, with its line and the word that leads on', () => {
    const r = libriIMendimit(bosh({ pasKremtimit: { titulli: 'Libri A', iRadhes: { liberId: 'L2', titulli: 'Libri B' } } }));
    expect(r).toEqual({ emri: 'Libri B', poshte: 'libri i radhës', lesho: 'Lësho për ta lexuar', veprimi: lloji('L2') });
  });

  test('after a finished book with nothing next: a place to choose the next one, the shelf', () => {
    const r = libriIMendimit(bosh({ pasKremtimit: { titulli: 'Libri A', iRadhes: null } }));
    expect(r).toEqual({ emri: 'Zgjidh librin e radhës', poshte: '', lesho: 'Lësho për të hapur raftin', veprimi: vend('biblioteka') });
  });

  test('a book in progress: its title and the percentage read, with a stored position', () => {
    const r = libriIMendimit(bosh({ vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: { perqind: 0.38 } as never } }));
    expect(r).toEqual({ emri: 'Meditime', poshte: '38%', lesho: 'Lësho për ta lexuar', veprimi: lloji('L9') });
  });

  test('a book in progress with no position yet, or a position that is not a number: no percentage', () => {
    expect(libriIMendimit(bosh({ vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: null } })).poshte).toBe('');
    expect(libriIMendimit(bosh({ vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: { perqind: Number.NaN } as never } })).poshte).toBe('');
  });

  test('a percentage above 1 or below 0 is kept between 0% and 100%', () => {
    expect(libriIMendimit(bosh({ vazhdo: { liber: { id: 'L9', titulli: 'X' }, pozicioni: { perqind: 1.4 } as never } })).poshte).toBe('100%');
    expect(libriIMendimit(bosh({ vazhdo: { liber: { id: 'L9', titulli: 'X' }, pozicioni: { perqind: -0.2 } as never } })).poshte).toBe('0%');
  });

  test('a very long title is cut at a word, with an ellipsis, and never longer than the limit', () => {
    const r = libriIMendimit(bosh({ vazhdo: { liber: { id: 'L9', titulli: 'Një titull shumë shumë i gjatë '.repeat(20) }, pozicioni: null } }));
    expect(r.emri.length).toBeLessThanOrEqual(TITULLI_MAKS);
    expect(r.emri.endsWith('…')).toBe(true);
  });

  test('a title that is only spaces shows "Pa titull" instead of an empty thought', () => {
    expect(libriIMendimit(bosh({ vazhdo: { liber: { id: 'L9', titulli: '   \n ' }, pozicioni: null } })).emri).toBe('Pa titull');
  });

  test('no book in progress and an empty shelf: the first book is to be added, the shelf is opened', () => {
    expect(libriIMendimit(bosh({ libra: 0 }))).toEqual({ emri: 'Shto librin e parë', poshte: '', lesho: 'Lësho për të hapur raftin', veprimi: vend('biblioteka') });
  });

  test('no book in progress and books on the shelf: the shelf is opened', () => {
    expect(libriIMendimit(bosh({ libra: 5 }))).toEqual({ emri: 'Hap një libër', poshte: '', lesho: 'Lësho për të hapur raftin', veprimi: vend('biblioteka') });
  });

  test('the shelf not yet answered (null) is not taken for an empty shelf', () => {
    expect(libriIMendimit(bosh({ libra: null })).emri).toBe('Hap një libër');
  });

  test('a finished book wins over a book in progress', () => {
    const r = libriIMendimit(bosh({
      pasKremtimit: { titulli: 'A', iRadhes: { liberId: 'L2', titulli: 'B' } },
      vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: null },
    }));
    expect(r.emri).toBe('B');
  });
});

describe('emratEMendimeve (the five names and the small line under each)', () => {
  test('all five thoughts are there, with their names in the order the scene keeps them', () => {
    const e = emratEMendimeve(bosh(), null);
    expect(Object.keys(e).sort()).toEqual([...MENDIMET].sort());
    expect(e.rruga.emri).toBe('Rruga');
    expect(e.biblioteka.emri).toBe('Biblioteka');
    expect(e.thesari.emri).toBe('Thesari');
    expect(e.cilesimet).toEqual({ emri: 'Cilësimet', poshte: '' });
  });

  test('today\'s minutes against the goal, when there is a goal', () => {
    expect(emratEMendimeve(bosh({ sot: { minuta: 12, qellimi: 20 } }), null).rruga.poshte).toBe('12 nga 20 min');
    expect(emratEMendimeve(bosh({ sot: { minuta: 0, qellimi: 20 } }), null).rruga.poshte).toBe('0 nga 20 min');
    expect(emratEMendimeve(bosh({ sot: { minuta: 20, qellimi: 20 } }), null).rruga.poshte).toBe('20 min'); // reached: no longer a count towards it
    expect(emratEMendimeve(bosh({ sot: { minuta: 35, qellimi: 20 } }), null).rruga.poshte).toBe('35 min');
  });

  test('no goal or no reading known yet: no line under Rruga', () => {
    expect(emratEMendimeve(bosh({ sot: { minuta: 12, qellimi: 0 } }), null).rruga.poshte).toBe('');
    expect(emratEMendimeve(bosh({ sot: null }), null).rruga.poshte).toBe('');
  });

  test('the shelf: one book is "1 libër", many are "libra", an empty shelf or one not yet read has no line', () => {
    expect(emratEMendimeve(bosh({ libra: 1 }), null).biblioteka.poshte).toBe('1 libër');
    expect(emratEMendimeve(bosh({ libra: 7 }), null).biblioteka.poshte).toBe('7 libra');
    expect(emratEMendimeve(bosh({ libra: 0 }), null).biblioteka.poshte).toBe('');
    expect(emratEMendimeve(bosh({ libra: null }), null).biblioteka.poshte).toBe('');
  });

  test('the ideas: one is "1 ide", many are "12 ide", none or not yet counted has no line', () => {
    expect(emratEMendimeve(bosh(), 1).thesari.poshte).toBe('1 ide');
    expect(emratEMendimeve(bosh(), 12).thesari.poshte).toBe('12 ide');
    expect(emratEMendimeve(bosh(), 0).thesari.poshte).toBe('');
    expect(emratEMendimeve(bosh(), null).thesari.poshte).toBe('');
  });

  test('the book thought takes its name and line from libriIMendimit', () => {
    const d = bosh({ vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: { perqind: 0.5 } as never } });
    expect(emratEMendimeve(d, null).libri).toEqual({ emri: 'Meditime', poshte: '50%' });
  });
});

describe('qielliIFigures (the one sentence in the sky, by importance)', () => {
  test('a new gold seam is the sky, with no touch and no action', () => {
    const q = qielliIFigures(bosh({ pasKremtimit: { titulli: 'A', iRadhes: null }, ideja: { teksti: 'Tekst', vendi: 'koka' } }), DAMARI);
    expect(q).toEqual({ fjalia: { teksti: TEKSTI_I_DAMARIT, poshte: '', vendi: null, hapet: false, etiketa: TEKSTI_I_DAMARIT }, veprimi: null });
  });

  test('a finished book is the next sentence (after a new seam, before an idea)', () => {
    const d = bosh({ pasKremtimit: { titulli: 'Libri A', iRadhes: { liberId: 'L2', titulli: 'Libri B' } }, ideja: { teksti: 'Frymë', vendi: 'zemra' } });
    const q = qielliIFigures(d, null);
    expect(q?.fjalia.teksti).toBe('E mbarove «Libri A».');
    expect(q?.fjalia.poshte).toBe('Libri i radhës: «Libri B»');
    expect(q?.fjalia.hapet).toBe(true);
    expect(q?.veprimi).toEqual(lloji('L2'));
  });

  test('a finished book with nothing next: a place to choose the next book', () => {
    const q = qielliIFigures(bosh({ pasKremtimit: { titulli: 'Libri A', iRadhes: null } }), null);
    expect(q?.fjalia.poshte).toBe('Zgjidh librin e radhës');
    expect(q?.veprimi).toEqual(vend('biblioteka'));
  });

  test('the idea of the day is the sentence, with the place it lives in and a touch that opens Sot', () => {
    const q = qielliIFigures(bosh({ ideja: { teksti: 'Të kujtohet ajo fjali?', vendi: 'barku' } }), null);
    expect(q?.fjalia).toEqual({
      teksti: 'Të kujtohet ajo fjali?',
      poshte: 'Ideja e ditës, nga barku',
      vendi: 'barku',
      hapet: true,
      etiketa: 'Ideja e ditës, nga barku: Të kujtohet ajo fjali? Hap Sot.',
    });
    expect(q?.veprimi).toEqual(vend('sot'));
  });

  test('the idea of the day in a pause: the line says the ink waits, not where it lives', () => {
    const q = qielliIFigures(bosh({ baza: 'pritje', ideja: { teksti: 'Frymë', vendi: 'koka' } }), null);
    expect(q?.fjalia.poshte).toBe(TEKSTI_I_PRITJES);
  });

  test('a very long idea is cut at a word for the sky', () => {
    const q = qielliIFigures(bosh({ ideja: { teksti: 'fjalë '.repeat(100), vendi: 'koka' } }), null);
    expect(q!.fjalia.teksti.length).toBeLessThanOrEqual(GJATESIA_MAKS_NE_QIELL);
    expect(q!.fjalia.teksti.endsWith('…')).toBe(true);
  });

  test('a very long title of a finished book is cut in the sky too', () => {
    const q = qielliIFigures(bosh({ pasKremtimit: { titulli: 'titull '.repeat(60), iRadhes: null } }), null);
    const teksti = q!.fjalia.teksti;
    expect(teksti.startsWith('E mbarove «')).toBe(true);
    expect(teksti.endsWith('».')).toBe(true);
    const titulli = teksti.slice('E mbarove «'.length, -'».'.length);
    expect(titulli.length).toBeLessThanOrEqual(TITULLI_MAKS);
    expect(titulli.endsWith('…')).toBe(true);
  });

  test('nothing is said while the store has not answered (libra null) and there is nothing more important', () => {
    expect(qielliIFigures(bosh({ libra: null }), null)).toBeNull();
  });

  test('a book in progress in a normal day: an empty sky, nothing scolds', () => {
    expect(qielliIFigures(bosh({ vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: null } }), null)).toBeNull();
  });

  test('a book in progress in a pause: the sky asks to go on with it', () => {
    const q = qielliIFigures(bosh({ baza: 'pritje', vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: null } }), null);
    expect(q?.fjalia.teksti).toBe(TEKSTI_I_PRITJES);
    expect(q?.fjalia.poshte).toBe('Vazhdo «Meditime»');
    expect(q?.veprimi).toEqual(lloji('L9'));
  });

  test('an empty shelf: the figure waits for the first book', () => {
    const q = qielliIFigures(bosh({ libra: 0 }), null);
    expect(q?.fjalia.teksti).toBe('Figura pret librin e parë.');
    expect(q?.veprimi).toEqual(vend('biblioteka'));
  });

  test('a shelf with books and nothing started: the shelf is opened', () => {
    const q = qielliIFigures(bosh({ libra: 2 }), null);
    expect(q?.fjalia.teksti).toBe('Rafti yt të pret.');
    expect(q?.fjalia.poshte).toBe('Hap një libër');
    expect(q?.veprimi).toEqual(vend('biblioteka'));
  });

  test('a new seam beats every other sentence, even a finished book and an idea of the day together', () => {
    const d = bosh({ pasKremtimit: { titulli: 'A', iRadhes: null }, ideja: { teksti: 'T', vendi: 'koka' }, libra: 0 });
    expect(qielliIFigures(d, DAMARI)?.fjalia.teksti).toBe(TEKSTI_I_DAMARIT);
  });

  test('the order of importance, step by step: each removed reason shows the next one', () => {
    const tot = bosh({
      pasKremtimit: { titulli: 'A', iRadhes: { liberId: 'L2', titulli: 'B' } },
      ideja: { teksti: 'Idea', vendi: 'koka' },
      vazhdo: { liber: { id: 'L9', titulli: 'C' }, pozicioni: null },
      baza: 'pritje',
      libra: 1,
    });
    expect(qielliIFigures(tot, DAMARI)?.fjalia.teksti).toBe(TEKSTI_I_DAMARIT);
    expect(qielliIFigures(tot, null)?.fjalia.teksti).toBe('E mbarove «A».');
    const paKremtim = { ...tot, pasKremtimit: null };
    expect(qielliIFigures(paKremtim, null)?.fjalia.teksti).toBe('Idea');
    const paIde = { ...paKremtim, ideja: null };
    expect(qielliIFigures(paIde, null)?.fjalia.teksti).toBe(TEKSTI_I_PRITJES);
    const paVazhdo = { ...paIde, vazhdo: null, baza: 'qetesi' as const };
    expect(qielliIFigures(paVazhdo, null)?.fjalia.teksti).toBe('Rafti yt të pret.');
  });
});

describe('veprimiITrupit (what a place of the body opens)', () => {
  test('a place with ideas opens its sentences in Thesari', () => {
    expect(veprimiITrupit('zemra', 1, 0)).toEqual(vend('thesari', 'zemra'));
  });

  test('Duart with only done actions (no sentences) opens Rruga', () => {
    expect(veprimiITrupit('duart', 0, 2)).toEqual(vend('rruga'));
  });

  test('Duart with sentences and done actions opens Thesari, not Rruga', () => {
    expect(veprimiITrupit('duart', 3, 2)).toEqual(vend('thesari', 'duart'));
  });

  test('an empty place opens nothing', () => {
    expect(veprimiITrupit('koka', 0, 0)).toBeNull();
    expect(veprimiITrupit('duart', 0, 0)).toBeNull();
  });

  test('a done action counts only for Duart: another empty place with done actions opens nothing', () => {
    expect(veprimiITrupit('koka', 0, 5)).toBeNull();
  });
});

describe('trupiIFigures (the reader\'s own words in the four places)', () => {
  test('no ideas and no actions: every place empty, with its own line and nothing to open', () => {
    const t = trupiIFigures([], []);
    expect(t.vendet.koka).toEqual({ fjalite: [], numri: 0, poshte: 'Ende asnjë fjali te Koka.', veprimi: '' });
    expect(t.vendet.duart.poshte).toBe('Ende asnjë fjali te Duart.');
    for (const v of VENDET) expect(t.hapjet[v]).toBeNull();
  });

  test('one idea in a place: one sentence, the place opens Thesari, the line counts it', () => {
    const t = trupiIFigures([ide('I1', 'koka', 'Qetësi e vogël', '2026-12-01T10:00:00.000Z')], []);
    expect(t.vendet.koka).toEqual({ fjalite: ['Qetësi e vogël'], numri: 1, poshte: '1 fjali te Koka.', veprimi: 'Hape te Thesari' });
    expect(t.hapjet.koka).toEqual(vend('thesari', 'koka'));
    expect(t.vendet.zemra.numri).toBe(0);
  });

  test('many ideas: only the newest four are shown, newest first, and the count is all of them', () => {
    const idete = [
      ide('a', 'zemra', 'pesta', '2026-12-05T10:00:00.000Z'),
      ide('b', 'zemra', 'dy', '2026-12-02T10:00:00.000Z'),
      ide('c', 'zemra', 'gjashta', '2026-12-06T10:00:00.000Z'),
      ide('d', 'zemra', 'katra', '2026-12-04T10:00:00.000Z'),
      ide('e', 'zemra', 'tre', '2026-12-03T10:00:00.000Z'),
      ide('f', 'zemra', 'pare', '2026-11-30T10:00:00.000Z'),
    ];
    const z = trupiIFigures(idete, []).vendet.zemra;
    expect(z.numri).toBe(6);
    expect(z.fjalite).toEqual(['gjashta', 'pesta', 'katra', 'tre']);
    expect(z.fjalite).toHaveLength(FJALI_NE_TRUP);
    expect(z.poshte).toBe('6 fjali te Zemra.');
    expect(z.veprimi).toBe('Hapi te Thesari');
  });

  test('ideas of one place never show in another', () => {
    const t = trupiIFigures([ide('a', 'barku', 'Vetëm barku', '2026-12-01T10:00:00.000Z')], []);
    expect(t.vendet.koka.fjalite).toEqual([]);
    expect(t.vendet.barku.fjalite).toEqual(['Vetëm barku']);
  });

  test('a very long sentence is cut at a word for the body, never longer than the body allows', () => {
    const t = trupiIFigures([ide('a', 'koka', 'fjalë '.repeat(60), '2026-12-01T10:00:00.000Z')], []);
    expect(t.vendet.koka.fjalite[0].length).toBeLessThanOrEqual(92);
    expect(t.vendet.koka.fjalite[0].endsWith('…')).toBe(true);
  });

  test('Duart: a done action is a sentence in the body, and an open one is not', () => {
    const t = trupiIFigures([], [plan('P1', 'Të shkruaj një faqe', '2026-12-03T09:00:00.000Z'), plan('P2', 'Të lexoj', null)]);
    expect(t.vendet.duart.fjalite).toEqual(['Të shkruaj një faqe']);
    expect(t.vendet.duart.numri).toBe(1);
    expect(t.vendet.duart.poshte).toBe('1 veprim i bërë te Duart.');
    expect(t.vendet.duart.veprimi).toBe('Hape te Rruga');
    expect(t.hapjet.duart).toEqual(vend('rruga'));
  });

  test('Duart: many done actions are plural, and they are listed newest first', () => {
    const t = trupiIFigures([], [plan('P1', 'e parë', '2026-12-01T09:00:00.000Z'), plan('P2', 'e dytë', '2026-12-02T09:00:00.000Z')]);
    expect(t.vendet.duart.fjalite).toEqual(['e dytë', 'e parë']);
    expect(t.vendet.duart.poshte).toBe('2 veprime të bëra te Duart.');
    expect(t.vendet.duart.veprimi).toBe('Hapi te Rruga');
  });

  test('Duart: a sentence and a done action together, both counted and both in the list by time', () => {
    const t = trupiIFigures(
      [ide('a', 'duart', 'Fjalia e ditës', '2026-12-02T10:00:00.000Z')],
      [plan('P1', 'Veprimi i bërë', '2026-12-03T09:00:00.000Z')],
    );
    expect(t.vendet.duart.numri).toBe(2);
    expect(t.vendet.duart.fjalite).toEqual(['Veprimi i bërë', 'Fjalia e ditës']);
    expect(t.vendet.duart.poshte).toBe('1 fjali dhe 1 veprim i bërë te Duart.');
    expect(t.vendet.duart.veprimi).toBe('Hape fjalinë te Thesari');
    expect(t.hapjet.duart).toEqual(vend('thesari', 'duart'));
  });

  test('done actions never appear in another place of the body', () => {
    const t = trupiIFigures([], [plan('P1', 'Veprim', '2026-12-03T09:00:00.000Z')]);
    expect(t.vendet.koka.numri).toBe(0);
    expect(t.vendet.zemra.numri).toBe(0);
    expect(t.vendet.barku.numri).toBe(0);
    expect(t.hapjet.koka).toBeNull();
  });

  test('a place with nothing to open still has its line, and no touch', () => {
    const t = trupiIFigures([], []);
    expect(t.vendet.barku.veprimi).toBe('');
    expect(t.hapjet.barku).toBeNull();
  });
});

describe('hapjaNgaFigura (what a touch on the figure opens)', () => {
  const idete = [ide('I1', 'koka', 'Qetësi', '2026-12-01T10:00:00.000Z')];
  const planet = [plan('P1', 'Të shkruaj', '2026-12-02T09:00:00.000Z')];
  const d = bosh({
    vazhdo: { liber: { id: 'L9', titulli: 'Meditime' }, pozicioni: null },
    ideja: { teksti: 'Frymë', vendi: 'koka' },
    sot: { minuta: 9, qellimi: 20 },
  });
  const t = trupiIFigures(idete, planet);

  test('every touchable word is answered: the thoughts open their places as sheets', () => {
    expect(hapjaNgaFigura('rruga', d, null, t)).toEqual(vend('rruga'));
    expect(hapjaNgaFigura('biblioteka', d, null, t)).toEqual(vend('biblioteka'));
    expect(hapjaNgaFigura('cilesimet', d, null, t)).toEqual(vend('cilesimet'));
    expect(hapjaNgaFigura('thesari', d, null, t)).toEqual(vend('thesari'));
  });

  test('the book thought opens the book, the sky opens the idea of the day in Sot', () => {
    expect(hapjaNgaFigura('libri', d, null, t)).toEqual(lloji('L9'));
    expect(hapjaNgaFigura('qielli', d, null, t)).toEqual(vend('sot'));
  });

  test('a place of the body with ideas opens Thesari; an empty place opens nothing; Duart with done actions opens Rruga', () => {
    expect(hapjaNgaFigura('koka', d, null, t)).toEqual(vend('thesari', 'koka'));
    expect(hapjaNgaFigura('zemra', d, null, t)).toBeNull();
    expect(hapjaNgaFigura('barku', d, null, t)).toBeNull();
    expect(hapjaNgaFigura('duart', d, null, t)).toEqual(vend('rruga'));
  });

  test('without the reader\'s data (the store does not answer), a place of the body opens Thesari there, which says so; the thoughts still open', () => {
    const cka: HapjaNgaFigura[] = ['koka', 'zemra', 'barku', 'duart'];
    for (const c of cka) expect(hapjaNgaFigura(c, d, null, null)).toEqual({ lloji: 'vend', vendi: { ku: 'thesari', vendi: c } });
    expect(hapjaNgaFigura('rruga', d, null, null)).toEqual(vend('rruga'));
  });

  test('without a book in progress the book thought opens the shelf, and the empty sky opens nothing', () => {
    const e = bosh({ libra: 0 });
    expect(hapjaNgaFigura('libri', e, null, null)).toEqual(vend('biblioteka'));
    expect(hapjaNgaFigura('qielli', e, null, null)).toEqual(vend('biblioteka'));
  });

  test('the sky with a new gold seam has no touch', () => {
    expect(hapjaNgaFigura('qielli', d, DAMARI, t)).toBeNull();
  });

  test('the sky with nothing in it opens nothing', () => {
    expect(hapjaNgaFigura('qielli', bosh({ libra: null }), null, t)).toBeNull();
  });

  test('a touch that finds nothing behind it any more opens nothing (a sky that has changed since it was drawn)', () => {
    const hapjaFillestare = hapjaNgaFigura('qielli', d, null, t);
    expect(hapjaFillestare).toEqual(vend('sot'));
    const pasIdeSe = bosh({ vazhdo: d.vazhdo, sot: d.sot, ideja: null });
    expect(hapjaNgaFigura('qielli', pasIdeSe, null, t)).toBeNull();
    expect(hapjaNgaFigura('qielli', d, DAMARI, t)).toBeNull();
  });

  test('a body place that lost its last idea no longer opens Thesari', () => {
    const tPaIde = trupiIFigures([], planet);
    expect(hapjaNgaFigura('koka', d, null, tPaIde)).toBeNull();
  });

  test('when a book is finished since the sky was drawn, the same touch on the book opens the next one', () => {
    const ngaPare = bosh({ vazhdo: d.vazhdo });
    expect(hapjaNgaFigura('libri', ngaPare, null, t)).toEqual(lloji('L9'));
    const mbaroi = bosh({ pasKremtimit: { titulli: 'Meditime', iRadhes: { liberId: 'L10', titulli: 'Tjetri' } } });
    expect(hapjaNgaFigura('libri', mbaroi, null, t)).toEqual(lloji('L10'));
    expect(hapjaNgaFigura('qielli', mbaroi, null, t)).toEqual(lloji('L10'));
  });

  test('a finished book with nothing next: the book thought and the sky both open the shelf', () => {
    const mbaroi = bosh({ pasKremtimit: { titulli: 'Meditime', iRadhes: null } });
    expect(hapjaNgaFigura('libri', mbaroi, null, null)).toEqual(vend('biblioteka'));
    expect(hapjaNgaFigura('qielli', mbaroi, null, null)).toEqual(vend('biblioteka'));
  });

  test('a word that is not a place of the figure opens nothing, even with the reader\'s data at hand', () => {
    expect(hapjaNgaFigura('constructor' as HapjaNgaFigura, d, null, t)).toBeNull();
    expect(hapjaNgaFigura('toString' as HapjaNgaFigura, d, null, t)).toBeNull();
  });

  test('every touchable word gives an answer that is either null or a place or a book (none is left out)', () => {
    const cka: HapjaNgaFigura[] = ['qielli', 'koka', 'zemra', 'barku', 'duart', 'rruga', 'biblioteka', 'libri', 'thesari', 'cilesimet'];
    for (const c of cka) {
      const v = hapjaNgaFigura(c, d, null, t);
      expect(v === null || v.lloji === 'vend' || v.lloji === 'liber').toBe(true);
    }
  });
});
