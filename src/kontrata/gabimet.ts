// Contract: the errors the app caught in itself (rule 139). Owner: orchestrator. Implemented by src/te-dhenat/gabimet.ts, outside the database, so
// it also works when the database does not open. Nothing is sent by itself: the reader sees the list under "Për provën" and may send it.
import { GabimDepoje } from './depo';
import type { Kur } from './modeli';

/** `vendi`: where in the app ("biblioteka", "figura", "sfond"). `rruga`: where in the code. `sa`: how many times in a row. */
export interface GabimIShenuar { kur: Kur; vendi: string; mesazhi: string; rruga: string[]; versioni: string; sa: number; }
export const GABIME_MAKS = 20;

export interface RegjistriIGabimeve {
  /** Never fails and never waits: it is called while something else is failing. */
  shto(vendi: string, e: unknown): void;
  /** Newest first. */
  lista(): Promise<GabimIShenuar[]>;
  pastro(): Promise<void>;
}

/** An error as it may be kept: what is said about the code, never what the reader read or wrote. Everything between quotation marks goes (a
 *  sentence, a title), and so does everything from where an address or a path of a file begins: its name is a title too, and it may hold spaces,
 *  apostrophes and brackets. One plain word between single quotes stays, because it is the name of a property. `detaji` is what the system said
 *  under a sentence of our own (GabimDepoje). */
export function pastroMesazhin(e: unknown): string {
  let t: string;
  try {
    t = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    const d = (e as { detaji?: unknown } | null | undefined)?.detaji;
    if (typeof d === 'string' && d) t += ` (${d})`;
  } catch { t = 'gabim pa tekst'; }
  return t.slice(0, 2000)
    .replace(/[«"“”„][^«»"“”„]*(?:[»"“”]|$)/g, '«…»')
    .replace(/‘[^‘’]*(?:’|$)|‹[^‹›]*(?:›|$)/g, '«…»')
    .replace(/\b(?:file|content|https?|blob|data):\S[\s\S]*$/i, '<adresë>')
    .replace(/(?:\/[^\s/:,;)]+){2}[\s\S]*$/, '<shteg>')
    .replace(/(^|[\s([:=])'(.*?)'(?![\p{L}\p{N}])/gsu, (m, para: string, brenda: string) => (/[^\w$.()[\]-]/.test(brenda) ? `${para}«…»` : m))
    .replace(/\s+/g, ' ').trim().slice(0, 200) || 'gabim pa tekst';
}

/** Where it happened, from the stack: at most four steps, each a name and a position in the bundle, without the path of the file. */
export function rrugaEGabimit(e: unknown): string[] {
  const s = e instanceof Error && typeof e.stack === 'string' ? e.stack : '';
  const r: string[] = [];
  for (const rreshti of s.split('\n')) {
    const poz = /([^\s/\\()@]+\.(?:bundle|js|tsx?|hbc))[^\s:()]*:(\d+):(\d+)/.exec(rreshti);
    if (!poz) continue;
    const emri = /^\s*(?:at\s+)?([\w$.<>]{1,40})/.exec(rreshti)?.[1] ?? '';
    r.push(`${emri === '' || emri === poz[1] ? '' : `${emri} `}${poz[1]}:${poz[2]}:${poz[3]}`);
    if (r.length === 4) break;
  }
  return r;
}

// ---- A full phone (rule 142): the same sentence wherever a write fails, in the store, in the backup, in a download

/** What a write of the database needs at the least: below this, a failed write is the lack of room. */
export const VENDI_PER_NJE_SHKRIM = 1024 * 1024;
const MB = 1024 * 1024;

/** "S’ka vend në telefon. Liro rreth N MB ...": N is what is missing, rounded up to tens, at least 30. */
export function mesazhiPaVend(nevojitet: number, lire: number | null): string {
  const mungon = lire === null ? 0 : Math.max(0, nevojitet - lire);
  return `S’ka vend në telefon. Liro rreth ${Math.max(30, Math.ceil(mungon / MB / 10) * 10)} MB dhe provo përsëri.`;
}
const PA_VEND = /ENOSPC|SQLITE_FULL|no space left|disk is full|out of space|not enough (free )?(disk )?space|NSFileWriteOutOfSpace/i;
/** Did this fail for lack of room? By what the error says, or because less is free than was needed. */
export function eshtePaVend(e: unknown, nevojitet: number, lire: number | null): boolean {
  if (lire !== null && lire < nevojitet) return true;
  return PA_VEND.test(e instanceof GabimDepoje ? e.detaji ?? '' : e instanceof Error ? `${e.name}: ${e.message}` : String(e));
}
