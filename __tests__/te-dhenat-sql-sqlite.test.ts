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
  test('free books (phase 5): migration 4 -> 5 over existing data; two NULLs allowed, a duplicate burimi refused, lookup by burimi', () => {
    const d = new DatabaseSync!(':memory:');
    d.exec(S.NDEZ_CELESAT_E_HUAJ);
    for (let v = 0; v < 4; v++) { d.exec('BEGIN'); d.exec(S.MIGRIMET[v]); d.exec(S.VENDOS_VERSIONIN(v + 1)); d.exec('COMMIT'); }
    d.prepare(S.SHTO_LIBRIN).run('A1', 'Libri im', null, 'pdf', 'librat/A1.bin', null, '2026-11-01T00:00:00.000Z', null);
    d.prepare(S.RUAJ_POZICIONIN).run('A1', 2, null, 0.1, '2026-11-02T00:00:00.000Z');
    // a phone at version 4 also holds the person's own work: an idea with its review, a reading session and an action
    d.prepare(S.SHTO_IDENE).run('J1', 'A1', 'koka', 'Fjali', 2, null, '2026-11-02T00:00:00.000Z', 'A1');
    d.prepare(S.RUAJ_RIKUJTIMIN).run('J1', 1, '2026-11-09T00:00:00.000Z', 'J1');
    d.prepare(S.RUAJ_SEANCEN).run('S1', 'A1', '2026-11-02T10:00:00.000Z', '2026-11-02T10:20:00.000Z', 1200, 0, 0.1, 1);
    d.prepare(S.SHTO_PLANIN).run('P1', 'Ta provoj', null, '2026-11-03T00:00:00.000Z', 'J1');
    const pune = () => ['idete', 'rikujtimet', 'seancat', 'planet'].map((t) => d.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n);
    expect(pune()).toEqual([1, 1, 1, 1]);
    d.exec('BEGIN'); d.exec(S.MIGRIMET[4]); d.exec(S.VENDOS_VERSIONIN(5)); d.exec('COMMIT');
    expect(pune()).toEqual([1, 1, 1, 1]);
    expect(d.prepare(S.LISTO_PLANET).all()[0]).toMatchObject({ id: 'P1', liber_id: 'A1', titulli_librit: 'Libri im' });
    expect(d.prepare(S.LEXO_VERSIONIN).get().user_version).toBe(5);
    // the old book survives, its burimi is NULL, its position is intact
    expect(d.prepare(S.LISTO_LIBRAT).all()).toEqual([expect.objectContaining({ id: 'A1', titulli: 'Libri im', burimi: null })]);
    expect(d.prepare(S.LISTO_POZICIONET).all()).toHaveLength(1);

    // more picked files (burimi NULL): allowed, with or without the column in the statement
    expect(ndr(d.prepare(S.SHTO_LIBRIN).run('A2', 'Tjetri', null, 'epub', 'librat/A2.bin', null, '2026-11-03T00:00:00.000Z', null))).toBe(1);
    const shto = (id: string, burimi: string | null) => ndr(d.prepare(S.SHTO_LIBRIN_ME_BURIM).run(id, 'T ' + id, null, 'epub', `librat/${id}.bin`, null, '2026-12-01T00:00:00.000Z', null, burimi));
    expect(shto('A3', null)).toBe(1);
    expect(shto('A4', null)).toBe(1); // two NULLs side by side
    expect(shto('G1', 'gutenberg:2680')).toBe(1);
    expect(() => shto('G2', 'gutenberg:2680')).toThrow(/UNIQUE/); // the same key again is refused
    expect(shto('G3', 'wikisource:mul:Fjalët e Qiririt')).toBe(1);
    expect(shto('G4', 'Gutenberg:2680')).toBe(1); // keys are compared exactly (the app always builds them the same way)
    expect(d.prepare('SELECT COUNT(*) AS n FROM libra').get().n).toBe(7);

    expect(d.prepare(S.MERR_LIBRIN_NGA_BURIMI).get('gutenberg:2680')).toMatchObject({ id: 'G1', burimi: 'gutenberg:2680' });
    expect(d.prepare(S.MERR_LIBRIN_NGA_BURIMI).get('gutenberg:1')).toBeUndefined();
    expect(d.prepare(S.MERR_LIBRIN_NGA_BURIMI).get('wikisource:mul:Fjalët e Qiririt')).toMatchObject({ id: 'G3' });
    // removing the book frees its key
    d.prepare(S.FSHI_LIBRIN).run('G1');
    expect(shto('G5', 'gutenberg:2680')).toBe(1);
    // the index is partial: the query planner may use it for lookups, and it is declared WHERE burimi IS NOT NULL
    expect(d.prepare("SELECT sql FROM sqlite_master WHERE name = 'libra_burimi'").get().sql).toMatch(/WHERE burimi IS NOT NULL/);
  });
  test('development plan (phase 6): migration 5 -> 6 over a full phase 5 database keeps everything; CHECK, partial unique indexes, join', () => {
    const d = new DatabaseSync!(':memory:');
    d.exec(S.NDEZ_CELESAT_E_HUAJ);
    for (let v = 0; v < 5; v++) { d.exec('BEGIN'); d.exec(S.MIGRIMET[v]); d.exec(S.VENDOS_VERSIONIN(v + 1)); d.exec('COMMIT'); }
    d.prepare(S.SHTO_LIBRIN).run('A1', 'Libri im', null, 'pdf', 'librat/A1.bin', null, '2026-11-01T00:00:00.000Z', null);
    d.prepare(S.SHTO_LIBRIN_ME_BURIM).run('G1', 'Meditations', 'Marcus', 'epub', 'librat/G1.bin', null, '2026-11-02T00:00:00.000Z', null, 'gutenberg:2680');
    d.prepare(S.RUAJ_POZICIONIN).run('A1', 2, null, 0.1, '2026-11-02T00:00:00.000Z');
    d.prepare(S.SHTO_IDENE).run('J1', 'A1', 'koka', 'Fjali', 2, null, '2026-11-02T00:00:00.000Z', 'A1');
    d.prepare(S.RUAJ_RIKUJTIMIN).run('J1', 1, '2026-11-09T00:00:00.000Z', 'J1');
    d.prepare(S.RUAJ_SEANCEN).run('S1', 'A1', '2026-11-02T10:00:00.000Z', '2026-11-02T10:20:00.000Z', 1200, 0, 0.1, 1);
    d.prepare(S.SHTO_PLANIN).run('P1', 'Ta provoj', null, '2026-11-03T00:00:00.000Z', 'J1');
    const pune = () => ['libra', 'pozicionet', 'idete', 'rikujtimet', 'seancat', 'planet'].map((t) => d.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n);
    expect(pune()).toEqual([2, 1, 1, 1, 1, 1]);
    d.exec('BEGIN'); d.exec(S.MIGRIMET[5]); d.exec(S.VENDOS_VERSIONIN(6)); d.exec('COMMIT');
    expect(d.prepare(S.LEXO_VERSIONIN).get().user_version).toBe(6);
    expect(pune()).toEqual([2, 1, 1, 1, 1, 1]);
    expect(d.prepare(S.LISTO_LIBRAT).all().map((r) => r.burimi)).toEqual(expect.arrayContaining([null, 'gutenberg:2680']));
    expect(d.prepare('SELECT COUNT(*) AS n FROM vazot').get().n).toBe(0);
    // no foreign key: the table references nothing
    expect(d.prepare("SELECT sql FROM sqlite_master WHERE name = 'vazot'").get().sql).not.toMatch(/REFERENCES/i);

    const shto = (id: string, fusha: string, liber: string | null, celesi: string | null, shtuar: string, titulli = 'T ' + id) =>
      ndr(d.prepare(S.SHTO_VAZON_PA_LIBER).run(id, fusha, 'qetesia', titulli, null, celesi, shtuar));
    expect(() => shto('X', 'fushe-e-panjohur', null, null, '2026-12-01T00:00:00.000Z')).toThrow(/CHECK/);
    for (const k of ['mendja', 'produktiviteti', 'trupi', 'biznesi', 'njerezit', 'paraja', 'bota']) expect(shto('f-' + k, k, null, null, '2026-12-01T00:00:00.000Z')).toBe(1);
    d.exec("DELETE FROM vazot");

    // inserting with a book: one statement, refused (0 changes) when the book is not on the shelf
    const meLiber = (id: string, liber: string, shtuar: string, celesi: string | null = null) =>
      ndr(d.prepare(S.SHTO_VAZON_ME_LIBER).run(id, 'mendja', 'qetesia', 'Libri ' + id, null, celesi, shtuar, liber));
    expect(meLiber('Z1', 'ska-liber', '2026-12-01T00:00:00.000Z')).toBe(0);
    expect(d.prepare('SELECT COUNT(*) AS n FROM vazot').get().n).toBe(0);
    expect(meLiber('V1', 'A1', '2026-12-02T00:00:00.000Z')).toBe(1);
    expect(d.prepare(S.MERR_VAZON_NGA_LIBRI).get('A1')).toMatchObject({ id: 'V1', liber_id: 'A1' });
    // partial unique index on liber_id: the same book twice is refused, any number of NULL book ids are fine
    expect(() => meLiber('V1b', 'A1', '2026-12-02T00:00:00.000Z')).toThrow(/UNIQUE/);
    expect(shto('N1', 'trupi', null, null, '2026-12-03T00:00:00.000Z')).toBe(1);
    expect(shto('N2', 'trupi', null, null, '2026-12-03T00:00:00.000Z')).toBe(1);
    // partial unique index on celesi_falas
    expect(shto('C1', 'bota', null, 'gutenberg:1342', '2026-12-04T00:00:00.000Z')).toBe(1);
    expect(() => shto('C2', 'bota', null, 'gutenberg:1342', '2026-12-04T00:00:00.000Z')).toThrow(/UNIQUE/);
    expect(d.prepare(S.MERR_VAZON_NGA_CELESI).get('gutenberg:1342')).toMatchObject({ id: 'C1' });
    for (const ix of ['vazot_liber_id', 'vazot_celesi_falas']) expect(d.prepare('SELECT sql FROM sqlite_master WHERE name = ?').get(ix).sql).toMatch(/UNIQUE.*WHERE .* IS NOT NULL/s);
    expect(d.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'vazot' AND name = 'vazot_fusha'").all()).toHaveLength(1);

    // a pot found by its free-book key (no book id) that was then downloaded: the book id is filled; a pot whose book exists keeps its book
    d.prepare(S.SHTO_VAZON_PA_LIBER).run('K1', 'bota', 'natyra', 'Meditations', null, 'gutenberg:2680', '2026-12-05T00:00:00.000Z');
    expect(ndr(d.prepare(S.ZHVENDOS_VAZON).run('mendja', 'kuptimi', 'G1', 'G1', 'K1'))).toBe(1);
    expect(d.prepare(S.MERR_VAZON).get('K1')).toMatchObject({ fusha: 'mendja', nendarja: 'kuptimi', liber_id: 'G1' });
    expect(ndr(d.prepare(S.ZHVENDOS_VAZON).run('trupi', 'gjumi', 'A1', 'A1', 'K1'))).toBe(1);
    expect(d.prepare(S.MERR_VAZON).get('K1')).toMatchObject({ fusha: 'trupi', liber_id: 'G1' }); // G1 is still there: not replaced
    expect(ndr(d.prepare(S.ZHVENDOS_VAZON).run('trupi', 'gjumi', null, null, 'ska'))).toBe(0);
    expect(() => d.prepare(S.ZHVENDOS_VAZON).run('gabim', 'gjumi', null, null, 'K1')).toThrow(/CHECK/);

    // the listing: own book / book by burimi / null, oldest first
    d.exec('DELETE FROM vazot');
    meLiber('L-vet', 'A1', '2026-12-01T00:00:00.000Z');                                  // own book A1
    d.prepare(S.SHTO_VAZON_PA_LIBER).run('L-burim', 'mendja', 'qetesia', 'M', null, 'gutenberg:2680', '2026-12-02T00:00:00.000Z'); // key matches G1
    d.prepare(S.SHTO_VAZON_PA_LIBER).run('L-bosh', 'trupi', 'gjumi', 'B', null, null, '2026-12-03T00:00:00.000Z');
    d.prepare(S.SHTO_VAZON_PA_LIBER).run('L-celes-pa-liber', 'trupi', 'gjumi', 'Q', null, 'gutenberg:99', '2026-12-03T00:00:00.000Z');
    const lista = (f?: string) => { const { sql, parametrat } = S.listoVazotSql(f); return d.prepare(sql).all(...parametrat).map((r) => [r.id, r.l1_id ?? r.l2_id ?? null]); };
    expect(lista()).toEqual([['L-vet', 'A1'], ['L-burim', 'G1'], ['L-bosh', null], ['L-celes-pa-liber', null]]);
    expect(lista('trupi')).toEqual([['L-bosh', null], ['L-celes-pa-liber', null]]);
    // a pot's own book wins over another book that carries its key
    d.prepare(S.SHTO_LIBRIN).run('A2', 'Tjetri', null, 'pdf', 'librat/A2.bin', null, '2026-11-05T00:00:00.000Z', null);
    d.prepare(S.SHTO_LIBRIN_ME_BURIM).run('G3', 'Tre', null, 'epub', 'librat/G3.bin', null, '2026-11-06T00:00:00.000Z', null, 'gutenberg:3');
    expect(meLiber('L-dyfishi', 'A2', '2026-12-04T00:00:00.000Z', 'gutenberg:3')).toBe(1);
    expect(lista().pop()).toEqual(['L-dyfishi', 'A2']);

    // removing a book leaves its pot; the listing then falls back to the key, or null
    d.prepare(S.FSHI_LIBRIN).run('A1');
    expect(d.prepare("SELECT COUNT(*) AS n FROM vazot WHERE id = 'L-vet'").get().n).toBe(1);
    expect(lista().slice(0, 2)).toEqual([['L-vet', null], ['L-burim', 'G1']]);
    d.prepare(S.FSHI_LIBRIN).run('G1');
    expect(lista().slice(0, 2)).toEqual([['L-vet', null], ['L-burim', null]]);
    expect(d.prepare('SELECT COUNT(*) AS n FROM vazot').get().n).toBe(5);
    // removing a pot removes only the pot; an unknown id is not an error
    expect(ndr(d.prepare(S.FSHI_VAZON).run('L-bosh'))).toBe(1);
    expect(ndr(d.prepare(S.FSHI_VAZON).run('L-bosh'))).toBe(0);

    // shenoTeLexuar: sets and clears libra.mbaruar; an unknown book changes nothing
    d.prepare(S.SHTO_LIBRIN).run('R1', 'Lexuar', null, 'pdf', 'librat/R1.bin', null, '2026-11-01T00:00:00.000Z', null);
    expect(ndr(d.prepare(S.SHENO_TE_LEXUAR).run('2026-12-06T10:00:00.000Z', 'R1'))).toBe(1);
    expect(d.prepare(S.MERR_LIBRIN).get('R1').mbaruar).toBe('2026-12-06T10:00:00.000Z');
    expect(ndr(d.prepare(S.SHENO_TE_LEXUAR).run(null, 'R1'))).toBe(1);
    expect(d.prepare(S.MERR_LIBRIN).get('R1').mbaruar).toBeNull();
    expect(ndr(d.prepare(S.SHENO_TE_LEXUAR).run('2026-12-06T10:00:00.000Z', 'ska'))).toBe(0);

    // the pot's copy (rule 37): the column exists, a new pot copies the book's mark, and SHENO_TE_LEXUAR_VAZON reaches the pot by book id or by key
    expect(d.prepare("SELECT name FROM pragma_table_info('vazot') WHERE name = 'mbaruar'").all()).toHaveLength(1);
    const kur = '2026-12-06T10:00:00.000Z';
    d.prepare(S.SHTO_LIBRIN_ME_BURIM).run('R2', 'Me celes', null, 'epub', 'librat/R2.bin', null, '2026-11-01T00:00:00.000Z', kur, 'gutenberg:77');
    expect(ndr(d.prepare(S.SHTO_VAZON_ME_LIBER).run('VR2', 'mendja', 'qetesia', 'Me celes', null, 'gutenberg:77', '2026-12-07T00:00:00.000Z', 'R2'))).toBe(1);
    expect(d.prepare(S.MERR_VAZON).get('VR2').mbaruar).toBe(kur); // copied from the book in the same statement
    expect(ndr(d.prepare(S.SHENO_TE_LEXUAR).run(null, 'R2'))).toBe(1);
    expect(ndr(d.prepare(S.SHENO_TE_LEXUAR_VAZON).run(null, 'R2', 'R2'))).toBe(1);
    expect(d.prepare(S.MERR_VAZON).get('VR2').mbaruar).toBeNull();
    // a pot with only the key (its book was removed and downloaded again as R4) is reached through the book's burimi; an unrelated pot is not
    d.prepare(S.FSHI_VAZON).run('VR2');
    d.prepare(S.SHTO_VAZON_PA_LIBER).run('VK', 'bota', 'natyra', 'Vetem celes', null, 'gutenberg:77', '2026-12-08T00:00:00.000Z');
    d.prepare(S.SHTO_VAZON_PA_LIBER).run('VT', 'bota', 'natyra', 'Tjeter', null, null, '2026-12-08T00:00:00.000Z');
    d.prepare(S.SHTO_LIBRIN).run('R3', 'Pa pot', null, 'pdf', 'librat/R3.bin', null, '2026-11-01T00:00:00.000Z', null);
    expect(ndr(d.prepare(S.SHENO_TE_LEXUAR_VAZON).run(kur, 'R3', 'R3'))).toBe(0); // a book with a null burimi never matches a pot with a null key
    expect(ndr(d.prepare(S.SHENO_TE_LEXUAR_VAZON).run(kur, 'R2', 'R2'))).toBe(1);
    expect(d.prepare(S.MERR_VAZON).get('VK').mbaruar).toBe(kur);
    expect(d.prepare(S.MERR_VAZON).get('VT').mbaruar).toBeNull();
  });
});
nese('SQL-i i fazës 7 në SQLite të vërtetë', () => {
  test('HIQ_SKEDARIN clears only the file it was told about', () => {
    const d = new DatabaseSync!(':memory:');
    d.exec('CREATE TABLE libra (id TEXT PRIMARY KEY, skedari TEXT)');
    d.prepare('INSERT INTO libra VALUES (?, ?)').run('a', 'librat/a.pdf');
    d.prepare(S.HIQ_SKEDARIN).run('a', 'librat/tjeter.pdf');
    expect(d.prepare('SELECT skedari FROM libra').get().skedari).toBe('librat/a.pdf');
    d.prepare(S.HIQ_SKEDARIN).run('a', 'librat/a.pdf');
    expect(d.prepare('SELECT skedari FROM libra').get().skedari).toBeNull();
  });
  let d: Db;
  beforeEach(() => {
    d = new DatabaseSync!(':memory:');
    d.exec(S.NDEZ_CELESAT_E_HUAJ);
    for (let v = 0; v < S.VERSIONI; v++) { d.exec('BEGIN'); d.exec(S.MIGRIMET[v]); d.exec(S.VENDOS_VERSIONIN(v + 1)); d.exec('COMMIT'); }
  });
  const nr = (t: string) => d.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;

  test('no new migration: the version stays 6; preferences are one row of cilesimet next to the reading look and the goal', () => {
    expect(S.VERSIONI).toBe(6);
    d.prepare(S.RUAJ_CILESIMET).run(S.CELESI_LEXIMI, '{}');
    d.prepare(S.RUAJ_CILESIMET).run(S.CELESI_QELLIMI, '30');
    d.prepare(S.RUAJ_CILESIMET).run(S.CELESI_PREFERENCAT, '{"a":1}');
    d.prepare(S.RUAJ_CILESIMET).run(S.CELESI_PREFERENCAT, '{"a":2}');
    expect(d.prepare(S.MERR_CILESIMET).get(S.CELESI_PREFERENCAT)).toEqual({ vlera: '{"a":2}' });
    expect(nr('cilesimet')).toBe(3);
  });

  test('restore statements add rows and never replace: a second row with the same id is refused, nothing changes', () => {
    d.prepare(S.SHTO_LIBRIN_NGA_KOPJA).run('L1', 'Libri', null, 'epub', null, '2026-12-01T00:00:00.000Z', null, 'gutenberg:1');
    expect(d.prepare(S.MERR_LIBRIN).get('L1')).toMatchObject({ id: 'L1', skedari: null, burimi: 'gutenberg:1' });
    expect(() => d.prepare(S.SHTO_LIBRIN_NGA_KOPJA).run('L1', 'Tjeter', null, 'pdf', null, '2026-12-02T00:00:00.000Z', null, null)).toThrow(/UNIQUE/);
    expect(() => d.prepare(S.SHTO_LIBRIN_NGA_KOPJA).run('L2', 'Tjeter', null, 'epub', null, '2026-12-02T00:00:00.000Z', null, 'gutenberg:1')).toThrow(/UNIQUE/); // the burimi index
    expect(d.prepare(S.MERR_LIBRIN).get('L1')).toMatchObject({ titulli: 'Libri', lloji: 'epub' });
    d.prepare(S.SHTO_POZICIONIN_NGA_KOPJA).run('L1', null, 'cfi', 0.5, '2026-12-01T00:00:00.000Z');
    expect(() => d.prepare(S.SHTO_POZICIONIN_NGA_KOPJA).run('L1', null, 'tjeter', 0.9, '2026-12-02T00:00:00.000Z')).toThrow(/UNIQUE/);
    expect(() => d.prepare(S.SHTO_POZICIONIN_NGA_KOPJA).run('ska', null, 'x', 0.1, '2026-12-02T00:00:00.000Z')).toThrow(/FOREIGN/); // a position needs its book
    d.prepare(S.SHTO_IDENE_NGA_KOPJA).run('I1', 'ska-liber', 'koka', 'Fjali', 'shenim', 3, null, '2026-12-01T00:00:00.000Z'); // an idea outlives its book
    expect(() => d.prepare(S.SHTO_IDENE_NGA_KOPJA).run('I1', 'L1', 'koka', 'Tjeter', null, null, null, '2026-12-01T00:00:00.000Z')).toThrow(/UNIQUE/);
    expect(() => d.prepare(S.SHTO_IDENE_NGA_KOPJA).run('I2', 'L1', 'shpirti', 'x', null, null, null, '2026-12-01T00:00:00.000Z')).toThrow(/CHECK/);
    d.prepare(S.SHTO_RIKUJTIMIN_NGA_KOPJA).run('I1', 2, null);
    expect(() => d.prepare(S.SHTO_RIKUJTIMIN_NGA_KOPJA).run('I1', 3, null)).toThrow(/UNIQUE/);
    expect(() => d.prepare(S.SHTO_RIKUJTIMIN_NGA_KOPJA).run('I9', 7, null)).toThrow(/CHECK/);
    d.prepare(S.SHTO_SEANCEN_NGA_KOPJA).run('S1', 'L1', '2026-12-01T10:00:00.000Z', '2026-12-01T10:20:00.000Z', 1200, 0, 0.1, 1);
    expect(() => d.prepare(S.SHTO_SEANCEN_NGA_KOPJA).run('S1', 'L1', 'a', 'b', 5, 0, 0, 0)).toThrow(/UNIQUE/);
    d.prepare(S.SHTO_PLANIN_NGA_KOPJA).run('P1', 'ide-qe-nuk-ka', 'L1', 'Veprim', null, null, null, '2026-12-01T00:00:00.000Z'); // an action may point to a missing idea
    expect(() => d.prepare(S.SHTO_PLANIN_NGA_KOPJA).run('P1', 'x', 'L1', 'Tjeter', null, null, null, '2026-12-01T00:00:00.000Z')).toThrow(/UNIQUE/);
    d.prepare(S.SHTO_VAZON_NGA_KOPJA).run('V1', 'mendja', 'qetesia', 'L1', 'Libri', null, 'gutenberg:1', '2026-12-01T00:00:00.000Z', null);
    expect(() => d.prepare(S.SHTO_VAZON_NGA_KOPJA).run('V2', 'bota', 'natyra', 'L1', 'Libri', null, null, '2026-12-01T00:00:00.000Z', null)).toThrow(/UNIQUE/); // one pot per book (rule 36)
    expect(() => d.prepare(S.SHTO_VAZON_NGA_KOPJA).run('V3', 'bota', 'natyra', null, 'Libri', null, 'gutenberg:1', '2026-12-01T00:00:00.000Z', null)).toThrow(/UNIQUE/);
    expect([nr('libra'), nr('pozicionet'), nr('idete'), nr('rikujtimet'), nr('seancat'), nr('planet'), nr('vazot')]).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  test('a rollback after some of the INSERTs leaves the database as it was', () => {
    d.prepare(S.SHTO_LIBRIN).run('E1', 'Ekzistuese', null, 'pdf', 'librat/E1.bin', null, '2026-11-01T00:00:00.000Z', null);
    d.exec('BEGIN');
    d.prepare(S.SHTO_LIBRIN_NGA_KOPJA).run('L1', 'Libri', null, 'epub', null, '2026-12-01T00:00:00.000Z', null, null);
    d.prepare(S.SHTO_IDENE_NGA_KOPJA).run('I1', 'L1', 'koka', 'Fjali', null, null, null, '2026-12-01T00:00:00.000Z');
    expect(() => d.prepare(S.SHTO_SEANCEN_NGA_KOPJA).run('S1', 'L1', 'a', 'b', 5, 0, 0, null)).toThrow(/NOT NULL/);
    d.exec('ROLLBACK');
    expect([nr('libra'), nr('idete'), nr('seancat')]).toEqual([1, 0, 0]);
  });

  test('VENDOS_SKEDARIN fills a missing file once: 0 changes for an unknown book or a book that has a file', () => {
    d.prepare(S.SHTO_LIBRIN_NGA_KOPJA).run('L1', 'Libri', null, 'epub', null, '2026-12-01T00:00:00.000Z', null, null);
    expect(Number(d.prepare(S.VENDOS_SKEDARIN).run('librat/L1.bin', 'L1').changes)).toBe(1);
    expect(Number(d.prepare(S.VENDOS_SKEDARIN).run('librat/tjeter.bin', 'L1').changes)).toBe(0);
    expect(Number(d.prepare(S.VENDOS_SKEDARIN).run('librat/x.bin', 'ska').changes)).toBe(0);
    expect(d.prepare(S.MERR_LIBRIN).get('L1')).toMatchObject({ skedari: 'librat/L1.bin' });
  });

  test('the full-table reads give the columns the backup needs', () => {
    d.prepare(S.SHTO_LIBRIN_NGA_KOPJA).run('L1', 'Libri', 'A', 'pdf', null, '2026-12-01T00:00:00.000Z', null, null);
    d.prepare(S.SHTO_IDENE_NGA_KOPJA).run('I1', 'L1', 'duart', 'Fjali', null, null, null, '2026-12-01T00:00:00.000Z');
    d.prepare(S.SHTO_PLANIN_NGA_KOPJA).run('P1', 'I1', 'L1', 'Veprim', null, null, null, '2026-12-01T00:00:00.000Z');
    expect(d.prepare(S.LISTO_LIBRAT).all()).toMatchObject([{ id: 'L1', titulli: 'Libri', autori: 'A', lloji: 'pdf', mbaruar: null, burimi: null }]);
    expect(d.prepare(S.LISTO_IDETE_E_PLOTA).all()[0]).toMatchObject({ id: 'I1', liber_id: 'L1', vendi: 'duart' });
    expect(d.prepare(S.LISTO_PLANET_E_PLOTA).all()[0]).toMatchObject({ id: 'P1', liber_id: 'L1', krijuar: '2026-12-01T00:00:00.000Z' });
    expect(d.prepare(S.LISTO_VAZOT_E_PLOTA).all()).toEqual([]);
  });
});
