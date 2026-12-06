// Browser side of the free shelf: the global fetch, no custom headers, and the file as base64 (the web store keeps base64).
import type { SkedarIZgjedhur } from '../kontrata/depo';

export const DERGO_USER_AGENT = false;

export function merrFetch(): typeof fetch {
  return ((...a: Parameters<typeof fetch>) => globalThis.fetch(...a)) as typeof fetch;
}

export interface SkedarIPergatitur { skedari: SkedarIZgjedhur; pastro(): void; }

function neBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function pergatitSkedarin(bajtat: Uint8Array, emri: string): Promise<SkedarIPergatitur> {
  return { skedari: { emri, madhesia: bajtat.length, base64: neBase64(bajtat) }, pastro: () => undefined };
}
