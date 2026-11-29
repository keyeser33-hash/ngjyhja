// Phones: read the chosen file and the bundled reader page.
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import type { DocumentPickerAsset } from 'expo-document-picker';

export async function lexoSkedarin(a: DocumentPickerAsset): Promise<string> {
  return FileSystem.readAsStringAsync(a.uri, { encoding: FileSystem.EncodingType.Base64 });
}

export async function ngarkoFaqen(): Promise<string> {
  const asset = Asset.fromModule(require('../../assets/lexuesi/lexuesi.html'));
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  return FileSystem.readAsStringAsync(uri);
}
