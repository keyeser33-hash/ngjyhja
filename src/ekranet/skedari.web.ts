// Web: the picker gives a File; the store wants base64. Size is checked before reading so a huge file is refused early.
import type { DocumentPickerAsset } from 'expo-document-picker';
import { GabimDepoje, MADHESIA_MAKS_LIBRIT, type SkedarIZgjedhur } from '../kontrata/depo';
import { GABIM_SHUME_I_MADH } from '../kontrata/ndihmese';

function neBase64(b: ArrayBuffer): string {
  const u = new Uint8Array(b);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function pergatitSkedarin(a: DocumentPickerAsset): Promise<SkedarIZgjedhur> {
  const madhesia = typeof a.size === 'number' ? a.size : a.file ? a.file.size : null;
  if (madhesia !== null && madhesia > MADHESIA_MAKS_LIBRIT) throw new GabimDepoje(GABIM_SHUME_I_MADH, `${madhesia} bytes`);
  const buf = a.file ? await a.file.arrayBuffer() : await (await fetch(a.uri)).arrayBuffer();
  return { emri: a.name, madhesia: madhesia ?? buf.byteLength, base64: neBase64(buf) };
}

/** A browser gives the file itself: there is no copy to take away. */
export function hiqMbetjetEZgjedhesit(): void { /* nothing */ }
