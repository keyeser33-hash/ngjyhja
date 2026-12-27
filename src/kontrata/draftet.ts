// Contract: what someone was writing when the sheet went away. Owner: orchestrator. A touch beside the sheet, the Android back button, a
// touch on the figure or a book that closes must not take the words with it (rule 118). They wait here, per idea or action, until they are
// saved, given up with "Anulo", or the idea itself is removed. Only in memory: nothing unfinished is stored or enters a backup, and closing
// the app lets it go.
import type { Vendi } from './mesazhet';
import type { Id } from './modeli';

/** `shenimi` of an idea; `veprimi` a new action from an idea; `plani` an action being changed; `siShkoi` of an action; `emri` of a book;
 *  `ideja` a caught sentence being corrected; `vone` a book to read later, under `<fusha>|<nendarja>`. */
export type LlojiIDraftit = 'shenimi' | 'veprimi' | 'plani' | 'siShkoi' | 'emri' | 'ideja' | 'vone';
/** `afati`: the chosen deadline of an action, which belongs to the unfinished text; `autori` the same of a book's title, only when it was
 *  typed; `vetemAutori`: the title was not, and `teksti` only repeats the one on the shelf; `vendi`: the place chosen for a corrected sentence. */
export interface Drafti { teksti: string; afati?: string; autori?: string; vetemAutori?: true; vendi?: Vendi }

const draftet = new Map<string, Drafti>();
const celesi = (lloji: LlojiIDraftit, id: Id) => `${lloji}:${id}`;

export function merrDraftin(lloji: LlojiIDraftit, id: Id): Drafti | null { return draftet.get(celesi(lloji, id)) ?? null; }

/** Called at every change. `ruajtur`: what is stored now; the same words again are no draft, and neither is an emptied field: what was
 *  stored comes back, so nobody finds an empty sheet where their words were. */
export function mbajDraftin(lloji: LlojiIDraftit, id: Id, d: Drafti, ruajtur: string | null): void {
  if (d.teksti.trim() === '' || d.teksti === ruajtur) draftet.delete(celesi(lloji, id));
  else draftet.set(celesi(lloji, id), d);
}

export function hiqDraftin(lloji: LlojiIDraftit, id: Id): void { draftet.delete(celesi(lloji, id)); }

/** An idea that was caught again at another place has a new id: its unfinished note goes with it. */
export function kaloDraftin(lloji: LlojiIDraftit, nga: Id, te: Id): void {
  const d = draftet.get(celesi(lloji, nga));
  if (!d) return;
  draftet.delete(celesi(lloji, nga));
  draftet.set(celesi(lloji, te), d);
}

/** Under the field when it opens with words that were never saved. */
export const DRAFTI_U_KTHYE = 'Vazhdo ku e le. Ky tekst nuk është ruajtur ende.';
