// All SQL of the phone store lives here. The version is the SQLite `user_version` pragma; MIGRIMET[i] takes the database from version i to i+1.
export const EMRI_DB = 'ngjyhja.db';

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
];
export const VERSIONI = MIGRIMET.length;

export const LEXO_VERSIONIN = 'PRAGMA user_version';
export const VENDOS_VERSIONIN = (n: number) => `PRAGMA user_version = ${Math.trunc(n)}`;
export const NDEZ_CELESAT_E_HUAJ = 'PRAGMA foreign_keys = ON';

export const LISTO_LIBRAT = `SELECT * FROM libra`;
export const LISTO_POZICIONET = `SELECT * FROM pozicionet`;
export const LISTO_TITUJT = `SELECT titulli FROM libra`;
export const MERR_LIBRIN = `SELECT * FROM libra WHERE id = ?`;
export const SHTO_LIBRIN = `INSERT INTO libra (id, titulli, autori, lloji, skedari, faqe_gjithsej, shtuar, mbaruar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
export const FSHI_LIBRIN = `DELETE FROM libra WHERE id = ?`;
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
export const NDRYSHO_SHENIMIN = `UPDATE idete SET shenimi = ? WHERE id = ?`;
export const FSHI_IDENE = `DELETE FROM idete WHERE id = ?`;
export const NUMERO_IDETE = `SELECT vendi, COUNT(*) AS n FROM idete GROUP BY vendi`;
/** Ideas with the book title (NULL when the book is gone), newest first, ties by id. Filters are bound parameters. */
export function listoIdeteSql(f: { liberId?: string; vendi?: string }): { sql: string; parametrat: string[] } {
  const kushtet: string[] = [];
  const parametrat: string[] = [];
  if (f.liberId !== undefined) { kushtet.push('i.liber_id = ?'); parametrat.push(f.liberId); }
  if (f.vendi !== undefined) { kushtet.push('i.vendi = ?'); parametrat.push(f.vendi); }
  const ku = kushtet.length ? ` WHERE ${kushtet.join(' AND ')}` : '';
  return {
    sql: `SELECT i.*, l.titulli AS titulli_librit FROM idete i LEFT JOIN libra l ON l.id = i.liber_id${ku} ORDER BY i.kapur DESC, i.id ASC`,
    parametrat,
  };
}
