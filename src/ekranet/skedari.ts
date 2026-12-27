// Phones: the store copies the file from `uri`: the file's own address on Android (`content://`), the picker's copy in the cache on iPhone.
import type { DocumentPickerAsset } from 'expo-document-picker';
import { Directory, Paths } from 'expo-file-system';
import type { SkedarIZgjedhur } from '../kontrata/depo';

export async function pergatitSkedarin(a: DocumentPickerAsset): Promise<SkedarIZgjedhur> {
  return { emri: a.name, madhesia: typeof a.size === 'number' ? a.size : null, uri: a.uri };
}

/** On iPhone the file list copies every chosen file before it answers. When it fails halfway (a full phone), what it had copied is of use to nobody
 *  and holds the very room that is missing. Only the picker's own folder in the cache; never throws. */
export function hiqMbetjetEZgjedhesit(): void {
  try { const dosja = new Directory(Paths.cache, 'DocumentPicker'); if (dosja.exists) for (const x of dosja.list()) x.delete(); } catch (e) { console.warn('mbetjet e zgjedhësit nuk u hoqën', e); }
}
