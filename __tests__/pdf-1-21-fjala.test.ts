// The plain functions of the PDF page (src/lexuesi/faqja/pdf.js) and what the built reading page carries for it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KUFIJTE_E_ZMADHIMIT } from '../src/kontrata/depo';

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const rrenja = join(__dirname, '..');
require('../src/lexuesi/faqja/pdf.js');
const P = (globalThis as any).ngjPdf;

describe('the words of a selection', () => {
  test.each([
    ['njerë-\nzit e fshatit', 'njerëzit e fshatit'],
    ['njerë\u2010\nzit', 'njerëzit'],
    ['njerë\u00AD\nzit', 'njerëzit'],
    ['rru\u00ADgën', 'rrugën'],
    ['Tiranë-\nPrishtinë', 'Tiranë-Prishtinë'],
    ['shqip-anglisht', 'shqip-anglisht'],
    ['dita -\nnata', 'dita -\nnata'], // a dash between words is not a broken word
    ['1914-\n1918', '1914-\n1918'],
    ['rresht\nrresht', 'rresht\nrresht'],
    ['a\u0003b', 'a b'],
  ])('%j is kept as %j', (s, r) => { expect(P.pastro(s)).toBe(r); });

  test('a row of signs is not text, a bullet or a ligature in a good text is', () => {
    expect(P.palexueshme('\u0003JM\u0003VKL\u0003LP', '', '')).toBe(true);
    expect(P.palexueshme('\uE001\uE002\uE003', '', '')).toBe(true);
    expect(P.palexueshme('\uF0B7 Era e parë nisi nga deti', '', '')).toBe(false);
    expect(P.palexueshme('Era e parë nisi nga deti', '', '')).toBe(false);
  });
  test('one word of such a page is known by its line and its page', () => {
    const keq = 'JM\u0003VKL\u0003LP\u0003PH';
    expect(P.palexueshme('VKL', keq, keq + keq)).toBe(true);
    expect(P.palexueshme('Era', 'Era e parë', keq + keq)).toBe(false); // a good line on a page that also has a strange font
  });
});

describe('a caught sentence found again on its page', () => {
  const faqja = ['Era e parë nisi nga deti dhe njerë-', 'zit e fshatit dolën në prag. Ata', 'pritën deri vonë.', 'Ata', 'ﬁllestare dhe e qetë.'];
  const fjale = (r: [number, number, number][] | null) => r && r.map(([i, a, b]) => faqja[i].slice(a, b)).join('|');
  test('through line breaks, broken words and ligatures', () => {
    expect(fjale(P.gjejFjaline('Era e parë nisi nga deti dhe njerëzit e fshatit dolën në prag.', faqja))).toBe('Era e parë nisi nga deti dhe njerë|zit e fshatit dolën në prag');
    expect(fjale(P.gjejFjaline('fillestare dhe e qetë.', faqja))).toBe('ﬁllestare dhe e qetë');
  });
  test('a sentence that goes on over the page is coloured where it stands here', () => {
    expect(fjale(P.gjejFjaline('pritën deri vonë. Ata fillestare dhe e qetë. Mandej erdhi nata e gjatë me borë', faqja))).toBe('pritën deri vonë|Ata|ﬁllestare dhe e qetë');
  });
  test('words that are not here, or stand here twice, colour nothing', () => {
    expect(P.gjejFjaline('Kjo fjali nuk gjendet gjëkundi në faqe', faqja)).toBeNull();
    expect(P.gjejFjaline('Ata', faqja)).toBeNull();
    expect(P.gjejFjaline('…', faqja)).toBeNull();
  });
  test('boxes beside each other on a line are one, lines stay apart', () => {
    expect(P.bashkoKutite([{ x: 0, y: 0, w: 50, h: 12 }, { x: 52, y: 1, w: 40, h: 11 }, { x: 0, y: 16, w: 30, h: 12 }])).toEqual([{ x: 0, y: 0, w: 92, h: 12 }, { x: 0, y: 16, w: 30, h: 12 }]);
  });
});

test('the numbers printed in the book, only when they say something the sheets do not', () => {
  expect(P.etiketat(['i', 'ii', '1', '2'], 4)).toEqual(['i', 'ii', '1', '2']);
  expect(P.etiketat(['1', '2', '3'], 3)).toBeNull();
  expect(P.etiketat(null, 3)).toBeNull();
  expect(P.etiketat(['i', 'ii'], 3)).toBeNull();
  expect(P.etiketat(['', '', '', '1'], 4)).toBeNull(); // most sheets have none
  expect(P.etiketat(['i', '1', '1', '2', '3'], 5)).toEqual(['i', '', '', '2', '3']); // one number on two sheets leads nowhere for sure
});

describe('links', () => {
  test('the mark of a note is a look, a page number of the contents is a move', () => {
    expect(P.eshteShenje('1', 'deti')).toBe(true);
    expect(P.eshteShenje('[12]', ' ')).toBe(true);
    expect(P.eshteShenje('*', '')).toBe(true);
    expect(P.eshteShenje('12', 'fund.')).toBe(true);
    expect(P.eshteShenje('45', '')).toBe(false);
    expect(P.eshteShenje('45', '....')).toBe(false);
    expect(P.eshteShenje('Kapitulli 3', '')).toBe(false);
  });
  test('small ones grow for the finger, and stop where the next one begins', () => {
    const [a] = P.zgjeroKutite([{ x: 100, y: 100, w: 6, h: 8 }], 28);
    expect(a).toEqual({ x: 89, y: 90, w: 28, h: 28 });
    const l = P.zgjeroKutite([{ x: 50, y: 100, w: 80, h: 10 }, { x: 50, y: 112, w: 80, h: 10 }], 28);
    expect(l[0].y + l[0].h).toBeLessThanOrEqual(l[1].y);
  });
  test('a screen reader hears the words in the box, without the row of dots', () => {
    const l = [{ x: 0, y: 0, w: 200, h: 10, t: 'Kapitulli 1 ........ 12' }, { x: 0, y: 20, w: 100, h: 10, t: 'Tjetër' }];
    expect(P.fjaletNeKuti({ x: 0, y: -1, w: 200, h: 12 }, l)).toBe('Kapitulli 1 12');
  });
  test('the spot a destination names', () => {
    expect(P.pikaESynimit([{}, { name: 'XYZ' }, 70, 500, null])).toEqual([70, 500]);
    expect(P.pikaESynimit([{}, { name: 'XYZ' }, null, null, null])).toBeNull();
    expect(P.pikaESynimit([{}, { name: 'FitH' }, 300])).toEqual([0, 300]);
    expect(P.pikaESynimit([{}, { name: 'Fit' }])).toBeNull();
    expect(P.pikaESynimit(null)).toBeNull();
  });
});

describe('photographs in the dark theme', () => {
  const kuti = (x0: number, y0: number, x1: number, y1: number) => [x0, y1, x0, y0, x1, y1];
  test('a photograph is found, a scan of the whole page and a small sign are not', () => {
    const l = P.fotot([...kuti(0.1, 0.1, 0.9, 0.5), ...kuti(0, 0, 1, 1), ...kuti(0.5, 0.9, 0.53, 0.93)]);
    expect(l).toHaveLength(1); expect(l[0].x0).toBeCloseTo(0.1); expect(l[0].y1).toBeCloseTo(0.5);
  });
  test('a scan cut in strips is still a scan', () => { expect(P.fotot([0, 1, 2, 3].flatMap((i) => kuti(0, i / 4, 1, (i + 1) / 4)))).toEqual([]); });
  test('a drawing on white paper turns over with the page', () => {
    const rgba = (n: number, bardhe: number) => Array.from({ length: n }, (_, i) => (i < bardhe ? [255, 255, 255, 255] : [90, 60, 30, 255])).flat();
    expect(P.eshteVizatim(rgba(100, 80))).toBe(true); expect(P.eshteVizatim(rgba(100, 20))).toBe(false);
  });
});

test('two fingers move the zoom in the steps of the "Aa" sheet', () => {
  const k = KUFIJTE_E_ZMADHIMIT;
  expect([P.ZMADHIMI.min * 100, P.ZMADHIMI.max * 100, P.ZMADHIMI.hap * 100]).toEqual([k.min, k.max, k.hap]);
  expect(P.zmadhimiPas(1, 2.02)).toBe(2);
  expect(P.zmadhimiPas(2, 1.08)).toBe(2.25); // small, but clear
  expect(P.zmadhimiPas(2, 1.01)).toBe(2);
  expect(P.zmadhimiPas(1, 0.5)).toBe(1); expect(P.zmadhimiPas(2, 9)).toBe(2.5);
});

describe('the decoders of scanned pages', () => {
  const faqja = readFileSync(join(rrenja, 'assets/lexuesi/lexuesi.html'), 'utf8');
  afterEach(() => { delete (globalThis as any).NGJ_DEKODERAT; });
  test('pdf.js is given the ones in the page, and is refused anything else', async () => {
    (globalThis as any).NGJ_DEKODERAT = { 'jbig2.wasm': 'AGFzbQ==' };
    const F = P.dekoderat((s: string) => Uint8Array.from(Buffer.from(s, 'base64')));
    expect([...await new F().fetch({ kind: 'wasmUrl', filename: 'jbig2.wasm' })]).toEqual([0, 97, 115, 109]);
    await expect(new F().fetch({ kind: 'standardFontDataUrl', filename: 'FoxitSerif.pfb' })).rejects.toThrow();
  });
  test('the built page carries both, letter for letter as pdfjs-dist has them, with their licences', () => {
    const d = JSON.parse(/var NGJ_DEKODERAT=(\{.*?\});/.exec(faqja)![1]);
    for (const e of ['jbig2.wasm', 'openjpeg.wasm']) expect(d[e] === readFileSync(join(rrenja, 'node_modules/pdfjs-dist/wasm', e)).toString('base64')).toBe(true);
    for (const l of ['LICENSE_JBIG2', 'LICENSE_OPENJPEG']) expect(faqja.includes(readFileSync(join(rrenja, 'node_modules/pdfjs-dist/wasm', l), 'utf8').trim().split('\n')[0].trim())).toBe(true);
  });
  test('the built page is made from the files as they are now', () => {
    for (const e of ['pdf.js', 'pdfFaqe.js', 'pdf.css']) expect(faqja.includes(readFileSync(join(rrenja, 'src/lexuesi/faqja', e), 'utf8').trim())).toBe(true);
  });
});
