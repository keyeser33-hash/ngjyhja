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
];
export const VERSIONI = MIGRIMET.length;

export const LEXO_VERSIONIN = 'PRAGMA user_version';
export const VENDOS_VERSIONIN = (n: number) => `PRAGMA user_version = ${Math.trunc(n)}`;
export const NDEZ_CELESAT_E_HUAJ = 'PRAGMA foreign_keys = ON';

export const LISTO_LIBRAT = `SELECT * FROM libra`;
export const LISTO_POZICIONET = `SELECT * FROM pozicionet`;
export const MERR_LIBRIN = `SELECT * FROM libra WHERE id = ?`;
export const SHTO_LIBRIN = `INSERT INTO libra (id, titulli, autori, lloji, skedari, faqe_gjithsej, shtuar, mbaruar) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
export const FSHI_POZICIONIN = `DELETE FROM pozicionet WHERE liber_id = ?`;
export const FSHI_LIBRIN = `DELETE FROM libra WHERE id = ?`;
export const MERR_POZICIONIN = `SELECT * FROM pozicionet WHERE liber_id = ?`;
export const RUAJ_POZICIONIN = `INSERT INTO pozicionet (liber_id, faqja, cfi, perqind, ndryshuar) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(liber_id) DO UPDATE SET faqja = excluded.faqja, cfi = excluded.cfi, perqind = excluded.perqind, ndryshuar = excluded.ndryshuar`;
export const MERR_CILESIMET = `SELECT vlera FROM cilesimet WHERE celesi = ?`;
export const RUAJ_CILESIMET = `INSERT INTO cilesimet (celesi, vlera) VALUES (?, ?) ON CONFLICT(celesi) DO UPDATE SET vlera = excluded.vlera`;
export const CELESI_LEXIMI = 'leximi';
