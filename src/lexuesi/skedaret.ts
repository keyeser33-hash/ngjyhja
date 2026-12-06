// Phones: read the bundled reader page.
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';

export async function ngarkoFaqen(): Promise<string> {
  const asset = Asset.fromModule(require('../../assets/lexuesi/lexuesi.html'));
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  return FileSystem.readAsStringAsync(uri);
}
