// Web (check build): the backup is downloaded as a file; the picked file is read as text.
import * as DocumentPicker from 'expo-document-picker';
import { GabimDepoje, type SkedarPerNdarje } from '../kontrata/depo';
import { MADHESIA_MAKS_KOPJES, emriISkedaritTeKopjes, type KopjaRezerve } from '../kontrata/kopja';
import { MESAZHI_I_FSHEHTE_KOPJES } from './logjikaECilesimeve';

export async function ndajKopjen(k: KopjaRezerve): Promise<void> {
  const blob = new Blob([JSON.stringify(k)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = emriISkedaritTeKopjes(new Date());
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A browser has no share list for a file of the app. */
export async function ndajSkedarin(s: SkedarPerNdarje): Promise<void> {
  throw new GabimDepoje('Skedari dërgohet vetëm nga telefoni.', s.emri);
}

export async function zgjidhKopjen(): Promise<unknown | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (r.canceled || !r.assets || r.assets.length === 0) return null;
  const a = r.assets[0];
  const madhesia = typeof a.size === 'number' ? a.size : a.file ? a.file.size : null;
  if (madhesia !== null && madhesia > MADHESIA_MAKS_KOPJES) throw new GabimDepoje('Ky skedar është shumë i madh për të qenë kopje e Ngjyhjes.', `${madhesia} bytes`);
  const tekst = a.file ? await a.file.text() : await (await fetch(a.uri)).text();
  try { return JSON.parse(tekst) as unknown; } catch { throw new GabimDepoje(MESAZHI_I_FSHEHTE_KOPJES); }
}
