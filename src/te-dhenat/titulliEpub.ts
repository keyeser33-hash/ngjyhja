// The title and the author an EPUB carries inside itself (its package file), read when the book is added: "marcus-aurelius_meditations
// (z-lib.org)" becomes "Meditime", Mark Aureli (rule 125). A book that says nothing usable keeps the name of its file.
import { GJATESIA_MAKS_AUTORIT, GJATESIA_MAKS_TITULLIT } from '../kontrata/depo';
import { pritNe } from './logjika';
import { ZipIDemtuar, hyrjetEZip, lexoHyrjen, tekstiUtf16, tekstiUtf8, type HyrjaEZip, type LexuesiIPjeseve } from './zip';

export interface TeDhenatEEpub { titulli: string | null; autori: string | null; }

const KONTEJNERI_MAKS = 64 * 1024;
const PAKETA_MAKS = 2 * 1024 * 1024; // a book of a thousand chapters lists them all here
const AUTORE_MAKS = 3;
/** What is read of the description of a book, and of one line in it. The searches below go over the text once, whatever it holds. */
const PERSHKRIMI_MAKS = 256 * 1024;
const RRESHTI_MAKS = 4 * 1024;

const KONTEJNERI = 'META-INF/container.xml';
/** A file of the archive by its name; the case of the letters is forgiven. */
const gjejHyrjen = (hyrjet: readonly HyrjaEZip[], emri: string): HyrjaEZip | undefined =>
  hyrjet.find((h) => h.emri === emri) ?? hyrjet.find((h) => h.emri.toLowerCase() === emri.toLowerCase());

/** Never throws: null when the file is not a readable EPUB. */
export async function lexoTeDhenatEEpub(l: LexuesiIPjeseve): Promise<TeDhenatEEpub | null> {
  try {
    const hyrjet = await hyrjetEZip(l);
    const gjej = (emri: string) => gjejHyrjen(hyrjet, emri);
    const kontejneri = gjej(KONTEJNERI);
    if (!kontejneri) return null;
    const shtegu = /<(?:[\w.-]+:)?rootfile\s[^<>]*?\bfull-path\s*=\s*["']([^"'<>]+)["']/i.exec(paKomente(teksti(await lexoHyrjen(l, kontejneri, KONTEJNERI_MAKS))))?.[1];
    if (!shtegu) return null;
    const emriIPaketes = zberthe(shtegu).replace(/^\.?\//, '');
    const paketa = gjej(emriIPaketes) ?? gjej(ngaPerqindja(emriIPaketes));
    return paketa ? teDhenatNgaPaketa(teksti(await lexoHyrjen(l, paketa, PAKETA_MAKS))) : null;
  } catch (e) {
    console.warn('titulli i EPUB-it nuk u lexua', e);
    return null;
  }
}

/** Why an EPUB cannot be a book on this shelf: the archive is broken or says nowhere where the book begins, or a shop has locked its pages. */
export type PengesaEEpub = 'demtuar' | 'kycur';
/** Never throws. null also when nothing certain can be said (a read that failed, a form this code does not know): such a file is not called damaged. */
export async function pengesaEEpubit(l: LexuesiIPjeseve): Promise<PengesaEEpub | null> {
  try {
    const hyrjet = await hyrjetEZip(l);
    if (!gjejHyrjen(hyrjet, KONTEJNERI)) return 'demtuar';
    const kycet = gjejHyrjen(hyrjet, 'META-INF/encryption.xml');
    return kycet && kaFaqeTeKycura(teksti(await lexoHyrjen(l, kycet, PAKETA_MAKS))) ? 'kycur' : null;
  } catch (e) {
    console.warn('EPUB-i nuk u kontrollua', e);
    return e instanceof ZipIDemtuar ? 'demtuar' : null;
  }
}
/** The two ways to scramble a font inside a book that is otherwise open; a reader of books undoes them or does without the font. Names, not addresses
 *  that the app opens: kept without "http://". */
const FSHEHJE_SHKRONJASH = ['www.idpf.org/2008/embedding', 'ns.adobe.com/pdf/enc#RC'];
const FAQE_LIBRI = /\.(?:x?html?|xml)(?:[?#]|$)/i;
function kaFaqeTeKycura(kycet: string): boolean {
  const atributiI = (x: string, emri: string, cili: string) => atributi(new RegExp(`<(?:[\\w.-]+:)?${emri}(\\s[^<>]*)>`, 'i').exec(x)?.[1] ?? '', cili) ?? '';
  return elementet(paKomente(kycet), 'EncryptedData')
    .some(({ brenda }) => FAQE_LIBRI.test(atributiI(brenda, 'CipherReference', 'URI')) && !FSHEHJE_SHKRONJASH.includes(atributiI(brenda, 'EncryptionMethod', 'Algorithm').replace(/^http:\/\//, '')));
}

/** EPUB allows UTF-8 and UTF-16; the first bytes tell them apart. */
function teksti(b: Uint8Array): string {
  if (b[0] === 0xff && b[1] === 0xfe) return tekstiUtf16(b, true);
  if (b[0] === 0xfe && b[1] === 0xff) return tekstiUtf16(b, false);
  return tekstiUtf8(b);
}
function ngaPerqindja(s: string): string { try { return decodeURIComponent(s); } catch { return s; } }
function paKomente(x: string): string {
  let dalje = '', ku = 0;
  for (let i = x.indexOf('<!--'); i >= 0; i = x.indexOf('<!--', ku)) {
    dalje += x.slice(ku, i);
    const fundi = x.indexOf('-->', i + 4);
    if (fundi < 0) return dalje;
    ku = fundi + 3;
  }
  return dalje + x.slice(ku);
}

const EMRAT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' };
/** Character references to letters; an unknown one stays as it is written. */
function zberthe(s: string): string {
  return s.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|(\w{2,6}));/gi, (e, hex: string | undefined, dhjetor: string | undefined, emri: string | undefined) => {
    if (emri !== undefined) return EMRAT[emri] ?? e;
    const n = hex !== undefined ? parseInt(hex, 16) : Number(dhjetor);
    return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : ' ';
  });
}
/** What an element says, as one line. */
function rresht(brenda: string): string {
  const pjeset = brenda.slice(0, RRESHTI_MAKS).split(/<!\[CDATA\[([\s\S]*?)\]\]>/g).map((x, i) => (i % 2 ? x : zberthe(x.replace(/<[^<>]*>/g, ' '))));
  // Control characters and the marks that turn the direction of a line have no place in a name on the shelf.
  return pjeset.join('').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
}

interface Elementi { atributet: string; brenda: string; }
/** The elements with this name, whatever letters stand before the colon. */
function elementet(x: string, emri: string): Elementi[] {
  const hapja = new RegExp(`<(?:[\\w.-]+:)?${emri}(\\s[^<>]*)?>`, 'gi'), mbyllja = new RegExp(`</(?:[\\w.-]+:)?${emri}\\s*>`, 'gi');
  const dalje: Elementi[] = [];
  for (let m = hapja.exec(x); m; m = hapja.exec(x)) {
    if (m[1]?.endsWith('/')) continue; // <meta name="…" content="…"/>
    mbyllja.lastIndex = hapja.lastIndex;
    const fundi = mbyllja.exec(x);
    if (!fundi) break;
    dalje.push({ atributet: m[1] ?? '', brenda: x.slice(hapja.lastIndex, fundi.index) });
    hapja.lastIndex = mbyllja.lastIndex;
  }
  return dalje;
}
function atributi(a: string, emri: string): string | null {
  const m = new RegExp(`(?:^|\\s)(?:[\\w.-]+:)?${emri}\\s*=\\s*(["'])(.*?)\\1`, 'is').exec(a);
  return m ? zberthe(m[2]).trim() : null;
}

/** Names that programs put when they know nothing, or the name of a working file. */
const PA_KUPTIM = /^(?:unknown|untitled|no title|title|\[?no data\]?|n\/a|none|null|pa titull|document|dokument|microsoft word\b.*|.*\.(?:epub|pdf|docx?|odt|rtf|txt|x?html?|indd))$/i;
const AUTOR_PA_KUPTIM = /^(?:unknown(?: author)?|author|autori?|\[?no data\]?|n\/a|none|null|user|admin(?:istrator)?|calibre)$/i;

/** Stands where a letter could not be read (an OPF that is not UTF-8): the name of the file is better than such a title. */
const E_PALEXUAR = '\ufffd';

export function teDhenatNgaPaketa(opf: string): TeDhenatEEpub {
  const meta = (elementet(paKomente(opf), 'metadata')[0]?.brenda ?? '').slice(0, PERSHKRIMI_MAKS);
  // EPUB 3 says apart what a title or a name is: <meta refines="#t1" property="title-type">main</meta>.
  const rafinimet = elementet(meta, 'meta').map((m) => ({ e: atributi(m.atributet, 'refines'), cila: atributi(m.atributet, 'property'), vlera: rresht(m.brenda).toLowerCase() }));
  const rafinimi = (e: Elementi, cila: string) => { const id = atributi(e.atributet, 'id'); return id ? rafinimet.filter((r) => r.e === `#${id}` && r.cila === cila).map((r) => r.vlera) : []; };

  const titujt = elementet(meta, 'title').map((t) => ({ teksti: rresht(t.brenda), lloji: rafinimi(t, 'title-type')[0] })).filter((t) => t.teksti !== '');
  const titulli = (titujt.find((t) => t.lloji === 'main') ?? titujt[0])?.teksti ?? '';
  const autoret: string[] = [];
  for (const c of elementet(meta, 'creator')) {
    const rolet = [atributi(c.atributet, 'role')?.toLowerCase() ?? '', ...rafinimi(c, 'role')].filter(Boolean); // one person may have written and drawn it
    const emri = rolet.length === 0 || rolet.includes('aut') ? rresht(c.brenda) : '';
    if (emri !== '' && !emri.includes(E_PALEXUAR) && !AUTOR_PA_KUPTIM.test(emri) && !autoret.includes(emri)) autoret.push(emri);
  }
  return {
    titulli: titulli === '' || titulli.includes(E_PALEXUAR) || PA_KUPTIM.test(titulli) ? null : pritNe(titulli, GJATESIA_MAKS_TITULLIT).trim(),
    autori: autoret.length === 0 ? null : pritNe(autoret.slice(0, AUTORE_MAKS).join(', '), GJATESIA_MAKS_AUTORIT).trim(),
  };
}
