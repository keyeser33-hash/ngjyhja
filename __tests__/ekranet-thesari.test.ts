import type { IdeNeThesar } from '../src/kontrata/depo';
import {
  dataShkurter, filtroIdete, mbrapaNeThesar, nentituIIdese, numratEFiltrave, tekstiIThesaritBosh, vendiPerHapje, LIBER_I_HEQUR,
} from '../src/ekranet/logjika';

function ide(o: Partial<IdeNeThesar['ide']> = {}, titulli: string | null = 'Meditime'): IdeNeThesar {
  return { titulliLibrit: titulli, ide: { id: 'i1', liberId: 'l1', vendi: 'zemra', teksti: 'Një fjali.', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-05T10:00:00.000Z', ...o } };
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
    const d = dataShkurter('2026-12-05T10:00:00.000Z');
    expect(nentituIIdese(ide({ faqja: 42 }))).toBe(`Meditime · f. 42 · ${d}`);
    expect(nentituIIdese(ide({ cfi: 'epubcfi(/6/4)' }))).toBe(`Meditime · ${d}`);
  });
  test('removed book reads "Libër i hequr nga rafti" and cannot be opened', () => {
    const i = ide({ faqja: 3 }, null);
    expect(nentituIIdese(i).startsWith(LIBER_I_HEQUR)).toBe(true);
    expect(vendiPerHapje(i)).toBeNull();
  });
  test('where "Hap te libri" goes', () => {
    expect(vendiPerHapje(ide({ faqja: 7 }))).toEqual({ faqja: 7 });
    expect(vendiPerHapje(ide({ cfi: 'epubcfi(/6/4)' }))).toEqual({ cfi: 'epubcfi(/6/4)' });
    expect(vendiPerHapje(ide())).toBeNull();
  });
  test('empty texts', () => {
    expect(tekstiIThesaritBosh('te-gjitha')).toBe('Thesari është bosh. Kur lexon, mbaj shtypur një fjali dhe zgjidh ku jeton.');
    expect(tekstiIThesaritBosh('zemra')).toBe('Asnjë ide te Zemra ende.');
    expect(tekstiIThesaritBosh('duart')).toBe('Asnjë ide te Duart ende.');
  });
  test('back closes an open sheet, is consumed, but waits while saving', () => {
    const f = { lloji: 'shenim' as const, ide: ide().ide };
    expect(mbrapaNeThesar(null, false)).toEqual({ konsumo: false, mbyll: false });
    expect(mbrapaNeThesar(f, false)).toEqual({ konsumo: true, mbyll: true });
    expect(mbrapaNeThesar(f, true)).toEqual({ konsumo: true, mbyll: false });
  });
});
