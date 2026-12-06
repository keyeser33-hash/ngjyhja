// Phone side of the free shelf: the fetch of expo/fetch (it has `response.bytes()`), the User-Agent, and a cache file for the store.
// `platforma.web.ts` is the browser twin. Both export the same names; src/rafti/rafti.ts takes them as a parameter so tests can use either.
import type * as FileSystemModuli from 'expo-file-system';
import type { SkedarIZgjedhur } from '../kontrata/depo';

/** Browsers forbid the header, and a custom header would force a CORS preflight. */
export const DERGO_USER_AGENT = true;

/** The fetch to use when none is given. Loaded on first use: the native module is not touched until someone searches. */
export function merrFetch(): typeof fetch {
  return (require('expo/fetch') as { fetch: unknown }).fetch as typeof fetch;
}

/** A book file ready for `Depo.shtoLiber`. `pastro` removes whatever was written; safe to call twice. */
export interface SkedarIPergatitur { skedari: SkedarIZgjedhur; pastro(): void; }

let numri = 0;
/** Writes the bytes to a new file in the cache folder. The store removes cache copies after `shtoLiber`; `pastro` makes sure. */
export async function pergatitSkedarin(bajtat: Uint8Array, emri: string): Promise<SkedarIPergatitur> {
  const fs = require('expo-file-system') as typeof FileSystemModuli;
  const skedari = new fs.File(fs.Paths.cache, `rafti-${Date.now().toString(36)}-${(numri++).toString(36)}.epub`);
  const pastro = () => { try { if (skedari.exists) skedari.delete(); } catch (e) { console.warn('Skedari i përkohshëm nuk u hoq', e); } };
  try {
    skedari.create({ overwrite: true });
    await skedari.write(bajtat);
  } catch (e) { pastro(); throw e; }
  return { skedari: { emri, madhesia: bajtat.length, uri: skedari.uri }, pastro };
}
