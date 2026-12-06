// Phones: the picker already copied the file to the cache; the store copies it from `uri`.
import type { DocumentPickerAsset } from 'expo-document-picker';
import type { SkedarIZgjedhur } from '../kontrata/depo';

export async function pergatitSkedarin(a: DocumentPickerAsset): Promise<SkedarIZgjedhur> {
  return { emri: a.name, madhesia: typeof a.size === 'number' ? a.size : null, uri: a.uri };
}
