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
  return { kapitulli, css, lexuar };
}

test('the sheet is read from the book and put in as text; italics and centring stay, colours, fonts and fixed boxes go', async () => {
  const r = await pastro('<html><head><link rel="stylesheet" href="../st.css"/></head><body><p>a</p></body></html>', {
    '/O/st.css': '@import "b.css"; @font-face{font-family:X;src:url(x.woff)} p{color:red;text-align:justify;font-style:italic;font-family:X;line-height:3} .m{text-align:center;position:fixed} h1{font-size:24pt}',
    '/O/b.css': 'em{font-variant:small-caps}',
  });
  expect(r.kapitulli.querySelector('link')).toBeNull();
  expect(r.lexuar).toEqual(['/O/st.css', '/O/b.css']);
  for (const mbetet of ['font-style: italic', 'text-align: center', 'small-caps', 'font-size: 2em']) expect(r.css).toContain(mbetet);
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
  expect(p.hasAttribute('align')).toBe(false);
});

test('a poem kept in <pre> takes our letters; code, tables and drawings made of signs keep theirs', async () => {
  const r = await pastro('<html><head></head><body><pre>A line in long array,\n     the musical clank</pre><pre><code>if (a) b();</code></pre><pre>Emri     Mosha\nAna      9</pre><pre>+---+\n| a |</pre></body></html>', {});
  const p = [...r.kapitulli.querySelectorAll('pre')] as any[];
  expect(p.map((x) => x.style.fontFamily)).toEqual(['inherit', '', '', '']);
  expect(p[0].style.fontSize).toBe('inherit');
});
