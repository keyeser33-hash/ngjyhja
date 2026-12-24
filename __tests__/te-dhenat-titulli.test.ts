// The ZIP reader and the title an EPUB carries inside itself (rule 125): against node's own zlib, and against files that lie.
/// <reference types="node" />
import { deflateRawSync, constants } from 'zlib';
import { readFileSync } from 'fs';
import { join } from 'path';
import { hyrjetEZip, lexoHyrjen, shfryj, tekstiUtf16, tekstiUtf8, type LexuesiIPjeseve } from '../src/te-dhenat/zip';
import { lexoTeDhenatEEpub, teDhenatNgaPaketa } from '../src/te-dhenat/titulliEpub';
import { emratERinj, meEmrinEVet, pastroEmrin, type RreshtiLiber } from '../src/te-dhenat/logjika';
import { GJATESIA_MAKS_AUTORIT, GJATESIA_MAKS_TITULLIT, GabimDepoje } from '../src/kontrata/depo';
import { bejEpub, bejZip, emri, KONTEJNERI, PAKETA } from './epub-prove';

const lexues = (b: Uint8Array, numero?: { sa: number }): LexuesiIPjeseve => ({ madhesia: b.length, lexo: async (nga, sa) => { if (numero) numero.sa += sa; return b.slice(nga, nga + sa); } });
const utf8 = (s: string) => new Uint8Array(Buffer.from(s, 'utf8'));
const opf = (meta: string) => teDhenatNgaPaketa(PAKETA(meta));
let fara = 7;
const rastesi = () => (fara = (fara * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
beforeEach(() => { jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { jest.restoreAllMocks(); });

describe('shfryj (inflate) gives back what zlib packed', () => {
  const tekst = 'Heshtja është përgjigje. '.repeat(400);
  const zhurme = Uint8Array.from({ length: 70_000 }, () => Math.floor(rastesi() * 256));
  const pak = Uint8Array.from({ length: 90_000 }, () => Math.floor(rastesi() * 5) + 65);
  test.each<[string, Uint8Array]>([['nothing', new Uint8Array(0)], ['one letter', utf8('a')], ['text', utf8(tekst)], ['noise', zhurme], ['few letters', pak], ['one letter many times', new Uint8Array(66_000).fill(97)]])('%s', (_e, b) => {
    for (const level of [0, 1, 6, 9]) {
      for (const strategy of [constants.Z_DEFAULT_STRATEGY, constants.Z_FIXED, constants.Z_HUFFMAN_ONLY, constants.Z_RLE]) {
        expect(Buffer.compare(Buffer.from(shfryj(new Uint8Array(deflateRawSync(b, { level, strategy })), b.length)), Buffer.from(b))).toBe(0);
      }
    }
  });
  test('a size that is not the real one is refused, both ways; so is a cut stream', () => {
    const b = utf8(tekst), z = new Uint8Array(deflateRawSync(b));
    expect(() => shfryj(z, b.length - 1)).toThrow(/zip/);
    expect(() => shfryj(z, b.length + 1)).toThrow(/zip/);
    expect(() => shfryj(z.slice(0, z.length - 5), b.length)).toThrow(/zip/);
  });
  test('bytes that mean nothing end in an error, never in a loop or in more bytes than promised', () => {
    for (let i = 0; i < 3000; i++) {
      const b = Uint8Array.from({ length: 1 + Math.floor(rastesi() * 80) }, () => Math.floor(rastesi() * 256));
      let d: Uint8Array | null = null;
      try { d = shfryj(b, 500); } catch (e) { expect(String(e)).toMatch(/zip/); }
      if (d) expect(d.length).toBe(500);
    }
  });
  test('one changed byte in a real stream never hangs', () => {
    const z = new Uint8Array(deflateRawSync(utf8(tekst)));
    for (let i = 0; i < z.length; i++) { const k = z.slice(); k[i] ^= 1 + Math.floor(rastesi() * 255); try { shfryj(k, tekst.length); } catch { /* refused */ } }
  });
});

describe('text', () => {
  test('UTF-8 as node reads it, also damaged', () => {
    for (const s of ['', 'Ëndrra e Çajupit', '日本語 😀 a', '\ufeffTitulli']) expect(tekstiUtf8(utf8(s))).toBe(s.replace(/^\ufeff/, ''));
    expect(tekstiUtf8(new Uint8Array([0x61, 0xe9, 0x62]))).toBe('a\ufffdb'); // Latin-1
    expect(tekstiUtf8(new Uint8Array([0xc0, 0xaf]))).not.toContain('/');
    expect(tekstiUtf8(new Uint8Array([0xe0, 0x80, 0xaf]))).not.toContain('/');
    expect(tekstiUtf8(new Uint8Array([0xed, 0xa0, 0x80]))).toBe('\ufffd');
    expect(tekstiUtf8(new Uint8Array([0xf0, 0x9f]))).toBe('\ufffd');
  });
  test('UTF-16 both ways', () => {
    const v = Buffer.from('\ufeffËndrra 😀', 'utf16le');
    expect(tekstiUtf16(v, true)).toBe('Ëndrra 😀');
    expect(tekstiUtf16(Buffer.from(v).swap16(), false)).toBe('Ëndrra 😀');
  });
});

describe('the archive', () => {
  test('finds each file, packed or not, also with a comment at the end', async () => {
    const z = bejZip([{ emri: 'a.txt', bajtat: 'një', paNgjeshje: true }, { emri: 'dosja/ë.txt', bajtat: 'dy '.repeat(50) }], 'koment PK\x05\x06 brenda');
    const h = await hyrjetEZip(lexues(z));
    expect(h.map((x) => x.emri)).toEqual(['a.txt', 'dosja/ë.txt']);
    expect(tekstiUtf8(await lexoHyrjen(lexues(z), h[0], 100))).toBe('një');
    expect(tekstiUtf8(await lexoHyrjen(lexues(z), h[1], 1000))).toBe('dy '.repeat(50));
    await expect(lexoHyrjen(lexues(z), h[1], 100)).rejects.toThrow(/i madh/);
  });
  test('refuses what is not an archive or is cut', async () => {
    const z = bejZip([{ emri: 'a.txt', bajtat: 'një' }]);
    for (const b of [new Uint8Array(0), utf8('jo zip'), utf8('jo zip '.repeat(20)), z.slice(0, z.length - 10), z.slice(8)]) {
      const h = await hyrjetEZip(lexues(b)).catch((e: unknown) => e);
      if (Array.isArray(h) && h.length) await expect(lexoHyrjen(lexues(b), h[0], 100)).rejects.toThrow(/zip/); else if (!Array.isArray(h)) expect(String(h)).toMatch(/zip/);
    }
  });
});

describe('lexoTeDhenatEEpub', () => {
  test('the app\'s own sample book', async () => {
    const b = new Uint8Array(readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')));
    expect(await lexoTeDhenatEEpub(lexues(b))).toEqual({ titulli: 'Shembull EPUB', autori: null });
  });
  test('title and author; a large book is not read whole', async () => {
    const b = bejZip([
      { emri: 'mimetype', bajtat: 'application/epub+zip', paNgjeshje: true },
      { emri: 'foto.jpg', bajtat: Uint8Array.from({ length: 900_000 }, () => Math.floor(rastesi() * 256)), paNgjeshje: true },
      { emri: 'META-INF/container.xml', bajtat: KONTEJNERI() }, { emri: 'OEBPS/content.opf', bajtat: PAKETA(emri('Meditime', 'Mark Aureli')) },
    ]);
    const numero = { sa: 0 };
    expect(await lexoTeDhenatEEpub(lexues(b, numero))).toEqual({ titulli: 'Meditime', autori: 'Mark Aureli' });
    expect(numero.sa).toBeLessThan(80_000);
  });
  test('a path with a percent code, other capitals, or UTF-16', async () => {
    const me = (shtegu: string, vendi: string, b: string | Uint8Array) => lexoTeDhenatEEpub(lexues(bejZip([{ emri: 'META-INF/container.xml', bajtat: KONTEJNERI(shtegu) }, { emri: vendi, bajtat: b }])));
    expect((await me('OPS/libri%20im.opf', 'OPS/libri im.opf', PAKETA(emri('A'))))?.titulli).toBe('A');
    expect((await me('ops/x.opf', 'OPS/X.opf', PAKETA(emri('B'))))?.titulli).toBe('B');
    expect((await me('x.opf', 'x.opf', Buffer.from(`\ufeff${PAKETA(emri('Ç'))}`, 'utf16le')))?.titulli).toBe('Ç');
  });
  test('null, never an error, for anything else', async () => {
    const keq = [utf8('%PDF-1.4'), bejZip([{ emri: 'a', bajtat: 'b' }]), bejZip([{ emri: 'META-INF/container.xml', bajtat: '<container/>' }]), bejZip([{ emri: 'META-INF/container.xml', bajtat: KONTEJNERI('nuk/ka.opf') }])];
    for (const b of keq) expect(await lexoTeDhenatEEpub(lexues(b))).toBeNull();
    expect(await lexoTeDhenatEEpub({ madhesia: 5000, lexo: async () => { throw new Error('disku'); } })).toBeNull();
  });
});

describe('teDhenatNgaPaketa', () => {
  test.each<[string, string, string | null, string | null]>([
    ['plain', emri('Meditime', 'Mark Aureli'), 'Meditime', 'Mark Aureli'],
    ['letters written as codes, line breaks', emri('Lufta &amp; paqja\n   &#8211; I', 'L&#xEB;v&euml; Tolstoi'), 'Lufta & paqja – I', 'Lëv&euml; Tolstoi'],
    ['CDATA and tags inside', emri('<![CDATA[Ne & <ju>]]>', '<b>Zamjatin</b>'), 'Ne & <ju>', 'Zamjatin'],
    ['a second title does not win', '<dc:title>I pari</dc:title><dc:title>Nëntitulli</dc:title>', 'I pari', null],
    ['EPUB 3 says which title is the main one', '<dc:title id="t1">Seria</dc:title><dc:title id="t2">Libri</dc:title><meta refines="#t1" property="title-type">collection</meta><meta refines="#t2" property="title-type">main</meta>', 'Libri', null],
    ['only the author, not the translator (EPUB 2)', '<dc:title>X</dc:title><dc:creator opf:role="trl">Përkthyesi</dc:creator><dc:creator opf:role="aut" opf:file-as="Kadare, Ismail">Ismail Kadare</dc:creator>', 'X', 'Ismail Kadare'],
    ['the same in EPUB 3', '<dc:title>X</dc:title><dc:creator id="a">Përkthyesi</dc:creator><dc:creator id="b">Autori I Vërtetë</dc:creator><meta refines="#a" property="role" scheme="marc:relators">trl</meta><meta refines="#b" property="role">aut</meta>', 'X', 'Autori I Vërtetë'],
    ['one person with two roles, the author second', '<dc:title>X</dc:title><dc:creator id="a">Kadare</dc:creator><meta refines="#a" property="role">ill</meta><meta refines="#a" property="role">aut</meta>', 'X', 'Kadare'],
    ['an empty role is no role', '<dc:title>X</dc:title><dc:creator opf:role="">Kadare</dc:creator>', 'X', 'Kadare'],
    ['letters that could not be read: the name of the file is better', '<dc:title>K\ufffdshtjella</dc:title><dc:creator>Ismail Kadare</dc:creator>', null, 'Ismail Kadare'],
    ['the same for the author alone', '<dc:title>Prilli</dc:title><dc:creator>Dritëro Agolli</dc:creator><dc:creator>\ufffd\ufffd</dc:creator>', 'Prilli', 'Dritëro Agolli'],
    ['three authors at most, each once', '<dc:title>X</dc:title>' + ['A', 'B', 'A', 'C', 'D'].map((a) => `<dc:creator>${a}</dc:creator>`).join(''), 'X', 'A, B, C'],
    ['old capitals', '<dc:Title>X</dc:Title><dc:Creator>Y</dc:Creator>', 'X', 'Y'],
    ['nothing', '<dc:language>sq</dc:language>', null, null],
    ['an empty title', emri(' ', ''), null, null],
    ['a title left by a program', emri('Unknown', 'Unknown Author'), null, null],
    ['the name of a file', emri('kapitulli_final_v2.docx', 'user'), null, null],
    ['inside a comment', `<!-- ${emri('I vjetër')} --><dc:title>I ri</dc:title>`, 'I ri', null],
    ['marks that turn the line around', emri('Libri\u202Etxet\u200b', 'A'), 'Libri txet', 'A'],
  ])('%s', (_e, meta, titulli, autori) => { expect(opf(meta)).toEqual({ titulli, autori }); });
  test('a title outside <metadata> is not the title', () => {
    expect(teDhenatNgaPaketa(`<package><metadata></metadata><guide>${emri('Jo ky')}</guide></package>`)).toEqual({ titulli: null, autori: null });
  });
  test('cut at the limit, at a whole letter', () => {
    const t = opf(emri(`${'a'.repeat(GJATESIA_MAKS_TITULLIT - 1)}😀😀`, 'b'.repeat(500)));
    expect(t.titulli).toBe('a'.repeat(GJATESIA_MAKS_TITULLIT - 1));
    expect(t.autori).toHaveLength(GJATESIA_MAKS_AUTORIT);
  });
  test('two megabytes of brackets, comments or open tags are read at once', () => {
    const n = 2_000_000;
    for (const pjesa of ['<', '<!--', '<dc:title ', '<dc:title>', '<metadata ', '<metadata>', '<meta refines="', '&#', '<![CDATA[', '</dc:title']) {
      const x = pjesa.repeat(Math.floor(n / pjesa.length));
      const t0 = Date.now();
      teDhenatNgaPaketa(x); opf(x); teDhenatNgaPaketa(`<metadata>${x}`);
      expect(Date.now() - t0).toBeLessThan(3000);
    }
  });
});

describe('names on the shelf', () => {
  const l = (o: Partial<RreshtiLiber>): RreshtiLiber => ({ id: 'a', titulli: 'skedari', autori: null, lloji: 'epub', skedari: 'librat/a.bin', faqe_gjithsej: null, shtuar: '2026-12-01T00:00:00.000Z', mbaruar: null, burimi: null, ...o });
  test('pastroEmrin: one line, cut, an empty title refused, an empty author is none', () => {
    expect(pastroEmrin({ titulli: '  Ura \n me  tri harqe ', autori: ' Ismail  Kadare ' })).toEqual({ titulli: 'Ura me tri harqe', autori: 'Ismail Kadare' });
    expect(pastroEmrin({ titulli: 'X', autori: '  ' })).toEqual({ titulli: 'X', autori: null });
    expect(pastroEmrin({ titulli: 'X', autori: null }).autori).toBeNull();
    expect(pastroEmrin({ titulli: 'x'.repeat(900), autori: 'y'.repeat(900) })).toEqual({ titulli: 'x'.repeat(GJATESIA_MAKS_TITULLIT), autori: 'y'.repeat(GJATESIA_MAKS_AUTORIT) });
    expect(() => pastroEmrin({ titulli: ' \n ', autori: 'A' })).toThrow(GabimDepoje);
  });
  test('meEmrinEVet keeps what the book does not say', () => {
    const liber = { id: 'a', titulli: 'skedari', autori: null, lloji: 'epub' as const, skedari: 'x', faqeGjithsej: null, shtuar: '', mbaruar: null, burimi: null };
    expect(meEmrinEVet(liber, null)).toEqual(liber);
    expect(meEmrinEVet(liber, { titulli: null, autori: 'B' })).toMatchObject({ titulli: 'skedari', autori: 'B' });
    expect(meEmrinEVet(liber, { titulli: 'A', autori: null })).toMatchObject({ titulli: 'A', autori: null });
  });
  test('emratERinj: only picked EPUBs with no author whose title is still the one that was read; no two titles the same', () => {
    const libra = [l({ id: 'a', titulli: 'f1' }), l({ id: 'b', titulli: 'f2' }), l({ id: 'c', titulli: 'Meditime', burimi: 'gutenberg:1' }), l({ id: 'd', titulli: 'imi' }), l({ id: 'e', titulli: 'f5', autori: 'Dikush' }), l({ id: 'f', titulli: 'f6', skedari: null }), l({ id: 'g', titulli: 'f7', lloji: 'pdf' }), l({ id: 'h', titulli: 'Njësoj' })];
    const t = (para: string, titulli: string | null, autori: string | null = null) => ({ para, titulli, autori });
    const m = new Map([['a', t('f1', 'Meditime', 'Mark Aureli')], ['b', t('f2', 'Meditime')], ['c', t('Meditime', 'Tjetër')], ['d', t('f4', 'Nga libri')], ['e', t('f5', 'X')], ['f', t('f6', 'X')], ['g', t('f7', 'X')], ['h', t('Njësoj', 'Njësoj')]]);
    expect(emratERinj(libra, m)).toEqual([
      { id: 'a', para: 'f1', titulli: 'Meditime (2)', autori: 'Mark Aureli' },
      { id: 'b', para: 'f2', titulli: 'Meditime (3)', autori: null },
    ]);
  });
  test('bejEpub (the test\'s own maker) gives what it was given', async () => {
    expect(await lexoTeDhenatEEpub(lexues(bejEpub(emri('A', 'B'))))).toEqual({ titulli: 'A', autori: 'B' });
  });
});
