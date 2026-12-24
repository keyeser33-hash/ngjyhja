// The errors the app caught, in a browser (rule 139): localStorage, which works when IndexedDB does not.
import { VERSIONI_I_APLIKACIONIT } from '../kontrata/aplikacioni';
import type { RegjistriIGabimeve } from '../kontrata/gabimet';
import { regjistriMbi } from './logjika';

const CELESI = 'ngjyhja.gabimet';

export function krijoRegjistrin(): RegjistriIGabimeve {
  return regjistriMbi(
    () => localStorage.getItem(CELESI),
    (tekst) => { localStorage.setItem(CELESI, tekst); },
    VERSIONI_I_APLIKACIONIT,
  );
}
