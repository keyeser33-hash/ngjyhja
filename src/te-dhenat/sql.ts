// All SQL of the phone store lives here. The version is the SQLite `user_version` pragma; MIGRIMET[i] takes the database from version i to i+1.
export const EMRI_DB = 'ngjyhja.db';
/** Where expo-sqlite keeps it, inside the document folder (SQLiteModule.kt and SQLiteModule.swift of the installed version). */
export const DOSJA_E_BAZES = 'SQLite';
/** The copy kept aside before an upgrade (rule 138), next to the database; the number is the version it was copied at. */
export const emriIKopjesAnash = (versioni: number) => `ngjyhja-anash-v${Math.trunc(versioni)}.db`;
export const KOPJA_ANASH = /^ngjyhja-anash-v\d+\.db$/;
/** One whole, consistent database in a new file. Not inside a transaction. */
export const KOPJO_ANASH = (shtegu: string) => `VACUUM INTO '${shtegu.replace(/'/g, "''")}'`;

export const MIGRIMET: readonly string[] = [
  // 0 -> 1
  `CREATE TABLE libra (
     id TEXT PRIMARY KEY NOT NULL,
     titulli TEXT NOT NULL,
     autori TEXT,
     lloji TEXT NOT NULL,
     skedari TEXT,
     faqe_gjithsej INTEGER,
     shtuar TEXT NOT NULL,
     mbaruar TEXT
   );
   CREATE TABLE pozicionet (
     liber_id TEXT PRIMARY KEY NOT NULL REFERENCES libra(id) ON DELETE CASCADE,
     faqja INTEGER,
     cfi TEXT,
     perqind REAL NOT NULL,
     ndryshuar TEXT NOT NULL
   );
   CREATE TABLE cilesimet (
     celesi TEXT PRIMARY KEY NOT NULL,
     vlera TEXT NOT NULL
   );`,
  // 1 -> 2. No foreign key to libra on purpose: removing a book keeps its ideas (contract rule 19).
  `CREATE TABLE idete (
     id TEXT PRIMARY KEY NOT NULL,
     liber_id TEXT NOT NULL,
     vendi TEXT NOT NULL CHECK (vendi IN ('koka','zemra','barku','duart')),
     teksti TEXT NOT NULL,
     shenimi TEXT,
     faqja INTEGER,
     cfi TEXT,
     kapur TEXT NOT NULL
   );
   CREATE INDEX idete_kapur ON idete (kapur);
   CREATE INDEX idete_liber_id ON idete (liber_id);`,
  // 2 -> 3: reviews and reading sessions. No foreign keys: sessions outlive a removed book. The trigger removes an idea's review with it,
  // so removing an idea stays one statement.
  `CREATE TABLE rikujtimet (
     ide_id TEXT PRIMARY KEY NOT NULL,
     hapi INTEGER NOT NULL CHECK (hapi BETWEEN 0 AND 4),
     radha_tjeter TEXT
   );
   CREATE TABLE seancat (
     id TEXT PRIMARY KEY NOT NULL,
     liber_id TEXT NOT NULL,
     filloi TEXT NOT NULL,
     mbaroi TEXT NOT NULL,
     sekonda INTEGER NOT NULL,
     nga_perqind REAL NOT NULL,
     deri_perqind REAL NOT NULL,
     ide INTEGER NOT NULL
   );
   CREATE INDEX seancat_mbaroi ON seancat (mbaroi);
   CREATE TRIGGER idete_fshi_rikujtimin AFTER DELETE ON idete
   BEGIN
     DELETE FROM rikujtimet WHERE ide_id = OLD.id;
   END;`,
  // 3 -> 4: actions. No foreign keys and no trigger: removing an idea or a book keeps its actions (contract rule 28).
  `CREATE TABLE planet (
     id TEXT PRIMARY KEY NOT NULL,
     ide_id TEXT NOT NULL,
     liber_id TEXT NOT NULL,
     veprimi TEXT NOT NULL,
     afati TEXT,
     kryer TEXT,
     si_shkoi TEXT,
     krijuar TEXT NOT NULL
   );
   CREATE INDEX planet_ide_id ON planet (ide_id);
   CREATE INDEX planet_liber_id ON planet (liber_id);`,
  // 4 -> 5: free books. `burimi` is the free book's key; NULL for a file the user picked. The unique index covers only non-null values,
  // so any number of picked files may stay NULL while one downloaded book can never be stored twice.
  `ALTER TABLE libra ADD COLUMN burimi TEXT;
   CREATE UNIQUE INDEX libra_burimi ON libra (burimi) WHERE burimi IS NOT NULL;`,
  // 5 -> 6: the development plan. A pot is a book (or a title) in a field. NO foreign key to libra: a pot outlives its book (contract rule 37),
  // and removing a book never touches this table. liber_id and celesi_falas are each unique when present (one pot per book, rule 36).
  `CREATE TABLE vazot (
     id TEXT PRIMARY KEY NOT NULL,
     fusha TEXT NOT NULL CHECK (fusha IN ('mendja','produktiviteti','trupi','biznesi','njerezit','paraja','bota')),
     nendarja TEXT NOT NULL,
     liber_id TEXT,
     titulli TEXT NOT NULL,
     autori TEXT,
     celesi_falas TEXT,
     shtuar TEXT NOT NULL,
     mbaruar TEXT
   );
   CREATE UNIQUE INDEX vazot_liber_id ON vazot (liber_id) WHERE liber_id IS NOT NULL;
   CREATE UNIQUE INDEX vazot_celesi_falas ON vazot (celesi_falas) WHERE celesi_falas IS NOT NULL;
   CREATE INDEX vazot_fusha ON vazot (fusha);`,
];
export const VERSIONI = MIGRIMET.length;

export const LEXO_VERSIONIN = 'PRAGMA user_version';
export const VENDOS_VERSIONIN = (n: number) => `PRAGMA user_version = ${Math.trunc(n)}`;
export const NDEZ_CELESAT_E_HUAJ = 'PRAGMA foreign_keys = ON';
/** A write that meets another connection's transaction waits up to this long before it fails (set on every connection, also the ones of exclusive transactions). */
export const KOHA_PRITJES = 'PRAGMA busy_timeout = 5000';
/** Writes nothing, but starts the write lock: an exclusive transaction that will write takes it before it reads. */
export const PRENO_SHKRIMIN = 'DELETE FROM cilesimet WHERE 1 = 0';

export const LISTO_LIBRAT = `SELECT * FROM libra`;
export const LISTO_POZICIONET = `SELECT * FROM pozicionet`;
export const MERR_LIBRIN = `SELECT * FROM libra WHERE id = ?`;
export const SHTO_LIBRIN = `INSERT INTO libra (id, titulli, autori, lloji, skedari, faqe_gjithsej, shtuar, mbaruar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
/** Phase 5: a downloaded book. One statement; the unique index refuses a second book with the same burimi. */
export const SHTO_LIBRIN_ME_BURIM = `INSERT INTO libra (id, titulli, autori, lloji, skedari, faqe_gjithsej, shtuar, mbaruar, burimi) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
export const MERR_LIBRIN_NGA_BURIMI = `SELECT * FROM libra WHERE burimi = ?`;
export const FSHI_LIBRIN = `DELETE FROM libra WHERE id = ?`;
/** Together with FSHI_LIBRIN: ON DELETE CASCADE works only where foreign_keys is on, and in an exclusive transaction it is not. */
export const FSHI_POZICIONIN = `DELETE FROM pozicionet WHERE liber_id = ?`;
export const MERR_POZICIONIN = `SELECT * FROM pozicionet WHERE liber_id = ?`;
export const RUAJ_POZICIONIN = `INSERT INTO pozicionet (liber_id, faqja, cfi, perqind, ndryshuar) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(liber_id) DO UPDATE SET faqja = excluded.faqja, cfi = excluded.cfi, perqind = excluded.perqind, ndryshuar = excluded.ndryshuar`;
export const MERR_CILESIMET = `SELECT vlera FROM cilesimet WHERE celesi = ?`;
export const RUAJ_CILESIMET = `INSERT INTO cilesimet (celesi, vlera) VALUES (?, ?) ON CONFLICT(celesi) DO UPDATE SET vlera = excluded.vlera`;
export const CELESI_LEXIMI = 'leximi';

// Phase 2. Each write is one statement (lesson 18). The insert checks the book inside the same statement.
export const SHTO_IDENE = `INSERT INTO idete (id, liber_id, vendi, teksti, shenimi, faqja, cfi, kapur)
  SELECT ?, ?, ?, ?, NULL, ?, ?, ? WHERE EXISTS (SELECT 1 FROM libra WHERE id = ?)`;
export const MERR_IDENE = `SELECT * FROM idete WHERE id = ?`;
export const NUMERO_IDETE_E_LIBRAVE = `SELECT liber_id, vendi, COUNT(*) AS n, MAX(kapur) AS e_fundit FROM idete GROUP BY liber_id, vendi`;
export const NDRYSHO_SHENIMIN = `UPDATE idete SET shenimi = ? WHERE id = ?`;
export const FSHI_IDENE = `DELETE FROM idete WHERE id = ?`;
/** Ideas with the book title (NULL when the book is gone), newest first, ties by id. Filters are bound parameters. */
export function listoIdeteSql(f: { liberId?: string; vendi?: string }): { sql: string; parametrat: string[] } {
  const kushtet: string[] = [];
  const parametrat: string[] = [];
  if (f.liberId !== undefined) { kushtet.push('i.liber_id = ?'); parametrat.push(f.liberId); }
  if (f.vendi !== undefined) { kushtet.push('i.vendi = ?'); parametrat.push(f.vendi); }
  const ku = kushtet.length ? ` WHERE ${kushtet.join(' AND ')}` : '';
  return {
    sql: `SELECT i.*, l.titulli AS titulli_librit, l.autori AS autori_librit FROM idete i LEFT JOIN libra l ON l.id = i.liber_id${ku} ORDER BY i.kapur DESC, i.id ASC`,
    parametrat,
  };
}

// Phase 3. Each write is one statement.
/** Every idea with its book title and its review row (r_ide_id is NULL when it has none). Due/next are computed in JS (logjika.llogaritRikujtimet). */
export const LISTO_IDETE_PER_RIKUJTIM = `SELECT i.*, l.titulli AS titulli_librit, r.ide_id AS r_ide_id, r.hapi AS r_hapi, r.radha_tjeter AS r_radha_tjeter
  FROM idete i LEFT JOIN rikujtimet r ON r.ide_id = i.id LEFT JOIN libra l ON l.id = i.liber_id`;
export const RUAJ_RIKUJTIMIN = `INSERT INTO rikujtimet (ide_id, hapi, radha_tjeter)
  SELECT ?, ?, ? WHERE EXISTS (SELECT 1 FROM idete WHERE id = ?)
  ON CONFLICT(ide_id) DO UPDATE SET hapi = excluded.hapi, radha_tjeter = excluded.radha_tjeter`;
export const RUAJ_SEANCEN = `INSERT OR REPLACE INTO seancat (id, liber_id, filloi, mbaroi, sekonda, nga_perqind, deri_perqind, ide) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
/** Sessions that ended at or after ?, oldest first (ISO UTC strings sort as times). */
export const LISTO_SEANCAT = `SELECT * FROM seancat WHERE mbaroi >= ? ORDER BY mbaroi ASC, id ASC`;
export const CELESI_QELLIMI = 'qellimi';

// Phase 4. Each write is one statement. The insert checks the idea inside the same statement.
export const SHTO_PLANIN = `INSERT INTO planet (id, ide_id, liber_id, veprimi, afati, kryer, si_shkoi, krijuar)
  SELECT ?, i.id, i.liber_id, ?, ?, NULL, NULL, ? FROM idete i WHERE i.id = ?`;
export const NDRYSHO_PLANIN = `UPDATE planet SET veprimi = ?, afati = ? WHERE id = ?`;
export const SHENO_KRYER = `UPDATE planet SET kryer = ? WHERE id = ?`;
export const RUAJ_SI_SHKOI = `UPDATE planet SET si_shkoi = ? WHERE id = ?`;
export const FSHI_PLANIN = `DELETE FROM planet WHERE id = ?`;
export const NUMERO_PLANET_E_KRYERA = `SELECT COUNT(*) AS n FROM planet WHERE kryer IS NOT NULL`;
/** Actions with their idea (i_* are NULL when the idea is gone) and the title of the book stored on the action (NULL when the book is gone), newest first, ties by id. */
export const LISTO_PLANET = `SELECT p.*, i.id AS i_id, i.liber_id AS i_liber_id, i.vendi AS i_vendi, i.teksti AS i_teksti, i.shenimi AS i_shenimi,
  i.faqja AS i_faqja, i.cfi AS i_cfi, i.kapur AS i_kapur, l.titulli AS titulli_librit
  FROM planet p LEFT JOIN idete i ON i.id = p.ide_id LEFT JOIN libra l ON l.id = p.liber_id
  ORDER BY p.krijuar DESC, p.id ASC`;

// Phase 6. Each write is one statement.
export const MERR_VAZON = `SELECT * FROM vazot WHERE id = ?`;
export const MERR_VAZON_NGA_LIBRI = `SELECT * FROM vazot WHERE liber_id = ?`;
export const MERR_VAZON_NGA_CELESI = `SELECT * FROM vazot WHERE celesi_falas = ?`;
/** Inserts only when the book is on the shelf: the book id is read from `libra` in the same statement (0 changes = unknown book). Last parameter: the book id. */
export const SHTO_VAZON_ME_LIBER = `INSERT INTO vazot (id, fusha, nendarja, liber_id, titulli, autori, celesi_falas, shtuar, mbaruar)
  SELECT ?, ?, ?, l.id, ?, ?, ?, ?, l.mbaruar FROM libra l WHERE l.id = ?`;
export const SHTO_VAZON_PA_LIBER = `INSERT INTO vazot (id, fusha, nendarja, liber_id, titulli, autori, celesi_falas, shtuar, mbaruar) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, NULL)`;
/** Rule 208: a pot gets its book, or its own name corrected. Parameters: fusha, nendarja, liber_id, titulli, autori, celesi_falas, mbaruar, id. */
export const NDRYSHO_VAZON = `UPDATE vazot SET fusha = ?, nendarja = ?, liber_id = ?, titulli = ?, autori = ?, celesi_falas = ?, mbaruar = ? WHERE id = ?`;
/** Moves a pot. Parameters: fusha, nendarja, new book id (or NULL), new book id again, id. The book id is filled only when the pot has none
 *  or its book is gone (a pot found by its free-book key, then downloaded). A CHECK failure means an unknown field. */
export const ZHVENDOS_VAZON = `UPDATE vazot SET fusha = ?, nendarja = ?,
  liber_id = CASE WHEN ? IS NOT NULL AND (liber_id IS NULL OR NOT EXISTS (SELECT 1 FROM libra WHERE libra.id = vazot.liber_id)) THEN ? ELSE liber_id END
  WHERE id = ?`;
export const FSHI_VAZON = `DELETE FROM vazot WHERE id = ?`;
export const SHENO_TE_LEXUAR = `UPDATE libra SET mbaruar = ? WHERE id = ?`;
/** The pot's copy of the mark (rule 37): the pot of this book (by id) or the pot with the book's free-book key. Parameters: kur, book id, book id. */
export const SHENO_TE_LEXUAR_VAZON = `UPDATE vazot SET mbaruar = ? WHERE liber_id = ?
  OR (celesi_falas IS NOT NULL AND celesi_falas = (SELECT burimi FROM libra WHERE id = ?))`;
/** Pots oldest first with the book each stands for: l1 = its own book if still on the shelf, l2 = the book whose burimi is its key.
 *  The caller picks `COALESCE(l1_id, l2_id)`. The filter on the field is a bound parameter. */
export function listoVazotSql(fusha?: string): { sql: string; parametrat: string[] } {
  return {
    sql: `SELECT v.*, l1.id AS l1_id, l2.id AS l2_id FROM vazot v
  LEFT JOIN libra l1 ON l1.id = v.liber_id
  LEFT JOIN libra l2 ON v.celesi_falas IS NOT NULL AND l2.burimi = v.celesi_falas${fusha === undefined ? '' : ' WHERE v.fusha = ?'}
  ORDER BY v.shtuar ASC, v.id ASC`,
    parametrat: fusha === undefined ? [] : [fusha],
  };
}

// Phase 7. Preferences live in `cilesimet` under their own key (no migration). The backup reads whole tables and restores with plain INSERTs:
// never REPLACE, and no UPDATE but the two that fill an empty read mark, so nothing that is already on the phone is written over (rule 42).
export const CELESI_PREFERENCAT = 'preferencat';
/** Finished books that left the shelf (rule 114), as JSON, under their own key in `cilesimet` (no migration). */
export const CELESI_TE_HEQURIT = 'librat_e_hequr';
export const LIBRAT_E_MBARUAR = `SELECT id, burimi, mbaruar FROM libra WHERE mbaruar IS NOT NULL`;
export const VAZOT_E_LEXUARA = `SELECT liber_id, celesi_falas, mbaruar FROM vazot WHERE mbaruar IS NOT NULL`;
export const LISTO_IDETE_ID = `SELECT id FROM idete`;
export const LISTO_RIKUJTIMET_ID = `SELECT ide_id FROM rikujtimet`;
export const LISTO_SEANCAT_ID = `SELECT id FROM seancat`;
export const LISTO_PLANET_ID = `SELECT id FROM planet`;
export const LISTO_VAZOT_E_PLOTA = `SELECT * FROM vazot`;
export const LISTO_IDETE_E_PLOTA = `SELECT * FROM idete`;
export const LISTO_RIKUJTIMET_E_PLOTA = `SELECT * FROM rikujtimet`;
export const LISTO_SEANCAT_E_PLOTA = `SELECT * FROM seancat`;
export const LISTO_PLANET_E_PLOTA = `SELECT * FROM planet`;
/** A book from a backup: no file, so `skedari` is NULL. */
export const SHTO_LIBRIN_NGA_KOPJA = `INSERT INTO libra (id, titulli, autori, lloji, skedari, faqe_gjithsej, shtuar, mbaruar, burimi) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)`;
export const SHTO_POZICIONIN_NGA_KOPJA = `INSERT INTO pozicionet (liber_id, faqja, cfi, perqind, ndryshuar) VALUES (?, ?, ?, ?, ?)`;
export const SHTO_IDENE_NGA_KOPJA = `INSERT INTO idete (id, liber_id, vendi, teksti, shenimi, faqja, cfi, kapur) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
export const SHTO_RIKUJTIMIN_NGA_KOPJA = `INSERT INTO rikujtimet (ide_id, hapi, radha_tjeter) VALUES (?, ?, ?)`;
export const SHTO_SEANCEN_NGA_KOPJA = `INSERT INTO seancat (id, liber_id, filloi, mbaroi, sekonda, nga_perqind, deri_perqind, ide) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
export const SHTO_PLANIN_NGA_KOPJA = `INSERT INTO planet (id, ide_id, liber_id, veprimi, afati, kryer, si_shkoi, krijuar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
export const SHTO_VAZON_NGA_KOPJA = `INSERT INTO vazot (id, fusha, nendarja, liber_id, titulli, autori, celesi_falas, shtuar, mbaruar) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
/** A finished book of the copy that stands here as another row (PlaniIRikthimit.mbaruar): only where there is no mark. The pot as in
 *  SHENO_TE_LEXUAR_VAZON. Parameters: kur, book id; kur, book id, book id. */
export const MBUSH_TE_LEXUAR = `UPDATE libra SET mbaruar = ? WHERE id = ? AND mbaruar IS NULL`;
export const MBUSH_TE_LEXUAR_VAZON = `UPDATE vazot SET mbaruar = ? WHERE mbaruar IS NULL AND (liber_id = ?
  OR (celesi_falas IS NOT NULL AND celesi_falas = (SELECT burimi FROM libra WHERE id = ?)))`;
/** Attaches a file to a book that has none. 0 changes: the book is gone or got a file meanwhile. */
export const VENDOS_SKEDARIN = `UPDATE libra SET skedari = ? WHERE id = ? AND skedari IS NULL`;
/** The file is gone from the phone: the row says so, unless another file was attached meanwhile. */
export const HIQ_SKEDARIN = `UPDATE libra SET skedari = NULL WHERE id = ? AND skedari = ?`;
/** 1.10.0: another file for a book, whatever it had (rule 137). */
export const NDERRO_SKEDARIN = `UPDATE libra SET skedari = ? WHERE id = ?`;

// Phase 8: only the times and the places, no texts.
export const KOHET_E_SEANCAVE = `SELECT mbaroi FROM seancat ORDER BY mbaroi ASC`;
export const KOHET_E_IDEVE = `SELECT kapur, vendi FROM idete ORDER BY kapur ASC`;
export const KOHET_E_VEPRIMEVE = `SELECT kryer FROM planet WHERE kryer IS NOT NULL ORDER BY kryer ASC`;

// 1.9.0: the name of a book (rule 125).
export const EMERTO_LIBRIN = `UPDATE libra SET titulli = ?, autori = ? WHERE id = ?`;
/** The same for a book of plotesoTitujt: only while its name is still the one that was read. Parameters: titulli, autori, id, the old title. */
export const PLOTESO_LIBRIN = `UPDATE libra SET titulli = ?, autori = ? WHERE id = ? AND titulli = ? AND autori IS NULL`;
/** The pot's copy (rule 37), found as in SHENO_TE_LEXUAR_VAZON. Parameters: titulli, autori, book id, book id. */
export const EMERTO_VAZON = `UPDATE vazot SET titulli = ?, autori = ? WHERE liber_id = ?
  OR (celesi_falas IS NOT NULL AND celesi_falas = (SELECT burimi FROM libra WHERE id = ?))`;
/** Set once plotesoTitujt has gone over the shelf of this phone. */
export const CELESI_TITUJT = 'titujt_e_epub';

// 1.10.0: correcting a caught sentence (rule 133), and the names of removed books (rule 126).
export const NDRYSHO_IDENE = `UPDATE idete SET teksti = ?, vendi = ? WHERE id = ?`;
export const CELESI_TITUJT_E_HEQUR = 'titujt_e_hequr';
/** Does anything the reader made still point at this book: a sentence, an action, a place in the plan? Parameters: the book id, three times. */
export const KA_LIDHJE = `SELECT 1 AS ka WHERE EXISTS (SELECT 1 FROM idete WHERE liber_id = ?) OR EXISTS (SELECT 1 FROM planet WHERE liber_id = ?)
  OR EXISTS (SELECT 1 FROM vazot WHERE liber_id = ?)`;
export const LIDHJET_E_LIBRAVE = `SELECT liber_id FROM idete UNION SELECT liber_id FROM planet UNION SELECT liber_id FROM vazot WHERE liber_id IS NOT NULL`;
