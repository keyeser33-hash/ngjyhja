// Store for a browser (used only for checks): IndexedDB, book files kept as base64. Does not import expo-sqlite.
import { GabimDepoje, type CilesimetLeximit, type Depo, type LiberNeRaft, type SkedarIZgjedhur } from '../kontrata/depo';
import type { Id, Liber, Pozicioni } from '../kontrata/modeli';
import {
  bajtatENjeBase64, gabim, krijoId, kontrolloMadhesine, kufizoCilesimet,
  liberNeRresht, librinERi, madhesiaBase64, pareCilesimet, pozicionNeRresht, renditLibrat, rreshtNeLiber,
  rreshtNePozicion, titullUnik, type RreshtiLiber, type RreshtiPozicion,
} from './logjika';
import { MADHESIA_MAKS_LIBRIT } from '../kontrata/depo';
import { BAJTE_PER_LLOJIN, GABIM_JO_LIBER, GABIM_SHUME_I_MADH, llojiNgaKoka } from '../kontrata/ndihmese';

const EMRI_DB = 'ngjyhja';
const LIBRA = 'libra';
const POZICIONET = 'pozicionet';
const CILESIMET = 'cilesimet';
const SKEDARET = 'skedaret';
const CELESI_LEXIMI = 'leximi';

/** MIGRIMET[i] takes the database from version i to i+1 (the IndexedDB version number). */
const MIGRIMET: readonly ((db: IDBDatabase) => void)[] = [
  (db) => {
    db.createObjectStore(LIBRA, { keyPath: 'id' });
    db.createObjectStore(POZICIONET, { keyPath: 'liber_id' });
    db.createObjectStore(CILESIMET, { keyPath: 'celesi' });
    db.createObjectStore(SKEDARET, { keyPath: 'id' });
  },
];
const VERSIONI = MIGRIMET.length;

function hapIdb(): Promise<IDBDatabase> {
  return new Promise((zgjidh, refuzo) => {
    if (typeof indexedDB === 'undefined') { refuzo(new Error('indexedDB mungon')); return; }
    const k = indexedDB.open(EMRI_DB, VERSIONI);
    k.onupgradeneeded = (ev) => { for (let v = ev.oldVersion; v < VERSIONI; v++) MIGRIMET[v](k.result); };
    k.onsuccess = () => zgjidh(k.result);
    k.onerror = () => refuzo(k.error ?? new Error('indexedDB.open dështoi'));
    k.onblocked = () => refuzo(new Error('indexedDB.open u bllokua'));
  });
}

function nga<T>(k: IDBRequest<T>): Promise<T> {
  return new Promise((zgjidh, refuzo) => { k.onsuccess = () => zgjidh(k.result); k.onerror = () => refuzo(k.error ?? new Error('IndexedDB dështoi')); });
}

/** Runs `ppune` inside one transaction over `rafte`; resolves when the transaction commits, rejects if it aborts. */
function transaksion<T>(db: IDBDatabase, rafte: string[], mode: IDBTransactionMode, pune: (t: IDBTransaction) => Promise<T>): Promise<T> {
  return new Promise<T>((zgjidh, refuzo) => {
    const t = db.transaction(rafte, mode);
    let rezultati!: T;
    t.oncomplete = () => zgjidh(rezultati);
    t.onerror = () => refuzo(t.error ?? new Error('Transaksioni dështoi'));
    t.onabort = () => refuzo(t.error ?? new Error('Transaksioni u ndërpre'));
    pune(t).then((r) => { rezultati = r; }, (e) => { try { t.abort(); } catch { /* already finished */ } refuzo(e); });
  });
}

export async function hapDepon(): Promise<Depo> {
  let db: IDBDatabase;
  try { db = await hapIdb(); } catch (e) { throw gabim('Rafti nuk u hap. Provo përsëri.', e); }
  const baza = db;

  async function listo(): Promise<LiberNeRaft[]> {
    return transaksion(baza, [LIBRA, POZICIONET], 'readonly', async (t) => {
      const libra = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
      const poz = await nga(t.objectStore(POZICIONET).getAll() as IDBRequest<RreshtiPozicion[]>);
      const sipasId = new Map<string, Pozicioni>();
      for (const r of poz) sipasId.set(r.liber_id, rreshtNePozicion(r));
      return renditLibrat(libra.map((r) => ({ liber: rreshtNeLiber(r), pozicioni: sipasId.get(r.id) ?? null })));
    });
  }

  return {
    async listoLibrat() {
      try { return await listo(); } catch (e) { throw gabim('Librat nuk u lexuan. Provo përsëri.', e); }
    },

    async shtoLiber(s: SkedarIZgjedhur): Promise<Liber> {
      kontrolloMadhesine(s.madhesia);
      if (!s.base64) throw new GabimDepoje('Ky skedar nuk mund të hapet.', 'SkedarIZgjedhur pa base64');
      const b64 = s.base64;
      if (madhesiaBase64(b64) > MADHESIA_MAKS_LIBRIT) throw new GabimDepoje(GABIM_SHUME_I_MADH, 'madhesia reale');
      const lloji = llojiNgaKoka(Uint8Array.from(bajtatENjeBase64(b64, BAJTE_PER_LLOJIN)));
      if (!lloji) throw new GabimDepoje(GABIM_JO_LIBER);

      const id = krijoId();
      const liber = librinERi(id, s.emri, lloji, `${SKEDARET}/${id}`);
      try {
        // One transaction: the file and the row go in together or not at all, so no orphan file is left behind.
        await transaksion(baza, [LIBRA, SKEDARET], 'readwrite', async (t) => {
          const ekzistuesit = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
          liber.titulli = titullUnik(liber.titulli, ekzistuesit.map((r) => r.titulli));
          await nga(t.objectStore(SKEDARET).put({ id, base64: b64 }));
          await nga(t.objectStore(LIBRA).add(liberNeRresht(liber)));
        });
      } catch (e) { throw gabim('Libri nuk u ruajt. Provo përsëri.', e); }
      return liber;
    },

    async fshiLiber(id: Id): Promise<void> {
      try {
        await transaksion(baza, [LIBRA, POZICIONET, SKEDARET], 'readwrite', async (t) => {
          await nga(t.objectStore(POZICIONET).delete(id));
          await nga(t.objectStore(SKEDARET).delete(id));
          await nga(t.objectStore(LIBRA).delete(id));
        });
      } catch (e) { throw gabim('Libri nuk u fshi. Provo përsëri.', e); }
    },

    async lexoSkedarin(id: Id): Promise<string> {
      let rr: { id: string; base64: string } | undefined;
      try {
        rr = await transaksion(baza, [SKEDARET], 'readonly', (t) => nga(t.objectStore(SKEDARET).get(id) as IDBRequest<{ id: string; base64: string } | undefined>));
      } catch (e) { throw gabim('Skedari i librit nuk u gjet. Provo ta shtosh përsëri.', e); }
      if (!rr) throw new GabimDepoje('Skedari i librit nuk u gjet. Provo ta shtosh përsëri.', `id=${id}`);
      return rr.base64;
    },

    async merrPozicionin(liberId: Id): Promise<Pozicioni | null> {
      try {
        const r = await transaksion(baza, [POZICIONET], 'readonly', (t) => nga(t.objectStore(POZICIONET).get(liberId) as IDBRequest<RreshtiPozicion | undefined>));
        return r ? rreshtNePozicion(r) : null;
      } catch (e) { throw gabim('Vendi i leximit nuk u lexua.', e); }
    },

    async ruajPozicionin(p: Pozicioni): Promise<void> {
      const r = pozicionNeRresht(p);
      try {
        await transaksion(baza, [LIBRA, POZICIONET], 'readwrite', async (t) => {
          // IndexedDB has no foreign keys: refuse a position for a book that is not there, like the phone store does.
          if (!(await nga(t.objectStore(LIBRA).getKey(r.liber_id)))) throw new Error(`liber_id i panjohur: ${r.liber_id}`);
          await nga(t.objectStore(POZICIONET).put(r));
        });
      } catch (e) { throw gabim('Vendi i leximit nuk u ruajt.', e); }
    },

    async merrCilesimet(): Promise<CilesimetLeximit> {
      try {
        const r = await transaksion(baza, [CILESIMET], 'readonly', (t) => nga(t.objectStore(CILESIMET).get(CELESI_LEXIMI) as IDBRequest<{ celesi: string; vlera: string } | undefined>));
        return pareCilesimet(r?.vlera);
      } catch (e) { throw gabim('Cilësimet nuk u lexuan.', e); }
    },

    async ruajCilesimet(c: CilesimetLeximit): Promise<void> {
      try {
        await transaksion(baza, [CILESIMET], 'readwrite', (t) => nga(t.objectStore(CILESIMET).put({ celesi: CELESI_LEXIMI, vlera: JSON.stringify(kufizoCilesimet(c)) })));
      } catch (e) { throw gabim('Cilësimet nuk u ruajtën.', e); }
    },
  };
}
