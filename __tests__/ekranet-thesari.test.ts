import type { IdeNeThesar } from '../src/kontrata/depo';
import {
  dataMeVit, dataShkurter, filtroIdete, gjurmaEKerkimit, kerkoIdete, mbrapaNeThesar, nentituIIdese, njoftimIKerkimit, numratEFiltrave, perKerkim, tekstiIThesaritBosh, tekstiPerDergim, vendiPerHapje, LIBER_I_HEQUR,
} from '../src/ekranet/logjika';

function ide(o: Partial<IdeNeThesar['ide']> = {}, titulli: string | null = 'Meditime', autori: string | null = null): IdeNeThesar {
  return { titulliLibrit: titulli, autoriLibrit: autori, ide: { id: 'i1', liberId: 'l1', vendi: 'zemra', teksti: 'Një fjali.', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-05T10:00:00.000Z', ...o } };
}

describe('Thesari logic', () => {
  test('short Albanian month for every month', () => {
    const exp = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'korr', 'gush', 'sht', 'tet', 'nën', 'dhj'];
    exp.forEach((m, i) => expect(dataShkurter(new Date(2026, i, 5, 12).toISOString())).toBe(`5 ${m}`));
  });
  test('a bad date gives an empty string', () => {
    expect(dataShkurter('nuk është datë')).toBe('');
    expect(dataShkurter(undefined)).toBe('');
    expect(dataShkurter(null)).toBe('');
  });
  test('filter counts and filtering', () => {
    const l = [ide({ id: 'a', vendi: 'koka' }), ide({ id: 'b', vendi: 'zemra' }), ide({ id: 'c', vendi: 'zemra' })];
    expect(numratEFiltrave(l)).toEqual({ 'te-gjitha': 3, koka: 1, zemra: 2, barku: 0, duart: 0 });
    expect(filtroIdete(l, 'zemra').map((i) => i.ide.id)).toEqual(['b', 'c']);
    expect(filtroIdete(l, 'te-gjitha')).toHaveLength(3);
    expect(filtroIdete(l, 'duart')).toEqual([]);
    expect(numratEFiltrave([])['te-gjitha']).toBe(0);
  });
  test('subtitle: page only for PDF ideas', () => {
    const d = dataShkurter('2026-12-05T10:00:00.000Z'), tani = new Date('2026-12-24T10:00:00.000Z');
    expect(nentituIIdese(ide({ faqja: 42 }), tani)).toBe(`Meditime · f. 42 · ${d}`);
    expect(nentituIIdese(ide({ cfi: 'epubcfi(/6/4)' }), tani)).toBe(`Meditime · ${d}`);
  });
  test('removed book reads "Libër i hequr nga rafti" and cannot be opened', () => {
    const i = ide({ faqja: 3 }, null);
    expect(nentituIIdese(i).startsWith(LIBER_I_HEQUR)).toBe(true);
    expect(vendiPerHapje(i)).toBeNull();
  });
  test('where "Hap te libri" goes', () => {
    expect(vendiPerHapje(ide({ faqja: 7 }))).toEqual({ faqja: 7, ide: ide().ide.id });
    expect(vendiPerHapje(ide({ cfi: 'epubcfi(/6/4)' }))).toEqual({ cfi: 'epubcfi(/6/4)' });
    expect(vendiPerHapje(ide())).toBeNull();
  });
  test('empty texts', () => {
    expect(tekstiIThesaritBosh('te-gjitha')).toBe('Thesari është bosh. Kur lexon, mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh ku jeton.');
    expect(tekstiIThesaritBosh('zemra')).toBe('Ende asnjë fjali te Zemra.');
    expect(tekstiIThesaritBosh('duart')).toBe('Ende asnjë fjali te Duart.');
  });
  test('back closes an open sheet, is consumed, but waits while saving', () => {
    const f = { lloji: 'shenim' as const, ide: ide().ide };
    expect(mbrapaNeThesar(null, false)).toEqual({ konsumo: false, mbyll: false });
    expect(mbrapaNeThesar(f, false)).toEqual({ konsumo: true, mbyll: true });
    expect(mbrapaNeThesar(f, true)).toEqual({ konsumo: true, mbyll: false });
  });
});

describe('search in Thesari (rule 124)', () => {
  const l = [
    ide({ id: 'a', teksti: 'Zemra ka arsyet e veta, që mendja s’i njeh.' }, 'Mendime', 'Blaise Pascal'),
    ide({ id: 'b', teksti: 'Ti Shqipëri, më ep nder', shenimi: 'Për Rrugën e gjatë' }, 'Bagëti e Bujqësija', 'Naim Frashëri'),
    ide({ id: 'c', teksti: 'The ﬁrst step of the con\u00adfusion' }, null),
  ];
  const gjej = (p: string) => kerkoIdete(l, l.map(gjurmaEKerkimit), p).map((i) => i.ide.id);
  test('the sentence, the note, the title and the author; capitals and marks do not matter', () => {
    expect(gjej('ZEMRA')).toEqual(['a']);
    expect(gjej('shqiperi')).toEqual(['b']);
    expect(gjej('SHQIPËRI')).toEqual(['b']);
    expect(gjej('rrugen')).toEqual(['b']);
    expect(gjej('bujqesija')).toEqual(['b']);
    expect(gjej('pascal')).toEqual(['a']);
    expect(gjej("s'i njeh")).toEqual(['a']);
  });
  test('an apostrophe, whichever mark stands for it, or none', () => {
    const a = [ide({ id: 'a', teksti: 'S’ka fjalë për t´i thënë.' }), ide({ id: 'b', teksti: 'Ç’kemi o l`ami' }), ide({ id: 'c', teksti: 'Tim atë' })];
    const g = (p: string) => kerkoIdete(a, a.map(gjurmaEKerkimit), p).map((i) => i.ide.id);
    for (const p of ['ska', "s'ka", 's’ka', 'S´ka', "t'i", 't’i']) expect([p, g(p)]).toEqual([p, ['a']]);
    for (const p of ['ckemi', "ç'kemi", 'lami']) expect([p, g(p)]).toEqual([p, ['b']]);
    expect(perKerkim('t´i  t`i t′i')).toBe("t'i t'i t'i");
    // and the other way: the words typed without it, found with it, but only as whole words
    const b = [ide({ id: 'n', teksti: 'X', shenimi: 'ska kohe, ceshte kjo' }), ide({ id: 'm', teksti: 'Maska e lashtë' })];
    const h = (p: string) => kerkoIdete(b, b.map(gjurmaEKerkimit), p).map((i) => i.ide.id);
    for (const p of ["s'ka", 'S’ka kohe', "ç'është"]) expect([p, h(p)]).toEqual([p, ['n']]);
    expect(h("'")).toEqual([]);
  });
  test('every word counts, in any order and from anywhere; a part of a word is enough', () => {
    expect(gjej('naim nder')).toEqual(['b']);
    expect(gjej('  nder   naim ')).toEqual(['b']);
    expect(gjej('naim zemra')).toEqual([]);
    expect(gjej('mend')).toEqual(['a']);
    expect(gjej('asgjë e tillë')).toEqual([]);
  });
  test('what a book hides in its words does not hide the sentence', () => {
    expect(gjej('first')).toEqual(['c']);
    expect(gjej('confusion')).toEqual(['c']);
  });
  test('nothing written finds everything, in the same order; signs are signs, not a pattern', () => {
    expect(gjej('')).toEqual(['a', 'b', 'c']);
    expect(gjej('   ')).toEqual(['a', 'b', 'c']);
    expect(gjej('.*')).toEqual(['a', 'b', 'c']); // nothing but signs is nothing written
    expect(gjej('z.*a')).toEqual([]);
    expect(perKerkim('  Ç’kemi\n Ëndrra ')).toBe("c'kemi endrra");
  });
  test('what is said about it', () => {
    expect(njoftimIKerkimit(0)).toBe('Asnjë fjali.');
    expect(njoftimIKerkimit(3)).toBe('3 fjali.');
    expect(tekstiIThesaritBosh('te-gjitha', ' dritë ')).toBe('Asnjë fjali me «dritë». Kërkimi shikon fjalinë, shënimin, titullin dhe autorin.');
    expect(tekstiIThesaritBosh('zemra', 'dritë')).toBe('Asnjë fjali me «dritë» te Zemra.');
    expect(tekstiIThesaritBosh('zemra', '  ')).toBe('Ende asnjë fjali te Zemra.');
  });
});

describe('"Dërgoje" (rule 124)', () => {
  test('the sentence, then the author and the title; never the note', () => {
    expect(tekstiPerDergim(ide({ teksti: ' Ti Shqipëri, më ep nder ', shenimi: 'vetëm për mua', faqja: 12 }, 'Bagëti e Bujqësija', 'Naim Frashëri'))).toBe('«Ti Shqipëri, më ep nder»\nNaim Frashëri, Bagëti e Bujqësija');
  });
  test('what is not known is left out', () => {
    expect(tekstiPerDergim(ide({ teksti: 'Një.' }, 'Meditime'))).toBe('«Një.»\nMeditime');
    expect(tekstiPerDergim(ide({ teksti: 'Një.' }, null))).toBe('«Një.»');
  });
});

test('the year shows only when it is not this one', () => {
  const tani = new Date(2027, 0, 3);
  expect(dataMeVit(new Date(2027, 0, 2, 12).toISOString(), tani)).toBe('2 jan');
  expect(dataMeVit(new Date(2026, 11, 5, 12).toISOString(), tani)).toBe('5 dhj 2026');
  expect(dataMeVit('jo', tani)).toBe('');
  expect(nentituIIdese(ide({ faqja: 4, kapur: new Date(2026, 11, 5, 12).toISOString() }), tani)).toBe('Meditime · f. 4 · 5 dhj 2026');
});
