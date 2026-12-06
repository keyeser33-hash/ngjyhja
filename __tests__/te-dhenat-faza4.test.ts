import * as SQL from '../src/te-dhenat/sql';
import { GJATESIA_MAKS_SHENIMIT, GJATESIA_MAKS_VEPRIMIT } from '../src/kontrata/depo';
import { pastroKohen, pastroVeprimin, planNeRresht, renditPlanet, rreshtNePlan, type PlanMeIde, type RreshtiPlan } from '../src/te-dhenat/logjika';
import type { Ide, Plan } from '../src/kontrata/modeli';

const ide = (id: string): Ide => ({ id, liberId: 'L', vendi: 'duart', teksti: 't', shenimi: null, faqja: null, cfi: null, kapur: '2026-12-01T00:00:00.000Z' });
const rr = (id: string, krijuar: string, p: Partial<RreshtiPlan> = {}): RreshtiPlan => ({ id, ide_id: 'i', liber_id: 'L', veprimi: 'v', afati: null, kryer: null, si_shkoi: null, krijuar, ...p });

describe('te-dhenat faza 4: SQL text', () => {
  test('VERSIONI is 4; planet has no REFERENCES and no trigger; indexes on ide_id and liber_id', () => {
    expect(SQL.VERSIONI).toBe(4);
    const m = SQL.MIGRIMET[3];
    expect(m).toMatch(/CREATE TABLE planet/);
    for (const k of ['id TEXT PRIMARY KEY NOT NULL', 'ide_id TEXT NOT NULL', 'liber_id TEXT NOT NULL', 'veprimi TEXT NOT NULL', 'afati TEXT', 'kryer TEXT', 'si_shkoi TEXT', 'krijuar TEXT NOT NULL']) expect(m).toContain(k);
    expect(m).toMatch(/CREATE INDEX \w+ ON planet \(ide_id\)/);
    expect(m).toMatch(/CREATE INDEX \w+ ON planet \(liber_id\)/);
    expect(m).not.toMatch(/REFERENCES/i);
    expect(m).not.toMatch(/TRIGGER/i);
    expect(SQL.MIGRIMET).toHaveLength(4);
  });
  test('writes are single statements; the insert checks the idea', () => {
    expect(SQL.SHTO_PLANIN).toMatch(/INSERT INTO planet \([^)]*liber_id[^)]*\)\s+SELECT \?, i\.id, i\.liber_id[\s\S]*FROM idete i WHERE i\.id = \?/);
    expect(SQL.NDRYSHO_PLANIN).toBe('UPDATE planet SET veprimi = ?, afati = ? WHERE id = ?');
    expect(SQL.SHENO_KRYER).toBe('UPDATE planet SET kryer = ? WHERE id = ?');
    expect(SQL.SHENO_KRYER).not.toMatch(/si_shkoi/);
    expect(SQL.RUAJ_SI_SHKOI).toBe('UPDATE planet SET si_shkoi = ? WHERE id = ?');
    expect(SQL.FSHI_PLANIN).toBe('DELETE FROM planet WHERE id = ?');
    expect(SQL.NUMERO_PLANET_E_KRYERA).toMatch(/WHERE kryer IS NOT NULL/);
  });
  test('the list left-joins idete and libra and orders newest first, ties by id', () => {
    expect(SQL.LISTO_PLANET).toMatch(/FROM planet p LEFT JOIN idete i[\s\S]*LEFT JOIN libra l ON l\.id = p\.liber_id/);
    expect(SQL.LISTO_PLANET).toMatch(/ORDER BY p\.krijuar DESC, p\.id ASC/);
  });
});

describe('te-dhenat faza 4: pure parts', () => {
  test('pastroVeprimin collapses whitespace, trims, cuts, and refuses non-strings', () => {
    expect(pastroVeprimin('  Thirr \n  mikun\t')).toBe('Thirr mikun');
    expect(pastroVeprimin('   ')).toBe('');
    expect(pastroVeprimin(5)).toBe('');
    expect(pastroVeprimin(null)).toBe('');
    expect(pastroVeprimin('a'.repeat(GJATESIA_MAKS_VEPRIMIT + 50))).toHaveLength(GJATESIA_MAKS_VEPRIMIT);
    expect(GJATESIA_MAKS_SHENIMIT).toBeGreaterThan(GJATESIA_MAKS_VEPRIMIT);
  });
  test('pastroKohen keeps only readable times', () => {
    expect(pastroKohen('2026-12-10T22:59:59.999Z')).toBe('2026-12-10T22:59:59.999Z');
    expect(pastroKohen('nesër')).toBeNull();
    expect(pastroKohen(null)).toBeNull();
    expect(pastroKohen(undefined)).toBeNull();
  });
  test('row round trip drops krijuar and unreadable times', () => {
    const p: Plan = { id: 'p', ideId: 'i', veprimi: 'v', afati: '2026-12-10T22:59:59.999Z', kryer: null, siShkoi: 'mirë' };
    const r = planNeRresht(p, '2026-12-01T00:00:00.000Z', 'L');
    expect(r.liber_id).toBe('L');
    expect(r.krijuar).toBe('2026-12-01T00:00:00.000Z');
    expect(rreshtNePlan(r)).toEqual(p);
    expect(rreshtNePlan(rr('x', 'k', { afati: 'xx', kryer: 'yy' }))).toMatchObject({ afati: null, kryer: null });
    expect(Object.keys(rreshtNePlan(r))).not.toContain('krijuar');
  });
  test('renditPlanet: newest first, ties by id; liberId comes from the row, title from the join; does not mutate', () => {
    const lista: PlanMeIde[] = [
      { rreshti: rr('b', '2026-12-02T00:00:00.000Z'), ide: ide('i'), titulliLibrit: 'Libri' },
      { rreshti: rr('a', '2026-12-02T00:00:00.000Z'), ide: null, titulliLibrit: 'Libri i heshtur' },
      { rreshti: rr('c', '2026-12-03T00:00:00.000Z'), ide: ide('i'), titulliLibrit: null },
    ];
    const kopja = [...lista];
    const r = renditPlanet(lista);
    expect(r.map((x) => x.plan.id)).toEqual(['c', 'a', 'b']);
    expect(r[1]).toMatchObject({ ide: null, liberId: 'L', titulliLibrit: 'Libri i heshtur' });
    expect(r[0]).toMatchObject({ liberId: 'L', titulliLibrit: null });
    expect(r[2]).toMatchObject({ liberId: 'L', titulliLibrit: 'Libri' });
    expect(lista).toEqual(kopja);
  });
});
