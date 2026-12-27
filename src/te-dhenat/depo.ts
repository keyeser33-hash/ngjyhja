// On-device store for phones: expo-sqlite for rows, expo-file-system for the copied book file.
// Both native modules are loaded lazily inside hapDepon: their top-level code throws when the native part is missing.
import type { SQLiteDatabase } from 'expo-sqlite';
import type * as FileSystemModuli from 'expo-file-system';
import { GabimDepoje, QELLIMET_DITORE, type RikujtimetESotme, type CilesimetLeximit, type Depo, type EmriILibrit, type IdeERe, type IdeNeThesar, type LiberNeRaft, type PlanIRi, type PlanNeRruge, type PrejardhjaELibrit, type SkedarIZgjedhur } from '../kontrata/depo';
import type { Vendi } from '../kontrata/mesazhet';
import type { Id, Ide, Kur, Liber, Plan, Pozicioni, Rikujtim, Seanca } from '../kontrata/modeli';
import {
  gabim, krijoId, kontrolloMadhesine, kufizoCilesimet,
  liberNeRresht, librinERi, librinERiMePrejardhje, pareCilesimet, titullUnik, pozicionNeRresht, renditLibrat, rreshtNeLiber, rreshtNePozicion,
  GABIM_IDE_BOSHE, GABIM_IDEJA_MUNGON, GABIM_LIBRI_MUNGON, GABIM_VENDI,
  ideNeRresht, pastroIdene, pastroShenimin, renditIdete, rreshtNeIde, tani, vendetNgaNumrat, vendiIVlefshem,
  type RreshtiIde, type RreshtiINumrave, type RreshtiLiber, type RreshtiPozicion, type RreshtiRikujtim, type RreshtiSeance,
  GABIM_IDEJA_PA_RIKUJTIM, GABIM_QELLIMI, llogaritRikujtimet, pareQellimin, pastroRikujtimin, qellimIVlefshem, rreshtNeSeance, seancaNeRresht, seancaRuhet,
  GABIM_VAZO_LIBRI_MUNGON, GABIM_VAZO_MUNGON, emriIVazos, kohaELexuar, kontrolloVendinEVazos, lidhjaEVazos, renditVazot, rreshtNeVazo, vazoERe, vazoQePret, type RreshtiVazo,
  GABIM_PLANI_IDEJA_MUNGON, GABIM_VEPRIMI_BOSH, GABIM_VEPRIMI_MUNGON, pastroKohen, pastroVeprimin, renditPlanet, type RreshtiPlan,
  GABIM_FJALIA_BOSHE, VENDI_PER_NJE_SHKRIM, emriILidhjes, eshtePaVend, gjejTeHequrin, idEMbaruar, lexoTitujtEHequr, mesazhiPaVend, ringjall, sipasIdse, titujtNePerdorim, titulliIHequrNga,
} from './logjika';
import type { KodiFushes, Vazo, VazoERe, VazoNeFushe } from '../kontrata/plani';
import { BAJTE_PER_LLOJIN, GABIM_JO_LIBER, llojiNgaKoka } from '../kontrata/ndihmese';
import type { Preferencat } from '../kontrata/aplikacioni';
import type { GjurmetELeximit } from '../kontrata/figura';
import { eshtePaSkedar, type KopjaRezerve, type PermbledhjaERikthimit, type TitulliIHequr } from '../kontrata/kopja';
import {
  GABIM_KA_SKEDAR, GABIM_LIBRI_NE_LETER, GABIM_PA_SKEDAR, GABIM_SKEDARI_PA_LIBER, bashkoPreferencat, gjurmetNgaKolonat, gabimEpubi, gabimLlojiTjeter, kontrolloKopjen, lexoTeHequrit, liberiIVazos, type VazoELexuar, meTeHequrin, ndertoKopjen, paTeHequrin, parePreferencat, planifikoRikthimin,
  emratERinj, eshteEmriISkedarit, libriQePretSkedarin, qePretGjurmen, meEmrinEVet, pastroEmrin, priteTitullin, type EmriILexuar,
} from './logjika';
import { lexoTeDhenatEEpub, pengesaEEpubit, type TeDhenatEEpub } from './titulliEpub';
import type { LexuesiIPjeseve } from './zip';
import * as SQL from './sql';

const DOSJA = 'librat';

const KOHA_MAKS_HAPJES_MS = 15_000;
type FS = typeof FileSystemModuli;
type File = FileSystemModuli.File;
interface KopjaNeDosje { id: Id; shtegu: string; kopja: File; lloji: 'pdf' | 'epub'; }
let fs: FS; // set by hapDepon before any helper below runs

function dosjaELibrave() { return new fs.Directory(fs.Paths.document, DOSJA); }
function skedariNgaShtegu(shtegu: string): File { return new fs.File(fs.Paths.document, shtegu); }

/** Free bytes, or null when the phone does not say. */
function vendiILire(): number | null {
  try { const n = fs.Paths.availableDiskSpace; return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null; } catch { return null; }
}
/** `gabim` for a write: when there is no room, say that, not that the book or the sentence is at fault (rule 142). */
function gabimShkrimi(mesazhi: string, e: unknown, nevojitet: number = VENDI_PER_NJE_SHKRIM): GabimDepoje {
  if (e instanceof GabimDepoje) return e;
  const lire = vendiILire();
  return eshtePaVend(e, nevojitet, lire) ? new GabimDepoje(mesazhiPaVend(nevojitet, lire), String(e)) : gabim(mesazhi, e);
}

/** The side copies of the database that are in its folder now. Empty when the folder cannot be read. */
function kopjetAnash(): { emri: string; skedari: File }[] {
  try {
    return new fs.Directory(fs.Paths.document, SQL.DOSJA_E_BAZES).list()
      .map((f) => ({ emri: f.uri.replace(/\/$/, '').split('/').pop() ?? '', skedari: f as File }))
      .filter((x) => SQL.KOPJA_ANASH.test(x.emri));
  } catch (e) { console.warn('dosja e bazës nuk u lexua:', e); return []; }
}

/** One copy of the database as it is, before it is upgraded (rule 138). A failure is a warning only: the upgrade goes on. */
async function mbajKopjeAnash(db: SQLiteDatabase, versioni: number, dosja: string | undefined): Promise<void> {
  try {
    const emri = SQL.emriIKopjesAnash(versioni);
    const kopja = new fs.File(fs.Paths.document, SQL.DOSJA_E_BAZES, emri);
    hiqSkedarin(kopja); // VACUUM INTO refuses a file that is there
    const shtegu = dosja ?? decodeURIComponent(new fs.Directory(fs.Paths.document, SQL.DOSJA_E_BAZES).uri.replace(/^file:\/\//, '').replace(/\/$/, ''));
    try { await db.execAsync(SQL.KOPJO_ANASH(`${shtegu}/${emri}`)); }
    catch (e) { hiqSkedarin(kopja); throw e; } // half a copy is no copy
    for (const k of kopjetAnash()) if (k.emri !== emri) hiqSkedarin(k.skedari); // the earlier one goes only once the new one is whole
  } catch (e) { console.warn('kopja anash e bazës nuk u bë:', e); }
}

const JETA_E_KOPJES_ANASH_MS = 30 * 24 * 60 * 60 * 1000;
/** After a healthy open: a side copy that has waited 30 days is not needed any more. */
function hiqKopjetEVjetra(): void {
  try {
    for (const { skedari } of kopjetAnash()) {
      const kur = skedari.lastModified ?? skedari.modificationTime;
      if (typeof kur === 'number' && Date.now() - kur > JETA_E_KOPJES_ANASH_MS) hiqSkedarin(skedari);
    }
  } catch (e) { console.warn('kopja e vjetër nuk u hoq:', e); }
}

/** Does this file lie inside the app's own cache folder? Only such a file is the app's to move or to remove. */
const eshteNeCache = (f: File): boolean => f.uri.startsWith(fs.Paths.cache.uri) && !f.uri.includes('..') && !/%2e/i.test(f.uri);

/** Removes the picker's temporary copy, only when it lies inside the app's own cache folder. A failure is a warning only. */
function hiqKopjenENgaCache(uri: string): void {
  try {
    const burimi = new fs.File(uri);
    if (eshteNeCache(burimi) && burimi.exists) burimi.delete();
  } catch (e) { console.warn('Kopja e përkohshme nuk u hoq', e); }
}

/** What the picker or a download left in the app's cache is moved: a copy of 40 MB takes time and room twice, and that file goes at the end anyway.
 *  Any other file is copied and stays as it is. */
async function sillSkedarin(burimi: File, kopja: File): Promise<void> {
  if (eshteNeCache(burimi)) {
    try { await burimi.move(kopja); return; }
    catch (e) { console.warn('skedari nuk u zhvendos, po kopjohet', e); hiqSkedarin(kopja); } // a copy does not write over what is there
  }
  await burimi.copy(kopja);
}

/** Removes a file if it is there; never throws (a missing file is fine). Returns false when removal failed for another reason. */
function hiqSkedarin(f: File): boolean {
  try { if (f.exists) f.delete(); return true; } catch (e) { console.warn('Skedari nuk u hoq', e); return false; }
}

/** Reads a few small parts of an EPUB in the app's folder, not the book. A failure is a warning only, and null. */
async function brendaEpubit<T>(f: File, pune: (l: LexuesiIPjeseve) => Promise<T>): Promise<T | null> {
  try {
    const dorezi = f.open(fs.FileMode.ReadOnly);
    try {
      return await pune({ madhesia: dorezi.size ?? 0, lexo: async (nga, sa) => { dorezi.offset = nga; return await dorezi.readBytes(sa); } });
    } finally { dorezi.close(); }
  } catch (e) { console.warn('EPUB-i nuk u lexua', e); return null; }
}

/** After a restore on a new phone (Google's copy leaves the books out, rule 122) the rows come back and the files do not: those books say so
 *  at once ("Pa skedar") instead of at the first tap. A failure only leaves it for that tap (lexoSkedarin). */
async function shenoSkedaretQeMungojne(db: SQLiteDatabase): Promise<void> {
  try {
    for (const l of await db.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT)) {
      if (l.skedari && !skedariNgaShtegu(l.skedari).exists) await db.runAsync(SQL.HIQ_SKEDARIN, [l.id, l.skedari]);
    }
  } catch (e) { console.warn('skedarët që mungojnë nuk u shënuan:', e); }
}

async function migro(db: SQLiteDatabase, dosja: string | undefined): Promise<void> {
  const rresht = await db.getFirstAsync<{ user_version: number }>(SQL.LEXO_VERSIONIN);
  const aktuali = rresht?.user_version ?? 0;
  if (aktuali > SQL.VERSIONI) throw new Error(`Baza është nga një version më i ri (${aktuali}).`);
  if (aktuali >= 1 && aktuali < SQL.VERSIONI) await mbajKopjeAnash(db, aktuali, dosja);
  for (let v = aktuali; v < SQL.VERSIONI; v++) {
    // One transaction per step: a failed step leaves the database at the previous version.
    await db.withTransactionAsync(async () => {
      await db.execAsync(SQL.MIGRIMET[v]);
      await db.execAsync(SQL.VENDOS_VERSIONIN(v + 1));
    });
  }
}

const tekstiITeHequrve = async (db: Pick<SQLiteDatabase, 'getFirstAsync'>): Promise<string | undefined> =>
  (await db.getFirstAsync<{ vlera: string }>(SQL.MERR_CILESIMET, [SQL.CELESI_TE_HEQURIT]))?.vlera;

const titujtNga = async (db: Pick<SQLiteDatabase, 'getFirstAsync'>): Promise<TitulliIHequr[]> =>
  lexoTitujtEHequr((await db.getFirstAsync<{ vlera: string }>(SQL.MERR_CILESIMET, [SQL.CELESI_TITUJT_E_HEQUR]))?.vlera);
const ruajTitujt = async (db: Pick<SQLiteDatabase, 'runAsync'>, titujt: readonly TitulliIHequr[]): Promise<void> => {
  await db.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_TITUJT_E_HEQUR, JSON.stringify(titujt)]);
};
/** Drops the names nothing needs any more: the last sentence, action and place in the plan of the book are gone, or the book is back on the shelf. */
async function pastroTitujt(t: Pick<SQLiteDatabase, 'getFirstAsync' | 'getAllAsync' | 'runAsync'>): Promise<void> {
  const titujt = await titujtNga(t);
  if (titujt.length === 0) return;
  const perdorur = new Set((await t.getAllAsync<{ liber_id: string }>(SQL.LIDHJET_E_LIBRAVE)).map((r) => r.liber_id));
  const libra = new Set((await t.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT)).filter((r) => r.skedari).map((r) => r.id));
  const mbeten = titujtNePerdorim(titujt, perdorur, libra);
  if (mbeten.length !== titujt.length) await ruajTitujt(t, mbeten);
}

/** A pot is about to go, or to stand for another book. A book that left the shelf before 1.7.0 is known as read only there: its ring stays (rule 114). */
async function mbajUnazen(t: Pick<SQLiteDatabase, 'getFirstAsync' | 'runAsync'>, vazoId: Id): Promise<void> {
  const v = await t.getFirstAsync<RreshtiVazo>(SQL.MERR_VAZON, [vazoId]), libri = v && liberiIVazos(v);
  const tehequrit = libri ? meTeHequrin(await tekstiITeHequrve(t), libri) : null;
  if (tehequrit !== null) await t.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_TE_HEQURIT, tehequrit]);
}
const ndryshoRreshtinEVazos = async (t: Pick<SQLiteDatabase, 'runAsync'>, v: RreshtiVazo): Promise<void> => {
  await t.runAsync(SQL.NDRYSHO_VAZON, [v.fusha, v.nendarja, v.liber_id, v.titulli, v.autori, v.celesi_falas, v.mbaruar, v.id]);
};
/** Rule 208: the pot `v` with its book. What it stood for before leaves its ring, and its name when nothing else needs it. */
async function ruajLidhjen(t: Pick<SQLiteDatabase, 'getFirstAsync' | 'getAllAsync' | 'runAsync'>, v: RreshtiVazo): Promise<void> {
  await mbajUnazen(t, v.id);
  await ndryshoRreshtinEVazos(t, v);
  await pastroTitujt(t);
}

async function mbyll(db: SQLiteDatabase | null): Promise<void> {
  try { await db?.closeAsync(); } catch (e) { console.warn('Lidhja me bazën nuk u mbyll', e); }
}

export async function hapDepon(): Promise<Depo> {
  let db: SQLiteDatabase | null = null;
  let anuluar = false;
  const hap = (async () => {
    // `require` (not `import()`): same lazy loading under Metro, and it runs under Jest, where a dynamic import needs a Node flag.
    const sqlite = require('expo-sqlite') as typeof import('expo-sqlite');
    fs = require('expo-file-system') as FS;
    const hapur = await sqlite.openDatabaseAsync(SQL.EMRI_DB);
    db = hapur;
    if (anuluar) { await mbyll(hapur); throw new Error('hapja u anulua nga afati'); }
    await hapur.execAsync(SQL.NDEZ_CELESAT_E_HUAJ);
    await hapur.execAsync(SQL.KOHA_PRITJES);
    await migro(hapur, sqlite.defaultDatabaseDirectory);
    const dosja = dosjaELibrave(), ishte = dosja.exists;
    dosja.create({ intermediates: true, idempotent: true });
    if (!ishte) await shenoSkedaretQeMungojne(hapur);
    hiqKopjetEVjetra();
    return hapur;
  })();
  let kohaMbaroi: ReturnType<typeof setTimeout> | undefined;
  const afati = new Promise<never>((_, refuzo) => {
    kohaMbaroi = setTimeout(() => { anuluar = true; refuzo(new Error(`hapja zgjati mbi ${KOHA_MAKS_HAPJES_MS} ms`)); }, KOHA_MAKS_HAPJES_MS);
  });
  let baza: SQLiteDatabase;
  try {
    baza = await Promise.race([hap, afati]);
  } catch (e) {
    hap.catch(() => undefined); // the late failure of the abandoned attempt is already reported below
    await mbyll(db);
    throw gabimShkrimi('Rafti nuk u hap. Provo përsëri.', e);
  } finally {
    clearTimeout(kohaMbaroi);
  }

  const fshirjet = new Map<Id, Promise<void>>();

  async function listo(): Promise<LiberNeRaft[]> {
    const libra = await baza.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT);
    const pozicionet = await baza.getAllAsync<RreshtiPozicion>(SQL.LISTO_POZICIONET);
    const sipasId = new Map<string, Pozicioni>();
    for (const r of pozicionet) sipasId.set(r.liber_id, rreshtNePozicion(r));
    return renditLibrat(libra.map((r) => ({ liber: rreshtNeLiber(r), pozicioni: sipasId.get(r.id) ?? null })));
  }

  async function gjejNgaBurimi(burimi: string): Promise<Liber | null> {
    const r = await baza.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN_NGA_BURIMI, [burimi]);
    return r ? rreshtNeLiber(r) : null;
  }

  /** Puts the picked file into the app's folder and finds its kind. The copy is removed again when anything fails or the kind is not a book. */
  async function kopjoSkedarin(s: SkedarIZgjedhur): Promise<KopjaNeDosje> {
    kontrolloMadhesine(s.madhesia);
    if (!s.uri) throw new GabimDepoje('Ky skedar nuk mund të hapet.', 'SkedarIZgjedhur pa uri');
    const burimi = new fs.File(s.uri);
    // The size of another app's file is not asked for: finding it may open the whole file, and the interface would stand still meanwhile.
    if (!s.uri.startsWith('content:')) {
      try { kontrolloMadhesine(burimi.size); } catch (e) { if (e instanceof GabimDepoje) throw e; /* size unreadable: the copy is checked below */ }
    }

    // What the copy needs, for the message when there is no room.
    let nevojitet = s.madhesia ?? 0;
    if (!nevojitet && !s.uri.startsWith('content:')) { try { nevojitet = burimi.size ?? 0; } catch { /* unknown */ } }
    const id = krijoId();
    const shtegu = `${DOSJA}/${id}.bin`;
    const kopja = skedariNgaShtegu(shtegu);
    try {
      dosjaELibrave().create({ intermediates: true, idempotent: true });
      await sillSkedarin(burimi, kopja);
    } catch (e) {
      hiqSkedarin(kopja); // first: what the half copy took is free again
      throw gabimShkrimi('Ky skedar nuk mund të hapet.', e, Math.max(nevojitet, VENDI_PER_NJE_SHKRIM));
    }

    let lloji: 'pdf' | 'epub' | null;
    try {
      kontrolloMadhesine(kopja.size);
      const dorezi = kopja.open(fs.FileMode.ReadOnly);
      try { lloji = llojiNgaKoka(await dorezi.readBytes(BAJTE_PER_LLOJIN)); } finally { dorezi.close(); }
    } catch (e) {
      hiqSkedarin(kopja);
      throw gabim('Ky skedar nuk mund të hapet.', e);
    }
    if (!lloji) { hiqSkedarin(kopja); throw new GabimDepoje(GABIM_JO_LIBER); }
    return { id, shtegu, kopja, lloji };
  }

  async function merrLibrin(id: Id): Promise<Liber | null> {
    const r = await baza.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN, [id]);
    return r ? rreshtNeLiber(r) : null;
  }

  /** What a copy says about itself; a PDF says nothing. An EPUB that is damaged or locked by a shop is refused here, before the shelf or a book
   *  points at it, and its copy goes. `shkarkim`: the app fetched it itself. */
  async function teDhenatE(k: KopjaNeDosje, shkarkim: boolean): Promise<TeDhenatEEpub | null> {
    if (k.lloji !== 'epub') return null;
    const pengesa = await brendaEpubit(k.kopja, pengesaEEpubit);
    if (pengesa) { hiqSkedarin(k.kopja); throw gabimEpubi(pengesa, shkarkim); }
    return brendaEpubit(k.kopja, lexoTeDhenatEEpub);
  }

  /** The names read from the EPUBs, written into the shelf and the plan. Returns how many books changed. */
  async function shkruajEmrat(t: Pick<SQLiteDatabase, 'getAllAsync' | 'runAsync'>, lexuar: ReadonlyMap<Id, EmriILexuar>): Promise<number> {
    let sa = 0;
    for (const e of emratERinj(await t.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT), lexuar)) {
      if ((await t.runAsync(SQL.PLOTESO_LIBRIN, [e.titulli, e.autori, e.id, e.para])).changes === 0) continue;
      await t.runAsync(SQL.EMERTO_VAZON, [e.titulli, e.autori, e.id, e.id]);
      sa++;
    }
    return sa;
  }

  /** One write of several statements on its own connection; the lock is taken before anything is read. Call only on the queue. */
  async function shkrim(pune: (t: Parameters<Parameters<SQLiteDatabase['withExclusiveTransactionAsync']>[0]>[0]) => Promise<void>): Promise<void> {
    await baza.withExclusiveTransactionAsync(async (t) => {
      await t.execAsync(SQL.KOHA_PRITJES);
      await t.execAsync(SQL.PRENO_SHKRIMIN);
      await pune(t);
    });
  }

  /** Gives a copy to a book that has no file (or, with `nderro`, instead of the one it has); null when the book was removed or got a file first. A book that is still called like its file
   *  takes the name it carries inside (rule 125): it had no file when plotesoTitujt went over the shelf. On the queue. */
  async function lidhKopjen(liber: Liber, k: KopjaNeDosje, emriISkedarit: string, teDhenat: TeDhenatEEpub | null, nderro = false): Promise<Liber | null> {
    try { if ((await baza.runAsync(nderro ? SQL.NDERRO_SKEDARIN : SQL.VENDOS_SKEDARIN, [k.shtegu, liber.id])).changes === 0) return null; }
    catch (e) { throw gabimShkrimi('Skedari nuk u ruajt. Provo përsëri.', e); }
    const meSkedar: Liber = { ...liber, skedari: k.shtegu };
    if (!teDhenat || !eshteEmriISkedarit(liber.titulli, emriISkedarit)) return meSkedar;
    try {
      let sa = 0;
      await baza.withExclusiveTransactionAsync(async (t) => {
        await t.execAsync(SQL.KOHA_PRITJES);
        await t.execAsync(SQL.PRENO_SHKRIMIN);
        sa = await shkruajEmrat(t, new Map([[liber.id, { para: liber.titulli, ...teDhenat }]]));
      });
      return (sa > 0 && await merrLibrin(liber.id)) || meSkedar;
    } catch (e) { console.warn('titulli nga EPUB-i nuk u plotësua:', e); return meSkedar; } // the file is in, and that is what was asked for
  }

  /** Attaches a file to a book (vendosSkedarin, zevendesoSkedarin). With `kthejNeseKaSkedar` (a download of a book already on the shelf) a book
   *  that got its file meanwhile is the answer, not an error. With `nderro` a file that is there is replaced. */
  async function vendosBrenda(liberId: Id, s: SkedarIZgjedhur, kthejNeseKaSkedar: boolean, nderro = false): Promise<Liber> {
    let liber: Liber | null;
    try { liber = await merrLibrin(liberId); } catch (e) { throw gabim('Skedari nuk u ruajt. Provo përsëri.', e); }
    if (!liber) throw new GabimDepoje(GABIM_SKEDARI_PA_LIBER, `id=${liberId}`);
    if (liber.skedari && !nderro) { if (kthejNeseKaSkedar) return liber; throw new GabimDepoje(GABIM_KA_SKEDAR, `id=${liberId}`); }
    if (liber.lloji === 'leter') throw new GabimDepoje(GABIM_LIBRI_NE_LETER, `id=${liberId}`);
    const k = await kopjoSkedarin(s);
    if (k.lloji !== liber.lloji) { hiqSkedarin(k.kopja); throw new GabimDepoje(gabimLlojiTjeter(liber.lloji), `skedari=${k.lloji}`); }
    const teDhenat = await teDhenatE(k, kthejNeseKaSkedar);
    let lidhur: Liber | null;
    try { lidhur = await lidhKopjen(liber, k, s.emri, liber.burimi ? null : teDhenat, nderro); }
    catch (e) { hiqSkedarin(k.kopja); throw e; }
    if (lidhur) {
      // The old file goes only now that the row points at the new one.
      if (liber.skedari && liber.skedari !== lidhur.skedari) hiqSkedarin(skedariNgaShtegu(liber.skedari));
      return lidhur;
    }
    // The book was removed, or another call gave it a file first.
    hiqSkedarin(k.kopja);
    let tani: Liber | null = null;
    try { tani = await merrLibrin(liberId); } catch { /* report below */ }
    if (tani?.skedari && kthejNeseKaSkedar) return tani;
    throw new GabimDepoje(tani ? GABIM_KA_SKEDAR : GABIM_SKEDARI_PA_LIBER, `id=${liberId}`);
  }

  /** The book that has waited for this very file since a restore (libriQePretSkedarin), now with it. null: it is a new book. Never throws. */
  async function lidhNesePritet(k: KopjaNeDosje, emriISkedarit: string, teDhenat: TeDhenatEEpub | null, gjurma?: string): Promise<Liber | null> {
    try {
      const libra = await baza.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT);
      const r = qePretGjurmen(await titujtNga(baza), libra, k.lloji, gjurma) ?? libriQePretSkedarin(libra, k.lloji, emriISkedarit, teDhenat);
      return r && await lidhKopjen(rreshtNeLiber(r), k, emriISkedarit, teDhenat);
    } catch (e) { console.warn('libri që pret skedarin nuk u gjet:', e); return null; }
  }

  /** The book on the shelf that has these very bytes, or null. A file that cannot be read now is not the same. */
  async function iNjejti(kopja: File, lloji: 'pdf' | 'epub'): Promise<Liber | null> {
    try {
      const madhesia = kopja.size;
      let gjurma: string | undefined;
      for (const r of await baza.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT)) {
        if (!r.skedari || r.lloji !== lloji) continue;
        const f = skedariNgaShtegu(r.skedari);
        if (!f.exists || f.size !== madhesia) continue;
        gjurma ??= await kopja.digest('SHA-256');
        if (await f.digest('SHA-256') === gjurma) return rreshtNeLiber(r);
      }
    } catch (e) { console.warn('skedari nuk u krahasua me raftin:', e); }
    return null;
  }

  async function shtoBrenda(s: SkedarIZgjedhur, prejardhja?: PrejardhjaELibrit): Promise<Liber> {
    if (prejardhja) {
      // Already on the shelf: nothing is copied (the caller's cache copy is removed by shtoLiber), unless the book has no file (restored from a backup).
      let ekziston: Liber | null;
      try { ekziston = await gjejNgaBurimi(prejardhja.burimi); } catch (e) { throw gabim('Libri nuk u ruajt. Provo përsëri.', e); }
      if (ekziston) return eshtePaSkedar(ekziston) ? neRadhe(() => vendosBrenda(ekziston.id, s, true)) : ekziston;
    }
    const k = await kopjoSkedarin(s);
    const ngaEpubi = await teDhenatE(k, !!prejardhja), teDhenat = prejardhja ? null : ngaEpubi, gjurma = prejardhja ? undefined : await gjurmaENevojshme(k);
    // On the queue: two calls at once must not both bring back the same removed book.
    return neRadhe(() => ruajTeRe(s, k, teDhenat, prejardhja, gjurma));
  }

  /** The digest of a new copy, only when some removed book could be recognised by it (rule 127). Never throws. */
  async function gjurmaENevojshme(k: KopjaNeDosje): Promise<string | undefined> {
    try { return (await titujtNga(baza)).some((t) => t.gjurma) ? await k.kopja.digest('SHA-256') : undefined; }
    catch (e) { console.warn('gjurma e skedarit nuk u llogarit:', e); return undefined; }
  }

  /** The row of a new book whose file is already in the app's folder: a removed book that left work here comes back with its id and name
   *  (rule 127). The copy is removed again when the row does not go in. On the queue. */
  async function ruajTeRe(s: SkedarIZgjedhur, { id, shtegu, kopja, lloji }: KopjaNeDosje, teDhenat: TeDhenatEEpub | null, prejardhja?: PrejardhjaELibrit, gjurma?: string): Promise<Liber> {
    let liber = prejardhja ? librinERiMePrejardhje(id, s.emri, lloji, shtegu, prejardhja)
      : meEmrinEVet(librinERi(id, s.emri, lloji, shtegu), teDhenat);
    try {
      const libra = await baza.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT);
      const titujt = await titujtNga(baza);
      const iHequr = gjejTeHequrin(titujt, { burimi: prejardhja?.burimi, gjurma, lloji }, libra);
      if (iHequr) liber = ringjall(liber, iHequr);
      else if (prejardhja) liber.id = idEMbaruar(lexoTeHequrit(await tekstiITeHequrve(baza)), prejardhja.burimi, (x) => libra.some((l) => l.id === x)) ?? liber.id;
      liber.titulli = titullUnik(liber.titulli, libra.map((x) => x.titulli));
      const r = liberNeRresht(liber);
      const vlerat = [r.id, r.titulli, r.autori, r.lloji, r.skedari, r.faqe_gjithsej, r.shtuar, r.mbaruar];
      // With a burimi, the unique index refuses a second book with the same key.
      const fut = async (db: Pick<SQLiteDatabase, 'runAsync'>): Promise<void> => {
        if (liber.burimi) await db.runAsync(SQL.SHTO_LIBRIN_ME_BURIM, [...vlerat, liber.burimi]);
        else await db.runAsync(SQL.SHTO_LIBRIN, vlerat);
      };
      if (!iHequr) await fut(baza);
      else await shkrim(async (t) => { await fut(t); await ruajTitujt(t, titujt.filter((x) => x.id !== iHequr.id)); });
    } catch (e) {
      hiqSkedarin(kopja);
      if (prejardhja) {
        // Another call may have stored the same book meanwhile: then that book is the answer.
        try { const tjeter = await gjejNgaBurimi(prejardhja.burimi); if (tjeter) return tjeter; } catch { /* report the first failure */ }
      }
      throw gabimShkrimi('Libri nuk u ruajt. Provo përsëri.', e);
    }
    return liber;
  }

  // One queue for the writes that need several statements (lesson 18: withTransactionAsync is not exclusive, two at once spoil each other).
  let radha: Promise<unknown> = Promise.resolve();
  function neRadhe<T>(pune: () => Promise<T>): Promise<T> {
    const rezultati = radha.then(pune, pune);
    radha = rezultati.catch(() => undefined);
    return rezultati;
  }

  return {
    async listoLibrat() {
      try { return await listo(); } catch (e) { throw gabim('Librat nuk u lexuan. Provo përsëri.', e); }
    },

    async shtoLiber(s: SkedarIZgjedhur, prejardhja?: PrejardhjaELibrit): Promise<Liber> {
      // The picker's cache copy goes away whether the add succeeds, is refused or fails.
      try { return await shtoBrenda(s, prejardhja); } finally { if (s.uri) hiqKopjenENgaCache(s.uri); }
    },

    async pranoSkedarin(s: SkedarIZgjedhur): Promise<{ liber: Liber; iRi: boolean }> {
      try {
        // The copy is made before the queue: another app may give its file slowly (from the network), and a sentence caught meanwhile must not wait.
        const k = await kopjoSkedarin(s), teDhenat = await teDhenatE(k, false), gjurma = await gjurmaENevojshme(k);
        // The rest on the queue: the same file opened twice in a row is one book, not two.
        return await neRadhe(async () => {
          const ekzistues = await iNjejti(k.kopja, k.lloji);
          if (ekzistues) { hiqSkedarin(k.kopja); return { liber: ekzistues, iRi: false }; }
          const qePriste = await lidhNesePritet(k, s.emri, teDhenat, gjurma);
          if (qePriste) return { liber: qePriste, iRi: false };
          return { liber: await ruajTeRe(s, k, teDhenat, undefined, gjurma), iRi: true };
        });
      } finally { if (s.uri) hiqKopjenENgaCache(s.uri); }
    },

    async ndryshoLibrin(id: Id, e: EmriILibrit): Promise<Liber> {
      const { titulli, autori } = pastroEmrin(e);
      return neRadhe(async () => {
        try {
          let r: RreshtiLiber | null = null;
          await baza.withExclusiveTransactionAsync(async (t) => {
            await t.execAsync(SQL.KOHA_PRITJES);
            if ((await t.runAsync(SQL.EMERTO_LIBRIN, [titulli, autori, id])).changes === 0) throw new GabimDepoje(GABIM_LIBRI_MUNGON, `id=${id}`);
            await t.runAsync(SQL.EMERTO_VAZON, [titulli, autori, id, id]);
            r = await t.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN, [id]);
          });
          return rreshtNeLiber(r!);
        } catch (g) { throw gabimShkrimi('Titulli nuk u ruajt. Provo përsëri.', g); }
      });
    },

    async plotesoTitujt(): Promise<number> {
      try {
        // The shelf as it was when this was asked: on the queue, so a name given by hand right after it is seen as one.
        const libra = await neRadhe(async () => ((await baza.getFirstAsync(SQL.MERR_CILESIMET, [SQL.CELESI_TITUJT])) ? null : baza.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT)));
        if (libra === null) return 0;
        const lexuar = new Map<Id, EmriILexuar>();
        for (const l of libra.filter(priteTitullin)) {
          const t = await brendaEpubit(skedariNgaShtegu(l.skedari as string), lexoTeDhenatEEpub);
          if (t) lexuar.set(l.id, { para: l.titulli, ...t });
        }
        // All together at the end, with the mark: a run that is cut short starts again from a shelf it did not touch.
        return await neRadhe(async () => {
          let sa = 0;
          await baza.withExclusiveTransactionAsync(async (t) => {
            await t.execAsync(SQL.KOHA_PRITJES);
            await t.execAsync(SQL.PRENO_SHKRIMIN);
            sa = await shkruajEmrat(t, lexuar);
            await t.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_TITUJT, 'po']);
          });
          return sa;
        });
      } catch (e) { console.warn('titujt nga EPUB-et nuk u plotësuan:', e); return 0; }
    },

    fshiLiber(id: Id): Promise<void> {
      const ekzistuese = fshirjet.get(id);
      if (ekzistuese) return ekzistuese;
      const pune = (async () => {
        // The digest of its file, read before the queue: a large file must not hold up a sentence being saved. Without it the book is only
        // not recognised when the same file comes back.
        let gjurma: { shtegu: string; vlera: string } | null = null;
        try {
          const r = await baza.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN, [id]);
          if (r?.skedari && (await baza.getFirstAsync(SQL.KA_LIDHJE, [id, id, id]))) {
            const f = skedariNgaShtegu(r.skedari);
            if (f.exists) gjurma = { shtegu: r.skedari, vlera: await f.digest('SHA-256') };
          }
        } catch (e) { console.warn('gjurma e skedarit nuk u llogarit:', e); }
        // On the queue with the file attach (vendosBrenda): a file attached between the read of `skedari` and the delete would be left with nobody pointing at it.
        await neRadhe(async () => {
          let shtegu: string | null = null;
          try {
            await shkrim(async (t) => {
              const r = await t.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN, [id]);
              if (!r) return;
              shtegu = r.skedari ?? null;
              // Its ring stays (rule 114).
              const tehequrit = meTeHequrin(await tekstiITeHequrve(t), r);
              if (tehequrit !== null) await t.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_TE_HEQURIT, tehequrit]);
              // And its name, while a sentence, an action or a place in the plan of it is still here (rule 126).
              const titujt = await titujtNga(t), pa = titujt.filter((x) => x.id !== id);
              const mbetet = !!(await t.getFirstAsync(SQL.KA_LIDHJE, [id, id, id]));
              if (mbetet) pa.push(titulliIHequrNga(r, gjurma && gjurma.shtegu === shtegu ? gjurma.vlera : undefined));
              if (mbetet || pa.length !== titujt.length) await ruajTitujt(t, pa);
              // The position goes by hand: this connection is a new one, where foreign_keys is off, so ON DELETE CASCADE does not run.
              await t.runAsync(SQL.FSHI_POZICIONIN, [id]);
              await t.runAsync(SQL.FSHI_LIBRIN, [id]);
            });
          } catch (e) {
            throw gabimShkrimi('Libri nuk u hoq. Provo përsëri.', e);
          }
          // The row is gone first: a leftover file is harmless, a row pointing at no file is not.
          if (shtegu) hiqSkedarin(skedariNgaShtegu(shtegu));
        });
      })().finally(() => { fshirjet.delete(id); });
      fshirjet.set(id, pune);
      return pune;
    },

    async lexoSkedarin(id: Id): Promise<string> {
      let rreshti: RreshtiLiber | null;
      try {
        rreshti = (await baza.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN, [id])) ?? null;
      } catch (e) { throw gabim('Libri nuk u hap. Provo përsëri.', e); }
      if (!rreshti) throw new GabimDepoje('Libri nuk u gjet.', `id=${id}`);
      const shtegu = rreshti.skedari;
      if (!shtegu) throw new GabimDepoje(GABIM_PA_SKEDAR, `id=${id}`);
      const f = skedariNgaShtegu(shtegu);
      if (!f.exists) {
        // Gone from the phone: from now on the book is one without a file, so the Library offers to choose or download it again. Its ideas,
        // its place in the plan and where the reading stopped stay. A read that fails for another reason (below) never comes here.
        try { await baza.runAsync(SQL.HIQ_SKEDARIN, [id, shtegu]); } catch (e) { console.warn('skedari që mungon nuk u shënua:', e); }
        throw new GabimDepoje(GABIM_PA_SKEDAR, `mungon ${shtegu}`);
      }
      try { return await f.base64(); } catch (e) { throw gabim('Libri nuk u hap. Provo përsëri.', e); }
    },

    async merrPozicionin(liberId: Id): Promise<Pozicioni | null> {
      try {
        const r = await baza.getFirstAsync<RreshtiPozicion>(SQL.MERR_POZICIONIN, [liberId]);
        return r ? rreshtNePozicion(r) : null;
      } catch (e) { throw gabim('Vendi i leximit nuk u lexua.', e); }
    },

    async ruajPozicionin(p: Pozicioni): Promise<void> {
      const r = pozicionNeRresht(p);
      try {
        await baza.runAsync(SQL.RUAJ_POZICIONIN, [r.liber_id, r.faqja, r.cfi, r.perqind, r.ndryshuar]);
      } catch (e) { throw gabimShkrimi('Vendi i leximit nuk u ruajt.', e); }
    },

    async merrCilesimet(): Promise<CilesimetLeximit> {
      try {
        const r = await baza.getFirstAsync<{ vlera: string }>(SQL.MERR_CILESIMET, [SQL.CELESI_LEXIMI]);
        return pareCilesimet(r?.vlera);
      } catch (e) { throw gabim('Cilësimet nuk u lexuan.', e); }
    },

    async ruajCilesimet(c: CilesimetLeximit): Promise<void> {
      try {
        await baza.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_LEXIMI, JSON.stringify(kufizoCilesimet(c))]);
      } catch (e) { throw gabimShkrimi('Cilësimet nuk u ruajtën.', e); }
    },

    async shtoIde(i: IdeERe): Promise<Ide> {
      const teksti = pastroIdene(i.teksti);
      if (teksti === '') throw new GabimDepoje(GABIM_IDE_BOSHE, 'teksti bosh');
      if (!vendiIVlefshem(i.vendi)) throw new GabimDepoje(GABIM_VENDI, `vendi=${String(i.vendi)}`);
      const ide: Ide = { id: krijoId(), liberId: i.liberId, vendi: i.vendi, teksti, shenimi: null, faqja: i.faqja ?? null, cfi: i.cfi ?? null, kapur: tani() };
      const r = ideNeRresht(ide);
      let ndryshime: number;
      try {
        // One statement: it inserts only when the book is on the shelf.
        ndryshime = (await baza.runAsync(SQL.SHTO_IDENE, [r.id, r.liber_id, r.vendi, r.teksti, r.faqja, r.cfi, r.kapur, r.liber_id])).changes;
      } catch (e) { throw gabimShkrimi('Fjalia nuk u ruajt. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_LIBRI_MUNGON, `liber_id=${r.liber_id}`);
      return ide;
    },

    async listoIdete(f?: { liberId?: Id; vendi?: Vendi }): Promise<IdeNeThesar[]> {
      try {
        const { sql, parametrat } = SQL.listoIdeteSql({ liberId: f?.liberId, vendi: f?.vendi });
        const rreshtat = await baza.getAllAsync<RreshtiIde & { titulli_librit: string | null; autori_librit: string | null }>(sql, parametrat);
        const titujt = sipasIdse(await titujtNga(baza));
        return renditIdete(rreshtat.map((r) => ({ ide: rreshtNeIde(r), ...emriILidhjes(r.liber_id, { titulli: r.titulli_librit, autori: r.autori_librit }, titujt) })));
      } catch (e) { throw gabim('Idetë nuk u lexuan. Provo përsëri.', e); }
    },

    async vendetELibrave(): Promise<ReadonlyMap<Id, Vendi>> {
      try { return vendetNgaNumrat(await baza.getAllAsync<RreshtiINumrave>(SQL.NUMERO_IDETE_E_LIBRAVE)); }
      catch (e) { throw gabim('Idetë nuk u lexuan. Provo përsëri.', e); }
    },

    async ndryshoShenimin(id: Id, shenimi: string | null): Promise<void> {
      let ndryshime: number;
      try { ndryshime = (await baza.runAsync(SQL.NDRYSHO_SHENIMIN, [pastroShenimin(shenimi), id])).changes; }
      catch (e) { throw gabimShkrimi('Shënimi nuk u ruajt. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_IDEJA_MUNGON, `id=${id}`);
    },

    async ndryshoIden(id: Id, n: { teksti: string; vendi: Vendi }): Promise<Ide> {
      const teksti = pastroIdene(n.teksti);
      if (teksti === '') throw new GabimDepoje(GABIM_FJALIA_BOSHE, 'teksti bosh');
      if (!vendiIVlefshem(n.vendi)) throw new GabimDepoje(GABIM_VENDI, `vendi=${String(n.vendi)}`);
      let r: RreshtiIde | null = null;
      try {
        if ((await baza.runAsync(SQL.NDRYSHO_IDENE, [teksti, n.vendi, id])).changes > 0) r = await baza.getFirstAsync<RreshtiIde>(SQL.MERR_IDENE, [id]);
      } catch (e) { throw gabimShkrimi('Fjalia nuk u ruajt. Provo përsëri.', e); }
      if (!r) throw new GabimDepoje(GABIM_IDEJA_MUNGON, `id=${id}`);
      return rreshtNeIde(r);
    },

    fshiIde(id: Id): Promise<void> {
      // With the last sentence of a removed book goes its name, in the same transaction.
      return neRadhe(async () => {
        try { await shkrim(async (t) => { await t.runAsync(SQL.FSHI_IDENE, [id]); await pastroTitujt(t); }); }
        catch (e) { throw gabimShkrimi('Fjalia nuk u hoq. Provo përsëri.', e); }
      });
    },

    async rikujtimet(tani: Kur): Promise<RikujtimetESotme> {
      try {
        const rr = await baza.getAllAsync<RreshtiIde & { titulli_librit: string | null; r_ide_id: string | null; r_hapi: number | null; r_radha_tjeter: string | null }>(SQL.LISTO_IDETE_PER_RIKUJTIM);
        const titujt = sipasIdse(await titujtNga(baza));
        return llogaritRikujtimet(rr.map((r) => {
          const { titulliLibrit, hequr } = emriILidhjes(r.liber_id, { titulli: r.titulli_librit }, titujt);
          return {
          ide: rreshtNeIde(r), titulliLibrit, hequr,
          rikujtim: r.r_ide_id === null ? null : { ide_id: r.r_ide_id, hapi: r.r_hapi ?? 0, radha_tjeter: r.r_radha_tjeter ?? null },
          };
        }), tani);
      } catch (e) { throw gabim('Idetë për sot nuk u lexuan. Provo përsëri.', e); }
    },

    async ruajRikujtimin(r: Rikujtim): Promise<void> {
      const p = pastroRikujtimin(r);
      let ndryshime: number;
      try { ndryshime = (await baza.runAsync(SQL.RUAJ_RIKUJTIMIN, [p.ide_id, p.hapi, p.radha_tjeter, p.ide_id])).changes; }
      catch (e) { throw gabimShkrimi('Rikujtimi nuk u ruajt. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_IDEJA_PA_RIKUJTIM, `ide_id=${p.ide_id}`);
    },

    async ruajSeancen(s: Seanca): Promise<void> {
      if (!seancaRuhet(s)) return;
      const r = seancaNeRresht(s);
      try { await baza.runAsync(SQL.RUAJ_SEANCEN, [r.id, r.liber_id, r.filloi, r.mbaroi, r.sekonda, r.nga_perqind, r.deri_perqind, r.ide]); }
      catch (e) { throw gabimShkrimi('Seanca nuk u ruajt.', e); }
    },

    async listoSeancat(nga: Kur): Promise<Seanca[]> {
      try { return (await baza.getAllAsync<RreshtiSeance>(SQL.LISTO_SEANCAT, [nga])).map(rreshtNeSeance); }
      catch (e) { throw gabim('Seancat nuk u lexuan.', e); }
    },

    async merrQellimin(): Promise<number> {
      try { return pareQellimin((await baza.getFirstAsync<{ vlera: string }>(SQL.MERR_CILESIMET, [SQL.CELESI_QELLIMI]))?.vlera); }
      catch (e) { throw gabim('Qëllimi nuk u lexua.', e); }
    },

    async ruajQellimin(minuta: number): Promise<void> {
      if (!qellimIVlefshem(minuta)) throw new GabimDepoje(GABIM_QELLIMI, `minuta=${String(minuta)} jo nga ${QELLIMET_DITORE.join(',')}`);
      try { await baza.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_QELLIMI, String(minuta)]); }
      catch (e) { throw gabimShkrimi(GABIM_QELLIMI, e); }
    },

    async shtoPlan(p: PlanIRi): Promise<Plan> {
      const veprimi = pastroVeprimin(p.veprimi);
      if (veprimi === '') throw new GabimDepoje(GABIM_VEPRIMI_BOSH, 'veprimi bosh');
      const krijuar = tani();
      const plan: Plan = { id: krijoId(), ideId: p.ideId, veprimi, afati: pastroKohen(p.afati), kryer: null, siShkoi: null };
      let ndryshime: number;
      try {
        // One statement: it inserts only when the idea is stored, and copies the idea's book id.
        ndryshime = (await baza.runAsync(SQL.SHTO_PLANIN, [plan.id, plan.veprimi, plan.afati, krijuar, plan.ideId])).changes;
      } catch (e) { throw gabimShkrimi('Veprimi nuk u ruajt. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_PLANI_IDEJA_MUNGON, `ide_id=${plan.ideId}`);
      return plan;
    },

    async listoPlanet(): Promise<PlanNeRruge[]> {
      try {
        const rr = await baza.getAllAsync<RreshtiPlan & { i_id: string | null; i_liber_id: string | null; i_vendi: string | null; i_teksti: string | null; i_shenimi: string | null; i_faqja: number | null; i_cfi: string | null; i_kapur: string | null; titulli_librit: string | null }>(SQL.LISTO_PLANET);
        const titujt = sipasIdse(await titujtNga(baza));
        return renditPlanet(rr.map((r) => {
          const { titulliLibrit, hequr } = emriILidhjes(r.liber_id, { titulli: r.titulli_librit }, titujt);
          return {
            rreshti: r,
            ide: r.i_id === null ? null : rreshtNeIde({ id: r.i_id, liber_id: r.i_liber_id as string, vendi: r.i_vendi as string, teksti: r.i_teksti as string, shenimi: r.i_shenimi, faqja: r.i_faqja, cfi: r.i_cfi, kapur: r.i_kapur as string }),
            titulliLibrit, hequr,
          };
        }));
      } catch (e) { throw gabim('Veprimet nuk u lexuan. Provo përsëri.', e); }
    },

    async ndryshoPlanin(id: Id, n: { veprimi: string; afati: Kur | null }): Promise<void> {
      const veprimi = pastroVeprimin(n.veprimi);
      if (veprimi === '') throw new GabimDepoje(GABIM_VEPRIMI_BOSH, 'veprimi bosh');
      let ndryshime: number;
      try { ndryshime = (await baza.runAsync(SQL.NDRYSHO_PLANIN, [veprimi, pastroKohen(n.afati), id])).changes; }
      catch (e) { throw gabimShkrimi('Veprimi nuk u ruajt. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_VEPRIMI_MUNGON, `id=${id}`);
    },

    async shenoKryer(id: Id, kryer: Kur | null): Promise<void> {
      let ndryshime: number;
      try { ndryshime = (await baza.runAsync(SQL.SHENO_KRYER, [pastroKohen(kryer), id])).changes; }
      catch (e) { throw gabimShkrimi('Veprimi nuk u ruajt. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_VEPRIMI_MUNGON, `id=${id}`);
    },

    async ruajSiShkoi(id: Id, siShkoi: string | null): Promise<void> {
      let ndryshime: number;
      try { ndryshime = (await baza.runAsync(SQL.RUAJ_SI_SHKOI, [pastroShenimin(siShkoi), id])).changes; }
      catch (e) { throw gabimShkrimi('Shënimi nuk u ruajt. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_VEPRIMI_MUNGON, `id=${id}`);
    },

    fshiPlan(id: Id): Promise<void> {
      return neRadhe(async () => {
        try { await shkrim(async (t) => { await t.runAsync(SQL.FSHI_PLANIN, [id]); await pastroTitujt(t); }); }
        catch (e) { throw gabimShkrimi('Veprimi nuk u hoq. Provo përsëri.', e); }
      });
    },

    async numeroPlanetEKryera(): Promise<number> {
      try { return (await baza.getFirstAsync<{ n: number }>(SQL.NUMERO_PLANET_E_KRYERA))?.n ?? 0; }
      catch (e) { throw gabim('Veprimet nuk u numëruan.', e); }
    },

    async shtoVazo(v: VazoERe): Promise<Vazo> {
      kontrolloVendinEVazos(v.fusha, v.nendarja);
      let liber: RreshtiLiber | null = null;
      if (v.liberId !== undefined && v.liberId !== null) {
        try { liber = (await baza.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN, [v.liberId])) ?? null; }
        catch (e) { throw gabimShkrimi('Libri nuk u vendos në fushë. Provo përsëri.', e); }
        if (!liber) throw new GabimDepoje(GABIM_VAZO_LIBRI_MUNGON, `liber_id=${String(v.liberId)}`);
      }
      const r = vazoERe(v, liber, krijoId(), tani());
      const gjej = async (): Promise<RreshtiVazo | null> => {
        if (r.liber_id !== null) { const a = await baza.getFirstAsync<RreshtiVazo>(SQL.MERR_VAZON_NGA_LIBRI, [r.liber_id]); if (a) return a; }
        if (r.celesi_falas !== null) return (await baza.getFirstAsync<RreshtiVazo>(SQL.MERR_VAZON_NGA_CELESI, [r.celesi_falas])) ?? null;
        return null;
      };
      const zhvendos = async (ekzistuesja: RreshtiVazo): Promise<Vazo> => {
        await baza.runAsync(SQL.ZHVENDOS_VAZON, [r.fusha, r.nendarja, r.liber_id, r.liber_id, ekzistuesja.id]);
        const e = await baza.getFirstAsync<RreshtiVazo>(SQL.MERR_VAZON, [ekzistuesja.id]);
        if (!e) throw new GabimDepoje(GABIM_VAZO_MUNGON, `id=${ekzistuesja.id}`);
        return rreshtNeVazo(e);
      };
      /** Rule 208: the title for later that this book was, if there is exactly one. Written on the queue, where no other call can take the same pot. */
      const lidhMeTitullin = async (liberId: Id): Promise<Vazo | null> => {
        const qePret = async (t: Pick<SQLiteDatabase, 'getAllAsync'>): Promise<RreshtiVazo | null> =>
          vazoQePret({ liberId, fusha: r.fusha, nendarja: r.nendarja }, await t.getAllAsync<RreshtiVazo>(SQL.LISTO_VAZOT_E_PLOTA), await t.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT));
        if (!(await qePret(baza))) return null;
        return neRadhe(async () => {
          let v = null as RreshtiVazo | null;
          await shkrim(async (t) => { v = await qePret(t); if (v) await ruajLidhjen(t, v); });
          return v && rreshtNeVazo(v);
        });
      };
      try {
        // Two tries: the second one settles a race, where another call stored the same book's pot between our read and our insert.
        for (let prove = 0; prove < 2; prove++) {
          const ekzistuese = await gjej();
          if (ekzistuese) return await zhvendos(ekzistuese);
          const qePriste = liber && await lidhMeTitullin(liber.id);
          if (qePriste) return qePriste;
          try {
            const ndryshime = r.liber_id === null
              ? (await baza.runAsync(SQL.SHTO_VAZON_PA_LIBER, [r.id, r.fusha, r.nendarja, r.titulli, r.autori, r.celesi_falas, r.shtuar])).changes
              : (await baza.runAsync(SQL.SHTO_VAZON_ME_LIBER, [r.id, r.fusha, r.nendarja, r.titulli, r.autori, r.celesi_falas, r.shtuar, r.liber_id])).changes;
            if (ndryshime === 0) throw new GabimDepoje(GABIM_VAZO_LIBRI_MUNGON, `liber_id=${String(r.liber_id)}`);
            return rreshtNeVazo(r);
          } catch (e) {
            if (e instanceof GabimDepoje || prove === 1) throw e;
            // a unique index refused the insert: read back and move the pot that is there
          }
        }
        throw new Error('shtoVazo: nuk u zgjidh');
      } catch (e) {
        if (e instanceof GabimDepoje) throw e;
        throw gabimShkrimi('Libri nuk u vendos në fushë. Provo përsëri.', e);
      }
    },

    async listoVazot(f?: { fusha?: KodiFushes }): Promise<VazoNeFushe[]> {
      try {
        const { sql, parametrat } = SQL.listoVazotSql(f?.fusha);
        const rr = await baza.getAllAsync<RreshtiVazo & { l1_id: string | null; l2_id: string | null }>(sql, parametrat);
        return renditVazot(rr.map((r) => ({ rreshti: r, liberiIVet: r.l1_id ?? null, liberiNgaCelesi: r.l2_id ?? null })));
      } catch (e) { throw gabim('Plani nuk u lexua. Provo përsëri.', e); }
    },

    async zhvendosVazon(id: Id, fusha: KodiFushes, nendarja: string): Promise<void> {
      kontrolloVendinEVazos(fusha, nendarja);
      let ndryshime: number;
      try { ndryshime = (await baza.runAsync(SQL.ZHVENDOS_VAZON, [fusha, nendarja, null, null, id])).changes; }
      catch (e) { throw gabimShkrimi('Libri nuk u zhvendos. Provo përsëri.', e); }
      if (ndryshime === 0) throw new GabimDepoje(GABIM_VAZO_MUNGON, `id=${id}`);
    },

    lidhVazon(id: Id, liberId: Id): Promise<Vazo> {
      return neRadhe(async () => {
        try {
          let v!: RreshtiVazo;
          await shkrim(async (t) => {
            v = lidhjaEVazos(id, liberId, await t.getAllAsync<RreshtiVazo>(SQL.LISTO_VAZOT_E_PLOTA), await t.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT));
            await ruajLidhjen(t, v);
          });
          return rreshtNeVazo(v);
        } catch (e) { throw gabimShkrimi('Libri nuk u vendos. Provo përsëri.', e); }
      });
    },

    ndryshoVazon(id: Id, e: EmriILibrit): Promise<Vazo> {
      return neRadhe(async () => {
        try {
          let v!: RreshtiVazo;
          await shkrim(async (t) => {
            v = emriIVazos(id, e, await t.getFirstAsync<RreshtiVazo>(SQL.MERR_VAZON, [id]), await t.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT));
            await ndryshoRreshtinEVazos(t, v);
          });
          return rreshtNeVazo(v);
        } catch (g) { throw gabimShkrimi('Titulli nuk u ruajt. Provo përsëri.', g); }
      });
    },

    async fshiVazo(id: Id): Promise<void> {
      return neRadhe(async () => {
        try {
          await shkrim(async (t) => {
            await mbajUnazen(t, id);
            await t.runAsync(SQL.FSHI_VAZON, [id]);
            await pastroTitujt(t); // with the last thing of a removed book goes its name
          });
        } catch (e) { throw gabimShkrimi('Libri nuk u hoq nga fusha. Provo përsëri.', e); }
      });
    },

    async shenoTeLexuar(liberId: Id, kur: Kur | null): Promise<void> {
      const koha = kohaELexuar(kur);
      // On the queue and in an exclusive transaction (its own connection): other writes wait instead of joining it (lesson 18).
      return neRadhe(async () => {
        try {
          // One transaction: the book and its pot's copy are written together or not at all. An unknown book rolls back and is refused.
          await baza.withExclusiveTransactionAsync(async (t) => {
            await t.execAsync(SQL.KOHA_PRITJES);
            const ndryshime = (await t.runAsync(SQL.SHENO_TE_LEXUAR, [koha, liberId])).changes;
            if (ndryshime === 0) throw new GabimDepoje(GABIM_VAZO_LIBRI_MUNGON, `liber_id=${liberId}`);
            await t.runAsync(SQL.SHENO_TE_LEXUAR_VAZON, [koha, liberId, liberId]);
            // Back on the shelf (from a backup, or downloaded again): its mark from before is over, so an unread book has no ring (rule 114).
            const r = await t.getFirstAsync<RreshtiLiber>(SQL.MERR_LIBRIN, [liberId]);
            const tehequrit = r ? paTeHequrin(await tekstiITeHequrve(t), r) : null;
            if (tehequrit !== null) await t.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_TE_HEQURIT, tehequrit]);
          });
        } catch (e) {
          if (e instanceof GabimDepoje) throw e;
          throw gabimShkrimi('Libri nuk u shënua. Provo përsëri.', e);
        }
      });
    },

    async merrGjurmetELeximit(): Promise<GjurmetELeximit> {
      try {
        const s = await baza.getAllAsync<{ mbaroi: string }>(SQL.KOHET_E_SEANCAVE);
        const i = await baza.getAllAsync<{ kapur: string; vendi: string }>(SQL.KOHET_E_IDEVE);
        const v = await baza.getAllAsync<{ kryer: string }>(SQL.KOHET_E_VEPRIMEVE);
        const l = await baza.getAllAsync<{ id: string; burimi: string | null; mbaruar: string }>(SQL.LIBRAT_E_MBARUAR);
        const vazot = await baza.getAllAsync<VazoELexuar>(SQL.VAZOT_E_LEXUARA);
        return gjurmetNgaKolonat(s.map((r) => r.mbaroi), i, v.map((r) => r.kryer), l, lexoTeHequrit(await tekstiITeHequrve(baza)), vazot);
      } catch (e) { throw gabim('Gjurmët e leximit nuk u lexuan.', e); }
    },

    async merrPreferencat(): Promise<Preferencat> {
      try { return parePreferencat((await baza.getFirstAsync<{ vlera: string }>(SQL.MERR_CILESIMET, [SQL.CELESI_PREFERENCAT]))?.vlera); }
      catch (e) { throw gabim('Preferencat nuk u lexuan.', e); }
    },

    ndryshoPreferencat(n: Partial<Preferencat>): Promise<Preferencat> {
      // Read, merge, write: two calls at once (the first steps and the reminder) must not lose each other's part.
      return neRadhe(async () => {
        try {
          const aktuale = parePreferencat((await baza.getFirstAsync<{ vlera: string }>(SQL.MERR_CILESIMET, [SQL.CELESI_PREFERENCAT]))?.vlera);
          const re = bashkoPreferencat(aktuale, n);
          await baza.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_PREFERENCAT, JSON.stringify(re)]);
          return re;
        } catch (e) { throw gabimShkrimi('Preferencat nuk u ruajtën. Provo përsëri.', e); }
      });
    },

    eksporto(tani: Kur): Promise<KopjaRezerve> {
      return neRadhe(async () => {
        try {
          let kopja!: KopjaRezerve;
          // One read transaction on its own connection: every table is read from the same moment, and writers are not stopped.
          await baza.withExclusiveTransactionAsync(async (t) => {
            await t.execAsync(SQL.KOHA_PRITJES);
            kopja = ndertoKopjen(tani, {
              libra: await t.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT),
              pozicionet: await t.getAllAsync<RreshtiPozicion>(SQL.LISTO_POZICIONET),
              idete: await t.getAllAsync<RreshtiIde>(SQL.LISTO_IDETE_E_PLOTA),
              rikujtimet: await t.getAllAsync<RreshtiRikujtim>(SQL.LISTO_RIKUJTIMET_E_PLOTA),
              seancat: await t.getAllAsync<RreshtiSeance>(SQL.LISTO_SEANCAT_E_PLOTA),
              planet: await t.getAllAsync<RreshtiPlan>(SQL.LISTO_PLANET_E_PLOTA),
              vazot: await t.getAllAsync<RreshtiVazo>(SQL.LISTO_VAZOT_E_PLOTA),
              tehequrit: lexoTeHequrit(await tekstiITeHequrve(t)),
              titujtEHequr: await titujtNga(t),
            });
          });
          return kopja;
        } catch (e) { throw gabim('Kopja nuk u bë. Provo përsëri.', e); }
      });
    },

    async rikthe(k: unknown): Promise<PermbledhjaERikthimit> {
      const kopja = kontrolloKopjen(k); // refuses before anything is read
      return neRadhe(async () => {
        try {
          let permbledhja!: PermbledhjaERikthimit;
          // One exclusive transaction on its own connection (every query goes through `t`): what is read, decided and written belongs
          // together, any failure rolls everything back (rule 42), and a write from another screen waits instead of joining it.
          await baza.withExclusiveTransactionAsync(async (t) => {
            await t.execAsync(SQL.KOHA_PRITJES);
            await t.runAsync(SQL.PRENO_SHKRIMIN); // takes the write lock now, before reading: the read cannot go stale before the write
            const plan = planifikoRikthimin(kopja, {
              libra: (await t.getAllAsync<RreshtiLiber>(SQL.LISTO_LIBRAT)).map((r) => [r.id, r.burimi ?? null, r] as const),
              pozicionet: (await t.getAllAsync<RreshtiPozicion>(SQL.LISTO_POZICIONET)).map((r) => [r.liber_id, r.perqind] as const),
              ideteId: (await t.getAllAsync<{ id: string }>(SQL.LISTO_IDETE_ID)).map((r) => r.id),
              rikujtimet: (await t.getAllAsync<{ ide_id: string }>(SQL.LISTO_RIKUJTIMET_ID)).map((r) => r.ide_id),
              seancatId: (await t.getAllAsync<{ id: string }>(SQL.LISTO_SEANCAT_ID)).map((r) => r.id),
              planetId: (await t.getAllAsync<{ id: string }>(SQL.LISTO_PLANET_ID)).map((r) => r.id),
              vazot: (await t.getAllAsync<{ id: string; liber_id: string | null; celesi_falas: string | null }>(SQL.LISTO_VAZOT_E_PLOTA)).map((r) => [r.id, r.liber_id ?? null, r.celesi_falas ?? null] as const),
              tehequrit: lexoTeHequrit(await tekstiITeHequrve(t)),
              titujtEHequr: await titujtNga(t),
              lidhjet: (await t.getAllAsync<{ liber_id: string }>(SQL.LIDHJET_E_LIBRAVE)).map((r) => r.liber_id),
            });
            /** One prepared statement per table, used for every row of it, finalized whatever happens. */
            const shto = async (sql: string, rreshtat: readonly (readonly (string | number | null)[])[]): Promise<void> => {
              if (rreshtat.length === 0) return;
              const d = await t.prepareAsync(sql);
              try {
                for (const vlerat of rreshtat) { const r = await d.executeAsync([...vlerat]); await r.resetAsync(); }
              } finally { await d.finalizeAsync(); }
            };
            // Books first, then what points at them. Nothing checks it here (foreign_keys is off): the plan has positions only for books that are on the shelf.
            await shto(SQL.SHTO_LIBRIN_NGA_KOPJA, plan.libra.map((r) => [r.id, r.titulli, r.autori, r.lloji, r.faqe_gjithsej, r.shtuar, r.mbaruar, r.burimi ?? null]));
            await shto(SQL.SHTO_POZICIONIN_NGA_KOPJA, plan.pozicionet.map((r) => [r.liber_id, r.faqja, r.cfi, r.perqind, r.ndryshuar]));
            await shto(SQL.SHTO_IDENE_NGA_KOPJA, plan.idete.map((r) => [r.id, r.liber_id, r.vendi, r.teksti, r.shenimi, r.faqja, r.cfi, r.kapur]));
            await shto(SQL.SHTO_RIKUJTIMIN_NGA_KOPJA, plan.rikujtimet.map((r) => [r.ide_id, r.hapi, r.radha_tjeter]));
            await shto(SQL.SHTO_SEANCEN_NGA_KOPJA, plan.seancat.map((r) => [r.id, r.liber_id, r.filloi, r.mbaroi, r.sekonda, r.nga_perqind, r.deri_perqind, r.ide]));
            await shto(SQL.SHTO_PLANIN_NGA_KOPJA, plan.planet.map((r) => [r.id, r.ide_id, r.liber_id, r.veprimi, r.afati, r.kryer, r.si_shkoi, r.krijuar]));
            await shto(SQL.SHTO_VAZON_NGA_KOPJA, plan.vazot.map((r) => [r.id, r.fusha, r.nendarja, r.liber_id, r.titulli, r.autori, r.celesi_falas, r.shtuar, r.mbaruar]));
            for (const { id, kur } of plan.mbaruar) { await t.runAsync(SQL.MBUSH_TE_LEXUAR, [kur, id]); await t.runAsync(SQL.MBUSH_TE_LEXUAR_VAZON, [kur, id, id]); }
            if (plan.tehequrit) await t.runAsync(SQL.RUAJ_CILESIMET, [SQL.CELESI_TE_HEQURIT, JSON.stringify(plan.tehequrit)]);
            if (plan.titujtEHequr) await ruajTitujt(t, plan.titujtEHequr);
            permbledhja = plan.permbledhja;
          });
          return permbledhja;
        } catch (e) { throw gabimShkrimi('Rikthimi nuk u bë. Asgjë nuk u ndryshua. Provo përsëri.', e); }
      });
    },

    async vendosSkedarin(liberId: Id, s: SkedarIZgjedhur): Promise<Liber> {
      // The picker's cache copy goes away whether this succeeds, is refused or fails (as in shtoLiber).
      try { return await neRadhe(() => vendosBrenda(liberId, s, false)); } finally { if (s.uri) hiqKopjenENgaCache(s.uri); }
    },

    async zevendesoSkedarin(liberId: Id, s: SkedarIZgjedhur): Promise<Liber> {
      try { return await neRadhe(() => vendosBrenda(liberId, s, false, true)); } finally { if (s.uri) hiqKopjenENgaCache(s.uri); }
    },

    async titulliNeSkedar(liberId: Id): Promise<string | null> {
      try {
        const l = await merrLibrin(liberId);
        if (!l?.skedari || l.lloji !== 'epub') return null;
        const f = skedariNgaShtegu(l.skedari);
        return f.exists ? (await brendaEpubit(f, lexoTeDhenatEEpub))?.titulli ?? null : null;
      } catch (e) { console.warn('titulli në skedar nuk u lexua:', e); return null; }
    },
  };
}
