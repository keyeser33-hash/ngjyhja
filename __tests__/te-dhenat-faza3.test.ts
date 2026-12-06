import * as SQL from '../src/te-dhenat/sql';
import {
  llogaritRikujtimet, pareQellimin, pastroRikujtimin, qellimIVlefshem, renditSeancat, rreshtNeSeance, seancaNeRresht, seancaRuhet, seancatNga,
  type IdeMeRikujtim,
} from '../src/te-dhenat/logjika';
import { rikujtimiFillestar } from '../src/kontrata/ndihmese';
import type { Ide, Seanca } from '../src/kontrata/modeli';

const ide = (id: string, kapur: string): Ide => ({ id, liberId: 'l', vendi: 'koka', teksti: 't', shenimi: null, faqja: null, cfi: null, kapur });
const rr = (id: string, kapur: string, rik: { hapi: number; radha: string | null } | null): IdeMeRikujtim => ({
  ide: ide(id, kapur), titulliLibrit: null, rikujtim: rik ? { ide_id: id, hapi: rik.hapi, radha_tjeter: rik.radha } : null,
});
const seanca = (p: Partial<Seanca> = {}): Seanca => ({ id: 's', liberId: 'l', filloi: '2026-03-01T10:00:00.000Z', mbaroi: '2026-03-01T10:10:00.000Z', sekonda: 600, ngaPerqind: 0.1, deriPerqind: 0.2, ide: 1, ...p });

describe('te-dhenat faza 3: SQL text', () => {
  test('VERSIONI is 5; the new tables have no REFERENCES; the trigger removes the review', () => {
    expect(SQL.VERSIONI).toBe(5);
    const m = SQL.MIGRIMET[2];
    expect(m).toMatch(/CREATE TABLE rikujtimet/);
    expect(m).toMatch(/CHECK \(hapi BETWEEN 0 AND 4\)/);
    expect(m).toMatch(/CREATE TABLE seancat/);
    expect(m).toMatch(/CREATE INDEX \w+ ON seancat \(mbaroi\)/);
    expect(m).not.toMatch(/REFERENCES/i);
    expect(m).toMatch(/CREATE TRIGGER \w+ AFTER DELETE ON idete/);
    expect(m).toMatch(/DELETE FROM rikujtimet WHERE ide_id = OLD\.id/);
    expect(SQL.FSHI_IDENE).toBe('DELETE FROM idete WHERE id = ?');
  });
  test('writes are single statements', () => {
    expect(SQL.RUAJ_RIKUJTIMIN).toMatch(/WHERE EXISTS \(SELECT 1 FROM idete/);
    expect(SQL.RUAJ_RIKUJTIMIN).toMatch(/ON CONFLICT\(ide_id\) DO UPDATE/);
    expect(SQL.RUAJ_SEANCEN).toMatch(/INSERT OR REPLACE INTO seancat/);
    expect(SQL.LISTO_SEANCAT).toMatch(/WHERE mbaroi >= \?/);
    expect(SQL.LISTO_IDETE_PER_RIKUJTIM).toMatch(/LEFT JOIN rikujtimet[\s\S]*LEFT JOIN libra/);
  });
});

describe('te-dhenat faza 3: reviews', () => {
  const tani = '2026-03-10T12:00:00.000Z';
  test('an idea without a row is due on the local day after it was caught, whatever the hour (rule 24)', () => {
    const vend = (d: number, h: number) => new Date(2026, 2, d, h, 0, 0).toISOString(); // local times
    const taniV = vend(10, 8); // 08:00 local
    const a = llogaritRikujtimet([rr('a', vend(9, 21), null), rr('b', vend(10, 7), null)], taniV);
    expect(a.sot.map((x) => x.ide.id)).toEqual(['a']); // caught at 21:00 yesterday: here this morning, though 24 h have not passed
    expect(a.sot[0].rikujtim).toEqual(rikujtimiFillestar('a', vend(9, 21)));
    expect(a.tjetra).toBe(rikujtimiFillestar('b', vend(10, 7)).radhaTjeter);
    expect(a.kaIde).toBe(true);
  });
  test('due exactly now counts; learnt ideas never show; oldest due first, ties by kapur then id', () => {
    const r = llogaritRikujtimet([
      rr('c', '2026-03-01T00:00:00.000Z', { hapi: 1, radha: tani }),
      rr('b', '2026-03-02T00:00:00.000Z', { hapi: 1, radha: '2026-03-08T00:00:00.000Z' }),
      rr('a', '2026-03-02T00:00:00.000Z', { hapi: 1, radha: '2026-03-08T00:00:00.000Z' }),
      rr('z', '2026-03-01T00:00:00.000Z', { hapi: 4, radha: null }),
    ], tani);
    expect(r.sot.map((x) => x.ide.id)).toEqual(['a', 'b', 'c']);
    expect(r.tjetra).toBeNull();
  });
  test('tjetra is the earliest future time, also when sot is not empty', () => {
    const r = llogaritRikujtimet([
      rr('a', '2026-03-01T00:00:00.000Z', { hapi: 1, radha: '2026-03-20T00:00:00.000Z' }),
      rr('b', '2026-03-01T00:00:00.000Z', { hapi: 2, radha: '2026-03-15T00:00:00.000Z' }),
      rr('c', '2026-03-01T00:00:00.000Z', { hapi: 0, radha: '2026-03-09T00:00:00.000Z' }),
    ], tani);
    expect(r.sot).toHaveLength(1);
    expect(r.tjetra).toBe('2026-03-15T00:00:00.000Z');
  });
  test('nothing at all', () => { expect(llogaritRikujtimet([], tani)).toEqual({ sot: [], tjetra: null, kaIde: false }); });
  test('pastroRikujtimin clamps hapi and drops an unreadable time', () => {
    expect(pastroRikujtimin({ ideId: 'a', hapi: 9 as never, radhaTjeter: 'jo-kohe' })).toEqual({ ide_id: 'a', hapi: 4, radha_tjeter: null });
    expect(pastroRikujtimin({ ideId: 'a', hapi: -3 as never, radhaTjeter: tani })).toEqual({ ide_id: 'a', hapi: 0, radha_tjeter: tani });
    expect(pastroRikujtimin({ ideId: 'a', hapi: NaN as never, radhaTjeter: null }).hapi).toBe(0);
  });
});

describe('te-dhenat faza 3: sessions and goal', () => {
  test('under 20 seconds is not kept', () => {
    expect(seancaRuhet(seanca({ sekonda: 19.9 }))).toBe(false);
    expect(seancaRuhet(seanca({ sekonda: 20 }))).toBe(true);
    expect(seancaRuhet(seanca({ sekonda: NaN }))).toBe(false);
  });
  test('row mapping clamps', () => {
    const r = seancaNeRresht(seanca({ sekonda: 61.8, ngaPerqind: -1, deriPerqind: 3, ide: -2 }));
    expect(r).toMatchObject({ sekonda: 61, nga_perqind: 0, deri_perqind: 1, ide: 0, liber_id: 'l' });
    expect(rreshtNeSeance(r)).toMatchObject({ liberId: 'l', sekonda: 61, deriPerqind: 1 });
  });
  test('listing from a time, oldest first', () => {
    const l = [seanca({ id: 'b', mbaroi: '2026-03-03T00:00:00.000Z' }), seanca({ id: 'a', mbaroi: '2026-03-01T00:00:00.000Z' }), seanca({ id: 'c', mbaroi: '2026-03-02T00:00:00.000Z' })];
    expect(seancatNga(l, '2026-03-02T00:00:00.000Z').map((s) => s.id)).toEqual(['c', 'b']);
    expect(renditSeancat(l).map((s) => s.id)).toEqual(['a', 'c', 'b']);
  });
  test('goal parsing', () => {
    expect(pareQellimin('30')).toBe(30);
    for (const x of [undefined, null, '', '25', 'abc', '30.5', '-10']) expect(pareQellimin(x)).toBe(20);
    expect(qellimIVlefshem(45)).toBe(true);
    expect(qellimIVlefshem(25)).toBe(false);
    expect(qellimIVlefshem('30')).toBe(false);
  });
});
