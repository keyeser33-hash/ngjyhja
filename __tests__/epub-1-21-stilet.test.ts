// stilet.js in 1.21.0: tables wider than the page, addresses outside the book, photographs. The real layout was looked at in Chromium; here the
// widths of the tables are stood in for, so that the steps and their order can be told.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const util = require('util') as { TextEncoder: typeof TextEncoder; TextDecoder: typeof TextDecoder };
const g = globalThis as unknown as { TextEncoder?: unknown; TextDecoder?: unknown };
g.TextEncoder ??= util.TextEncoder; g.TextDecoder ??= util.TextDecoder;
const { JSDOM } = require('jsdom') as { JSDOM: new (html: string, o?: object) => { window: any } };
const BURIMI = readFileSync(join(__dirname, '..', 'src/lexuesi/faqja/stilet.js'), 'utf8');
const faqja = (trupi = '') => { const w = new JSDOM(`<!DOCTYPE html><html><head></head><body style="padding-left:16px;padding-right:16px;column-gap:32px">${trupi}</body></html>`, { runScripts: 'outside-only', url: 'https://lexuesi.ngjyhja.invalid/' }).window; w.eval(BURIMI); return w; };
async function kapitulli(trupi: string) {
  const w = faqja(), k = new w.DOMParser().parseFromString(`<html><head></head><body>${trupi}</body></html>`, 'text/html');
  await w.ngjStilet.pastroKapitullin(w.document, k, '/O/a.xhtml', () => Promise.resolve(undefined), {});
  return k;
}

describe('tabela më e gjerë se faqja', () => {
  // a page is 390 wide with 16 on each side: 358 for the text, and the next page begins 390 further on
  const hap = (trupi: string, gjeresia: (hapat: string, id: string) => number, majtas = 16) => {
    const w = faqja(trupi);
    Object.defineProperty(w.document.body, 'clientWidth', { value: 390 });
    for (const t of w.document.querySelectorAll('table')) t.getClientRects = () => [{ left: majtas, width: gjeresia(t.getAttribute('data-ngj-tabela') ?? '', t.id) }];
    return { w, d: w.document, bej: () => w.ngjStilet.ngushtoTabelat(w.document) };
  };
  const T = '<table id="a"><tr><td>Përqindja</td><td>13</td><td>xviii</td><td>1.234.567</td></tr></table>';
  test('one that fits is not touched, on this page or on a later one', () => {
    for (const majtas of [16, 16 + 390 * 3, 15.5]) { const { d, bej } = hap(T, () => 358, majtas); expect(bej()).toBe(false); expect(d.querySelector('table').outerHTML).toBe('<table id="a"><tbody><tr><td>Përqindja</td><td>13</td><td>xviii</td><td>1.234.567</td></tr></tbody></table>'); }
  });
  test('only as far as needed: smaller letters first, broken words after, everything last', () => {
    const pasHapit = (mjafton: string) => { const { d, bej } = hap(T, (h) => (h === mjafton ? 350 : 400)); expect(bej()).toBe(true); return d.querySelector('table').getAttribute('data-ngj-tabela'); };
    expect(['1', '1 2', '1 2 3', '1 2 3 4'].map(pasHapit)).toEqual(['1', '1 2', '1 2 3', '1 2 3 4']);
    expect(pasHapit('kurrë')).toBe('1 2 3 4'); // and no further
  });
  test('the letters are measured from the book\'s own, and never under 60%', () => {
    const madhesia = (gj: (h: string) => number) => { const { d, bej } = hap(T, gj); bej(); return parseFloat(d.querySelector('table').style.getPropertyValue('--ngj-tabela')); };
    expect(madhesia((h) => (h ? 350 : 400))).toBeCloseTo(13.6); // 85% of 16
    expect(madhesia((h) => (h === '1 2' ? 350 : 375))).toBeCloseTo(16 * 0.83 * 358 / 375, 1); // just enough
    expect(madhesia(() => 900)).toBeCloseTo(9.6);
  });
  test('short words and numbers never break before the last step: 13 stays 13', () => {
    const { d, bej } = hap(T, (h) => (h === '1 2 3' ? 350 : 400)); bej();
    expect([...d.querySelectorAll('td')].map((q: any) => q.hasAttribute('data-ngj-shkurt'))).toEqual([false, true, true, true]);
  });
  test('measured again at a new size: what fits now is as the book has it again', () => {
    let gj = 400; const { d, bej } = hap(T, () => gj);
    expect(bej()).toBe(true); expect(d.querySelector('[data-ngj-tabela]')).not.toBeNull();
    gj = 300; expect(bej()).toBe(true); expect(d.querySelector('[data-ngj-tabela]')).toBeNull();
    expect(bej()).toBe(false);
  });
  test('one that starts further in has less room; another in the same chapter stays', () => {
    const { d, bej } = hap(T + '<table id="b"><tr><td>a</td></tr></table>', (_, id) => (id === 'a' ? 340 : 300), 46);
    bej(); expect([...d.querySelectorAll('table')].map((t: any) => t.hasAttribute('data-ngj-tabela'))).toEqual([true, false]);
  });
  describe('a chapter that stands whole inside a table', () => {
    const KAPITULLI = `<table id="jashte"><tr><td style="padding-right:6px">Teksti i kapitullit. ${T}</td></tr></table>`;
    test('only the wide table in it is narrowed, with room left for the edge of the one around it; the text keeps its size', () => {
      let brenda = 400; const vendet: number[] = [];
      const { d, bej } = hap(KAPITULLI, (h, id) => { if (id === 'a') { brenda = h ? 351 : 400; vendet.push(brenda); return brenda; } return brenda + 6; });
      expect(bej()).toBe(true);
      expect(d.getElementById('a').getAttribute('data-ngj-tabela')).toBe('1'); expect(d.getElementById('jashte').hasAttribute('data-ngj-tabela')).toBe(false);
      const { d: d2, bej: bej2 } = hap(KAPITULLI, (h, id) => (id === 'a' ? (h === '1 2' ? 350 : 356) : 358)); // 356 would fit the page, but not beside the 6 px
      bej2(); expect(d2.getElementById('a').getAttribute('data-ngj-tabela')).toBe('1 2');
    });
    test('the one around it, still too wide by itself, first gives up only its air', () => {
      const { d, bej } = hap(KAPITULLI, (h, id) => (id === 'a' ? 300 : h ? 358 : 400));
      expect(bej()).toBe(true);
      const j = d.getElementById('jashte');
      expect([j.getAttribute('data-ngj-tabela'), j.style.getPropertyValue('--ngj-tabela')]).toEqual(['1', '16px']);
    });
  });
});

describe('sfondi i natës nuk del nga figura (matFotot)', () => {
  const foto = (kutia: [number, number], figura: [number, number], stili = 'object-fit:contain') => {
    const w = faqja(`<img style="${stili}">`), e = w.document.querySelector('img');
    const jep = (x: any) => Object.entries(x).forEach(([k, value]) => Object.defineProperty(e, k, { value, configurable: true }));
    jep({ clientWidth: kutia[0], clientHeight: kutia[1], naturalWidth: figura[0], naturalHeight: figura[1], complete: figura[0] > 0 });
    w.ngjStilet.matFotot(w.document);
    return { e, jep, w, sfondi: () => e.style.getPropertyValue('--ngj-foto') };
  };
  test('a box higher than the picture, one wider than it, and one of its shape', () => {
    expect(foto([358, 584], [600, 800]).sfondi()).toBe('100% calc(81.74% - 2px)'); // 358 x 477
    expect(foto([358, 584], [300, 900]).sfondi()).toBe('calc(54.38% - 2px) 100%');
    expect(foto([300, 400], [600, 800]).sfondi()).toBe('');
    expect(foto([310, 420], [600, 800], 'object-fit:contain;padding:10px 5px').sfondi()).toBe(''); // the air around a picture is not part of its box
    expect(foto([358, 584], [600, 800], 'object-fit:cover').sfondi()).toBe(''); // it fills its box
  });
  test('measured again when the box is another one, and when a picture that came late has arrived', () => {
    const a = foto([358, 584], [600, 800]); a.jep({ clientHeight: 477 }); a.w.ngjStilet.matFotot(a.w.document); expect(a.sfondi()).toBe('');
    const b = foto([358, 584], [0, 0]); expect(b.sfondi()).toBe('');
    b.jep({ naturalWidth: 600, naturalHeight: 800 }); b.e.dispatchEvent(new b.w.Event('load')); expect(b.sfondi()).toBe('100% calc(81.74% - 2px)');
  });
});

test('an address outside the book is words, not a link that does not answer; the links of the book stay', async () => {
  const k = await kapitulli('<p><a href="https://www.gutenberg.org">www</a><a href=" HTTP://x.org">b</a><a href="mailto:a@b.c">c</a><a href="//x.org/a">d</a><a href="b.xhtml#n1">e</a><a href="#n1">f</a><a id="n1">g</a></p>');
  expect([...k.querySelectorAll('a')].map((a: any) => a.getAttribute('href'))).toEqual([null, null, null, null, 'b.xhtml#n1', '#n1', null]);
  expect(k.querySelector('p').textContent).toBe('wwwbcdefg'); // the words, and so every saved place, are where they were
});

test('photographs and covers are marked, drawings are not (the light ground at night)', async () => {
  const k = await kapitulli('<img src="a.JPG"><img src="b.jpeg?x=1"><img src="c.png"><img src="jpg.gif"><svg><image href="kopertina.png"/></svg><svg><path d="M0 0"/></svg>');
  expect([...k.querySelectorAll('img,svg')].map((e: any) => e.hasAttribute('data-ngj-foto'))).toEqual([true, true, false, false, true, false]);
});
