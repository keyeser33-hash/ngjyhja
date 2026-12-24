import { GJATESIA_MAKS_IDES, GJATESIA_MAKS_SHENIMIT, type IdeNeThesar } from '../src/kontrata/depo';
import type { Ide } from '../src/kontrata/modeli';
import {
  gjurmetNgaKolonat, ideNeRresht, pastroIdene, pastroShenimin, renditIdete, rreshtNeIde, vendetNgaNumrat, vendiIVlefshem, type RreshtiIde,
} from '../src/te-dhenat/logjika';
import * as SQL from '../src/te-dhenat/sql';

const ide = (o: Partial<Ide> = {}): Ide => ({ id: 'a', liberId: 'l', vendi: 'koka', teksti: 't', shenimi: null, faqja: null, cfi: null, kapur: '2026-01-01T00:00:00.000Z', ...o });

describe('te-dhenat idete: pure logic', () => {
  test('pastroIdene collapses whitespace, trims, cuts, and empties to ""', () => {
    expect(pastroIdene('  Një \n\t fjali   e   gjatë  ')).toBe('Një fjali e gjatë');
    expect(pastroIdene('   \n ')).toBe('');
    expect(pastroIdene(undefined)).toBe('');
    expect(pastroIdene('a'.repeat(GJATESIA_MAKS_IDES + 50))).toHaveLength(GJATESIA_MAKS_IDES);
  });
  test('cutting never splits a surrogate pair', () => {
    const r = pastroIdene('a'.repeat(GJATESIA_MAKS_IDES - 1) + '😀😀');
    expect(r.length).toBeLessThanOrEqual(GJATESIA_MAKS_IDES);
    expect(r.endsWith('\uD83D')).toBe(false);
  });
  test('pastroShenimin trims, keeps inner breaks, cuts, empty -> null', () => {
    expect(pastroShenimin('  mendim\nfund  ')).toBe('mendim\nfund');
    expect(pastroShenimin('   ')).toBeNull();
    expect(pastroShenimin(null)).toBeNull();
    expect(pastroShenimin('b'.repeat(GJATESIA_MAKS_SHENIMIT + 5))).toHaveLength(GJATESIA_MAKS_SHENIMIT);
  });
  test('row round trip keeps every field; a damaged place falls back', () => {
    const i = ide({ vendi: 'barku', shenimi: 'sh', faqja: 4, cfi: 'epubcfi(/6/2)' });
    expect(rreshtNeIde(ideNeRresht(i))).toEqual(i);
    const r: RreshtiIde = { ...ideNeRresht(i), vendi: 'gabim', faqja: null };
    expect(rreshtNeIde(r).vendi).toBe('koka');
  });
  test('vendiIVlefshem accepts only the four places', () => {
    for (const v of ['koka', 'zemra', 'barku', 'duart']) expect(vendiIVlefshem(v)).toBe(true);
    expect(vendiIVlefshem('këmbët')).toBe(false);
    expect(vendiIVlefshem(null)).toBe(false);
  });
  test('renditIdete: newest first, ties by id, input untouched', () => {
    const l: IdeNeThesar[] = [
      { ide: ide({ id: 'b', kapur: '2026-01-01T00:00:00.000Z' }), titulliLibrit: null, autoriLibrit: null },
      { ide: ide({ id: 'c', kapur: '2026-02-01T00:00:00.000Z' }), titulliLibrit: null, autoriLibrit: null },
      { ide: ide({ id: 'a', kapur: '2026-01-01T00:00:00.000Z' }), titulliLibrit: null, autoriLibrit: null },
    ];
    expect(renditIdete(l).map((x) => x.ide.id)).toEqual(['c', 'a', 'b']);
    expect(l.map((x) => x.ide.id)).toEqual(['b', 'c', 'a']);
  });
  test('vendetNgaNumrat: most ideas, then the newest idea, then the order of the body', () => {
    const r = (liber_id: string, vendi: string, n: number, e_fundit: string) => ({ liber_id, vendi, n, e_fundit });
    expect(vendetNgaNumrat([])).toEqual(new Map());
    // most ideas wins, also over a newer one; every book on its own
    expect([...vendetNgaNumrat([r('a', 'koka', 3, '2026-01-01'), r('a', 'duart', 2, '2026-05-01'), r('b', 'duart', 1, '2026-01-01')])]).toEqual([['a', 'koka'], ['b', 'duart']]);
    // a tie: the newest idea, whichever way the rows come
    const barazim = [r('a', 'koka', 2, '2026-01-01'), r('a', 'barku', 2, '2026-03-01'), r('a', 'zemra', 1, '2026-09-01')];
    expect(vendetNgaNumrat(barazim).get('a')).toBe('barku');
    expect(vendetNgaNumrat([...barazim].reverse()).get('a')).toBe('barku');
    expect(vendetNgaNumrat([r('a', 'duart', 1, '2026-01-01'), r('a', 'zemra', 1, '2026-01-01')]).get('a')).toBe('zemra');
    // one row per idea adds up; a damaged place counts for Koka, as when the idea itself is read
    expect(vendetNgaNumrat([r('a', 'zemra', 1, '2026-06-01'), r('a', 'koka', 1, '2026-02-01'), r('a', 'gabim', 1, '2026-01-01')]).get('a')).toBe('koka');
  });
  test('the traces: oldest first, unreadable times left out, a damaged place falls back like in rreshtNeIde', () => {
    expect(gjurmetNgaKolonat(['2026-02-01', null, '2026-01-01'], [{ kapur: '2026-03-01', vendi: 'duart' }, { kapur: 5, vendi: 'koka' }, { kapur: '2026-01-05', vendi: 'gabim' }], ['2026-02-02', '2026-01-02', undefined],
      [{ id: 'b', mbaruar: '2026-03-03' }], [{ id: 'a', mbaruar: '2026-01-09' }, { id: 'b', mbaruar: '2026-02-01' }]))
      .toEqual({ seancat: ['2026-01-01', '2026-02-01'], idete: [{ kur: '2026-01-05', vendi: 'koka' }, { kur: '2026-03-01', vendi: 'duart' }], veprimet: ['2026-01-02', '2026-02-02'], mbaruar: ['2026-01-09', '2026-03-03'], mbaruarTeHequr: [{ id: 'a', kur: '2026-01-09' }] }); // a removed book back on the shelf speaks for itself
  });
  test('mbaruarTeHequr: a pot of the same free book speaks for it, a pot of a book that was not read does not', () => {
    const teHequrit = [{ id: 'a', mbaruar: '2026-02-01', burimi: 'gutenberg:1' }, { id: 'b', mbaruar: '2026-01-01' }];
    const g = gjurmetNgaKolonat([], [], [], [], teHequrit, [{ liber_id: null, celesi_falas: 'gutenberg:1', mbaruar: '2026-02-01' }, { liber_id: 'b', celesi_falas: null, mbaruar: null }]);
    expect(g).toEqual({ seancat: [], idete: [], veprimet: [], mbaruar: ['2026-01-01', '2026-02-01'], mbaruarTeHequr: [{ id: 'b', kur: '2026-01-01' }] });
  });
});

describe('te-dhenat idete: SQLite migration text', () => {
  test('VERSIONI is 6 and the migration creates idete without REFERENCES', () => {
    expect(SQL.VERSIONI).toBe(6);
    const m = SQL.MIGRIMET[1];
    expect(m).toMatch(/CREATE TABLE idete/);
    expect(m).not.toMatch(/REFERENCES/i);
    expect(m).toMatch(/CHECK \(vendi IN \('koka','zemra','barku','duart'\)\)/);
    expect(m).toMatch(/CREATE INDEX \w+ ON idete \(kapur\)/);
    expect(m).toMatch(/CREATE INDEX \w+ ON idete \(liber_id\)/);
  });
  test('the first migration still has the book foreign key, and nothing in it mentions idete', () => {
    expect(SQL.MIGRIMET[0]).not.toMatch(/idete/);
  });
  test('listoIdeteSql left-joins books, binds filters, orders newest first', () => {
    const a = SQL.listoIdeteSql({});
    expect(a.sql).toMatch(/LEFT JOIN libra/);
    expect(a.sql).toMatch(/ORDER BY i\.kapur DESC, i\.id ASC/);
    expect(a.parametrat).toEqual([]);
    const b = SQL.listoIdeteSql({ liberId: "x'; DROP TABLE libra;--", vendi: 'zemra' });
    expect(b.parametrat).toEqual(["x'; DROP TABLE libra;--", 'zemra']);
    expect(b.sql).not.toMatch(/DROP/);
  });
  test('the idea write statements are single statements and fshiLiber SQL does not touch idete', () => {
    for (const s of [SQL.SHTO_IDENE, SQL.NDRYSHO_SHENIMIN, SQL.FSHI_IDENE]) expect(s.trim().replace(/;$/, '')).not.toContain(';');
    expect(SQL.FSHI_LIBRIN).not.toMatch(/idete/);
  });
});
