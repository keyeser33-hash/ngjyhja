/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  GABIM_AFATI,
  GABIM_FAQJA,
  GABIM_FJALEKALIM,
  GABIM_I_DEMTUAR,
  GABIM_JO_LIBER,
  GABIM_PERGJITHSHEM,
  GABIM_SHUME_I_MADH,
  GJATESIA_MAKS_ZGJEDHJES,
  MADHESIA_MAKS_BAJTE,
  MADHESIA_PJESES,
  detajiGabimit,
  gjeneroMesazhet,
  kontrolloMadhesine,
  kufizo,
  llojiNgaBase64,
  mesazhetPerHapje,
  mesazhiGabimit,
  parsoMesazhin,
  perqindjaPdf,
  pozicioniNgaMesazhi,
  pastroZgjedhjen,
  tekstiPozicionit,
} from '../src/lexuesi/logjika';

describe('parsoMesazhin', () => {
  test('parses faqja_gati from a JSON string', () => {
    expect(parsoMesazhin('{"t":"faqja_gati"}')).toEqual({ t: 'faqja_gati' });
  });

  test('parses a PDF pozicioni from an object', () => {
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'pdf', faqja: 3, cfi: null, perqind: 0.5, faqeGjithsej: 120 })).toEqual({
      t: 'pozicioni', lloji: 'pdf', faqja: 3, cfi: null, perqind: 0.5, faqeGjithsej: 120,
    });
  });

  test('clamps pozicioni perqind into 0..1', () => {
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'epub', perqind: 1.7 })).toMatchObject({ perqind: 1 });
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'epub', perqind: -0.2 })).toMatchObject({ perqind: 0 });
  });

  test('pozicioni without a numeric perqind is rejected', () => {
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'pdf', perqind: '0.5' })).toBeNull();
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'pdf' })).toBeNull();
  });

  test('pozicioni with an unknown file type is rejected', () => {
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'txt', perqind: 0.5 })).toBeNull();
  });

  test('gati needs a known file type', () => {
    expect(parsoMesazhin({ t: 'gati', lloji: 'pdf', faqeGjithsej: 10 })).toEqual({ t: 'gati', lloji: 'pdf', faqeGjithsej: 10 });
    expect(parsoMesazhin({ t: 'gati', lloji: 'mobi' })).toBeNull();
  });

  test('a non-finite faqeGjithsej becomes null', () => {
    expect(parsoMesazhin({ t: 'gati', lloji: 'pdf', faqeGjithsej: 'shume' })).toEqual({ t: 'gati', lloji: 'pdf', faqeGjithsej: null });
  });

  test('empty cfi becomes null', () => {
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'epub', perqind: 0.2, cfi: '' })).toMatchObject({ cfi: null });
  });

  test('zgjedhja collapses whitespace and trims', () => {
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: '  a \n\t b  ', faqja: 2, cfi: null })).toEqual({
      t: 'zgjedhja', teksti: 'a b', faqja: 2, cfi: null,
    });
  });

  test('zgjedhja with blank or non-string text is rejected', () => {
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: '   ' })).toBeNull();
    expect(parsoMesazhin({ t: 'zgjedhja', teksti: 5 })).toBeNull();
  });

  test('zgjedhja longer than the cap is cut to the cap', () => {
    const r = parsoMesazhin({ t: 'zgjedhja', teksti: 'x'.repeat(GJATESIA_MAKS_ZGJEDHJES + 50) });
    expect(r && r.t === 'zgjedhja' ? r.teksti.length : -1).toBe(GJATESIA_MAKS_ZGJEDHJES);
  });

  test('gabim without a message gets the default text', () => {
    expect(parsoMesazhin({ t: 'gabim' })).toEqual({ t: 'gabim', mesazhi: 'Gabim i panjohur' });
  });

  test('unknown message types are rejected', () => {
    expect(parsoMesazhin({ t: 'panjohur' })).toBeNull();
  });

  test('malformed JSON, null, numbers and objects without t are rejected', () => {
    expect(parsoMesazhin('{nuk-eshte-json')).toBeNull();
    expect(parsoMesazhin(null)).toBeNull();
    expect(parsoMesazhin(7)).toBeNull();
    expect(parsoMesazhin({ lloji: 'pdf' })).toBeNull();
  });
});

describe('kufizo', () => {
  test('keeps values inside the range and clamps outside it', () => {
    expect(kufizo(0.3, 0, 1)).toBe(0.3);
    expect(kufizo(-5, 0, 1)).toBe(0);
    expect(kufizo(5, 0, 1)).toBe(1);
  });
});

describe('pastroZgjedhjen', () => {
  test('collapses whitespace runs to one space and trims', () => {
    expect(pastroZgjedhjen('\n  fjala   e \t dyte  ')).toBe('fjala e dyte');
  });

  test('caps the length', () => {
    expect(pastroZgjedhjen('a'.repeat(1500))).toHaveLength(GJATESIA_MAKS_ZGJEDHJES);
  });
});

describe('llojiNgaBase64', () => {
  test('detects a PDF from its first bytes (base64 of "%PDF-1.4")', () => {
    expect(llojiNgaBase64('JVBERi0xLjQK')).toBe('pdf');
  });

  test('a plain zip head (base64 of "PK\\x03\\x04" and no mimetype entry) is not a book', () => {
    expect(llojiNgaBase64('UEsDBBQAAAAI')).toBeNull();
  });

  test('the real sample EPUB is detected from its first bytes', () => {
    const epub = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.epub')).toString('base64');
    expect(llojiNgaBase64(epub)).toBe('epub');
  });

  test('the real sample PDF is detected from its first bytes', () => {
    const pdf = readFileSync(join(__dirname, '..', 'assets', 'lexuesi', 'shembull.pdf')).toString('base64');
    expect(llojiNgaBase64(pdf)).toBe('pdf');
  });

  test('returns null for unknown content', () => {
    expect(llojiNgaBase64('aGVsbG8=')).toBeNull();
  });

  test('returns null for empty input', () => {
    expect(llojiNgaBase64('')).toBeNull();
  });
});

describe('perqindjaPdf', () => {
  test('first page is 0', () => {
    expect(perqindjaPdf(1, 10)).toBe(0);
  });

  test('last page is 1', () => {
    expect(perqindjaPdf(10, 10)).toBe(1);
  });

  test('a middle page is its fraction of the way through', () => {
    expect(perqindjaPdf(5, 10)).toBeCloseTo(4 / 9);
  });

  test('a book with one page is fully read at page 1', () => {
    expect(perqindjaPdf(1, 1)).toBe(1);
  });

  test('a book with zero pages gives 1', () => {
    expect(perqindjaPdf(1, 0)).toBe(1);
  });

  test('a page past the end is clamped to 1, one before the start to 0', () => {
    expect(perqindjaPdf(12, 10)).toBe(1);
    expect(perqindjaPdf(0, 10)).toBe(0);
  });
});

describe('mesazhetPerHapje', () => {
  test('a short input is one chunk followed by hap', () => {
    expect(mesazhetPerHapje('abc', 'pdf')).toEqual([
      { t: 'pjese', i: 0, d: 'abc' },
      { t: 'hap', lloji: 'pdf', nga: undefined, fjalekalim: true },
    ]);
  });

  test('empty input sends no chunks, only hap', () => {
    expect(mesazhetPerHapje('', 'epub')).toEqual([{ t: 'hap', lloji: 'epub', nga: undefined }]);
  });

  test('an exact multiple of the chunk size gives whole chunks with no empty tail', () => {
    const out = mesazhetPerHapje('abcd', 'pdf', undefined, 2);
    expect(out.slice(0, 2)).toEqual([
      { t: 'pjese', i: 0, d: 'ab' },
      { t: 'pjese', i: 1, d: 'cd' },
    ]);
    expect(out).toHaveLength(3);
  });

  test('joining the chunks gives back the input, with an uneven tail', () => {
    const input = 'x'.repeat(5);
    const out = mesazhetPerHapje(input, 'pdf', undefined, 2);
    const joined = out.filter((m) => m.t === 'pjese').map((m) => (m.t === 'pjese' ? m.d : '')).join('');
    expect(joined).toBe(input);
    expect(out.filter((m) => m.t === 'pjese').map((m) => (m.t === 'pjese' ? m.i : -1))).toEqual([0, 1, 2]);
  });

  test('the default chunk size is the bridge size', () => {
    const out = mesazhetPerHapje('a'.repeat(MADHESIA_PJESES + 1), 'pdf');
    expect(out.filter((m) => m.t === 'pjese')).toHaveLength(2);
  });

  test('passes the start position through to hap', () => {
    const out = mesazhetPerHapje('abc', 'pdf', { faqja: 7 });
    expect(out[out.length - 1]).toEqual({ t: 'hap', lloji: 'pdf', nga: { faqja: 7 }, fjalekalim: true });
  });
});

describe('pozicioniNgaMesazhi', () => {
  const kur = new Date('2026-11-29T10:00:00.000Z');

  test('a PDF position keeps the page and drops the CFI', () => {
    const m = { t: 'pozicioni' as const, lloji: 'pdf' as const, faqja: 3, cfi: null, perqind: 0.5, faqeGjithsej: 6 };
    expect(pozicioniNgaMesazhi('liber-1', m, kur)).toEqual({
      liberId: 'liber-1', faqja: 3, cfi: null, perqind: 0.5, ndryshuar: '2026-11-29T10:00:00.000Z',
    });
  });

  test('an EPUB position keeps the CFI and drops the page', () => {
    const m = { t: 'pozicioni' as const, lloji: 'epub' as const, faqja: 3, cfi: 'epubcfi(/6/4)', perqind: 0.2, faqeGjithsej: null };
    expect(pozicioniNgaMesazhi('liber-2', m, kur)).toEqual({
      liberId: 'liber-2', faqja: null, cfi: 'epubcfi(/6/4)', perqind: 0.2, ndryshuar: '2026-11-29T10:00:00.000Z',
    });
  });
});

describe('tekstiPozicionit', () => {
  test('no position gives an empty text', () => {
    expect(tekstiPozicionit(null)).toBe('');
  });

  test('a PDF position shows the page and the total', () => {
    const m = { t: 'pozicioni' as const, lloji: 'pdf' as const, faqja: 3, cfi: null, perqind: 0.02, faqeGjithsej: 120 };
    expect(tekstiPozicionit(m)).toBe('faqja 3 nga 120');
  });

  test('the last page of a PDF shows its own number', () => {
    const m = { t: 'pozicioni' as const, lloji: 'pdf' as const, faqja: 120, cfi: null, perqind: 1, faqeGjithsej: 120 };
    expect(tekstiPozicionit(m)).toBe('faqja 120 nga 120');
  });

  test('a PDF without a known total falls back to a percentage', () => {
    const m = { t: 'pozicioni' as const, lloji: 'pdf' as const, faqja: 3, cfi: null, perqind: 0.42, faqeGjithsej: null };
    expect(tekstiPozicionit(m)).toBe('42%');
  });

  test('an EPUB position shows a whole percentage, cut down', () => {
    const m = { t: 'pozicioni' as const, lloji: 'epub' as const, faqja: null, cfi: 'c', perqind: 0.4166, faqeGjithsej: null };
    expect(tekstiPozicionit(m)).toBe('41%');
  });

  test('a single-page PDF at its only page shows 100%', () => {
    const m = { t: 'pozicioni' as const, lloji: 'pdf' as const, faqja: null, cfi: null, perqind: 1, faqeGjithsej: 1 };
    expect(tekstiPozicionit(m)).toBe('100%');
  });
});

describe('mesazhiGabimit', () => {
  test('an unknown error gives the general sentence and never shows its raw text', () => {
    expect(mesazhiGabimit(new Error('diçka e panjohur'))).toBe(GABIM_PERGJITHSHEM);
    expect(mesazhiGabimit(new Error('gabim i rastësishëm'))).toBe(GABIM_PERGJITHSHEM);
  });

  test('an empty message gives the general sentence', () => {
    expect(mesazhiGabimit(new Error(''))).toBe(GABIM_PERGJITHSHEM);
  });

  test('a long message gives the general sentence, not a cut copy of it', () => {
    expect(mesazhiGabimit(new Error('x'.repeat(300)))).toBe(GABIM_PERGJITHSHEM);
  });

  test('a plain string gives the general sentence', () => {
    expect(mesazhiGabimit('boom')).toBe(GABIM_PERGJITHSHEM);
  });

  test('undefined gives the general sentence, not "(undefined)"', () => {
    expect(mesazhiGabimit(undefined)).toBe(GABIM_PERGJITHSHEM);
  });

  test('a password error gives the password sentence', () => {
    expect(mesazhiGabimit(new Error('PasswordException: No password given'))).toBe(GABIM_FJALEKALIM);
    expect(mesazhiGabimit('password required')).toBe(GABIM_FJALEKALIM);
  });

  test('an invalid PDF, a zip error or "corrupt" gives the damaged-file sentence', () => {
    expect(mesazhiGabimit(new Error('InvalidPDFException: bad header'))).toBe(GABIM_I_DEMTUAR);
    expect(mesazhiGabimit(new Error('Invalid zip: central directory not found'))).toBe(GABIM_I_DEMTUAR);
    expect(mesazhiGabimit(new Error('the file seems corrupt'))).toBe(GABIM_I_DEMTUAR);
  });

  test('a message containing "PDF ose EPUB" gives the not-a-book sentence', () => {
    expect(mesazhiGabimit(new Error('Ky skedar: PDF ose EPUB vetëm'))).toBe(GABIM_JO_LIBER);
    expect(mesazhiGabimit(new Error('not a pdf file'))).toBe(GABIM_JO_LIBER);
  });

  test('"too large" or "out of memory" gives the size sentence', () => {
    expect(mesazhiGabimit(new Error('File is too large'))).toBe(GABIM_SHUME_I_MADH);
    expect(mesazhiGabimit(new Error('JavaScript heap: out of memory'))).toBe(GABIM_SHUME_I_MADH);
  });

  test('one of the module\'s own Albanian messages passes through unchanged', () => {
    expect(mesazhiGabimit(new Error(GABIM_AFATI))).toBe(GABIM_AFATI);
    expect(mesazhiGabimit(GABIM_FAQJA)).toBe(GABIM_FAQJA);
  });
});

describe('detajiGabimit', () => {
  test('an Error gives its message', () => {
    expect(detajiGabimit(new Error('mesazh'))).toBe('mesazh');
  });

  test('null and undefined give an empty detail', () => {
    expect(detajiGabimit(undefined)).toBe('');
    expect(detajiGabimit(null)).toBe('');
  });

  test('a string is returned as it is and other values are converted to text', () => {
    expect(detajiGabimit('boom')).toBe('boom');
    expect(detajiGabimit(42)).toBe('42');
  });
});

describe('kontrolloMadhesine', () => {
  const MAKS = MADHESIA_MAKS_BAJTE;

  test('a known size just under 40 MB is allowed', () => {
    expect(kontrolloMadhesine(MAKS - 1)).toBeNull();
  });

  test('a known size exactly 40 MB is allowed', () => {
    expect(kontrolloMadhesine(MAKS)).toBeNull();
  });

  test('a known size over 40 MB gives the size sentence', () => {
    expect(kontrolloMadhesine(MAKS + 1)).toBe(GABIM_SHUME_I_MADH);
  });

  test('an unknown size is judged by the base64 length: under the cap is allowed', () => {
    expect(kontrolloMadhesine(null, 1000)).toBeNull();
    expect(kontrolloMadhesine(undefined, 55924054)).toBeNull(); // 55924054 * 3 / 4 = 41943040 bytes, exactly the cap
  });

  test('an unknown size with a base64 length over the cap gives the size sentence', () => {
    expect(kontrolloMadhesine(null, 55924056)).toBe(GABIM_SHUME_I_MADH); // 41943042 bytes
    expect(kontrolloMadhesine(undefined, 60_000_000)).toBe(GABIM_SHUME_I_MADH);
  });

  test('with neither size nor base64 length there is nothing to refuse yet', () => {
    expect(kontrolloMadhesine(null, null)).toBeNull();
    expect(kontrolloMadhesine(undefined)).toBeNull();
  });
});

describe('gjeneroMesazhet', () => {
  test('gives the same messages as mesazhetPerHapje', () => {
    const cases: Array<[string, number | undefined]> = [['abc', undefined], ['abcdefgh', 3], ['', 2], ['x'.repeat(5), 2]];
    for (const [input, size] of cases) {
      expect(Array.from(gjeneroMesazhet(input, 'pdf', { faqja: 2 }, size))).toEqual(mesazhetPerHapje(input, 'pdf', { faqja: 2 }, size));
    }
  });

  test('is lazy: nothing is sliced until the first message is asked for', () => {
    const spy = jest.spyOn(String.prototype, 'slice');
    try {
      const g = gjeneroMesazhet('abcdef', 'pdf', undefined, 2);
      expect(spy).not.toHaveBeenCalled();
      const primi = g.next().value;
      expect(spy.mock.calls.length).toBe(1);
      expect(primi).toEqual({ t: 'pjese', i: 0, d: 'ab' });
    } finally {
      spy.mockRestore();
    }
  });

  test('empty input gives only the hap message', () => {
    expect(Array.from(gjeneroMesazhet('', 'epub'))).toEqual([{ t: 'hap', lloji: 'epub', nga: undefined }]);
  });

  test('a zero or negative chunk size falls back to the bridge size and still ends', () => {
    const porosi = [0, -5, NaN];
    for (const madhesia of porosi) {
      const out: unknown[] = [];
      const g = gjeneroMesazhet('abc', 'pdf', undefined, madhesia);
      for (let i = 0; i < 10; i++) {
        const r = g.next();
        if (r.done) break;
        out.push(r.value);
      }
      expect(out).toEqual([{ t: 'pjese', i: 0, d: 'abc' }, { t: 'hap', lloji: 'pdf', nga: undefined, fjalekalim: true }]);
    }
  });
});

describe('parsoMesazhin: shenim, ecuria and fillestar', () => {
  test('"shenim" keeps its text', () => {
    expect(parsoMesazhin({ t: 'shenim', mesazhi: 'Pozicioni nuk u ruajt' })).toEqual({ t: 'shenim', mesazhi: 'Pozicioni nuk u ruajt' });
    expect(parsoMesazhin('{"t":"shenim","mesazhi":"ok"}')).toEqual({ t: 'shenim', mesazhi: 'ok' });
  });

  test('"shenim" without a usable text gets the default text', () => {
    expect(parsoMesazhin({ t: 'shenim' })).toEqual({ t: 'shenim', mesazhi: 'Shënim i panjohur' });
    expect(parsoMesazhin({ t: 'shenim', mesazhi: 42 })).toEqual({ t: 'shenim', mesazhi: 'Shënim i panjohur' });
  });

  test('"ecuria" is recognised, as text or as an object, and carries no extra fields', () => {
    expect(parsoMesazhin('{"t":"ecuria"}')).toEqual({ t: 'ecuria' });
    expect(parsoMesazhin({ t: 'ecuria', mesazhi: 'x', faqja: 2 })).toEqual({ t: 'ecuria' });
  });

  test('"pozicioni" with fillestar: true keeps the flag', () => {
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'pdf', faqja: 4, perqind: 0.3, faqeGjithsej: 10, fillestar: true })).toEqual({
      t: 'pozicioni', lloji: 'pdf', faqja: 4, cfi: null, perqind: 0.3, faqeGjithsej: 10, fillestar: true,
    });
  });

  test('"pozicioni" with any other fillestar value does not get the flag', () => {
    for (const v of [false, 'true', 1, null]) {
      const r = parsoMesazhin({ t: 'pozicioni', lloji: 'epub', perqind: 0.2, fillestar: v });
      expect(r).not.toBeNull();
      expect(r).not.toHaveProperty('fillestar');
    }
  });

  test('malformed input is rejected: not JSON, not an object, or no string "t"', () => {
    expect(parsoMesazhin('{shenim')).toBeNull();
    expect(parsoMesazhin(null)).toBeNull();
    expect(parsoMesazhin(['shenim'])).toBeNull();
    expect(parsoMesazhin({ t: 42, mesazhi: 'x' })).toBeNull();
    expect(parsoMesazhin({ mesazhi: 'x' })).toBeNull();
    expect(parsoMesazhin({ t: 'ecuria-te-vjeter' })).toBeNull();
  });

  test('"pozicioni" without a valid page type or percent is rejected even with fillestar', () => {
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'mobi', perqind: 0.2, fillestar: true })).toBeNull();
    expect(parsoMesazhin({ t: 'pozicioni', lloji: 'pdf', perqind: 'shume', fillestar: true })).toBeNull();
  });
});
