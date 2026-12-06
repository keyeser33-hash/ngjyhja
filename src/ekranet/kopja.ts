// Phones: the backup is written to a cache file and handed to the system share sheet (Drive, email, Files). The app uploads nothing itself.
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { GabimDepoje } from '../kontrata/depo';
import { MADHESIA_MAKS_KOPJES, emriISkedaritTeKopjes, type KopjaRezerve } from '../kontrata/kopja';
import { MESAZHI_I_FSHEHTE_KOPJES } from './logjikaECilesimeve';

export const TITULLI_I_FLETES = 'Ruaj kopjen e Ngjyhjes';

const PA_FLETE = 'Ky telefon nuk e hap fletën e ndarjes.';
const PARASHTESA_E_KOPJES = /^ngjyhja-kopje-.*\.json$/;

/** Removes the backup files an earlier export left in the cache. They are not removed right after sharing: an Android target may read
 *  the file later. A file that will not go is left for the system to clear. */
function pastroKopjetEVjetra(): void {
  try {
    for (const x of Paths.cache.list()) {
      if (x instanceof File && PARASHTESA_E_KOPJES.test(x.name)) {
        try { x.delete(); } catch (e) { console.warn('Kopja e vjetër e përkohshme nuk u hoq', e); }
      }
    }
  } catch (e) { console.warn('Cache nuk u listua', e); }
}

/** Writes the backup to a cache file and opens the share sheet. Resolves when the sheet closes (also when it was dismissed: the caller asks). */
export async function ndajKopjen(k: KopjaRezerve): Promise<void> {
  // Loaded here, not at the top of the file: a build without the module still starts (lesson 17).
  let Sharing: typeof import('expo-sharing');
  try {
    Sharing = require('expo-sharing') as typeof import('expo-sharing');
    if (!(await Sharing.isAvailableAsync())) throw new Error('fleta e ndarjes nuk ekziston');
  } catch (e) {
    throw new GabimDepoje(PA_FLETE, e instanceof Error ? e.message : String(e));
  }
  pastroKopjetEVjetra();
  const skedari = new File(Paths.cache, emriISkedaritTeKopjes(new Date()));
  skedari.create({ overwrite: true });
  await skedari.write(JSON.stringify(k));
  await Sharing.shareAsync(skedari.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: TITULLI_I_FLETES });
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
