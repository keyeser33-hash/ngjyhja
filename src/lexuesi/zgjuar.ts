// The screen stays on while someone reads: a page read slowly must not go dark halfway. It follows the reading session (rule 25): on while
// the book is open and in front, off after the same five minutes without a sign of the reader, on again at the next sign. The phone's own
// timer then takes over, so a book left open does not empty the battery. No permission is needed and nothing leaves the phone.
import type * as KeepAwake from 'expo-keep-awake';
import { SEANCA_IDLE_MS } from './logjika';

const ETIKETA = 'ngjyhja-leximi';

/** The two calls of the module that are used here. */
export type ModuliZgjuar = Pick<typeof KeepAwake, 'activateKeepAwakeAsync' | 'deactivateKeepAwake'>;

export interface EkraniZgjuar {
  /** The book is open and in front. */ nis(): void;
  /** A page turn, a capture, a touch: five more minutes. Does nothing before `nis` or after `ndalo`. */ shenje(): void;
  /** The book is closed, or no longer in front. */ ndalo(): void;
}

let moduliIPare: ModuliZgjuar | null | undefined;
/** Loaded with its first use and inside a try (lessons 17 and 57): a build without the native part reads on, only with the phone's own timer. */
function merrModulin(): ModuliZgjuar | null {
  if (moduliIPare === undefined) {
    try { moduliIPare = require('expo-keep-awake') as ModuliZgjuar; } catch (e) { console.warn('expo-keep-awake mungon në këtë ndërtim', e); moduliIPare = null; }
  }
  return moduliIPare;
}

export function krijoEkraninZgjuar(moduli: () => ModuliZgjuar | null = merrModulin, kohaMs: number = SEANCA_IDLE_MS): EkraniZgjuar {
  let nisur = false, ndezur = false;
  let koha: ReturnType<typeof setTimeout> | null = null;
  let radha: Promise<void> = Promise.resolve(); // one call after the other: an "off" must never overtake the "on" before it
  const vendos = (v: boolean) => {
    if (ndezur === v) return;
    ndezur = v;
    radha = radha.then(async () => {
      const m = moduli();
      if (m) await (v ? m.activateKeepAwakeAsync(ETIKETA) : m.deactivateKeepAwake(ETIKETA));
    }).catch((e: unknown) => console.warn('lexuesi: ekrani zgjuar:', e instanceof Error ? e.message : String(e))); // a phone or a browser that refuses: reading goes on
  };
  const pastro = () => { if (koha !== null) { clearTimeout(koha); koha = null; } };
  const shenje = () => {
    if (!nisur) return;
    pastro();
    vendos(true);
    koha = setTimeout(() => { koha = null; vendos(false); }, kohaMs);
  };
  return { nis() { nisur = true; shenje(); }, shenje, ndalo() { nisur = false; pastro(); vendos(false); } };
}
