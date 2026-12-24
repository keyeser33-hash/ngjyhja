// The errors the app caught, on phones (rule 139): one small JSON file in the document folder, outside the database. The native module is
// required only when it is used: a phone where it is missing still has the list for this run.
import type * as FileSystemModuli from 'expo-file-system';
import { VERSIONI_I_APLIKACIONIT } from '../kontrata/aplikacioni';
import type { RegjistriIGabimeve } from '../kontrata/gabimet';
import { regjistriMbi } from './logjika';

const EMRI = 'gabimet.json';

function skedari(): FileSystemModuli.File {
  const fs = require('expo-file-system') as typeof FileSystemModuli;
  return new fs.File(fs.Paths.document, EMRI);
}

/** Create it once for the app: two of them would write over each other's rows. */
export function krijoRegjistrin(): RegjistriIGabimeve {
  return regjistriMbi(
    () => { const f = skedari(); return f.exists ? f.textSync() : null; },
    // At once, not later: the app may die right after the error that is being written down.
    (tekst) => { skedari().writeSync(tekst); },
    VERSIONI_I_APLIKACIONIT,
  );
}
