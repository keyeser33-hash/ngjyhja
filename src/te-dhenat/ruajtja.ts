// When the database does not open (rule 138): the data file as it is, in one ZIP, for the phone's share list. It only reads files, never
// opens the database, so it works while the database is broken, locked or half open. The native module is required when it is used.
import type * as FileSystemModuli from 'expo-file-system';
import { GabimDepoje, type SkedarPerNdarje } from '../kontrata/depo';
import { ditaVendore } from '../kontrata/ndihmese';
import { VENDI_PER_NJE_SHKRIM, eshtePaVend, gabim, mesazhiPaVend } from './logjika';
import { DOSJA_E_BAZES, EMRI_DB, KOPJA_ANASH } from './sql';
import { ndertoZip } from './zip';

const EMRI_I_VJETER = /^ngjyhja-te-dhenat-\d{4}-\d{2}-\d{2}\.zip$/;
const emriNga = (uri: string): string => uri.replace(/\/$/, '').split('/').pop() ?? '';

/** null when there is no database file. Older ZIPs of this kind in the cache are removed first. */
export async function bazaPerRuajtje(): Promise<SkedarPerNdarje | null> {
  const GABIM = 'Skedari nuk u përgatit. Provo përsëri.';
  let fs: typeof FileSystemModuli;
  const skedaret: { emri: string; bajtat: Uint8Array }[] = [];
  try {
    fs = require('expo-file-system') as typeof FileSystemModuli;
    const baza = new fs.File(fs.Paths.document, DOSJA_E_BAZES, EMRI_DB);
    if (!baza.exists) return null;
    skedaret.push({ emri: EMRI_DB, bajtat: await baza.bytes() });
  } catch (e) { throw gabim(GABIM, e); }

  // The rest goes in when it can be read: the database alone is still worth saving.
  const shto = async (emri: string): Promise<void> => {
    try {
      const f = new fs.File(fs.Paths.document, DOSJA_E_BAZES, emri);
      if (f.exists) skedaret.push({ emri, bajtat: await f.bytes() });
    } catch (e) { console.warn(`${emri} nuk u lexua`, e); }
  };
  // What a write that was cut off left behind: without its journal the database may be half written. SQLite finds it by its name.
  await shto(`${EMRI_DB}-journal`);
  await shto(`${EMRI_DB}-wal`);
  try {
    for (const f of new fs.Directory(fs.Paths.document, DOSJA_E_BAZES).list()) if (KOPJA_ANASH.test(emriNga(f.uri))) await shto(emriNga(f.uri));
  } catch (e) { console.warn('dosja e bazës nuk u lexua:', e); }

  try {
    for (const f of new fs.Directory(fs.Paths.cache).list()) if (EMRI_I_VJETER.test(emriNga(f.uri))) f.delete();
  } catch (e) { console.warn('skedari i vjetër nuk u hoq:', e); }

  const kur = new Date(), emri = `ngjyhja-te-dhenat-${ditaVendore(kur)}.zip`;
  let bajtat: Uint8Array | null = null;
  let dalja: FileSystemModuli.File | null = null;
  try {
    bajtat = ndertoZip(skedaret, kur);
    dalja = new fs.File(fs.Paths.cache, emri);
    await dalja.write(bajtat);
    return { uri: dalja.uri, emri, mime: 'application/zip' };
  } catch (e) {
    try { if (dalja?.exists) dalja.delete(); } catch { /* half a file in the cache: the next try removes it */ }
    let lire: number | null = null;
    try { const n = fs.Paths.availableDiskSpace; if (typeof n === 'number' && n >= 0) lire = n; } catch { /* unknown */ }
    const nevojitet = bajtat?.length ?? VENDI_PER_NJE_SHKRIM;
    throw eshtePaVend(e, nevojitet, lire) ? new GabimDepoje(mesazhiPaVend(nevojitet, lire), String(e)) : gabim(GABIM, e);
  }
}
