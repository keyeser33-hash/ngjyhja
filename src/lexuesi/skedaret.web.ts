// Web: the reader page is fetched from the bundled asset. The page for an EPUB alone, and the one for every book: see skedaret.ts.
import { Asset } from 'expo-asset';

export async function ngarkoFaqen(lloji?: 'pdf' | 'epub'): Promise<string> {
  const asset = Asset.fromModule(lloji === 'epub' ? require('../../assets/lexuesi/lexuesi-epub.html') : require('../../assets/lexuesi/lexuesi.html'));
  const r = await fetch(asset.uri);
  if (!r.ok) throw new Error('faqja e lexuesit nuk u gjet');
  return r.text();
}
