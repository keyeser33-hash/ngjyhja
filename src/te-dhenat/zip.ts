// One small file out of a ZIP (an EPUB is one), read in pieces (and, at the end, the writer of the data file's ZIP): the book itself is never loaded whole. Pure code, no package: the phone's
// JavaScript has no way to open a ZIP. Everything here may meet a damaged or hostile file, so every size is checked and every failure throws.

/** Bytes `nga` .. `nga + sa` of the file (fewer at its end). */
export interface LexuesiIPjeseve { madhesia: number; lexo(nga: number, sa: number): Promise<Uint8Array>; }

const FUNDI_MIN = 22; // the end record without a comment
const KOMENTI_MAKS = 65_535;
const HAPI_PRAPA = 1024 * 1024; // read at a time when the end record is not where it should be
const LISTA_MAKS = 4 * 1024 * 1024; // the table of contents of the archive: about 40 000 files
export interface HyrjaEZip { emri: string; menyra: number; ngjeshur: number; plote: number; ku: number; }

const u16 = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const u32 = (b: Uint8Array, i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const gabim = (c: string): Error => new Error(`zip: ${c}`);
/** The archive itself is broken: cut short, or without its table of contents. Not a read that failed, nor a form that is not supported here. */
export class ZipIDemtuar extends Error { constructor(c: string) { super(`zip: ${c}`); this.name = 'ZipIDemtuar'; } }
const ZIP64 = 0xffffffff; // stands where the real number is kept elsewhere

const PA_KUPTIM = 0xfffd;
const nePjese = (kodet: readonly number[]): string => {
  let t = '';
  for (let i = 0; i < kodet.length; i += 4096) t += String.fromCodePoint(...kodet.slice(i, i + 4096));
  return t;
};
/** UTF-8 to text, written out: whether the phone's JavaScript has a TextDecoder is not something to find out there. Bytes that are not
 *  UTF-8 become the replacement mark; a byte order mark at the start is dropped. */
export function tekstiUtf8(b: Uint8Array): string {
  const dalje: number[] = [];
  for (let i = b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 3 : 0; i < b.length;) {
    const a = b[i++];
    if (a < 0x80) { dalje.push(a); continue; }
    const vazhdon = a >= 0xc2 && a <= 0xdf ? 1 : a >= 0xe0 && a <= 0xef ? 2 : a >= 0xf0 && a <= 0xf4 ? 3 : 0;
    let k = vazhdon === 0 ? PA_KUPTIM : a & (0x3f >> vazhdon);
    for (let n = 0; n < vazhdon; n++) {
      if ((b[i] & 0xc0) !== 0x80) { k = PA_KUPTIM; break; }
      k = (k << 6) | (b[i++] & 0x3f);
    }
    // Written with more bytes than it needs, half of a pair, or past the last letter there is.
    if ((vazhdon === 2 && k < 0x800) || (vazhdon === 3 && k < 0x10000) || (k >= 0xd800 && k <= 0xdfff) || k > 0x10ffff) k = PA_KUPTIM;
    dalje.push(k);
  }
  return nePjese(dalje);
}
export function tekstiUtf16(b: Uint8Array, vogliPara: boolean): string {
  let t = '';
  for (let i = 2; i + 1 < b.length; i += 2) t += String.fromCharCode(vogliPara ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]);
  return t;
}

/** The end record: in the last 64 KB, or further back when a download or a shop left bytes after the archive. The reader (jszip) opens such a book, so it
 *  is not called damaged before the whole file was searched. */
async function gjejFundin(l: LexuesiIPjeseve): Promise<Uint8Array> {
  if (l.madhesia < FUNDI_MIN) throw gabim('shumë i shkurtër');
  for (let deri = l.madhesia, hapi = FUNDI_MIN + KOMENTI_MAKS; ; hapi = HAPI_PRAPA) {
    const nga = Math.max(0, deri - hapi), b = await l.lexo(nga, deri - nga);
    for (let i = b.length - FUNDI_MIN; i >= 0; i--) if (b[i] === 0x50 && u32(b, i) === 0x06054b50) return b.subarray(i, i + FUNDI_MIN);
    if (b.length < deri - nga) throw gabim('fundi nuk u lexua');
    if (nga === 0) throw new ZipIDemtuar('pa fund');
    deri = nga + FUNDI_MIN - 1; // a record that begins just before this piece reaches into it
  }
}

/** The files of the archive, from its table of contents at the end. ZIP64 (over 4 GB) is refused: no book here is over 40 MB. */
export async function hyrjetEZip(l: LexuesiIPjeseve): Promise<HyrjaEZip[]> {
  const fundi = await gjejFundin(l);
  const gjatesia = u32(fundi, 12), nisja = u32(fundi, 16);
  if (nisja === ZIP64 || gjatesia > LISTA_MAKS) throw gabim('lista shumë e madhe');
  if (nisja + gjatesia > l.madhesia) throw new ZipIDemtuar('lista jashtë skedarit');
  const b = await l.lexo(nisja, gjatesia);
  if (b.length < gjatesia) throw gabim('lista nuk u lexua');
  const dalje: HyrjaEZip[] = [];
  for (let k = 0; k + 46 <= b.length && u32(b, k) === 0x02014b50;) {
    const gjE = u16(b, k + 28), gjShtese = u16(b, k + 30), gjK = u16(b, k + 32);
    dalje.push({ menyra: u16(b, k + 10), ngjeshur: u32(b, k + 20), plote: u32(b, k + 24), ku: u32(b, k + 42), emri: tekstiUtf8(b.subarray(k + 46, k + 46 + gjE)) });
    k += 46 + gjE + gjShtese + gjK;
  }
  return dalje;
}

/** The content of one file of the archive, refused when it is larger than `maks`. */
export async function lexoHyrjen(l: LexuesiIPjeseve, h: HyrjaEZip, maks: number): Promise<Uint8Array> {
  if (h.plote > maks || h.ngjeshur > maks) throw gabim(`${h.emri} është shumë i madh`);
  const koka = await l.lexo(h.ku, 30);
  if (koka.length < 30 || u32(koka, 0) !== 0x04034b50) throw gabim(`${h.emri} pa kokë`);
  const b = await l.lexo(h.ku + 30 + u16(koka, 26) + u16(koka, 28), h.ngjeshur);
  if (b.length !== h.ngjeshur) throw gabim(`${h.emri} i prerë`);
  if (h.menyra === 0) return b;
  if (h.menyra !== 8) throw gabim(`${h.emri} me mënyrë ${h.menyra}`);
  return shfryj(b, h.plote);
}

// ---- Inflate (RFC 1951). The output has exactly the size the archive promises: one byte more is an error, so nothing can grow without end.

const GJATESITE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const GJATESITE_BITE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const LARGESITE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const LARGESITE_BITE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const RADHA_E_KODEVE = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** A Huffman code: how many codes there are of each length, and the symbols in order of their codes. */
interface Kodi { sa: Uint16Array; simbolet: Uint16Array; }
function kodi(gjatesite: ArrayLike<number>): Kodi {
  const sa = new Uint16Array(16), nga = new Uint16Array(16), simbolet = new Uint16Array(gjatesite.length);
  for (let i = 0; i < gjatesite.length; i++) sa[gjatesite[i]]++;
  sa[0] = 0;
  let mbetur = 1;
  for (let i = 1; i < 16; i++) { mbetur = mbetur * 2 - sa[i]; if (mbetur < 0) throw gabim('kod i tepërt'); nga[i] = nga[i - 1] + sa[i - 1]; }
  for (let i = 0; i < gjatesite.length; i++) if (gjatesite[i]) simbolet[nga[gjatesite[i]]++] = i;
  return { sa, simbolet };
}
const KODET_FIKSE = (() => {
  const g = new Uint8Array(288);
  for (let i = 0; i < 288; i++) g[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
  return { shkronja: kodi(g), larg: kodi(new Uint8Array(30).fill(5)) };
})();

export function shfryj(b: Uint8Array, plote: number): Uint8Array {
  const dalje = new Uint8Array(plote);
  let ku = 0, bajti = 0, mban = 0, sa = 0; // `mban` holds `sa` bits not used yet
  const bite = (n: number): number => {
    while (sa < n) { if (bajti >= b.length) throw gabim('të dhënat mbarojnë'); mban |= b[bajti++] << sa; sa += 8; }
    const v = mban & ((1 << n) - 1);
    mban >>>= n; sa -= n;
    return v;
  };
  const simboli = (k: Kodi): number => {
    let kod = 0, pari = 0, indeksi = 0;
    for (let i = 1; i < 16; i++) {
      kod |= bite(1);
      const n = k.sa[i];
      if (kod - n < pari) return k.simbolet[indeksi + (kod - pari)];
      indeksi += n; pari = (pari + n) << 1; kod <<= 1;
    }
    throw gabim('kod i panjohur');
  };
  for (let fundi = false; !fundi;) {
    fundi = bite(1) === 1;
    const lloji = bite(2);
    if (lloji === 0) {
      mban = 0; sa = 0;
      if (bajti + 4 > b.length) throw gabim('të dhënat mbarojnë');
      const gj = u16(b, bajti);
      if (gj !== (~u16(b, bajti + 2) & 0xffff)) throw gabim('gjatësi e gabuar');
      bajti += 4;
      if (bajti + gj > b.length || ku + gj > plote) throw gabim('pjesë jashtë vendit');
      dalje.set(b.subarray(bajti, bajti + gj), ku);
      bajti += gj; ku += gj;
      continue;
    }
    if (lloji === 3) throw gabim('lloj i panjohur');
    let { shkronja, larg } = KODET_FIKSE;
    if (lloji === 2) {
      const nSh = bite(5) + 257, nL = bite(5) + 1, nK = bite(4) + 4;
      if (nSh > 286 || nL > 30) throw gabim('shumë kode');
      const gj = new Uint8Array(nSh + nL), gjK = new Uint8Array(19);
      for (let i = 0; i < nK; i++) gjK[RADHA_E_KODEVE[i]] = bite(3);
      const kK = kodi(gjK);
      for (let i = 0; i < nSh + nL;) {
        const s = simboli(kK);
        if (s < 16) { gj[i++] = s; continue; }
        if (s === 16 && i === 0) throw gabim('përsëritje pa fillim');
        const v = s === 16 ? gj[i - 1] : 0;
        const here = s === 16 ? 3 + bite(2) : s === 17 ? 3 + bite(3) : 11 + bite(7);
        if (i + here > nSh + nL) throw gabim('përsëritje jashtë vendit');
        gj.fill(v, i, i + here); i += here;
      }
      shkronja = kodi(gj.subarray(0, nSh)); larg = kodi(gj.subarray(nSh));
    }
    for (;;) {
      const s = simboli(shkronja);
      if (s === 256) break;
      if (s < 256) { if (ku >= plote) throw gabim('më shumë se sa premton'); dalje[ku++] = s; continue; }
      if (s > 285) throw gabim('gjatësi e panjohur');
      const gj = GJATESITE[s - 257] + bite(GJATESITE_BITE[s - 257]);
      const d = simboli(larg);
      if (d > 29) throw gabim('largësi e panjohur');
      const prapa = LARGESITE[d] + bite(LARGESITE_BITE[d]);
      if (prapa > ku || ku + gj > plote) throw gabim('kopje jashtë vendit');
      for (let i = 0; i < gj; i++, ku++) dalje[ku] = dalje[ku - prapa];
    }
  }
  if (ku !== plote) throw gabim('më pak se sa premton');
  return dalje;
}

// ---- Writing (rule 138): a ZIP that only stores, so that the database can leave the phone as one file.

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABELA_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A ZIP without compression. Names are plain ASCII; `kur` is written as the local time of the entries. */
export function ndertoZip(skedaret: readonly { emri: string; bajtat: Uint8Array }[], kur: Date): Uint8Array {
  const ora = (kur.getHours() << 11) | (kur.getMinutes() << 5) | (kur.getSeconds() >> 1);
  const data = (Math.max(0, kur.getFullYear() - 1980) << 9) | ((kur.getMonth() + 1) << 5) | kur.getDate();
  const hyrjet = skedaret.map((s) => ({ emri: Uint8Array.from(s.emri, (c) => c.charCodeAt(0) & 0x7f), bajtat: s.bajtat, crc: crc32(s.bajtat), ku: 0 }));
  const gjithsej = hyrjet.reduce((n, h) => n + 30 + 46 + 2 * h.emri.length + h.bajtat.length, FUNDI_MIN);
  const dalje = new Uint8Array(gjithsej), v = new DataView(dalje.buffer);
  let i = 0;
  const n16 = (x: number) => { v.setUint16(i, x, true); i += 2; };
  const n32 = (x: number) => { v.setUint32(i, x, true); i += 4; };
  const shto = (b: Uint8Array) => { dalje.set(b, i); i += b.length; };
  /** The fields a local header and a line of the contents share: version, flags, stored, time, date, CRC, both sizes, name length. */
  const koka = (h: (typeof hyrjet)[number]) => { n16(20); n16(0); n16(0); n16(ora); n16(data); n32(h.crc); n32(h.bajtat.length); n32(h.bajtat.length); n16(h.emri.length); };
  for (const h of hyrjet) { h.ku = i; n32(0x04034b50); koka(h); n16(0); shto(h.emri); shto(h.bajtat); }
  const lista = i;
  for (const h of hyrjet) { n32(0x02014b50); n16(20); koka(h); n16(0); n16(0); n16(0); n16(0); n32(0); n32(h.ku); shto(h.emri); }
  const fundi = i;
  n32(0x06054b50); n16(0); n16(0); n16(hyrjet.length); n16(hyrjet.length); n32(fundi - lista); n32(lista); n16(0);
  return dalje;
}
