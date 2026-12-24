// The book's own look (rule 130): what of a chapter's styles is kept and what is ours. The real cascade was looked at in Chromium; here the
// page's function runs in jsdom.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };

async function pastro(trupi: string, fletet: Record<string, string>) {
  const w = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window;
  w.eval(readFileSync(join(__dirname, '..', 'src/lexuesi/faqja/stilet.js'), 'utf8'));
  const kapitulli = new w.DOMParser().parseFromString(trupi, 'text/html');
  const lexuar: string[] = [];
  await w.ngjStilet.pastroKapitullin(w.document, kapitulli, '/O/Text/k1.xhtml', (ku: string) => { lexuar.push(ku); return Promise.resolve(fletet[ku]); }, {});
  const css = [...kapitulli.querySelectorAll('style')].map((s: any) => s.textContent).join('\n');
  return { w, kapitulli, css, lexuar };
}
/** One sheet of the book, cleaned, without the page's own floor. */
async function flete(css: string): Promise<string> { const { w } = await pastro('', {}); return w.ngjStilet.pastroCss(w.document, css); }
const trupi = async (html: string) => (await pastro(`<html><head></head><body>${html}</body></html>`, {})).kapitulli.body;

test('the sheet is read from the book and put in as text; italics and centring stay, colours, fonts and fixed boxes go', async () => {
  const r = await pastro('<html><head><link rel="stylesheet" href="../st.css"/></head><body><p>a</p></body></html>', {
    '/O/st.css': '@import "b.css"; @font-face{font-family:X;src:url(x.woff)} p{color:red;text-align:justify;font-style:italic;font-family:X;line-height:3} .m{text-align:center;position:fixed} h1{font-size:24pt}',
    '/O/b.css': 'em{font-variant:small-caps}',
  });
  expect(r.kapitulli.querySelector('link')).toBeNull();
  expect(r.lexuar).toEqual(['/O/st.css', '/O/b.css']);
  for (const mbetet of ['font-style: italic', 'text-align: center', 'small-caps', 'font-size: calc(var(--ngj-baza,1rem)*2)']) expect(r.css).toContain(mbetet);
  for (const iken of ['red', 'justify', 'fixed', '@font-face', '@import', 'line-height: 3']) expect(r.css).not.toContain(iken);
});

test('nothing is read from outside the book', async () => {
  const r = await pastro('<html><head><link rel="stylesheet" href="https://example.invalid/a.css"/><link rel="stylesheet" href="//example.invalid/b.css"/><style>@import url(https://example.invalid/c.css); i{font-style:normal}</style></head><body></body></html>', {});
  expect(r.lexuar).toEqual([]);
  expect(r.css).not.toContain('example.invalid');
  expect(r.css).toContain('font-style: normal');
});

test('styles written on an element are cleaned too, and a sheet that cannot be read leaves the chapter plain', async () => {
  const r = await pastro('<html><head><link rel="stylesheet" href="mungon.css"/></head><body><p align="justify" style="position:absolute;color:#f00;font-style:italic">a</p></body></html>', {});
  const p = r.kapitulli.querySelector('p');
  expect(p.getAttribute('style')).toBe('font-style: italic;');
  expect(p.getAttribute('align')).toBe('start');
});

test('a poem kept in <pre> takes our letters; code, tables and drawings made of signs keep theirs', async () => {
  const r = await pastro('<html><head></head><body><pre>A line in long array,\n     the musical clank</pre><pre><code>if (a) b();</code></pre><pre>Emri     Mosha\nAna      9</pre><pre>+---+\n| a |</pre></body></html>', {});
  const p = [...r.kapitulli.querySelectorAll('pre')] as any[];
  expect(p.map((x) => x.style.fontFamily)).toEqual(['inherit', '', '', '']);
  expect(p[0].style.fontSize).toBe('inherit');
});

test('a listing keeps its letters also without <code>', async () => {
  const b = await trupi('<pre class="programlisting">if (a) b();</pre><pre class="poem">Vargu i parë</pre><pre class="screenplay">Skena</pre>');
  expect([...b.querySelectorAll('pre')].map((x: any) => x.style.fontFamily)).toEqual(['', 'inherit', 'inherit']);
});

const FSHEHUR = { position: 'absolute !important', width: '1px !important', height: '1px !important', overflow: 'hidden !important' };
const sipasVetive = (r: string) => Object.fromEntries(/{(.*)}/.exec(r)![1].split(';').map((x) => x.split(': ').map((y) => y.trim())).filter((x) => x.length === 2));
describe('kutitë që nuk ndahen dot në faqe', () => {
  test('a poem or box set inline-block is a block, so it goes on on the next page; a drop cap, a label and a picture stay in the line', async () => {
    const css = await flete('.poem{display:inline-block;text-align:left} p.a, .b{display:inline-table !important} .c{display:flex}');
    expect(css).toMatch(/:is\(\.poem\):where\(:is\(div,[^)]*\bp,[^)]*\)\[data-ngj-gjate\]\){display:block}/);
    expect(css).toMatch(/:is\(p\.a\):where\(:is\([^)]*\)\[[^)]*\),:is\(\.b\):where\(:is\([^)]*\)\[[^)]*\){display:block!important}/);
    expect(css).not.toContain(':is(.c)');
    expect(/:where\(:is\(([^)]*)\)/.exec(css)![1].split(',')).toEqual(expect.not.arrayContaining(['span', 'img', 'a']));
    const b = await trupi(`<div style="display:inline-block">${'varg<br/>'.repeat(12)}</div><p><span style="display:inline-block">A</span></p>`);
    expect([b.querySelector('div').style.display, b.querySelector('span').style.display]).toEqual(['block', 'inline-block']);
  });
  test('a short box stays where the book put it: a verse of two lines in the middle, a number beside its text', async () => {
    const b = await trupi('<div class="q"><div style="display:inline-block">He that sells what isn\'t hisn,<br/>Must buy it back or go to prison.</div></div><p style="display:inline-block"><img src="a.png"/></p>');
    expect(b.querySelector('.q > div').style.display).toBe('inline-block');
    expect(b.querySelector('p').style.display).toBe('block'); // a picture may be taller than the page
    // what counts: the words, not the spaces of the file; and the lines of a <pre>
    const c = await trupi(`<div style="display:inline-block">${'\n        '.repeat(30)}Dy fjalë</div><pre style="display:inline-block">${'a\n'.repeat(12)}</pre><p style="display:inline-block">${'fjalë '.repeat(23)}</p>`);
    expect(['div', 'pre', 'p'].map((x) => c.querySelector(x).style.display)).toEqual(['inline-block', 'block', 'block']);
  });
  test('a title kept from the eye stays so: it takes no page of its own', async () => {
    const css = await flete('.a{clip:rect(0 0 0 0);height:1px;overflow:hidden;position:absolute;white-space:nowrap;width:1px} .b{position:absolute;left:0;width:1px;height:20px} .c{width:1px;height:1px} .d{position:fixed;clip:rect(1px,1px,1px,1px)}');
    const [a, b, c, d] = css.trim().split('\n');
    expect(sipasVetive(a)).toMatchObject(FSHEHUR); expect(a).not.toContain('min-height');
    expect(b).not.toContain('position'); expect(c).not.toContain('position');
    expect(sipasVetive(d)).toMatchObject(FSHEHUR);
    expect((await trupi('<h1 style="position:absolute;width:1px;height:1px;overflow:hidden">T</h1>')).querySelector('h1').style.position).toBe('absolute');
  });
  test('a small picture stays small, and one the book lets grow again is large', async () => {
    const css = await flete('img.o{max-height:30px!important} img.o.madhe{max-height:none}');
    expect(css).toContain(':is(img.o):where(img,svg,video){max-height:30px!important}');
    expect(css).toContain(':is(img.o.madhe):where(img,svg,video){max-height:calc(95vh - 38px)!important}');
  });
  test('a fixed height becomes the least height of a box of text; pictures, lines, empty spaces and tables keep theirs', async () => {
    expect(await flete('.t{height:100px !important;max-height:60px !important} .u{height:900px}')).toMatch(/^\.t{height: 100px; max-height: 60px; min-height: 100px !important;}\n:is\(\.t\):where\(img,[^\n]*\n$/);
    const r = await pastro('<html><head></head><body><div id="t">a</div><p id="p">b<img/><span id="s">c</span></p><hr/><div id="bosh"></div><table><tbody><tr><td>d</td></tr></tbody></table></body></html>', {});
    const [, kush] = /}(:not\(.*\)){height:auto!important;max-height:none!important}/.exec(r.css)!;
    expect([...r.kapitulli.body.querySelectorAll('*')].filter((e: any) => e.matches(kush)).map((e: any) => e.id)).toEqual(['t', 'p', 's']);
    expect(r.kapitulli.body.matches(kush)).toBe(false); // epub.js gives the page its height
  });
  test('nothing of the book moves the pages: no border, float or width on the page itself', async () => {
    const { css } = await pastro('<html><head></head><body></body></html>', {});
    expect(css).toContain('html,body{margin:0!important;border:0!important;float:none!important}');
    expect(css).toMatch(/html{[^}]*max-width:none!important;padding:0!important}/);
  });
});

test('a rule with ">" reaches the frame as the book wrote it, and a sheet cannot close its own tag', async () => {
  const { w, kapitulli } = await pastro('<html><head><style>.a, body > p{text-indent:1em} q::after{content:"&"}</style></head><body><p title="a &gt; b">1 &gt; 0</p></body></html>', {});
  const xml = new w.XMLSerializer().serializeToString(kapitulli);
  expect(xml).toContain('body &gt; p');
  const html = w.ngjStilet.siHtml(xml), d = new w.DOMParser().parseFromString(html, 'text/html'); // srcdoc is read as HTML
  expect([...d.querySelectorAll('style')].map((s: any) => s.textContent).join('')).toMatch(/\.a, body > p{text-indent: 1em;}[^]*content: "&"/);
  expect([d.querySelector('p').textContent, d.querySelector('p').title]).toEqual(['1 > 0', 'a > b']);
  expect(w.ngjStilet.siHtml('<style>a{}&lt;/style&gt;&lt;script&gt;</style>')).toBe('<style>a{}&lt;/style>&lt;script></style>');
  expect(w.ngjStilet.siHtml('<style/><p>a &gt; b</p><style>x</style>')).toContain('a &gt; b');
});

describe('rreshtimi', () => {
  test('text the book sets left inside something centred is left; justified text begins where the line begins', async () => {
    const css = await flete('.pc{text-align:center} .poem{text-align:left} p{text-align:justify} .f{text-align:right} .i{text-align:inherit}');
    expect(css).toBe('.pc{text-align: center;}\n.poem{text-align: left;}\np{text-align: start;}\n.f{text-align: right;}\n.i{text-align: inherit;}\n');
  });
  test('the old align: kept for text, dropped where it would put a picture or a table at the side', async () => {
    const b = await trupi('<div align="center"><p align="left">a</p><h2 align="JUSTIFY">b</h2><img align="left"/><table align="left"></table><hr align="left"/><p align="right">c</p><p align="top">d</p></div>');
    expect([...b.querySelectorAll('*')].map((e: any) => `${e.localName} ${e.getAttribute('align')}`)).toEqual(['div center', 'p left', 'h2 start', 'img null', 'table null', 'hr null', 'p right', 'p null']);
  });
});

describe('madhësia e shkronjave', () => {
  const M = (n: string) => `calc(var(--ngj-baza,1rem)*${n})`;
  test('absolute sizes are shares of the reader\'s size, so one inside another does not multiply; shares of the text around stay', async () => {
    const css = await flete('h1{font-size:20pt} .t{font-size:26pt} .fn{font-size:10px} .k{font-size:x-large} .e{font-size:1.2em} .p{font-size:90%} .n{font-size:16px}');
    for (const [s, m] of [['h1', M('1.67')], ['.t', M('2')], ['.fn', M('0.75')], ['.k', M('1.45')], ['.e', '1.2em'], ['.p', '90%'], ['.n', 'var(--ngj-baza,1rem)']]) expect(css).toContain(`${s}{font-size: ${m};}`);
  });
  test('near the ordinary size it is ours, but a title of 14pt stays larger than the text, and code of 12px smaller', async () => {
    const css = await flete('.c{font-size:14pt} pre{font-size:12px}');
    expect(css).toContain('.c{font-size: var(--ngj-baza,1rem);}');
    expect(css).toMatch(/:is\(\.c\):where\(h1,[^)]*h6 \*\){font-size:calc\(var\(--ngj-baza,1rem\)\*1\.17\)}/);
    expect(css).toMatch(/:is\(pre\):where\(pre,code,[^)]*\){font-size:calc\(var\(--ngj-baza,1rem\)\*0\.75\)}/);
    expect(css.match(/:where\((h1|pre),/g)).toHaveLength(2); // never smaller than the text in a title, never larger in code
    // a note's number and <small> are smaller by themselves, and stay so
    expect(await flete('sup{font-size:10pt}')).toMatch(/:is\(sup\):where\(pre,[^)]*,sup,sub,small,sup \*[^)]*\){font-size:calc\(var\(--ngj-baza,1rem\)\*0\.83\)}/);
    // also where 1rem is ten pixels: 1.2rem beside a text of 1.6rem, but 1rem of a plain page is the text's own size
    expect(await flete('sup{font-size:1.2rem}')).toMatch(/:is\(sup\):where\(pre,[^)]*\){font-size:calc\(var\(--ngj-baza,1rem\)\*\(1 \+ -0\.25\*var\(--ngj-rem,0\)\)\)}/);
    const b = await trupi('<h2><span style="font-size:14pt">T</span></h2><p><span style="font-size:14pt">t</span></p>');
    expect([...b.querySelectorAll('span')].map((e: any) => e.style.fontSize)).toEqual([M('1.17'), 'var(--ngj-baza,1rem)']);
  });
  test('a book that counts in tens of pixels (62.5%): its 1.6 is the ordinary size, and the size of the page itself stays ours', async () => {
    const css = await flete('html{font-size:62.5%} p{font-size:1.6rem} h1{font-size:2.4rem}');
    expect(css).toContain(`html{--ngj-rem: 1; --ngj-trupi: ${M('0.625')};}`);
    expect(css).toContain(`p{font-size: ${M('(1.6 + -0.6*var(--ngj-rem,0))')};}`);
    expect(await flete('body{font-size:62.5%}')).toBe(`body{--ngj-trupi: ${M('0.625')};}\n`);
    expect(await flete('body{font-size:12px}')).toBe('body{--ngj-trupi: initial;}\n');
    // the size of the page's text said through a class of <body>, or taken back by a rule for everything
    expect(await flete('.tekst{font-size:1.6rem}')).toContain(':is(.tekst):where(body){--ngj-trupi:initial}');
    expect(await flete('.tekst{font-size:.625em}')).toContain(`:is(.tekst):where(body){--ngj-trupi:${M('0.625')}}`);
    expect(await flete('*{font-size:100%}')).not.toContain('--ngj-trupi');
    expect(await flete('html{font-size:16px}')).toBe('html{--ngj-rem: 0; --ngj-trupi: initial;}\n');
    expect(await flete('body{font-size:1em}')).toBe('');
  });
  test('the page takes the reader\'s size and gives it to every chapter as a measure', async () => {
    expect((await pastro('<html><head></head><body></body></html>', {})).css).toContain('font-size:var(--ngj-trupi,var(--ngj-madh,100%))!important');
    const { rregulla } = await hapEpub(120);
    expect(rregulla.at(-1).html).toMatchObject({ '--ngj-madh': '120%', '--ngj-baza': '1.2rem' });
  });
});

test('a reset that names the page together with its paragraphs keeps its zeros for them; the page\'s own margins stay ours', async () => {
  expect(await flete('body, p, div{margin:0;text-indent:0}')).toBe('body{text-indent: 0;}\np, div{margin: 0; text-indent: 0;}\n');
  // commas and names inside brackets and quotes neither part the list nor speak of the page
  expect(await flete('p:not(.a, body), a[title="x, body"], .k\\,body, html.x body.y:not(.z){margin:0;text-indent:0}')).toBe('p:not(.a, body), a[title="x, body"], .k\\,body{margin: 0; text-indent: 0;}\nhtml.x body.y:not(.z){text-indent: 0;}\n');
});

test('what would keep a finger from choosing a sentence is dropped, wherever the book says it', async () => {
  expect(await flete('body{-webkit-user-select:none;user-select:none} p{pointer-events:none;touch-action:none;-webkit-touch-callout:none;font-style:italic}')).toBe('p{font-style: italic;}\n');
  expect((await trupi('<p style="-webkit-user-select:none;font-style:italic">a</p>')).querySelector('p').getAttribute('style')).toBe('font-style: italic;');
});

test('a line between two scenes that the book draws with a background is drawn; one it hides stays hidden', async () => {
  const css = await flete('hr{border-top-style:none;background-color:#000;height:1px} hr.o{background-image:url(o.png)} hr.f{border-top-style:none;background-color:transparent} hr.b{border-top-style:none;background-color:white} hr.v{border-top-style:dashed;background-color:#000} hr.i{border-top-style:none !important;background-color:#000}');
  expect(css.match(/:is\([^)]*\):where\(hr\){[^}]*}/g)).toEqual([':is(hr):where(hr){border-top:1px solid}', ':is(hr.o):where(hr){border-top:1px solid}', ':is(hr.i):where(hr){border-top:1px solid!important}']);
  const b = await trupi('<hr style="border-top-style:none;background-color:#333"/><hr style="border-top-style:none"/><p style="background-color:#333">a</p>');
  expect([...b.children].map((e: any) => e.style.borderTopStyle === 'solid')).toEqual([true, false, false]);
});

test('a sheet for print or for another reader is not applied on the screen, linked or imported', async () => {
  const r = await pastro('<html><head><link rel="stylesheet" media="print" href="a.css"/><link rel="stylesheet" href="b.css"/></head><body></body></html>', {
    '/O/Text/a.css': 'p{font-style:italic}',
    '/O/Text/b.css': '@import url(c.css) print; @import "c.css"; @import url("d.css") screen and (min-width: 100px); @import "e.css" layer(x); @import "f.css" p{color:red};',
    '/O/Text/c.css': 'i{font-weight:bold}', '/O/Text/d.css': 'b{font-weight:normal}', '/O/Text/e.css': 'u{font-weight:normal}', '/O/Text/f.css': 's{font-weight:normal}',
  });
  const [, a, b] = [...r.kapitulli.querySelectorAll('style')] as any[]; // the first one is ours
  expect([a.getAttribute('media'), b.getAttribute('media')]).toEqual(['print', null]);
  expect(b.textContent).toBe('@media print{i{font-weight: bold;}\n}\ni{font-weight: bold;}\n@media screen and (min-width: 100px){b{font-weight: normal;}\n}\nu{font-weight: normal;}\ns{font-weight: normal;}\n');
});

/** The reading page (faqja.js) with a stand-in for epub.js that opens a book as epub.js does: its own serialize hook comes with the opening, and
 *  writes the chapter over whatever hooks before it had made of it. */
async function hapEpub(shkronjat: number) {
  const w = new JSDOM('<!DOCTYPE html><html><head></head><body><div id="pdf"></div><div id="epub"></div></body></html>', { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window;
  const mesazhet: any[] = [], serialize: ((x: string, s: any) => void)[] = [], rregulla: any[] = [], shfaqur: string[] = [];
  w.setTimeout = setTimeout; w.clearTimeout = clearTimeout;
  w.ReactNativeWebView = { postMessage: (s: string) => mesazhet.push(JSON.parse(s)) };
  const xml = '<html><head><style>body &gt; p{}</style></head><body><p>a &gt; b</p></body></html>';
  const rend = {
    hooks: { content: { register() {} } }, themes: { register: (_: string, r: any) => rregulla.push(r), select() {}, fontSize() {} }, on() {}, getContents: () => [], currentLocation: () => ({ start: { cfi: 'c', index: 0, displayed: {} } }), manager: { on() {} },
    display() { const s = { output: xml }; serialize.forEach((h) => h(xml, s)); shfaqur.push(s.output); return Promise.resolve(); },
  };
  w.ePub = () => ({
    ready: Promise.resolve().then(() => { serialize.push((x, s) => { s.output = x.replace('src', 'blob'); }); }), on() {}, destroy() {}, renderTo: () => rend, locations: { generate: () => new Promise(() => undefined), length: () => 0 },
    spine: { length: 1, hooks: { content: { register() {} }, serialize: { register: (h: any) => serialize.push(h) } } },
  });
  for (const e of ['stilet', 'faqja']) w.eval(readFileSync(join(__dirname, '..', `src/lexuesi/faqja/${e}.js`), 'utf8'));
  w.__nga({ t: 'pamja', tema: 'krem', ngjyrat: {}, shkronjat, zmadhimi: 1 }); w.__nga({ t: 'pjese', i: 0, d: 'UEs=' }); w.__nga({ t: 'hap', lloji: 'epub' });
  for (let i = 0; i < 200 && !mesazhet.some((m) => m.t === 'pozicioni'); i++) await new Promise((r) => setTimeout(r, 10));
  return { shfaqur, rregulla, mesazhet };
}
test('the last word on a chapter before it is shown is ours, not that of the hook epub.js adds while it opens the book', async () => {
  const { shfaqur } = await hapEpub(100);
  expect(shfaqur[0]).toBe('<html><head><style>body > p{}</style></head><body><p>a &gt; b</p></body></html>');
});
