// Web: the picker gives a File (or a blob: URL); the reader page is fetched from the bundled asset.
import { Asset } from 'expo-asset';
import type { DocumentPickerAsset } from 'expo-document-picker';

export function ngaBajtet(b: ArrayBuffer): string {
  const u = new Uint8Array(b);
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function lexoSkedarin(a: DocumentPickerAsset): Promise<string> {
  const buf = a.file ? await a.file.arrayBuffer() : await (await fetch(a.uri)).arrayBuffer();
  return ngaBajtet(buf);
}

export async function ngarkoFaqen(): Promise<string> {
  const asset = Asset.fromModule(require('../../assets/lexuesi/lexuesi.html'));
  const r = await fetch(asset.uri);
  if (!r.ok) throw new Error('faqja e lexuesit nuk u gjet');
  return r.text();
}
