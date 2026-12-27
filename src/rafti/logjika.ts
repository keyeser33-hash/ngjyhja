// Pure helpers of the free shelf: URL builders, parsing of the two catalogues, author names. No network, no device.
import { EMRI_I_BURIMIT as EMRAT, KERKIMI_MAKS, type BurimiFalas, type LiberFalas } from '../kontrata/rafti';

export const USER_AGENT = 'Ngjyhja/0.5 (aplikacion leximi)';
export const EMRI_I_BURIMIT: Record<BurimiFalas, string> = EMRAT;

// ---- Messages (every failure shown to the person is one of these; the screen shows `mesazhi` as it is)
export const gabimLidhja = (b: BurimiFalas) => `Nuk u lidh dot me ${EMRI_I_BURIMIT[b]}. Kontrollo internetin.`;
/** The time limit ran out: not the same as no connection (a big book on a slow line). */
export const gabimKoha = (b: BurimiFalas) => `${EMRI_I_BURIMIT[b]} po zgjat shumë. Provo përsëri më vonë.`;
export const gabimHttp = (b: BurimiFalas) => `${EMRI_I_BURIMIT[b]} nuk u përgjigj. Provo përsëri më vonë.`;
/** The source says that the file is not there (404, 410): asking again brings the same answer. */
export const gabimNukGjendet = (b: BurimiFalas) => `Ky libër nuk gjendet më te ${EMRI_I_BURIMIT[b]}.`;
export const gabimJoEpub = (b: BurimiFalas) => b === 'gutenberg'
  ? 'Gutenberg nuk dha një EPUB për këtë libër. Hape faqen e tij.'
  : 'Wikisource nuk e dha librin. Provo përsëri më vonë ose hape faqen.';
export const gabimPergjigja = (b: BurimiFalas) => `Përgjigja e ${EMRI_I_BURIMIT[b]} nuk u kuptua. Provo përsëri.`;
export const GABIM_NDERPRERE = 'U ndërpre.';
export const DETAJI_NDERPRERE = 'nderprere';
export const GABIM_CELESI = 'Ky libër nuk mund të shkarkohet.';
export const GABIM_PA_BURIM = 'Ky libër nuk është nga libra falas, ndaj nuk mund të shkarkohet përsëri.';
export const GABIM_RUAJTJA = 'Libri nuk u ruajt. Provo përsëri.';

// ---- URLs. Only these hosts are ever contacted, and file URLs are always built from the key, never taken from a response.
export function urlKerkimiGutenberg(pyetja: string): string {
  return `https://gutendex.com/books?search=${encodeURIComponent(pyetja)}`;
}
export function urlKerkimiWikisource(pyetja: string): string {
  return `https://wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(pyetja)}&srnamespace=0&srlimit=50&srprop=&format=json&formatversion=2&origin=*`;
}
export function urlSkedariGutenberg(id: number | string): string {
  return `https://www.gutenberg.org/ebooks/${id}.epub3.images`;
}
export function urlSkedariWikisource(titulli: string): string {
  return `https://ws-export.wmcloud.org/?format=epub-3&lang=mul&page=${encodeURIComponent(titulli)}`;
}
export function faqjaGutenberg(id: number | string): string { return `https://www.gutenberg.org/ebooks/${id}`; }
export function faqjaWikisource(titulli: string): string {
  return `https://wikisource.org/wiki/${encodeURIComponent(titulli.replace(/ /g, '_'))}`;
}
export const celesiGutenberg = (id: number) => `gutenberg:${id}`;
/** NFC, so a title that arrives decomposed (e + combining diaeresis) is the same key as the curated one. */
export const celesiWikisource = (titulli: string) => `wikisource:mul:${titulli.normalize('NFC')}`;

/** Where a book's file comes from, read back from its key. null when the key is not one this app makes. */
export function skedariNgaCelesi(celesi: string): { burimi: BurimiFalas; url: string } | null {
  const g = /^gutenberg:([1-9][0-9]{0,8})$/.exec(celesi);
  if (g) return { burimi: 'gutenberg', url: urlSkedariGutenberg(g[1]) };
  const parimi = 'wikisource:mul:';
  if (celesi.startsWith(parimi)) {
    const titulli = celesi.slice(parimi.length);
    if (titulli.trim() !== '' && !titulli.includes('/')) return { burimi: 'wikisource', url: urlSkedariWikisource(titulli) };
  }
  return null;
}

// ---- Author names
/** Name particles that are part of a person's name, not a description: "Michel de", "Johann Wolfgang von". */
const GRIMCAT = new Set(['de', 'da', 'di', 'du', 'del', 'della', 'der', 'den', 'des', 'la', 'le', 'van', 'von', 'ten', 'ter', 'y', 'e']);
function kaFjaleTeVogel(tekst: string): boolean {
  return tekst.split(/\s+/).some((f) => {
    const c = f.charAt(0);
    return c !== '' && c === c.toLowerCase() && c !== c.toUpperCase() && !GRIMCAT.has(f.toLowerCase());
  });
}
/** The word right after the comma that goes on with the name: "Leonardo, da Vinci", "Thomas, à Kempis", "Augustine, of Hippo". A closed list:
 *  any other small word there begins a description. Small letters only: with a capital it is a given name ("Brooks, Van Wyck"). */
const VAZHDON_EMRIN = /^(?:da|de|di|du|del|von|van|of|the|à) \S/;
/** Gutendex writes "Allen, James". Given name first: "James Allen". Only the part right after the first comma is the given name;
 *  later parts ("Tolstoy, Leo, graf", "Doyle, Arthur Conan, Sir", "Dumas, Alexandre, 1802-1870") are left out. When that part is a
 *  description ("Emperor of Rome", "active 6th century B.C.": a lowercase word that is not a name particle like de/von/van) only the
 *  surname is kept. What the catalogue adds in brackets ("Wells, H. G. (Herbert George)") is left out. Empty -> null. */
export function emriIAutorit(emri: unknown): string | null {
  if (typeof emri !== 'string') return null;
  const t = emri.replace(/\([^()]*\)/g, ' ').replace(/\s+/g, ' ').replace(/ (?=,)/g, '').trim();
  if (t === '') return null;
  const k = t.indexOf(',');
  if (k < 0) return t;
  const para = t.slice(0, k).trim();
  const emriIPare = t.slice(k + 1).split(',')[0].trim(); // "Doyle, Arthur Conan, Sir" -> "Arthur Conan"
  if (para !== '' && VAZHDON_EMRIN.test(emriIPare)) return `${para} ${emriIPare}`;
  if (emriIPare === '' || kaFjaleTeVogel(emriIPare)) return para === '' ? null : para;
  if (para === '') return emriIPare;
  return emriIPare === '' ? para : `${emriIPare} ${para}`;
}
/** First author with a usable name, or null. */
export function autoriNgaGutendex(autoret: unknown): string | null {
  if (!Array.isArray(autoret)) return null;
  for (const a of autoret) {
    const e = emriIAutorit((a as { name?: unknown } | null)?.name);
    if (e) return e;
  }
  return null;
}

// ---- Parsing
const pastro = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
/** A title as it stands on a cover: the catalogue's own marks for its parts ("Peter Pan : $b [Peter and Wendy]") become a colon. Only the real
 *  marks, with a space after them: "Win $a million" keeps its dollar. */
export function titulliNgaKatalogu(v: unknown): string {
  return pastro(pastro(v).replace(/\s*[:;/]?\s*\$[bcnp](?:\s+|$)(?:\[([^[\]]+)\])?/g, (_, kllapat?: string) => `: ${kllapat ?? ''}`).replace(/^[\s:]+|[\s:]+$/g, ''));
}
const eObjekt = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Gutendex JSON -> books. Keeps only `copyright === false` with an `application/epub+zip` format; at most KERKIMI_MAKS.
 *  Returns null when the JSON is not the expected shape (the caller reports "not understood"). */
export function liberaNgaGutendex(json: unknown): LiberFalas[] | null {
  if (!eObjekt(json) || !Array.isArray(json.results)) return null;
  const dalje: LiberFalas[] = [];
  const pare = new Set<number>();
  for (const r of json.results) {
    if (dalje.length >= KERKIMI_MAKS) break;
    if (!eObjekt(r)) continue;
    const id = r.id;
    const titulli = titulliNgaKatalogu(r.title);
    if (typeof id !== 'number' || !Number.isInteger(id) || id < 1 || titulli === '' || pare.has(id)) continue;
    if (r.copyright !== false) continue;
    if (!eObjekt(r.formats) || !Object.keys(r.formats).some((m) => m.startsWith('application/epub+zip'))) continue;
    const gjuha = Array.isArray(r.languages) && typeof r.languages[0] === 'string' && r.languages[0] !== '' ? r.languages[0] : null;
    pare.add(id);
    dalje.push({ celesi: celesiGutenberg(id), burimi: 'gutenberg', titulli, autori: autoriNgaGutendex(r.authors), gjuha, faqja: faqjaGutenberg(id) });
  }
  return dalje;
}

/** MediaWiki search JSON -> books. Main pages only (a title with "/" is a subpage), no repeats; at most KERKIMI_MAKS.
 *  Returns null when the JSON is not the expected shape. */
export function liberaNgaWikisource(json: unknown): LiberFalas[] | null {
  if (!eObjekt(json) || !eObjekt(json.query) || !Array.isArray(json.query.search)) return null;
  const dalje: LiberFalas[] = [];
  const pare = new Set<string>();
  for (const r of json.query.search) {
    if (dalje.length >= KERKIMI_MAKS) break;
    const titulli = pastro(eObjekt(r) ? r.title : undefined).normalize('NFC');
    if (titulli === '' || titulli.includes('/') || pare.has(titulli)) continue;
    pare.add(titulli);
    dalje.push({ celesi: celesiWikisource(titulli), burimi: 'wikisource', titulli, autori: null, gjuha: null, faqja: faqjaWikisource(titulli) });
  }
  return dalje;
}
