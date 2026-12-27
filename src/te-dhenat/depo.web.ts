// Store for a browser (used only for checks): IndexedDB, book files kept as base64. Does not import expo-sqlite.
import { GabimDepoje, QELLIMET_DITORE, type RikujtimetESotme, type CilesimetLeximit, type Depo, type EmriILibrit, type IdeERe, type IdeNeThesar, type LiberNeRaft, type PlanIRi, type PlanNeRruge, type PrejardhjaELibrit, type SkedarIZgjedhur } from '../kontrata/depo';
import type { Vendi } from '../kontrata/mesazhet';
import type { Id, Ide, Kur, Liber, Plan, Pozicioni, Rikujtim, Seanca } from '../kontrata/modeli';
import {
  bajtatENjeBase64, gabim as gabimIPergjithshem, krijoId, kontrolloMadhesine, kufizoCilesimet,
  liberNeRresht, librinERi, librinERiMePrejardhje, madhesiaBase64, pareCilesimet, pozicionNeRresht, renditLibrat, rreshtNeLiber,
  rreshtNePozicion, titullUnik, type RreshtiLiber, type RreshtiPozicion,
  GABIM_IDE_BOSHE, GABIM_IDEJA_MUNGON, GABIM_LIBRI_MUNGON, GABIM_VENDI,
  ideNeRresht, pastroIdene, pastroShenimin, renditIdete, rreshtNeIde, tani, vendetNgaNumrat, vendiIVlefshem,
  type RreshtiIde, type RreshtiRikujtim, type RreshtiSeance,
  GABIM_IDEJA_PA_RIKUJTIM, GABIM_QELLIMI, llogaritRikujtimet, pareQellimin, pastroRikujtimin, qellimIVlefshem, rreshtNeSeance, seancaNeRresht, seancaRuhet, seancatNga,
  GABIM_VAZO_LIBRI_MUNGON, GABIM_VAZO_MUNGON, emriIVazos, kohaELexuar, kontrolloVendinEVazos, lidhjaEVazos, renditVazot, rreshtNeVazo, vazoERe, vazoQePret, type RreshtiVazo,
  GABIM_PLANI_IDEJA_MUNGON, GABIM_VEPRIMI_BOSH, GABIM_VEPRIMI_MUNGON, pastroKohen, pastroVeprimin, planNeRresht, renditPlanet, type RreshtiPlan,
  GABIM_FJALIA_BOSHE, GABIM_PA_VEND_UEB, emriILidhjes, eshteKuotaEPlote, gjejTeHequrin, idEMbaruar, lexoTitujtEHequr, ringjall, sipasIdse, titujtNePerdorim, titulliIHequrNga,
} from './logjika';
import type { KodiFushes, Vazo, VazoERe, VazoNeFushe } from '../kontrata/plani';
import { MADHESIA_MAKS_LIBRIT } from '../kontrata/depo';
import { BAJTE_PER_LLOJIN, GABIM_JO_LIBER, GABIM_SHUME_I_MADH, llojiNgaKoka } from '../kontrata/ndihmese';
import type { Preferencat } from '../kontrata/aplikacioni';
import type { GjurmetELeximit } from '../kontrata/figura';
import { eshtePaSkedar, type KopjaRezerve, type PermbledhjaERikthimit, type TitulliIHequr } from '../kontrata/kopja';
import {
  GABIM_KA_SKEDAR, GABIM_LIBRI_NE_LETER, GABIM_PA_SKEDAR, GABIM_SKEDARI_PA_LIBER, bashkoPreferencat, gjurmetNgaKolonat, gabimEpubi, gabimLlojiTjeter, kontrolloKopjen, lexoTeHequrit, liberiIVazos, meTeHequrin, ndertoKopjen, paTeHequrin, parePreferencat, planifikoRikthimin,
  emratERinj, eshteEmriISkedarit, libriQePretSkedarin, qePretGjurmen, meEmrinEVet, pastroEmrin, priteTitullin, type EmriILexuar,
} from './logjika';
import { lexoTeDhenatEEpub, pengesaEEpubit, type TeDhenatEEpub } from './titulliEpub';
import type { LexuesiIPjeseve } from './zip';

const EMRI_DB = 'ngjyhja';
const LIBRA = 'libra';
const POZICIONET = 'pozicionet';
const CILESIMET = 'cilesimet';
const SKEDARET = 'skedaret';
const IDETE = 'idete';
const RIKUJTIMET = 'rikujtimet';
const SEANCAT = 'seancat';
const PLANET = 'planet';
const VAZOT = 'vazot';
const INDEKSI_BURIMI = 'burimi';
const CELESI_LEXIMI = 'leximi';
const CELESI_QELLIMI = 'qellimi';
const CELESI_PREFERENCAT = 'preferencat';
/** Finished books that left the shelf (rule 114): the same key as on the phone (sql.ts). */
const CELESI_TE_HEQURIT = 'librat_e_hequr';
/** Set once plotesoTitujt has gone over the shelf: the same key as on the phone (sql.ts). */
const CELESI_TITUJT = 'titujt_e_epub';
/** Names of removed books (rule 126): the same key as on the phone (sql.ts). */
const CELESI_TITUJT_E_HEQUR = 'titujt_e_hequr';

/** A full browser says so (rule 142); only a write can meet the quota. */
function gabim(mesazhi: string, e: unknown): GabimDepoje {
  return !(e instanceof GabimDepoje) && eshteKuotaEPlote(e) ? new GabimDepoje(GABIM_PA_VEND_UEB, String((e as Error).message ?? e)) : gabimIPergjithshem(mesazhi, e);
}

/** MIGRIMET[i] takes the database from version i to i+1 (the IndexedDB version number). `t` is the upgrade transaction (for changing an existing store). */
const MIGRIMET: readonly ((db: IDBDatabase, t: IDBTransaction) => void)[] = [
  (db) => {
    db.createObjectStore(LIBRA, { keyPath: 'id' });
    db.createObjectStore(POZICIONET, { keyPath: 'liber_id' });
    db.createObjectStore(CILESIMET, { keyPath: 'celesi' });
    db.createObjectStore(SKEDARET, { keyPath: 'id' });
  },
  // 1 -> 2: ideas. No link to the books store: removing a book keeps its ideas.
  (db) => {
    db.createObjectStore(IDETE, { keyPath: 'id' }).createIndex('liber_id', 'liber_id');
  },
  // 2 -> 3: reviews and reading sessions. Sessions outlive a removed book; fshiIde removes the idea's review in the same transaction.
  (db) => {
    db.createObjectStore(RIKUJTIMET, { keyPath: 'ide_id' });
    db.createObjectStore(SEANCAT, { keyPath: 'id' }).createIndex('mbaroi', 'mbaroi');
  },
  // 3 -> 4: actions. No link to ideas or books: removing either keeps its actions.
  (db) => {
    const s = db.createObjectStore(PLANET, { keyPath: 'id' });
    s.createIndex('ide_id', 'ide_id');
    s.createIndex('liber_id', 'liber_id');
  },
  // 4 -> 5: free books. A unique index on `burimi`: rows without one (picked files, null or missing) are not in the index, so they never clash.
  (_db, t) => {
    t.objectStore(LIBRA).createIndex('burimi', 'burimi', { unique: true });
  },
  // 5 -> 6: the development plan. No link to the books store: a pot outlives its book. A row with a null `liber_id` or `celesi_falas` is not in
  // that index (null is not an index key), so any number of titles without a book or a key may stand side by side.
  (db) => {
    const s = db.createObjectStore(VAZOT, { keyPath: 'id' });
    s.createIndex('liber_id', 'liber_id', { unique: true });
    s.createIndex('celesi_falas', 'celesi_falas', { unique: true });
    s.createIndex('fusha', 'fusha');
  },
];
const VERSIONI = MIGRIMET.length;

function hapIdb(): Promise<IDBDatabase> {
  return new Promise((zgjidh, refuzo) => {
    if (typeof indexedDB === 'undefined') { refuzo(new Error('indexedDB mungon')); return; }
    const k = indexedDB.open(EMRI_DB, VERSIONI);
    k.onupgradeneeded = (ev) => { for (let v = ev.oldVersion; v < VERSIONI; v++) MIGRIMET[v](k.result, k.transaction as IDBTransaction); };
    k.onsuccess = () => zgjidh(k.result);
    k.onerror = () => refuzo(k.error ?? new Error('indexedDB.open dështoi'));
    k.onblocked = () => refuzo(new Error('indexedDB.open u bllokua'));
  });
}

function nga<T>(k: IDBRequest<T>): Promise<T> {
  return new Promise((zgjidh, refuzo) => { k.onsuccess = () => zgjidh(k.result); k.onerror = () => refuzo(k.error ?? new Error('IndexedDB dështoi')); });
}

/** The keys of an index, in order, read with a key cursor (no rows are built). */
function kohetNgaIndeksi(ind: IDBIndex): Promise<unknown[]> {
  return new Promise((zgjidh, refuzo) => {
    const dalje: unknown[] = [];
    const k = ind.openKeyCursor();
    k.onsuccess = () => { const c = k.result; if (c) { dalje.push(c.key); c.continue(); } else zgjidh(dalje); };
    k.onerror = () => refuzo(k.error ?? new Error('IndexedDB dështoi'));
  });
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
async function tekstiITeHequrve(t: IDBTransaction): Promise<string | undefined> {
  return (await nga(t.objectStore(CILESIMET).get(CELESI_TE_HEQURIT) as IDBRequest<{ celesi: string; vlera: string } | undefined>))?.vlera;
}

const titujtNga = async (t: IDBTransaction): Promise<TitulliIHequr[]> =>
  lexoTitujtEHequr((await nga(t.objectStore(CILESIMET).get(CELESI_TITUJT_E_HEQUR) as IDBRequest<{ celesi: string; vlera: string } | undefined>))?.vlera);
const ruajTitujt = async (t: IDBTransaction, titujt: readonly TitulliIHequr[]): Promise<void> => {
  await nga(t.objectStore(CILESIMET).put({ celesi: CELESI_TITUJT_E_HEQUR, vlera: JSON.stringify(titujt) }));
};
/** The book ids that sentences, actions and places in the plan point to. `t` covers IDETE, PLANET and VAZOT. */
async function lidhjet(t: IDBTransaction): Promise<string[]> {
  const idete = await nga(t.objectStore(IDETE).getAll() as IDBRequest<RreshtiIde[]>);
  const planet = await nga(t.objectStore(PLANET).getAll() as IDBRequest<RreshtiPlan[]>);
  const vazot = await nga(t.objectStore(VAZOT).getAll() as IDBRequest<RreshtiVazo[]>);
  return [...idete, ...planet, ...vazot].flatMap((r) => r.liber_id ?? []);
}
/** Drops the names nothing needs any more. `t` covers CILESIMET, LIBRA and what `lidhjet` needs. */
async function pastroTitujt(t: IDBTransaction): Promise<void> {
  const titujt = await titujtNga(t);
  if (titujt.length === 0) return;
  const libra = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
  const mbeten = titujtNePerdorim(titujt, new Set(await lidhjet(t)), new Set(libra.filter((r) => r.skedari).map((r) => r.id)));
  if (mbeten.length !== titujt.length) await ruajTitujt(t, mbeten);
}

/** What a pot and the names around it need when the pot gets another book or goes. */
const RAFTET_E_VAZOVE = [VAZOT, LIBRA, CILESIMET, IDETE, PLANET];
/** A pot is about to go, or to stand for another book. A book that left the shelf before 1.7.0 is known as read only there: its ring stays (rule 114). */
async function mbajUnazen(t: IDBTransaction, vazoId: Id): Promise<void> {
  const v = await nga(t.objectStore(VAZOT).get(vazoId) as IDBRequest<RreshtiVazo | undefined>), libri = v && liberiIVazos(v);
  const tehequrit = libri ? meTeHequrin(await tekstiITeHequrve(t), libri) : null;
  if (tehequrit !== null) await nga(t.objectStore(CILESIMET).put({ celesi: CELESI_TE_HEQURIT, vlera: tehequrit }));
}
/** Rule 208: the pot `v` with its book. What it stood for before leaves its ring, and its name when nothing else needs it. */
async function ruajLidhjen(t: IDBTransaction, v: RreshtiVazo): Promise<Vazo> {
  await mbajUnazen(t, v.id);
  await nga(t.objectStore(VAZOT).put(v));
  await pastroTitujt(t);
  return rreshtNeVazo(v);
}

const b64NeBajte = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
/** SHA-256 of the file's bytes in lower-case hex, as `File.digest` gives it on the phone. Undefined where the browser cannot. Never throws. */
async function gjurmaE(b64: string): Promise<string | undefined> {
  try {
    const h = await crypto.subtle.digest('SHA-256', b64NeBajte(b64));
    return Array.from(new Uint8Array(h), (x) => x.toString(16).padStart(2, '0')).join('');
  } catch (e) { console.warn('gjurma e skedarit nuk u llogarit:', e); return undefined; }
}

/** Reads a few small parts of an EPUB kept as base64. A failure is a warning only, and null. */
async function brendaEpubit<T>(b64: string, pune: (l: LexuesiIPjeseve) => Promise<T>): Promise<T | null> {
  try {
    const b = b64NeBajte(b64);
    return await pune({ madhesia: b.length, lexo: async (nga_, sa) => b.subarray(nga_, nga_ + sa) });
  } catch (e) { console.warn('EPUB-i nuk u lexua', e); return null; }
}
/** The names read from the EPUBs, written into the shelf and the plan. Returns how many books changed. */
async function shkruajEmrat(t: IDBTransaction, lexuar: ReadonlyMap<Id, EmriILexuar>): Promise<number> {
  const tani_ = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
  const teRinj = emratERinj(tani_, lexuar);
  for (const e of teRinj) {
    const re: RreshtiLiber = { ...(tani_.find((l) => l.id === e.id) as RreshtiLiber), titulli: e.titulli, autori: e.autori };
    await nga(t.objectStore(LIBRA).put(re));
    await emertoVazon(t, re);
  }
  return teRinj.length;
}
/** Gives a file to a book that has none. A book still called like its file takes the name it carries inside (as lidhKopjen on the phone). */
async function lidhKopjen(t: IDBTransaction, r: RreshtiLiber, b64: string, emriISkedarit: string, teDhenat: TeDhenatEEpub | null): Promise<Liber> {
  await nga(t.objectStore(SKEDARET).put({ id: r.id, base64: b64 }));
  await nga(t.objectStore(LIBRA).put({ ...r, skedari: `${SKEDARET}/${r.id}` }));
  if (teDhenat && eshteEmriISkedarit(r.titulli, emriISkedarit)) await shkruajEmrat(t, new Map([[r.id, { para: r.titulli, ...teDhenat }]]));
  return rreshtNeLiber(await nga(t.objectStore(LIBRA).get(r.id) as IDBRequest<RreshtiLiber>));
}
/** The pot's copy of a book's name (rule 37): the pot of this book, or the one with its free-book key. */
async function emertoVazon(t: IDBTransaction, l: RreshtiLiber): Promise<void> {
  for (const v of await nga(t.objectStore(VAZOT).getAll() as IDBRequest<RreshtiVazo[]>)) {
    if (v.liber_id === l.id || (!!v.celesi_falas && v.celesi_falas === l.burimi)) await nga(t.objectStore(VAZOT).put({ ...v, titulli: l.titulli, autori: l.autori }));
  }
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

  async function ndryshoRreshtin(id: Id, ndryshimet: Partial<RreshtiPlan>, mesazhi: string): Promise<void> {
    try {
      await transaksion(baza, [PLANET], 'readwrite', async (t) => {
        const r = await nga(t.objectStore(PLANET).get(id) as IDBRequest<RreshtiPlan | undefined>);
        if (!r) throw new GabimDepoje(GABIM_VEPRIMI_MUNGON, `id=${id}`);
        await nga(t.objectStore(PLANET).put({ ...r, ...ndryshimet }));
      });
    } catch (e) { throw gabim(mesazhi, e); }
  }

  /** Attaches a file to a book that has none (vendosSkedarin), in one transaction with the book row. With `kthejNeseKaSkedar` (a download of a
   *  book already on the shelf) a book that has its file is the answer, not an error. */
  async function vendosBrenda(liberId: Id, s: SkedarIZgjedhur, kthejNeseKaSkedar: boolean, nderro = false): Promise<Liber> {
    let rezultati: Liber | undefined;
    // Read before the transaction, which ends by itself while something else is awaited. A download has the shelf's own title.
    const epub = !!s.base64 && llojiNgaKoka(Uint8Array.from(bajtatENjeBase64(s.base64, BAJTE_PER_LLOJIN))) === 'epub';
    const pengesa = epub ? await brendaEpubit(s.base64 as string, pengesaEEpubit) : null;
    const teDhenat = epub && !kthejNeseKaSkedar ? await brendaEpubit(s.base64 as string, lexoTeDhenatEEpub) : null;
    try {
      await transaksion(baza, [LIBRA, SKEDARET, VAZOT], 'readwrite', async (t) => {
        const r = await nga(t.objectStore(LIBRA).get(liberId) as IDBRequest<RreshtiLiber | undefined>);
        if (!r) throw new GabimDepoje(GABIM_SKEDARI_PA_LIBER, `id=${liberId}`);
        const liber = rreshtNeLiber(r);
        if (liber.skedari && !nderro) { if (kthejNeseKaSkedar) { rezultati = liber; return; } throw new GabimDepoje(GABIM_KA_SKEDAR, `id=${liberId}`); }
        if (liber.lloji === 'leter') throw new GabimDepoje(GABIM_LIBRI_NE_LETER, `id=${liberId}`);
        kontrolloMadhesine(s.madhesia);
        if (!s.base64) throw new GabimDepoje('Ky skedar nuk mund të hapet.', 'SkedarIZgjedhur pa base64');
        if (madhesiaBase64(s.base64) > MADHESIA_MAKS_LIBRIT) throw new GabimDepoje(GABIM_SHUME_I_MADH, 'madhesia reale');
        const lloji = llojiNgaKoka(Uint8Array.from(bajtatENjeBase64(s.base64, BAJTE_PER_LLOJIN)));
        if (!lloji) throw new GabimDepoje(GABIM_JO_LIBER);
        if (lloji !== liber.lloji) throw new GabimDepoje(gabimLlojiTjeter(liber.lloji), `skedari=${lloji}`);
        if (pengesa) throw gabimEpubi(pengesa, kthejNeseKaSkedar);
        rezultati = await lidhKopjen(t, r, s.base64, s.emri, teDhenat);
      });
    } catch (e) { throw gabim('Skedari nuk u ruajt. Provo përsëri.', e); }
    return rezultati as Liber;
  }

  async function shto(s: SkedarIZgjedhur, prejardhja: PrejardhjaELibrit | undefined, teNjejtin: boolean): Promise<{ liber: Liber; iRi: boolean }> {
    if (prejardhja) {
      // Already on the shelf: nothing is stored. (Checked again inside the write transaction below, which settles a race.)
      let ekziston: RreshtiLiber | undefined;
      try { ekziston = await transaksion(baza, [LIBRA], 'readonly', (t) => nga(t.objectStore(LIBRA).index(INDEKSI_BURIMI).get(prejardhja.burimi) as IDBRequest<RreshtiLiber | undefined>)); }
      catch (e) { throw gabim('Libri nuk u ruajt. Provo përsëri.', e); }
      if (ekziston) { const e = rreshtNeLiber(ekziston); return { liber: eshtePaSkedar(e) ? await vendosBrenda(e.id, s, true) : e, iRi: false }; } // a book restored from a backup gets its file now
    }
    kontrolloMadhesine(s.madhesia);
    if (!s.base64) throw new GabimDepoje('Ky skedar nuk mund të hapet.', 'SkedarIZgjedhur pa base64');
    const b64 = s.base64;
    if (madhesiaBase64(b64) > MADHESIA_MAKS_LIBRIT) throw new GabimDepoje(GABIM_SHUME_I_MADH, 'madhesia reale');
    const lloji = llojiNgaKoka(Uint8Array.from(bajtatENjeBase64(b64, BAJTE_PER_LLOJIN)));
    if (!lloji) throw new GabimDepoje(GABIM_JO_LIBER);

    const pengesa = lloji === 'epub' ? await brendaEpubit(b64, pengesaEEpubit) : null;
    if (pengesa) throw gabimEpubi(pengesa, !!prejardhja);

    const id = krijoId(), teDhenat = !prejardhja && lloji === 'epub' ? await brendaEpubit(b64, lexoTeDhenatEEpub) : null;
    const liber = prejardhja ? librinERiMePrejardhje(id, s.emri, lloji, `${SKEDARET}/${id}`, prejardhja)
      : meEmrinEVet(librinERi(id, s.emri, lloji, `${SKEDARET}/${id}`), teDhenat);
    let tjeter: Liber | undefined;
    let iRuajtur = liber;
    try {
      // The digest before the write (nothing else may be awaited inside it), only when some removed book could be recognised by it.
      const gjurma = !prejardhja && (await transaksion(baza, [CILESIMET], 'readonly', titujtNga)).some((t) => t.gjurma) ? await gjurmaE(b64) : undefined;
      // One transaction: the file and the row go in together or not at all, so no orphan file is left behind.
      await transaksion(baza, [LIBRA, SKEDARET, VAZOT, CILESIMET], 'readwrite', async (t) => {
        if (prejardhja) {
          // Write transactions on the books store run one after another, so this check and the add below cannot interleave with another call.
          const r = await nga(t.objectStore(LIBRA).index(INDEKSI_BURIMI).get(prejardhja.burimi) as IDBRequest<RreshtiLiber | undefined>);
          if (r) { tjeter = rreshtNeLiber(r); return; }
        }
        const ekzistuesit = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
        if (teNjejtin) {
          for (const r of ekzistuesit) {
            if (!r.skedari || r.lloji !== lloji) continue;
            const f = await nga(t.objectStore(SKEDARET).get(r.id) as IDBRequest<{ id: string; base64: string } | undefined>);
            if (f?.base64 === b64) { tjeter = rreshtNeLiber(r); return; }
          }
          const qePriste = qePretGjurmen(await titujtNga(t), ekzistuesit, lloji, gjurma) ?? libriQePretSkedarin(ekzistuesit, lloji, s.emri, teDhenat);
          if (qePriste) { tjeter = await lidhKopjen(t, qePriste, b64, s.emri, teDhenat); return; }
        }
        // A removed book that left work here comes back with its id and name (rule 127).
        const titujt = await titujtNga(t);
        const iHequr = gjejTeHequrin(titujt, { burimi: prejardhja?.burimi, gjurma, lloji }, ekzistuesit);
        if (iHequr) {
          iRuajtur = { ...ringjall(liber, iHequr), skedari: `${SKEDARET}/${iHequr.id}` }; // the browser keeps a file under its book's id
          await ruajTitujt(t, titujt.filter((x) => x.id !== iHequr.id));
        } else if (prejardhja) {
          const id = idEMbaruar(lexoTeHequrit(await tekstiITeHequrve(t)), prejardhja.burimi, (x) => ekzistuesit.some((l) => l.id === x));
          if (id) iRuajtur = { ...liber, id, skedari: `${SKEDARET}/${id}` };
        }
        iRuajtur.titulli = titullUnik(iRuajtur.titulli, ekzistuesit.map((r) => r.titulli));
        await nga(t.objectStore(SKEDARET).put({ id: iRuajtur.id, base64: b64 }));
        await nga(t.objectStore(LIBRA).add(liberNeRresht(iRuajtur)));
      });
    } catch (e) { throw gabim('Libri nuk u ruajt. Provo përsëri.', e); }
    return tjeter ? { liber: tjeter, iRi: false } : { liber: iRuajtur, iRi: true };
  }

  return {
    async listoLibrat() {
      try { return await listo(); } catch (e) { throw gabim('Librat nuk u lexuan. Provo përsëri.', e); }
    },

    async shtoLiber(s: SkedarIZgjedhur, prejardhja?: PrejardhjaELibrit): Promise<Liber> { return (await shto(s, prejardhja, false)).liber; },

    pranoSkedarin(s: SkedarIZgjedhur): Promise<{ liber: Liber; iRi: boolean }> { return shto(s, undefined, true); },

    async ndryshoLibrin(id: Id, e: EmriILibrit): Promise<Liber> {
      const emri = pastroEmrin(e);
      try {
        return await transaksion(baza, [LIBRA, VAZOT], 'readwrite', async (t) => {
          const r = await nga(t.objectStore(LIBRA).get(id) as IDBRequest<RreshtiLiber | undefined>);
          if (!r) throw new GabimDepoje(GABIM_LIBRI_MUNGON, `id=${id}`);
          const re: RreshtiLiber = { ...r, ...emri };
          await nga(t.objectStore(LIBRA).put(re));
          await emertoVazon(t, re);
          return rreshtNeLiber(re);
        });
      } catch (g) { throw gabim('Titulli nuk u ruajt. Provo përsëri.', g); }
    },

    async plotesoTitujt(): Promise<number> {
      try {
        const { bere, libra } = await transaksion(baza, [LIBRA, CILESIMET], 'readonly', async (t) => ({
          bere: await nga(t.objectStore(CILESIMET).get(CELESI_TITUJT)), libra: await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>),
        }));
        if (bere) return 0;
        const lexuar = new Map<Id, EmriILexuar>();
        for (const l of libra.filter(priteTitullin)) {
          const f = await transaksion(baza, [SKEDARET], 'readonly', (t) => nga(t.objectStore(SKEDARET).get(l.id) as IDBRequest<{ id: string; base64: string } | undefined>));
          const e = f ? await brendaEpubit(f.base64, lexoTeDhenatEEpub) : null;
          if (e) lexuar.set(l.id, { para: l.titulli, ...e });
        }
        return await transaksion(baza, [LIBRA, VAZOT, CILESIMET], 'readwrite', async (t) => {
          const sa = await shkruajEmrat(t, lexuar);
          await nga(t.objectStore(CILESIMET).put({ celesi: CELESI_TITUJT, vlera: 'po' }));
          return sa;
        });
      } catch (e) { console.warn('titujt nga EPUB-et nuk u plotësuan:', e); return 0; }
    },

    async fshiLiber(id: Id): Promise<void> {
      try {
        // The digest first: nothing else may be awaited inside the transaction. Without it the book is only not recognised later.
        let gjurma: { base64: string; vlera: string } | undefined;
        try {
          const f = await transaksion(baza, [SKEDARET, IDETE, PLANET, VAZOT], 'readonly', async (t) => ((await lidhjet(t)).includes(id)
            ? nga(t.objectStore(SKEDARET).get(id) as IDBRequest<{ id: string; base64: string } | undefined>) : undefined));
          const vlera = f ? await gjurmaE(f.base64) : undefined;
          if (f && vlera) gjurma = { base64: f.base64, vlera };
        } catch (e) { console.warn('gjurma e skedarit nuk u llogarit:', e); }
        await transaksion(baza, [LIBRA, POZICIONET, SKEDARET, CILESIMET, IDETE, PLANET, VAZOT], 'readwrite', async (t) => {
          const r = await nga(t.objectStore(LIBRA).get(id) as IDBRequest<RreshtiLiber | undefined>);
          if (r) {
            const tehequrit = meTeHequrin(await tekstiITeHequrve(t), r); // its ring stays (rule 114)
            if (tehequrit !== null) await nga(t.objectStore(CILESIMET).put({ celesi: CELESI_TE_HEQURIT, vlera: tehequrit }));
            // And its name, while a sentence, an action or a place in the plan of it is still here (rule 126).
            const titujt = await titujtNga(t), pa = titujt.filter((x) => x.id !== id);
            const mbetet = (await lidhjet(t)).includes(id);
            if (mbetet) {
              const f = await nga(t.objectStore(SKEDARET).get(id) as IDBRequest<{ id: string; base64: string } | undefined>);
              pa.push(titulliIHequrNga(r, gjurma && f?.base64 === gjurma.base64 ? gjurma.vlera : undefined));
            }
            if (mbetet || pa.length !== titujt.length) await ruajTitujt(t, pa);
          }
          await nga(t.objectStore(POZICIONET).delete(id));
          await nga(t.objectStore(SKEDARET).delete(id));
          await nga(t.objectStore(LIBRA).delete(id));
        });
      } catch (e) { throw gabim('Libri nuk u hoq. Provo përsëri.', e); }
    },

    async lexoSkedarin(id: Id): Promise<string> {
      let r: RreshtiLiber | undefined;
      let rr: { id: string; base64: string } | undefined;
      try {
        await transaksion(baza, [LIBRA, SKEDARET], 'readonly', async (t) => {
          r = await nga(t.objectStore(LIBRA).get(id) as IDBRequest<RreshtiLiber | undefined>);
          if (r?.skedari) rr = await nga(t.objectStore(SKEDARET).get(id) as IDBRequest<{ id: string; base64: string } | undefined>);
        });
      } catch (e) { throw gabim('Libri nuk u hap. Provo përsëri.', e); }
      if (!r) throw new GabimDepoje('Libri nuk u gjet.', `id=${id}`);
      if (rr) return rr.base64;
      if (r.skedari) {
        // Same as on the phone (depo.ts): the row says that the file is gone, unless one was attached meanwhile.
        try {
          await transaksion(baza, [LIBRA, SKEDARET], 'readwrite', async (t) => {
            const tani = await nga(t.objectStore(LIBRA).get(id) as IDBRequest<RreshtiLiber | undefined>);
            const skedari = await nga(t.objectStore(SKEDARET).getKey(id) as IDBRequest<IDBValidKey | undefined>);
            if (tani?.skedari && skedari === undefined) await nga(t.objectStore(LIBRA).put({ ...tani, skedari: null }));
          });
        } catch (e) { console.warn('skedari që mungon nuk u shënua:', e); }
      }
      throw new GabimDepoje(GABIM_PA_SKEDAR, `id=${id}`);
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

    async shtoIde(i: IdeERe): Promise<Ide> {
      const teksti = pastroIdene(i.teksti);
      if (teksti === '') throw new GabimDepoje(GABIM_IDE_BOSHE, 'teksti bosh');
      if (!vendiIVlefshem(i.vendi)) throw new GabimDepoje(GABIM_VENDI, `vendi=${String(i.vendi)}`);
      const ide: Ide = { id: krijoId(), liberId: i.liberId, vendi: i.vendi, teksti, shenimi: null, faqja: i.faqja ?? null, cfi: i.cfi ?? null, kapur: tani() };
      try {
        await transaksion(baza, [LIBRA, IDETE], 'readwrite', async (t) => {
          if (!(await nga(t.objectStore(LIBRA).getKey(ide.liberId)))) throw new GabimDepoje(GABIM_LIBRI_MUNGON, `liber_id=${ide.liberId}`);
          await nga(t.objectStore(IDETE).add(ideNeRresht(ide)));
        });
      } catch (e) { throw gabim('Fjalia nuk u ruajt. Provo përsëri.', e); }
      return ide;
    },

    async listoIdete(f?: { liberId?: Id; vendi?: Vendi }): Promise<IdeNeThesar[]> {
      try {
        return await transaksion(baza, [LIBRA, IDETE, CILESIMET], 'readonly', async (t) => {
          const ideteRr = await nga(t.objectStore(IDETE).getAll() as IDBRequest<RreshtiIde[]>);
          const libra = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
          const sipasId = new Map(libra.map((l) => [l.id, l]));
          const titujt = sipasIdse(await titujtNga(t));
          return renditIdete(ideteRr
            .filter((r) => (f?.liberId === undefined || r.liber_id === f.liberId) && (f?.vendi === undefined || r.vendi === f.vendi))
            .map((r) => ({ ide: rreshtNeIde(r), ...emriILidhjes(r.liber_id, { titulli: sipasId.get(r.liber_id)?.titulli, autori: sipasId.get(r.liber_id)?.autori }, titujt) })));
        });
      } catch (e) { throw gabim('Idetë nuk u lexuan. Provo përsëri.', e); }
    },

    async vendetELibrave(): Promise<ReadonlyMap<Id, Vendi>> {
      try {
        const rr = await transaksion(baza, [IDETE], 'readonly', (t) => nga(t.objectStore(IDETE).getAll() as IDBRequest<RreshtiIde[]>));
        return vendetNgaNumrat(rr.map((r) => ({ liber_id: r.liber_id, vendi: r.vendi, n: 1, e_fundit: r.kapur })));
      } catch (e) { throw gabim('Idetë nuk u lexuan. Provo përsëri.', e); }
    },

    async ndryshoShenimin(id: Id, shenimi: string | null): Promise<void> {
      try {
        await transaksion(baza, [IDETE], 'readwrite', async (t) => {
          const r = await nga(t.objectStore(IDETE).get(id) as IDBRequest<RreshtiIde | undefined>);
          if (!r) throw new GabimDepoje(GABIM_IDEJA_MUNGON, `id=${id}`);
          await nga(t.objectStore(IDETE).put({ ...r, shenimi: pastroShenimin(shenimi) }));
        });
      } catch (e) { throw gabim('Shënimi nuk u ruajt. Provo përsëri.', e); }
    },

    async ndryshoIden(id: Id, n: { teksti: string; vendi: Vendi }): Promise<Ide> {
      const teksti = pastroIdene(n.teksti);
      if (teksti === '') throw new GabimDepoje(GABIM_FJALIA_BOSHE, 'teksti bosh');
      if (!vendiIVlefshem(n.vendi)) throw new GabimDepoje(GABIM_VENDI, `vendi=${String(n.vendi)}`);
      try {
        return await transaksion(baza, [IDETE], 'readwrite', async (t) => {
          const r = await nga(t.objectStore(IDETE).get(id) as IDBRequest<RreshtiIde | undefined>);
          if (!r) throw new GabimDepoje(GABIM_IDEJA_MUNGON, `id=${id}`);
          const re: RreshtiIde = { ...r, teksti, vendi: n.vendi };
          await nga(t.objectStore(IDETE).put(re));
          return rreshtNeIde(re);
        });
      } catch (e) { throw gabim('Fjalia nuk u ruajt. Provo përsëri.', e); }
    },

    async fshiIde(id: Id): Promise<void> {
      try {
        await transaksion(baza, [IDETE, RIKUJTIMET, PLANET, VAZOT, LIBRA, CILESIMET], 'readwrite', async (t) => {
          await nga(t.objectStore(IDETE).delete(id));
          await nga(t.objectStore(RIKUJTIMET).delete(id));
          await pastroTitujt(t);
        });
      }
      catch (e) { throw gabim('Fjalia nuk u hoq. Provo përsëri.', e); }
    },

    async rikujtimet(tani: Kur): Promise<RikujtimetESotme> {
      try {
        return await transaksion(baza, [LIBRA, IDETE, RIKUJTIMET, CILESIMET], 'readonly', async (t) => {
          const ideteRr = await nga(t.objectStore(IDETE).getAll() as IDBRequest<RreshtiIde[]>);
          const libra = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
          const rik = await nga(t.objectStore(RIKUJTIMET).getAll() as IDBRequest<RreshtiRikujtim[]>);
          const titujt = new Map(libra.map((l) => [l.id, l.titulli]));
          const sipasId = new Map(rik.map((r) => [r.ide_id, r]));
          const teHequr = sipasIdse(await titujtNga(t));
          return llogaritRikujtimet(ideteRr.map((r) => {
            const { titulliLibrit, hequr } = emriILidhjes(r.liber_id, { titulli: titujt.get(r.liber_id) }, teHequr);
            return { ide: rreshtNeIde(r), titulliLibrit, hequr, rikujtim: sipasId.get(r.id) ?? null };
          }), tani);
        });
      } catch (e) { throw gabim('Idetë për sot nuk u lexuan. Provo përsëri.', e); }
    },

    async ruajRikujtimin(r: Rikujtim): Promise<void> {
      const p = pastroRikujtimin(r);
      try {
        await transaksion(baza, [IDETE, RIKUJTIMET], 'readwrite', async (t) => {
          if (!(await nga(t.objectStore(IDETE).getKey(p.ide_id)))) throw new GabimDepoje(GABIM_IDEJA_PA_RIKUJTIM, `ide_id=${p.ide_id}`);
          await nga(t.objectStore(RIKUJTIMET).put(p));
        });
      } catch (e) { throw gabim('Rikujtimi nuk u ruajt. Provo përsëri.', e); }
    },

    async ruajSeancen(s: Seanca): Promise<void> {
      if (!seancaRuhet(s)) return;
      try { await transaksion(baza, [SEANCAT], 'readwrite', (t) => nga(t.objectStore(SEANCAT).put(seancaNeRresht(s)))); }
      catch (e) { throw gabim('Seanca nuk u ruajt.', e); }
    },

    async listoSeancat(nga_: Kur): Promise<Seanca[]> {
      try {
        const rr = await transaksion(baza, [SEANCAT], 'readonly', (t) => nga(t.objectStore(SEANCAT).getAll() as IDBRequest<RreshtiSeance[]>));
        return seancatNga(rr.map(rreshtNeSeance), nga_);
      } catch (e) { throw gabim('Seancat nuk u lexuan.', e); }
    },

    async merrQellimin(): Promise<number> {
      try {
        const r = await transaksion(baza, [CILESIMET], 'readonly', (t) => nga(t.objectStore(CILESIMET).get(CELESI_QELLIMI) as IDBRequest<{ celesi: string; vlera: string } | undefined>));
        return pareQellimin(r?.vlera);
      } catch (e) { throw gabim('Qëllimi nuk u lexua.', e); }
    },

    async ruajQellimin(minuta: number): Promise<void> {
      if (!qellimIVlefshem(minuta)) throw new GabimDepoje(GABIM_QELLIMI, `minuta=${String(minuta)} jo nga ${QELLIMET_DITORE.join(',')}`);
      try { await transaksion(baza, [CILESIMET], 'readwrite', (t) => nga(t.objectStore(CILESIMET).put({ celesi: CELESI_QELLIMI, vlera: String(minuta) }))); }
      catch (e) { throw gabim(GABIM_QELLIMI, e); }
    },

    async shtoPlan(p: PlanIRi): Promise<Plan> {
      const veprimi = pastroVeprimin(p.veprimi);
      if (veprimi === '') throw new GabimDepoje(GABIM_VEPRIMI_BOSH, 'veprimi bosh');
      const plan: Plan = { id: krijoId(), ideId: p.ideId, veprimi, afati: pastroKohen(p.afati), kryer: null, siShkoi: null };
      try {
        await transaksion(baza, [IDETE, PLANET], 'readwrite', async (t) => {
          const ide = await nga(t.objectStore(IDETE).get(plan.ideId) as IDBRequest<RreshtiIde | undefined>);
          if (!ide) throw new GabimDepoje(GABIM_PLANI_IDEJA_MUNGON, `ide_id=${plan.ideId}`);
          await nga(t.objectStore(PLANET).add(planNeRresht(plan, tani(), ide.liber_id)));
        });
      } catch (e) { throw gabim('Veprimi nuk u ruajt. Provo përsëri.', e); }
      return plan;
    },

    async listoPlanet(): Promise<PlanNeRruge[]> {
      try {
        return await transaksion(baza, [LIBRA, IDETE, PLANET, CILESIMET], 'readonly', async (t) => {
          const rr = await nga(t.objectStore(PLANET).getAll() as IDBRequest<RreshtiPlan[]>);
          const ideteRr = await nga(t.objectStore(IDETE).getAll() as IDBRequest<RreshtiIde[]>);
          const libra = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
          const ideSipasId = new Map(ideteRr.map((r) => [r.id, r]));
          const titujt = new Map(libra.map((l) => [l.id, l.titulli]));
          const teHequr = sipasIdse(await titujtNga(t));
          return renditPlanet(rr.map((r) => {
            const i = ideSipasId.get(r.ide_id);
            const { titulliLibrit, hequr } = emriILidhjes(r.liber_id, { titulli: titujt.get(r.liber_id) }, teHequr);
            return { rreshti: r, ide: i ? rreshtNeIde(i) : null, titulliLibrit, hequr };
          }));
        });
      } catch (e) { throw gabim('Veprimet nuk u lexuan. Provo përsëri.', e); }
    },

    async ndryshoPlanin(id: Id, n: { veprimi: string; afati: Kur | null }): Promise<void> {
      const veprimi = pastroVeprimin(n.veprimi);
      if (veprimi === '') throw new GabimDepoje(GABIM_VEPRIMI_BOSH, 'veprimi bosh');
      await ndryshoRreshtin(id, { veprimi, afati: pastroKohen(n.afati) }, 'Veprimi nuk u ruajt. Provo përsëri.');
    },

    async shenoKryer(id: Id, kryer: Kur | null): Promise<void> {
      await ndryshoRreshtin(id, { kryer: pastroKohen(kryer) }, 'Veprimi nuk u ruajt. Provo përsëri.');
    },

    async ruajSiShkoi(id: Id, siShkoi: string | null): Promise<void> {
      await ndryshoRreshtin(id, { si_shkoi: pastroShenimin(siShkoi) }, 'Shënimi nuk u ruajt. Provo përsëri.');
    },

    async fshiPlan(id: Id): Promise<void> {
      try {
        await transaksion(baza, [PLANET, IDETE, VAZOT, LIBRA, CILESIMET], 'readwrite', async (t) => {
          await nga(t.objectStore(PLANET).delete(id));
          await pastroTitujt(t);
        });
      }
      catch (e) { throw gabim('Veprimi nuk u hoq. Provo përsëri.', e); }
    },

    async numeroPlanetEKryera(): Promise<number> {
      try {
        const rr = await transaksion(baza, [PLANET], 'readonly', (t) => nga(t.objectStore(PLANET).getAll() as IDBRequest<RreshtiPlan[]>));
        return rr.filter((r) => r.kryer !== null && r.kryer !== undefined).length;
      } catch (e) { throw gabim('Veprimet nuk u numëruan.', e); }
    },

    async shtoVazo(v: VazoERe): Promise<Vazo> {
      kontrolloVendinEVazos(v.fusha, v.nendarja);
      const kerkuaLiber = v.liberId !== undefined && v.liberId !== null;
      try {
        // One transaction: the book check, the lookup of an existing pot and the write cannot interleave with another call.
        return await transaksion(baza, RAFTET_E_VAZOVE, 'readwrite', async (t) => {
          let liber: RreshtiLiber | null = null;
          if (kerkuaLiber) {
            liber = (await nga(t.objectStore(LIBRA).get(v.liberId as string) as IDBRequest<RreshtiLiber | undefined>)) ?? null;
            if (!liber) throw new GabimDepoje(GABIM_VAZO_LIBRI_MUNGON, `liber_id=${String(v.liberId)}`);
          }
          const r = vazoERe(v, liber, krijoId(), tani());
          const vz = t.objectStore(VAZOT);
          let ekzistuese: RreshtiVazo | undefined;
          if (r.liber_id !== null) ekzistuese = await nga(vz.index('liber_id').get(r.liber_id) as IDBRequest<RreshtiVazo | undefined>);
          if (!ekzistuese && r.celesi_falas !== null) ekzistuese = await nga(vz.index('celesi_falas').get(r.celesi_falas) as IDBRequest<RreshtiVazo | undefined>);
          if (!ekzistuese) {
            const qePriste = r.liber_id === null ? null
              : vazoQePret({ liberId: r.liber_id, fusha: r.fusha, nendarja: r.nendarja }, await nga(vz.getAll() as IDBRequest<RreshtiVazo[]>), await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>));
            if (qePriste) return ruajLidhjen(t, qePriste);
            await nga(vz.add(r));
            return rreshtNeVazo(r);
          }
          const liberiMbetet = ekzistuese.liber_id !== null && ekzistuese.liber_id !== undefined
            && !!(await nga(t.objectStore(LIBRA).getKey(ekzistuese.liber_id)));
          const e: RreshtiVazo = { ...ekzistuese, fusha: r.fusha, nendarja: r.nendarja, liber_id: liberiMbetet ? ekzistuese.liber_id : (r.liber_id ?? ekzistuese.liber_id ?? null) };
          await nga(vz.put(e));
          return rreshtNeVazo(e);
        });
      } catch (e) {
        if (e instanceof GabimDepoje) throw e;
        throw gabim('Libri nuk u vendos në fushë. Provo përsëri.', e);
      }
    },

    async listoVazot(f?: { fusha?: KodiFushes }): Promise<VazoNeFushe[]> {
      try {
        return await transaksion(baza, [LIBRA, VAZOT], 'readonly', async (t) => {
          const rr = await nga(t.objectStore(VAZOT).getAll() as IDBRequest<RreshtiVazo[]>);
          const libra = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
          const sipasId = new Set(libra.map((l) => l.id));
          const sipasBurimit = new Map<string, string>();
          for (const l of libra) if (l.burimi) sipasBurimit.set(l.burimi, l.id);
          return renditVazot(rr.filter((r) => f?.fusha === undefined || r.fusha === f.fusha).map((r) => ({
            rreshti: r,
            liberiIVet: r.liber_id && sipasId.has(r.liber_id) ? r.liber_id : null,
            liberiNgaCelesi: r.celesi_falas ? sipasBurimit.get(r.celesi_falas) ?? null : null,
          })));
        });
      } catch (e) { throw gabim('Plani nuk u lexua. Provo përsëri.', e); }
    },

    async zhvendosVazon(id: Id, fusha: KodiFushes, nendarja: string): Promise<void> {
      kontrolloVendinEVazos(fusha, nendarja);
      try {
        await transaksion(baza, [VAZOT], 'readwrite', async (t) => {
          const r = await nga(t.objectStore(VAZOT).get(id) as IDBRequest<RreshtiVazo | undefined>);
          if (!r) throw new GabimDepoje(GABIM_VAZO_MUNGON, `id=${id}`);
          await nga(t.objectStore(VAZOT).put({ ...r, fusha, nendarja }));
        });
      } catch (e) {
        if (e instanceof GabimDepoje) throw e;
        throw gabim('Libri nuk u zhvendos. Provo përsëri.', e);
      }
    },

    async lidhVazon(id: Id, liberId: Id): Promise<Vazo> {
      try {
        return await transaksion(baza, RAFTET_E_VAZOVE, 'readwrite', async (t) => ruajLidhjen(t, lidhjaEVazos(id, liberId,
          await nga(t.objectStore(VAZOT).getAll() as IDBRequest<RreshtiVazo[]>), await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>))));
      } catch (e) { throw gabim('Libri nuk u vendos. Provo përsëri.', e); }
    },

    async ndryshoVazon(id: Id, e: EmriILibrit): Promise<Vazo> {
      try {
        return await transaksion(baza, [VAZOT, LIBRA], 'readwrite', async (t) => {
          const v = emriIVazos(id, e, (await nga(t.objectStore(VAZOT).get(id) as IDBRequest<RreshtiVazo | undefined>)) ?? null, await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>));
          await nga(t.objectStore(VAZOT).put(v));
          return rreshtNeVazo(v);
        });
      } catch (g) { throw gabim('Titulli nuk u ruajt. Provo përsëri.', g); }
    },

    async fshiVazo(id: Id): Promise<void> {
      try {
        await transaksion(baza, RAFTET_E_VAZOVE, 'readwrite', async (t) => {
          await mbajUnazen(t, id);
          await nga(t.objectStore(VAZOT).delete(id));
          await pastroTitujt(t); // with the last thing of a removed book goes its name
        });
      }
      catch (e) { throw gabim('Libri nuk u hoq nga fusha. Provo përsëri.', e); }
    },

    async shenoTeLexuar(liberId: Id, kur: Kur | null): Promise<void> {
      const koha = kohaELexuar(kur);
      try {
        await transaksion(baza, [LIBRA, VAZOT, CILESIMET], 'readwrite', async (t) => {
          const r = await nga(t.objectStore(LIBRA).get(liberId) as IDBRequest<RreshtiLiber | undefined>);
          if (!r) throw new GabimDepoje(GABIM_VAZO_LIBRI_MUNGON, `liber_id=${liberId}`);
          const tehequrit = paTeHequrin(await tekstiITeHequrve(t), r); // back on the shelf, the book itself says whether it has a ring (rule 114)
          if (tehequrit !== null) await nga(t.objectStore(CILESIMET).put({ celesi: CELESI_TE_HEQURIT, vlera: tehequrit }));
          await nga(t.objectStore(LIBRA).put({ ...r, mbaruar: koha }));
          const vz = t.objectStore(VAZOT);
          const vazot = new Map<string, RreshtiVazo>();
          const sipasLibrit = await nga(vz.index('liber_id').get(liberId) as IDBRequest<RreshtiVazo | undefined>);
          if (sipasLibrit) vazot.set(sipasLibrit.id, sipasLibrit);
          if (r.burimi) {
            const sipasCelesit = await nga(vz.index('celesi_falas').get(r.burimi) as IDBRequest<RreshtiVazo | undefined>);
            if (sipasCelesit) vazot.set(sipasCelesit.id, sipasCelesit);
          }
          for (const v of vazot.values()) await nga(vz.put({ ...v, mbaruar: koha }));
        });
      } catch (e) {
        if (e instanceof GabimDepoje) throw e;
        throw gabim('Libri nuk u shënua. Provo përsëri.', e);
      }
    },

    async merrGjurmetELeximit(): Promise<GjurmetELeximit> {
      try {
        return await transaksion(baza, [SEANCAT, IDETE, PLANET, LIBRA, VAZOT, CILESIMET], 'readonly', async (t) => {
          // Keys only where an index holds the column; the idea store has no index on `kapur`, so a cursor reads one row at a time.
          const seancat = await kohetNgaIndeksi(t.objectStore(SEANCAT).index('mbaroi'));
          const idete: { kapur: string; vendi: string }[] = [];
          await new Promise<void>((zgjidh, refuzo) => {
            const k = t.objectStore(IDETE).openCursor();
            k.onsuccess = () => { const c = k.result; if (c) { const { kapur, vendi } = c.value as RreshtiIde; idete.push({ kapur, vendi }); c.continue(); } else zgjidh(); };
            k.onerror = () => refuzo(k.error);
          });
          const planet = await nga(t.objectStore(PLANET).getAll() as IDBRequest<RreshtiPlan[]>);
          const librat = await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>);
          return gjurmetNgaKolonat(seancat, idete, planet.map((r) => r.kryer), librat.filter((l) => l.mbaruar), lexoTeHequrit(await tekstiITeHequrve(t)), await nga(t.objectStore(VAZOT).getAll() as IDBRequest<RreshtiVazo[]>));
        });
      } catch (e) { throw gabim('Gjurmët e leximit nuk u lexuan.', e); }
    },

    async merrPreferencat(): Promise<Preferencat> {
      try {
        const r = await transaksion(baza, [CILESIMET], 'readonly', (t) => nga(t.objectStore(CILESIMET).get(CELESI_PREFERENCAT) as IDBRequest<{ celesi: string; vlera: string } | undefined>));
        return parePreferencat(r?.vlera);
      } catch (e) { throw gabim('Preferencat nuk u lexuan.', e); }
    },

    async ndryshoPreferencat(n: Partial<Preferencat>): Promise<Preferencat> {
      try {
        // Read, merge and write in one transaction: two calls at once cannot lose each other's part.
        return await transaksion(baza, [CILESIMET], 'readwrite', async (t) => {
          const r = await nga(t.objectStore(CILESIMET).get(CELESI_PREFERENCAT) as IDBRequest<{ celesi: string; vlera: string } | undefined>);
          const re = bashkoPreferencat(parePreferencat(r?.vlera), n);
          await nga(t.objectStore(CILESIMET).put({ celesi: CELESI_PREFERENCAT, vlera: JSON.stringify(re) }));
          return re;
        });
      } catch (e) { throw gabim('Preferencat nuk u ruajtën. Provo përsëri.', e); }
    },

    async eksporto(tani: Kur): Promise<KopjaRezerve> {
      try {
        return await transaksion(baza, [LIBRA, POZICIONET, IDETE, RIKUJTIMET, SEANCAT, PLANET, VAZOT, CILESIMET], 'readonly', async (t) => ndertoKopjen(tani, {
          libra: await nga(t.objectStore(LIBRA).getAll() as IDBRequest<RreshtiLiber[]>),
          pozicionet: await nga(t.objectStore(POZICIONET).getAll() as IDBRequest<RreshtiPozicion[]>),
          idete: await nga(t.objectStore(IDETE).getAll() as IDBRequest<RreshtiIde[]>),
          rikujtimet: await nga(t.objectStore(RIKUJTIMET).getAll() as IDBRequest<RreshtiRikujtim[]>),
          seancat: await nga(t.objectStore(SEANCAT).getAll() as IDBRequest<RreshtiSeance[]>),
          planet: await nga(t.objectStore(PLANET).getAll() as IDBRequest<RreshtiPlan[]>),
          vazot: await nga(t.objectStore(VAZOT).getAll() as IDBRequest<RreshtiVazo[]>),
          tehequrit: lexoTeHequrit(await tekstiITeHequrve(t)),
          titujtEHequr: await titujtNga(t),
        }));
      } catch (e) { throw gabim('Kopja nuk u bë. Provo përsëri.', e); }
    },

    async rikthe(k: unknown): Promise<PermbledhjaERikthimit> {
      const kopja = kontrolloKopjen(k); // refuses before anything is read
      try {
        // One readwrite transaction over every store: what is read, decided and added belongs together; a failure aborts it all (rule 42).
        return await transaksion(baza, [LIBRA, POZICIONET, IDETE, RIKUJTIMET, SEANCAT, PLANET, VAZOT, CILESIMET], 'readwrite', async (t) => {
          const lexo = <T>(magazina: string) => nga(t.objectStore(magazina).getAll() as IDBRequest<T[]>);
          const plan = planifikoRikthimin(kopja, {
            libra: (await lexo<RreshtiLiber>(LIBRA)).map((r) => [r.id, r.burimi ?? null, r] as const),
            pozicionet: (await lexo<RreshtiPozicion>(POZICIONET)).map((r) => [r.liber_id, r.perqind] as const),
            ideteId: (await lexo<RreshtiIde>(IDETE)).map((r) => r.id),
            rikujtimet: (await lexo<RreshtiRikujtim>(RIKUJTIMET)).map((r) => r.ide_id),
            seancatId: (await lexo<RreshtiSeance>(SEANCAT)).map((r) => r.id),
            planetId: (await lexo<RreshtiPlan>(PLANET)).map((r) => r.id),
            vazot: (await lexo<RreshtiVazo>(VAZOT)).map((r) => [r.id, r.liber_id ?? null, r.celesi_falas ?? null] as const),
            tehequrit: lexoTeHequrit(await tekstiITeHequrve(t)),
            titujtEHequr: await titujtNga(t),
            lidhjet: await lidhjet(t),
          });
          // Rows go in with `add`, never `put`: an existing row would be refused, not replaced.
          const shto = async (magazina: string, rreshtat: readonly unknown[]) => { for (const r of rreshtat) await nga(t.objectStore(magazina).add(r)); };
          await shto(LIBRA, plan.libra);
          await shto(POZICIONET, plan.pozicionet);
          await shto(IDETE, plan.idete);
          await shto(RIKUJTIMET, plan.rikujtimet);
          await shto(SEANCAT, plan.seancat);
          await shto(PLANET, plan.planet);
          await shto(VAZOT, plan.vazot);
          // The two `put`s of a restore fill an empty read mark, on the book and on its pot, and nothing else (as MBUSH_TE_LEXUAR on the phone).
          for (const { id, kur } of plan.mbaruar) {
            const l = await nga(t.objectStore(LIBRA).get(id) as IDBRequest<RreshtiLiber>);
            if (!l.mbaruar) await nga(t.objectStore(LIBRA).put({ ...l, mbaruar: kur }));
            for (const v of await lexo<RreshtiVazo>(VAZOT)) if (!v.mbaruar && (v.liber_id === id || (!!v.celesi_falas && v.celesi_falas === l.burimi))) await nga(t.objectStore(VAZOT).put({ ...v, mbaruar: kur }));
          }
          if (plan.tehequrit) await nga(t.objectStore(CILESIMET).put({ celesi: CELESI_TE_HEQURIT, vlera: JSON.stringify(plan.tehequrit) }));
          if (plan.titujtEHequr) await ruajTitujt(t, plan.titujtEHequr);
          return plan.permbledhja;
        });
      } catch (e) { throw gabim('Rikthimi nuk u bë. Asgjë nuk u ndryshua. Provo përsëri.', e); }
    },

    async vendosSkedarin(liberId: Id, s: SkedarIZgjedhur): Promise<Liber> {
      return vendosBrenda(liberId, s, false);
    },

    async zevendesoSkedarin(liberId: Id, s: SkedarIZgjedhur): Promise<Liber> {
      return vendosBrenda(liberId, s, false, true);
    },

    async titulliNeSkedar(liberId: Id): Promise<string | null> {
      try {
        const f = await transaksion(baza, [LIBRA, SKEDARET], 'readonly', async (t) => {
          const r = await nga(t.objectStore(LIBRA).get(liberId) as IDBRequest<RreshtiLiber | undefined>);
          return r?.skedari && r.lloji === 'epub' ? nga(t.objectStore(SKEDARET).get(liberId) as IDBRequest<{ id: string; base64: string } | undefined>) : undefined;
        });
        return f ? (await brendaEpubit(f.base64, lexoTeDhenatEEpub))?.titulli ?? null : null;
      } catch (e) { console.warn('titulli në skedar nuk u lexua:', e); return null; }
    },
  };
}
