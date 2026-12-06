// Web: the reader page is fetched from the bundled asset.
import { Asset } from 'expo-asset';

export async function ngarkoFaqen(): Promise<string> {
  const asset = Asset.fromModule(require('../../assets/lexuesi/lexuesi.html'));
  const r = await fetch(asset.uri);
  if (!r.ok) throw new Error('faqja e lexuesit nuk u gjet');
  return r.text();
}
