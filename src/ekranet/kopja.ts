// Phones: the backup is written to a cache file and handed to the system share sheet (Drive, email, Files). The app uploads nothing itself.
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { GabimDepoje } from '../kontrata/depo';
import { MADHESIA_MAKS_KOPJES, emriISkedaritTeKopjes, type KopjaRezerve } from '../kontrata/kopja';
import { MESAZHI_I_FSHEHTE_KOPJES } from './logjikaECilesimeve';

export const TITULLI_I_FLETES = 'Ruaj kopjen e Ngjyhjes';

/** Writes the backup to a cache file and opens the share sheet. Resolves when the sheet closes. */
export async function ndajKopjen(k: KopjaRezerve): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new GabimDepoje('Ky telefon nuk e hap fletën e ndarjes.');
  const skedari = new File(Paths.cache, emriISkedaritTeKopjes(new Date()));
  try {
    skedari.create({ overwrite: true });
    await skedari.write(JSON.stringify(k));
    await Sharing.shareAsync(skedari.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: TITULLI_I_FLETES });
  } finally {
    // The share sheet has its own copy by the time it closes; the cache file is not kept.
    try { if (skedari.exists) skedari.delete(); } catch (e) { console.warn('Skedari i përkohshëm i kopjes nuk u hoq', e); }
  }
}

/** The picked file as parsed JSON; null when the user cancelled. Phones label JSON differently, so any file may be picked. */
export async function zgjidhKopjen(): Promise<unknown | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (r.canceled || !r.assets || r.assets.length === 0) return null;
  const a = r.assets[0];
  if (typeof a.size === 'number' && a.size > MADHESIA_MAKS_KOPJES) throw new GabimDepoje('Ky skedar është shumë i madh për të qenë kopje e Ngjyhjes.', `${a.size} bytes`);
  const skedari = new File(a.uri);
  try {
    const tekst = await skedari.text();
    if (tekst.length > MADHESIA_MAKS_KOPJES) throw new GabimDepoje('Ky skedar është shumë i madh për të qenë kopje e Ngjyhjes.');
    try { return JSON.parse(tekst) as unknown; } catch { throw new GabimDepoje(MESAZHI_I_FSHEHTE_KOPJES); }
  } finally {
    try { if (skedari.exists) skedari.delete(); } catch { /* the picker's cache copy; the system clears the cache anyway */ }
  }
}
