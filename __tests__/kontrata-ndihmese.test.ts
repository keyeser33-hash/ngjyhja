/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  BAJTE_PER_LLOJIN,
  GABIM_JO_LIBER,
  GABIM_SHUME_I_MADH,
  kufizo01,
  llojiNgaKoka,
  nePerqind,
} from '../src/kontrata/ndihmese';

const SHEMBULL = (emri: string) => readFileSync(join(__dirname, '..', 'assets', 'lexuesi', emri));

const TEKST = (s: string) => Uint8Array.from(Buffer.from(s, 'latin1'));

describe('kufizo01 (clamp to 0..1)', () => {
  test('NaN gives 0', () => {
    expect(kufizo01(Number.NaN)).toBe(0);
  });

  test('+Infinity and -Infinity give 0, not the bound (a value that is not finite is treated as nothing)', () => {
    expect(kufizo01(Number.POSITIVE_INFINITY)).toBe(0);
    expect(kufizo01(Number.NEGATIVE_INFINITY)).toBe(0);
  });

  test('a negative value gives 0', () => {
    expect(kufizo01(-0.0001)).toBe(0);
    expect(kufizo01(-7)).toBe(0);
  });

  test('a value above 1 gives 1', () => {
    expect(kufizo01(1.0001)).toBe(1);
    expect(kufizo01(42)).toBe(1);
  });

  test('a value inside 0..1 is kept, including both edges', () => {
    expect(kufizo01(0)).toBe(0);
    expect(kufizo01(1)).toBe(1);
    expect(kufizo01(0.38)).toBe(0.38);
  });

  test('a value that is not a number at all gives 0', () => {
    expect(kufizo01('0.5' as unknown as number)).toBe(0);
    expect(kufizo01(undefined as unknown as number)).toBe(0);
  });
});

describe('nePerqind (fraction to whole percent)', () => {
  test('0.38 is 38', () => {
    expect(nePerqind(0.38)).toBe(38);
  });

  test('is cut down, never rounded up: one book has one number everywhere, and 100 only stands at the end (rule 200)', () => {
    expect(nePerqind(0.384)).toBe(38);
    expect(nePerqind(0.386)).toBe(38);
    expect(nePerqind(0.996)).toBe(99);
    expect([0.07, 0.14, 0.28, 0.29, 0.55, 0.57, 0.58].map(nePerqind)).toEqual([7, 14, 28, 29, 55, 57, 58]); // what the binary form loses
  });

  test('0 and 1 are 0 and 100', () => {
    expect(nePerqind(0)).toBe(0);
    expect(nePerqind(1)).toBe(100);
  });

  test('a value above 1 gives 100, below 0 or NaN gives 0', () => {
    expect(nePerqind(1.7)).toBe(100);
    expect(nePerqind(-1)).toBe(0);
    expect(nePerqind(Number.NaN)).toBe(0);
  });
});

describe('llojiNgaKoka (PDF or EPUB from the first bytes)', () => {
  test('the real PDF sample is a PDF from its first bytes', () => {
    const pdf = SHEMBULL('shembull.pdf');
    expect(llojiNgaKoka(Uint8Array.from(pdf.subarray(0, BAJTE_PER_LLOJIN)))).toBe('pdf');
  });

  test('a PDF head is "%PDF" and nothing more is needed', () => {
    expect(llojiNgaKoka(TEKST('%PDF-1.4'))).toBe('pdf');
  });

  test('the real EPUB sample (its first bytes) is an EPUB', () => {
    const epub = SHEMBULL('shembull.epub');
    expect(epub.subarray(0, BAJTE_PER_LLOJIN).toString('latin1')).toContain('mimetypeapplication/epub+zip');
    expect(llojiNgaKoka(Uint8Array.from(epub.subarray(0, BAJTE_PER_LLOJIN)))).toBe('epub');
  });

  test('a plain zip head ("PK\\x03\\x04" followed by anything but the EPUB mimetype) is not a book', () => {
    const zip = new Uint8Array(BAJTE_PER_LLOJIN);
    zip.set([0x50, 0x4b, 0x03, 0x04], 0);
    zip.set(TEKST('pa mimetype fare kurr'), 30);
    expect(llojiNgaKoka(zip)).toBeNull();
  });

  test('a docx-like head (zip whose first entry is [Content_Types].xml) is not a book', () => {
    const docx = new Uint8Array(BAJTE_PER_LLOJIN + 40);
    docx.set([0x50, 0x4b, 0x03, 0x04], 0);
    docx.set(TEKST('[Content_Types].xml'), 30);
    expect(llojiNgaKoka(docx)).toBeNull();
  });

  test('a real EPUB cut off before its mimetype text is too short to tell, so it is refused (null)', () => {
    const epub = SHEMBULL('shembull.epub');
    expect(llojiNgaKoka(Uint8Array.from(epub.subarray(0, 57)))).toBeNull();
    expect(llojiNgaKoka(Uint8Array.from(epub.subarray(0, 30)))).toBeNull();
  });

  test('a too-short buffer gives null, even when it starts like a zip', () => {
    expect(llojiNgaKoka(TEKST('PK\u0003\u0004'))).toBeNull();
  });

  test('an empty buffer gives null', () => {
    expect(llojiNgaKoka(new Uint8Array(0))).toBeNull();
  });

  test('a text file is not a book', () => {
    expect(llojiNgaKoka(TEKST('Ky eshte nje shenim i thjeshte per lexim, jo libër.'))).toBeNull();
  });

  test('the shared refusal sentence is the one the stores show', () => {
    expect(GABIM_JO_LIBER).toBe('Ky skedar nuk është PDF ose EPUB.');
    expect(GABIM_SHUME_I_MADH).toBe('Ky libër është shumë i madh për tani (kufiri është 40 MB).');
  });
});

describe('faza 3: rikujtimi dhe dita vendore', () => {
  const { rikujtimiFillestar, pasRikujtimit, ditaVendore } = require('../src/kontrata/ndihmese') as typeof import('../src/kontrata/ndihmese');
  const tani = new Date('2026-12-06T10:00:00.000Z');
  test('an idea is first due one day after it was caught', () => {
    expect(rikujtimiFillestar('a', '2026-12-05T08:00:00.000Z')).toEqual({ ideId: 'a', hapi: 0, radhaTjeter: '2026-12-06T08:00:00.000Z' });
  });
  test('"E mbaj mend" walks 1, 7, 30, 90 days, then the idea is learnt', () => {
    let r = rikujtimiFillestar('a', '2026-12-05T08:00:00.000Z');
    const pritur = ['2026-12-13T10:00:00.000Z', '2027-01-05T10:00:00.000Z', '2027-03-06T10:00:00.000Z', null];
    for (const p of pritur) { r = pasRikujtimit(r, true, tani); expect(r.radhaTjeter).toBe(p); }
    expect(r.hapi).toBe(4);
    expect(pasRikujtimit(r, true, tani)).toEqual({ ideId: 'a', hapi: 4, radhaTjeter: null });
  });
  test('"Përsërite" goes back to the first step, due tomorrow', () => {
    expect(pasRikujtimit({ ideId: 'a', hapi: 3, radhaTjeter: null }, false, tani)).toEqual({ ideId: 'a', hapi: 0, radhaTjeter: '2026-12-07T10:00:00.000Z' });
  });
  test('the local day is padded', () => {
    expect(ditaVendore(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });
});

describe('faza 4: afati i butë', () => {
  const { afatiNga } = require('../src/kontrata/ndihmese') as typeof import('../src/kontrata/ndihmese');
  const fund = (y: number, m: number, d: number) => new Date(y, m, d, 23, 59, 59, 999).toISOString();
  test('today, tomorrow, none', () => {
    const t = new Date(2026, 11, 2, 10); // Wednesday
    expect(afatiNga('sot', t)).toBe(fund(2026, 11, 2));
    expect(afatiNga('neser', t)).toBe(fund(2026, 11, 3));
    expect(afatiNga('pa', t)).toBeNull();
  });
  test('this week ends on Sunday; on a Sunday it is the next one (rule 203); across a month end', () => {
    expect(afatiNga('javen', new Date(2026, 11, 2, 10))).toBe(fund(2026, 11, 6));
    expect(afatiNga('javen', new Date(2026, 11, 6, 22))).toBe(fund(2026, 11, 13));
    expect(afatiNga('sot', new Date(2026, 11, 6, 22))).toBe(fund(2026, 11, 6));
    expect(afatiNga('javen', new Date(2026, 11, 29, 9))).toBe(fund(2027, 0, 3));
  });
});

describe('large text: a title grows only as far as its longest word fits', () => {
  const { shkallaPerFjalen } = require('../src/kontrata/ndihmese') as typeof import('../src/kontrata/ndihmese');
  test('the longest word decides, not the length of the title', () => {
    expect(shkallaPerFjalen('Biblioteka', 26, 220)).toBeCloseTo(1.34, 2);
    expect(shkallaPerFjalen('Një libër për të gjithë', 26, 220)).toBe(shkallaPerFjalen('gjithë', 26, 220));
    expect(shkallaPerFjalen('kundër-lulëzim', 20, 200)).toBe(shkallaPerFjalen('lulëzim', 20, 200)); // a hyphen is a place to break
  });
  test('more room gives a larger scale; it never falls under the normal size', () => {
    expect(shkallaPerFjalen('Biblioteka', 26, 440)).toBeGreaterThan(shkallaPerFjalen('Biblioteka', 26, 220));
    expect(shkallaPerFjalen('Shumëngjyrshmëria', 26, 60)).toBe(1);
    expect(shkallaPerFjalen('Biblioteka', 26, -10)).toBe(1);
    expect(shkallaPerFjalen('Biblioteka', 26, Number.NaN)).toBe(1);
  });
  test('an empty title does not divide by nothing', () => {
    expect(shkallaPerFjalen('', 26, 200)).toBeGreaterThanOrEqual(1);
    expect(Number.isFinite(shkallaPerFjalen('', 0, 200))).toBe(true);
  });
});
