// Phones: read the bundled reader page. An EPUB has a page of its own without pdf.js, read again at every opening; lexuesi.html opens every kind of
// book, so it is also what is used when the kind is not known (ndertimi.mjs builds both).
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';

export async function ngarkoFaqen(lloji?: 'pdf' | 'epub'): Promise<string> {
  const asset = Asset.fromModule(lloji === 'epub' ? require('../../assets/lexuesi/lexuesi-epub.html') : require('../../assets/lexuesi/lexuesi.html'));
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  return FileSystem.readAsStringAsync(uri);
}
