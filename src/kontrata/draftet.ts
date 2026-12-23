// Contract: what someone was writing when the sheet went away. Owner: orchestrator. A touch beside the sheet, the Android back button, a
// touch on the figure or a book that closes must not take the words with it (rule 118). They wait here, per idea or action, until they are
// saved, given up with "Anulo", or the idea itself is removed. Only in memory: nothing unfinished is stored or enters a backup, and closing
// the app lets it go.
import type { Id } from './modeli';

/** `shenimi` of an idea; `veprimi` a new action from an idea; `plani` an action being changed; `siShkoi` of an action. */
export type LlojiIDraftit = 'shenimi' | 'veprimi' | 'plani' | 'siShkoi';
/** `afati`: the chosen deadline of an action, which belongs to the unfinished text. */
export interface Drafti { teksti: string; afati?: string }

const draftet = new Map<string, Drafti>();
const celesi = (lloji: LlojiIDraftit, id: Id) => `${lloji}:${id}`;

export function merrDraftin(lloji: LlojiIDraftit, id: Id): Drafti | null { return draftet.get(celesi(lloji, id)) ?? null; }

/** Called at every change. `ruajtur`: what is stored now; the same words again (or none, where there were none) are no draft. */
export function mbajDraftin(lloji: LlojiIDraftit, id: Id, d: Drafti, ruajtur: string | null): void {
  if (d.teksti === (ruajtur ?? '') || (d.teksti.trim() === '' && !ruajtur)) draftet.delete(celesi(lloji, id));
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
