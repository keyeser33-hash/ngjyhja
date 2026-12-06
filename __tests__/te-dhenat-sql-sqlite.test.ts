// Runs the phone store's real SQL against a real SQLite (Node's built-in node:sqlite), not only as text:
// migrations step by step over existing data, every phase 2-4 write, the trigger and the refusals.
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
  test('actions (phase 4): migration over existing data, refused for an unknown idea, UPDATEs change counts, LEFT JOIN survives removals', () => {
    // A separate database walked 0 -> 3 with data, then migrated 3 -> 4.
    const d = new DatabaseSync!(':memory:');
    d.exec(S.NDEZ_CELESAT_E_HUAJ);
    for (let v = 0; v < 3; v++) { d.exec('BEGIN'); d.exec(S.MIGRIMET[v]); d.exec(S.VENDOS_VERSIONIN(v + 1)); d.exec('COMMIT'); }
    d.prepare(S.SHTO_LIBRIN).run('B1', 'Rruga', null, 'pdf', 'librat/B1.bin', null, '2026-11-01T00:00:00.000Z', null);
    d.prepare(S.SHTO_IDENE).run('J1', 'B1', 'duart', 'Fjali', null, null, '2026-12-01T00:00:00.000Z', 'B1');
    d.prepare(S.RUAJ_RIKUJTIMIN).run('J1', 1, '2026-12-10T00:00:00.000Z', 'J1');
    d.prepare(S.RUAJ_SEANCEN).run('S1', 'B1', '2026-12-05T10:00:00.000Z', '2026-12-05T10:10:00.000Z', 600, 0.1, 0.2, 1);
    d.exec('BEGIN'); d.exec(S.MIGRIMET[3]); d.exec(S.VENDOS_VERSIONIN(4)); d.exec('COMMIT');
    expect(d.prepare(S.LEXO_VERSIONIN).get().user_version).toBe(4);
    expect(d.prepare(S.LISTO_LIBRAT).all()).toHaveLength(1);
    expect(d.prepare('SELECT COUNT(*) AS n FROM idete').get().n).toBe(1);
    expect(d.prepare('SELECT COUNT(*) AS n FROM rikujtimet').get().n).toBe(1);
    expect(d.prepare('SELECT COUNT(*) AS n FROM seancat').get().n).toBe(1);
    expect(d.prepare(S.LISTO_PLANET).all()).toEqual([]);

    const shtoP = (id: string, ide: string, krijuar: string) => ndr(d.prepare(S.SHTO_PLANIN).run(id, 'Thirr', null, krijuar, ide));
    expect(shtoP('P1', 'J1', '2026-12-02T00:00:00.000Z')).toBe(1);
    expect(shtoP('P2', 'J1', '2026-12-03T00:00:00.000Z')).toBe(1);
    expect(shtoP('P3', 'J1', '2026-12-03T00:00:00.000Z')).toBe(1);
    expect(shtoP('PX', 'ZZ', '2026-12-04T00:00:00.000Z')).toBe(0); // unknown idea refused
    expect(d.prepare(S.LISTO_PLANET).all().map((r) => r.id)).toEqual(['P2', 'P3', 'P1']); // newest first, ties by id
    expect(d.prepare(S.NUMERO_PLANET_E_KRYERA).get().n).toBe(0);

    expect(ndr(d.prepare(S.SHENO_KRYER).run('2026-12-06T08:00:00.000Z', 'P1'))).toBe(1);
    expect(ndr(d.prepare(S.RUAJ_SI_SHKOI).run('mirë', 'P1'))).toBe(1);
    expect(ndr(d.prepare(S.SHENO_KRYER).run(null, 'ZZ'))).toBe(0);
    expect(d.prepare(S.NUMERO_PLANET_E_KRYERA).get().n).toBe(1);
    expect(ndr(d.prepare(S.NDRYSHO_PLANIN).run('Shkruaj', '2026-12-09T22:59:59.999Z', 'P2'))).toBe(1);
    expect(ndr(d.prepare(S.NDRYSHO_PLANIN).run('x', null, 'ZZ'))).toBe(0);
    expect(ndr(d.prepare(S.SHENO_KRYER).run(null, 'P1'))).toBe(1); // reopen keeps si_shkoi
    expect(d.prepare('SELECT si_shkoi, kryer FROM planet WHERE id = ?').get('P1')).toMatchObject({ si_shkoi: 'mirë', kryer: null });
    expect(d.prepare(S.NUMERO_PLANET_E_KRYERA).get().n).toBe(0);

    let rr = d.prepare(S.LISTO_PLANET).all();
    expect(rr[0]).toMatchObject({ i_id: 'J1', i_liber_id: 'B1', liber_id: 'B1', titulli_librit: 'Rruga' }); // liber_id filled from the idea at insert
    d.prepare(S.FSHI_LIBRIN).run('B1'); // book removed: the idea and actions stay, title is NULL
    rr = d.prepare(S.LISTO_PLANET).all();
    expect(rr).toHaveLength(3);
    expect(rr[0]).toMatchObject({ i_id: 'J1', i_liber_id: 'B1', liber_id: 'B1', titulli_librit: null });
    d.prepare(S.FSHI_IDENE).run('J1'); // idea removed: the actions stay, idea columns are NULL
    rr = d.prepare(S.LISTO_PLANET).all();
    expect(rr).toHaveLength(3);
    expect(rr[0]).toMatchObject({ i_id: null, i_liber_id: null, liber_id: 'B1', titulli_librit: null }); // the action keeps its book id
    expect(ndr(d.prepare(S.FSHI_PLANIN).run('P2'))).toBe(1);
    expect(d.prepare(S.LISTO_PLANET).all()).toHaveLength(2);
  });

  test('actions: removing the idea keeps the book id and the join still finds the book on the shelf', () => {
    const d = new DatabaseSync!(':memory:');
    for (let v = 0; v < S.VERSIONI; v++) { d.exec('BEGIN'); d.exec(S.MIGRIMET[v]); d.exec(S.VENDOS_VERSIONIN(v + 1)); d.exec('COMMIT'); }
    d.prepare(S.SHTO_LIBRIN).run('B1', 'Rruga', null, 'pdf', 'librat/B1.bin', null, '2026-11-01T00:00:00.000Z', null);
    d.prepare(S.SHTO_IDENE).run('J1', 'B1', 'duart', 'Fjali', null, null, '2026-12-01T00:00:00.000Z', 'B1');
    expect(ndr(d.prepare(S.SHTO_PLANIN).run('P1', 'Thirr', null, '2026-12-02T00:00:00.000Z', 'J1'))).toBe(1);
    expect(d.prepare('SELECT liber_id FROM planet WHERE id = ?').get('P1').liber_id).toBe('B1');
    expect(ndr(d.prepare(S.SHTO_PLANIN).run('PX', 'x', null, '2026-12-02T00:00:00.000Z', 'ZZ'))).toBe(0);
    d.prepare(S.FSHI_IDENE).run('J1');
    expect(d.prepare(S.LISTO_PLANET).all()[0]).toMatchObject({ i_id: null, liber_id: 'B1', titulli_librit: 'Rruga' });
  });
});