// What an EPUB's own file tells (arkivi.js, rules of 1.21.0), run in jsdom with the real epub.js and JSZip: chapters with a fault or missing,
// chapters locked by the seller, Project Gutenberg's licence, the length of the chapters. And the reader page built for EPUBs alone.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };
const lexo = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const JSZIP = lexo('node_modules/jszip/dist/jszip.min.js'), EPUBJS = lexo('node_modules/epubjs/dist/epub.min.js'), ARKIVI = lexo('src/lexuesi/faqja/arkivi.js');

const kapitull = (trupi: string) => `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml"><head><title/></head><body>${trupi}</body></html>`;
/** A book of these files, opened by the real epub.js. `kapitujt`: the chapters its list names, in order. */
async function libri(kapitujt: string[], skedaret: Record<string, string>) {
  const w = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window;
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.setImmediate = (f: () => void) => setTimeout(f, 0); // JSZip's own way waits for a message that jsdom never answers
  w.requestAnimationFrame = (f: () => void) => setTimeout(f, 0); // the percent map goes from file to file by it
  w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => undefined;
  w.eval(JSZIP); w.eval(EPUBJS); w.eval(ARKIVI);
  const zip = new w.JSZip();
  zip.file('mimetype', 'application/epub+zip');
  zip.file('META-INF/container.xml', '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  zip.file('OEBPS/content.opf', `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">x</dc:identifier><dc:title>P</dc:title><dc:language>sq</dc:language></metadata><manifest>${kapitujt.map((k, i) => `<item id="k${i}" href="${k}" media-type="application/xhtml+xml"/>`).join('')}</manifest><spine>${kapitujt.map((_, i) => `<itemref idref="k${i}"/>`).join('')}</spine></package>`);
  for (const [emri, teksti] of Object.entries(skedaret)) zip.file(emri, teksti);
  const l = w.ePub(await zip.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' }));
  w.ngjArkivi.ruajKapitujt(l);
  await l.ready;
  return { l, A: w.ngjArkivi, w };
}
const teksti = (d: any) => d.querySelector('body').textContent.replace(/\s+/g, ' ').trim();

describe('një kapitull me gabim ose që mungon', () => {
  test.each([
    ['&nbsp;', '<p>Fillimi&nbsp;këtu.</p><p>Fundi i kapitullit.</p>'],
    ['a tag left open', '<p>Fillimi <b>këtu.</p><p>Fundi i kapitullit.</p>'],
    ['a bare &', '<p>Fillimi & këtu.</p><p>Fundi i kapitullit.</p>'],
  ])('%s: the whole chapter is there, and never the browser\'s own error', async (_, trupi) => {
    const { l } = await libri(['a.xhtml'], { 'OEBPS/a.xhtml': kapitull(trupi) });
    const d = await l.load('a.xhtml');
    expect(d.querySelector('parsererror')).toBeNull();
    expect(teksti(d)).toMatch(/^Fillimi.*Fundi i kapitullit\.$/);
    expect(teksti(d)).not.toMatch(/error/i);
  });
  test('read as HTML, an empty mark does not swallow what follows it, and a line break stays one', async () => {
    const { l } = await libri(['a.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p><a id="n1"/>Një&nbsp;fjalë<br></br>dhe <i class="x>y"/>tjetra<img src="a.png"/></p>') });
    const d = await l.load('a.xhtml');
    expect([d.querySelector('a').textContent, d.querySelector('i').textContent, d.querySelectorAll('br').length, d.querySelectorAll('img').length]).toEqual(['', '', 1, 1]);
    expect(d.title).toBe(''); // <title/> would have taken the whole chapter
  });
  test('a chapter without a fault is read as before, as XML', async () => {
    const { l } = await libri(['a.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p>Mirë.</p>') });
    expect((await l.load('a.xhtml')).contentType).toBe('application/xhtml+xml');
  });
  test('a chapter that is not in the file says so in one line; any other missing file still fails', async () => {
    const { l } = await libri(['a.xhtml', 'b.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p>Një.</p>') });
    expect(teksti(await l.load('b.xhtml'))).toBe('Kjo pjesë mungon në skedar.');
    await expect(l.load('stili.css')).rejects.toMatchObject({ message: expect.stringContaining('File not found') });
  });
});

describe('harta e përqindjeve', () => {
  const kater = (): [string[], Record<string, string>] => { const e = ['a', 'b', 'c', 'd'].map((x) => x + '.xhtml'); return [e, Object.fromEntries(e.map((x) => ['OEBPS/' + x, kapitull('<script>1</script><p>Kapitulli ' + x + ' ' + 'fjalë '.repeat(600) + '</p>')]))]; };
  test('a chapter that a page turn asks for while the map reads it is whole on the page, whoever comes first', async () => {
    for (const vonesa of [0, 4, 12, 20]) {
      const { l, A } = await libri(...kater()); A.hartaMeVete(l); l.locations.pause = 1;
      l.spine.hooks.content.register(() => new Promise((r) => setTimeout(r, 8))); // the book's own look is read before the chapter is shown (stilet.js)
      const harta = l.locations.generate(1024); await new Promise((r) => setTimeout(r, vonesa));
      const faqet = await Promise.all(l.spine.spineItems.map((s: any) => s.render(l.load.bind(l)))); await harta;
      faqet.forEach((t, i) => expect(t).toContain('Kapitulli ' + 'abcd'[i]));
    }
  });
  test('the map is the one that epub.js makes, with places counted as on the page, where no script stands', async () => {
    const a = await libri(...kater()), b = await libri(...kater()); b.A.hartaMeVete(b.l);
    a.l.spine.hooks.content.register((d: any) => d.querySelectorAll('script').forEach((s: any) => s.remove())); // as faqja.js does
    a.l.locations.pause = b.l.locations.pause = 1;
    const x = await a.l.locations.generate(1024), y = await b.l.locations.generate(1024);
    expect(y.length).toBeGreaterThan(12); expect([...y]).toEqual([...x]); expect(b.l.locations.total).toBe(a.l.locations.total);
  });
  test('it keeps the place of the last letter of every chapter, before the line breaks that may follow it; a chapter of pictures has none', async () => {
    const { l, A } = await libri(['a.xhtml', 'b.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p>Një.</p><p>Fundi.\n\n </p>\n'), 'OEBPS/b.xhtml': kapitull('<p><img src="x.png"/> </p>') });
    A.hartaMeVete(l); l.locations.pause = 1; await l.locations.generate(1024);
    expect(l.locations.ngjFundet).toEqual({ 0: 'epubcfi(/6/2!/4/4/1:5)' });
  });
  test('in a table without <tbody>, which the page adds, the places are the page\'s', async () => {
    const { l, A } = await libri(['a.xhtml'], { 'OEBPS/a.xhtml': kapitull('<table>' + ('<tr><td>1</td><td>' + 'fjalë '.repeat(400) + '</td></tr>').repeat(3) + '</table>') });
    A.hartaMeVete(l); l.locations.pause = 1;
    expect((await l.locations.generate(1024)).at(-1)).toMatch(/^epubcfi\(\/6\/2!\/4\/2\/2\/6\/4,/); // body, table, tbody, third row, second cell
  });
});

describe('libri i mbyllur nga shitësi', () => {
  const kyc = (uri: string) => `<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#"><enc:EncryptedData><enc:CipherData><enc:CipherReference URI="${uri}"/></enc:CipherData></enc:EncryptedData></encryption>`;
  test.each([
    ['a locked chapter', { 'META-INF/encryption.xml': kyc('OEBPS/k%201.xhtml') }, true],
    ['only the fonts', { 'META-INF/encryption.xml': kyc('OEBPS/fonts/a.otf') }, false],
    ['no such list', {}, false],
    ['a list that cannot be read', { 'META-INF/encryption.xml': '<encryption' }, false],
  ])('%s', async (_, shtese, pritet) => {
    const { l, A } = await libri(['k 1.xhtml'], { 'OEBPS/k 1.xhtml': kapitull('<p>a</p>'), ...shtese });
    expect(await A.iKycur(l)).toBe(pritet);
  });
});

describe('licenca e Project Gutenberg dhe gjatësia e kapitujve', () => {
  const LICENCA = kapitull('\n<footer class="pg-boilerplate" id="pg-footer" lang="en">*** END OF THE PROJECT GUTENBERG EBOOK ***</footer>');
  const gjate = (kb: number) => kapitull('<p>' + 'fjalë të gjata '.repeat(kb * 60) + '</p>');
  test('the licence is the last chapter, when it is a file of its own', async () => {
    const { l, A } = await libri(['a.xhtml', 'z.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p>a</p>'), 'OEBPS/z.xhtml': LICENCA });
    expect(await A.licenca(l)).toBe(1);
  });
  test('no licence, a licence in the same file as the text, or a book of nothing else: the end of the file stays the end', async () => {
    const a = await libri(['a.xhtml', 'b.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p>a</p>'), 'OEBPS/b.xhtml': kapitull('<p>pg-footer</p>') });
    expect(await a.A.licenca(a.l)).toBeNull();
    const b = await libri(['a.xhtml', 'b.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p>a</p>'), 'OEBPS/b.xhtml': kapitull('<p>Vargu i fundit.</p><footer id="pg-footer">END</footer>') });
    expect(await b.A.licenca(b.l)).toBeNull();
    const c = await libri(['z.xhtml'], { 'OEBPS/z.xhtml': LICENCA });
    expect(await c.A.licenca(c.l)).toBeNull();
  });
  test('chapters are weighed by their length, not counted: after a short cover the second chapter begins under 1%', async () => {
    const { l, A } = await libri(['a.xhtml', 'b.xhtml', 'c.xhtml', 'z.xhtml'], { 'OEBPS/a.xhtml': gjate(1), 'OEBPS/b.xhtml': gjate(200), 'OEBPS/c.xhtml': gjate(200), 'OEBPS/z.xhtml': LICENCA });
    const p = A.pjeset(l, null);
    expect(p).toHaveLength(5);
    expect(p[0]).toBe(0);
    expect(p[1]).toBeGreaterThan(0); expect(p[1]).toBeLessThan(0.01);
    expect(p[2]).toBeCloseTo(0.5, 1); expect(p[4]).toBe(1);
    expect(A.pjeset(l, 3).slice(2)).toEqual([expect.closeTo(0.5, 1), 1, 1]); // the text ends where the licence begins
  });
  test('sizes that JSZip does not tell: null, and the page counts the chapters as before', async () => {
    const { l, A } = await libri(['a.xhtml'], { 'OEBPS/a.xhtml': kapitull('<p>a</p>') });
    expect(A.pjeset({ ...l, spine: l.spine, archive: { zip: { file: () => ({}) } } }, null)).toBeNull();
    expect(A.pjeset({ spine: l.spine }, null)).toBeNull();
  });
});

describe('faqja vetëm për EPUB (npm run ndert-lexuesin)', () => {
  const faqja = lexo('assets/lexuesi/lexuesi-epub.html'), skriptet = [...faqja.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  test('both pages are up to date: every part of our own that they carry is as it stands in the source (else: npm run ndert-lexuesin)', () => {
    const burimi = lexo('src/lexuesi/ndertimi.mjs'), lista = (emri: string) => [...new RegExp(`const ${emri} = \\[([^\\]]*)\\]`).exec(burimi)![1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
    const pjeset = lista('PJESET'), vetemPdf = lista('VETEM_PDF'), gjithcka = lexo('assets/lexuesi/lexuesi.html');
    expect(pjeset).toEqual(expect.arrayContaining(['fjalia', 'anet', 'stilet', 'arkivi', 'faqja'])); expect(vetemPdf).toContain('anet');
    for (const e of pjeset) { const s = lexo(`src/lexuesi/faqja/${e}.js`).trim(); expect([e, gjithcka.includes(s), faqja.includes(s)]).toEqual([e, true, !vetemPdf.includes(e)]); }
  });
  test('it leaves out pdf.js and its worker', () => {
    expect(faqja.length).toBeLessThan(700 * 1024);
    expect(faqja).not.toMatch(/globalThis\.pdfjs|\/\*PDF/);
    expect(lexo('assets/lexuesi/lexuesi.html')).toContain('globalThis.pdfjsLib='); // the other page is still for every book
  });
  test('only its own scripts may run, each by its hash, and no WebAssembly', () => {
    const lejuar = /script-src ([^;]*);/.exec(faqja)![1].trim().split(/\s+/);
    expect(lejuar).toEqual(skriptet.map((s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`));
  });
  test('run as it stands, it says that it is ready', () => {
    const w = new JSDOM(faqja.replace(/<script>[\s\S]*?<\/script>/g, ''), { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window, mesazhet: any[] = [];
    w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
    for (const s of skriptet) w.eval(s);
    expect(mesazhet).toEqual([{ t: 'faqja_gati' }]);
    expect([typeof w.pdfjsLib, typeof w.ePub, typeof w.ngjArkivi]).toEqual(['undefined', 'function', 'object']);
  });
});
