// Runs the phone store's real SQL against a real SQLite (Node's built-in node:sqlite), not only as text:
// migrations step by step over existing data, every phase 2-3 write, the trigger and the refusals.
import * as S from '../src/te-dhenat/sql';

type Db = { exec(s: string): void; prepare(s: string): { run(...a: unknown[]): { changes: number | bigint }; get(...a: unknown[]): Record<string, unknown>; all(...a: unknown[]): Record<string, unknown>[] } };
let DatabaseSync: (new (p: string) => Db) | null = null;
try { DatabaseSync = (require('node:sqlite') as { DatabaseSync: new (p: string) => Db }).DatabaseSync; } catch { DatabaseSync = null; }
const nese = DatabaseSync ? describe : describe.skip;

nese('SQL-i i telefonit në SQLite të vërtetë', () => {
  let db: Db;
  const ndr = (r: { changes: number | bigint }) => Number(r.changes);
  beforeAll(() => {
    db = new DatabaseSync!(':memory:');
    db.exec(S.NDEZ_CELESAT_E_HUAJ);
    db.exec(S.MIGRIMET[0]); db.exec(S.VENDOS_VERSIONIN(1));
    db.prepare(S.SHTO_LIBRIN).run('L1', 'Meditime', null, 'epub', 'librat/L1.bin', null, '2026-11-01T00:00:00.000Z', null);
    db.prepare(S.RUAJ_POZICIONIN).run('L1', null, 'epubcfi(/6/4)', 0.6, '2026-11-02T00:00:00.000Z');
    for (let v = 1; v < S.VERSIONI; v++) { db.exec('BEGIN'); db.exec(S.MIGRIMET[v]); db.exec(S.VENDOS_VERSIONIN(v + 1)); db.exec('COMMIT'); }
  });
  const shto = (id: string, lib: string, v: string) => ndr(db.prepare(S.SHTO_IDENE).run(id, lib, v, 'Një fjali', null, 'epubcfi(/6/4,/1:0,/1:5)', '2026-12-01T00:00:00.000Z', lib));

  test('the migrations reach the last version and keep the books and positions', () => {
    expect(db.prepare(S.LEXO_VERSIONIN).get().user_version).toBe(S.VERSIONI);
    expect(db.prepare(S.LISTO_LIBRAT).all()).toHaveLength(1);
    expect(db.prepare(S.LISTO_POZICIONET).all()[0].perqind).toBe(0.6);
  });
  test('ideas: added for a book on the shelf, refused for an unknown book or place', () => {
    expect(shto('I1', 'L1', 'zemra')).toBe(1);
    expect(shto('I2', 'XX', 'koka')).toBe(0);
    expect(() => shto('I3', 'L1', 'kemba')).toThrow(/CHECK/);
    expect(shto('I4', 'L1', 'koka')).toBe(1);
    const q = S.listoIdeteSql({ liberId: 'L1', vendi: 'zemra' });
    expect(db.prepare(q.sql).all(...q.parametrat)).toHaveLength(1);
    expect(ndr(db.prepare(S.NDRYSHO_SHENIMIN).run('shënim', 'I1'))).toBe(1);
  });
  test('reviews: insert, update, unknown idea refused, removed with the idea', () => {
    const rr = (id: string, h: number, r: string | null) => ndr(db.prepare(S.RUAJ_RIKUJTIMIN).run(id, h, r, id));
    expect(rr('I1', 1, '2026-12-10T00:00:00.000Z')).toBe(1);
    expect(rr('I1', 2, '2027-01-10T00:00:00.000Z')).toBe(1);
    expect(db.prepare('SELECT hapi FROM rikujtimet WHERE ide_id = ?').get('I1').hapi).toBe(2);
    expect(rr('ZZ', 1, null)).toBe(0);
    expect(db.prepare(S.LISTO_IDETE_PER_RIKUJTIM).all()).toHaveLength(2);
    db.prepare(S.FSHI_IDENE).run('I1');
    expect(db.prepare('SELECT COUNT(*) AS n FROM rikujtimet').get().n).toBe(0);
  });
  test('sessions replace by id; removing a book keeps ideas and sessions', () => {
    const se = (id: string, m: string) => db.prepare(S.RUAJ_SEANCEN).run(id, 'L1', '2026-12-05T10:00:00.000Z', m, 600, 0.3, 0.4, 2);
    se('S1', '2026-12-05T10:10:00.000Z'); se('S1', '2026-12-05T10:12:00.000Z'); se('S2', '2026-12-06T09:00:00.000Z');
    expect(db.prepare(S.LISTO_SEANCAT).all('2026-12-05T00:00:00.000Z')).toHaveLength(2);
    db.prepare(S.FSHI_LIBRIN).run('L1');
    expect(db.prepare('SELECT COUNT(*) AS n FROM idete').get().n).toBe(1);
    expect(db.prepare('SELECT COUNT(*) AS n FROM seancat').get().n).toBe(2);
    expect(db.prepare('SELECT COUNT(*) AS n FROM pozicionet').get().n).toBe(0);
  });
});
