import {
  TEMAT,
  TITULLI_BOSH,
  bajtatENjeBase64,
  gabim,
  krijoId,
  kontrolloMadhesine,
  kufizoCilesimet,
  liberNeRresht,
  librinERi,
  madhesiaBase64,
  pareCilesimet,
  pastroTitullin,
  pozicionNeRresht,
  renditLibrat,
  rreshtNeLiber,
  rreshtNePozicion,
  type RreshtiLiber,
  type RreshtiPozicion,
} from '../src/te-dhenat/logjika';
import {
  CILESIMET_BAZE, GabimDepoje, KUFIJTE_E_SHKRONJAVE, KUFIJTE_E_ZMADHIMIT, MADHESIA_MAKS_LIBRIT, type LiberNeRaft,
} from '../src/kontrata/depo';
import { GABIM_SHUME_I_MADH } from '../src/kontrata/ndihmese';
import type { Liber, Pozicioni } from '../src/kontrata/modeli';

function liber(id: string, shtuar: string, titulli = 'Titull'): Liber {
  return { id, titulli, autori: null, lloji: 'pdf', skedari: null, faqeGjithsej: null, shtuar, mbaruar: null };
}

function pozicioni(liberId: string, ndryshuar: string, perqind = 0.5): Pozicioni {
  return { liberId, faqja: 1, cfi: null, perqind, ndryshuar };
}

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Runs `fn` with `globalThis.crypto` replaced by `valoret`, then puts the real one back. */
function meCrypto(valoret: unknown, fn: () => void): void {
  const pershkrim = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', { value: valoret, configurable: true, writable: true });
  try {
    fn();
  } finally {
    if (pershkrim) Object.defineProperty(globalThis, 'crypto', pershkrim);
    else delete (globalThis as Record<string, unknown>).crypto;
  }
}

describe('pastroTitullin', () => {
  test('removes the extension of a PDF or EPUB name', () => {
    expect(pastroTitullin('Dr. Zhivago.epub')).toBe('Dr. Zhivago');
    expect(pastroTitullin('Libri.PDF')).toBe('Libri');
  });

  test('removes only the last extension', () => {
    expect(pastroTitullin('arkiva.tar.epub')).toBe('arkiva.tar');
  });

  test('turns runs of _ and - into one space and trims', () => {
    expect(pastroTitullin('libri__i---pare_.pdf')).toBe('libri i pare');
    expect(pastroTitullin('a___b---c')).toBe('a b c');
  });

  test('keeps only the file name, without folders (both slash kinds)', () => {
    expect(pastroTitullin('/home/lexues/Test.pdf')).toBe('Test');
    expect(pastroTitullin('C:\\Libra\\Test.epub')).toBe('Test');
  });

  test('an extension longer than 5 letters or with a space is not removed', () => {
    expect(pastroTitullin('Libri.abcdef')).toBe('Libri.abcdef');
    expect(pastroTitullin('Dr. Zhivago')).toBe('Dr. Zhivago');
  });

  test('an empty or blank name gives the empty-title text', () => {
    expect(pastroTitullin('')).toBe(TITULLI_BOSH);
    expect(pastroTitullin('   ')).toBe(TITULLI_BOSH);
    expect(pastroTitullin('_-_')).toBe(TITULLI_BOSH);
    expect(pastroTitullin('/dosja/')).toBe(TITULLI_BOSH);
  });

  test('the empty-title text is exactly "Libër pa titull"', () => {
    expect(TITULLI_BOSH).toBe('Libër pa titull');
  });

  test('".epub" alone gives the empty-title text, not ".epub"', () => {
    expect(pastroTitullin('.epub')).toBe(TITULLI_BOSH);
  });

  test('".pdf" alone gives the empty-title text, not ".pdf"', () => {
    expect(pastroTitullin('.pdf')).toBe(TITULLI_BOSH);
  });
});

describe('bajtatENjeBase64', () => {
  test('decodes the first 4 bytes of base64 "%PDF" and of a zip header', () => {
    expect(bajtatENjeBase64('JVBERi0', 4)).toEqual([0x25, 0x50, 0x44, 0x46]);
    expect(bajtatENjeBase64('UEsDBA', 4)).toEqual([0x50, 0x4b, 0x03, 0x04]);
  });

  test('gives no more bytes than asked for', () => {
    expect(bajtatENjeBase64('JVBERi0xLjQK', 2)).toEqual([0x25, 0x50]);
  });

  test('whitespace inside the base64 is skipped', () => {
    expect(bajtatENjeBase64('JVBE\nRi0', 4)).toEqual([0x25, 0x50, 0x44, 0x46]);
  });

  test('padding "=" ends the decoding', () => {
    expect(bajtatENjeBase64('aGk=', 10)).toEqual([0x68, 0x69]);
  });
});

describe('madhesia checks', () => {
  test('madhesiaBase64 gives the real size in bytes', () => {
    expect(madhesiaBase64('aGVsbG8=')).toBe(5);
    expect(madhesiaBase64('aGVs\nbG8=')).toBe(5);
    expect(madhesiaBase64('')).toBe(0);
    expect(madhesiaBase64('JVBERi0xLjQK')).toBe(9);
  });

  test('a given size exactly at the limit passes, one byte over throws', () => {
    expect(() => kontrolloMadhesine(MADHESIA_MAKS_LIBRIT)).not.toThrow();
    expect(() => kontrolloMadhesine(MADHESIA_MAKS_LIBRIT + 1)).toThrow(GabimDepoje);
  });

  test('the thrown error carries the Albanian sentence and the detail', () => {
    try {
      kontrolloMadhesine(MADHESIA_MAKS_LIBRIT + 1);
      throw new Error('nuk u hodh gabim');
    } catch (e) {
      expect(e).toBeInstanceOf(GabimDepoje);
      expect((e as GabimDepoje).mesazhi).toBe(GABIM_SHUME_I_MADH);
      expect((e as GabimDepoje).detaji).toBe(`madhesia=${MADHESIA_MAKS_LIBRIT + 1}`);
    }
  });

  test('a size that is unknown, NaN or null is not refused here', () => {
    expect(() => kontrolloMadhesine(null)).not.toThrow();
    expect(() => kontrolloMadhesine(undefined)).not.toThrow();
    expect(() => kontrolloMadhesine(Number.NaN)).not.toThrow();
  });
});

describe('krijoId', () => {
  test('gives a UUID v4 by default', () => {
    expect(krijoId()).toMatch(UUID_V4);
  });

  test('uses crypto.randomUUID when it exists', () => {
    meCrypto({ randomUUID: () => '11111111-2222-4333-8444-555555555555' }, () => {
      expect(krijoId()).toBe('11111111-2222-4333-8444-555555555555');
    });
  });

  test('falls back to getRandomValues and still gives a UUID v4 shape', () => {
    meCrypto({ getRandomValues: (a: Uint8Array) => a.fill(0) }, () => {
      expect(krijoId()).toBe('00000000-0000-4000-8000-000000000000');
    });
    meCrypto({ getRandomValues: (a: Uint8Array) => a.fill(0xff) }, () => {
      expect(krijoId()).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
    });
  });

  test('with no crypto at all falls back to Math.random and still gives a UUID v4 shape', () => {
    const spy = jest.spyOn(Math, 'random').mockReturnValue(0);
    try {
      meCrypto(undefined, () => {
        expect(krijoId()).toBe('00000000-0000-4000-8000-000000000000');
        expect(krijoId()).toMatch(UUID_V4);
      });
    } finally {
      spy.mockRestore();
    }
  });
});

describe('librinERi', () => {
  test('starts a book from its file name, with no author, no page count and not finished', () => {
    const l = librinERi('id-1', 'Dr. Zhivago.epub', 'epub', 'skedar/dr.epub', '2026-11-01T08:00:00.000Z');
    expect(l).toEqual({
      id: 'id-1', titulli: 'Dr. Zhivago', autori: null, lloji: 'epub', skedari: 'skedar/dr.epub',
      faqeGjithsej: null, shtuar: '2026-11-01T08:00:00.000Z', mbaruar: null, burimi: null,
    });
  });
});

describe('row <-> model mapping', () => {
  const rresht: RreshtiLiber = {
    id: 'a', titulli: 'Libri', autori: 'Autori', lloji: 'epub', skedari: 'x.epub',
    faqe_gjithsej: 120, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null,
  };

  test('a row becomes a model with camelCase fields', () => {
    expect(rreshtNeLiber(rresht)).toEqual({
      id: 'a', titulli: 'Libri', autori: 'Autori', lloji: 'epub', skedari: 'x.epub',
      faqeGjithsej: 120, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null, burimi: null,
    });
  });

  test('a model becomes a row and back to the same model', () => {
    const l = rreshtNeLiber(rresht);
    expect(rreshtNeLiber(liberNeRresht(l))).toEqual(l);
    expect(liberNeRresht(l)).toEqual({ ...rresht, burimi: null });
  });

  test('an unknown file type in the row becomes pdf', () => {
    expect(rreshtNeLiber({ ...rresht, lloji: 'txt' }).lloji).toBe('pdf');
  });

  test('"leter" (paper) is kept', () => {
    expect(rreshtNeLiber({ ...rresht, lloji: 'leter' }).lloji).toBe('leter');
  });

  test('missing optional row fields become null', () => {
    const pa = { ...rresht, autori: undefined, skedari: undefined, faqe_gjithsej: undefined, mbaruar: undefined } as unknown as RreshtiLiber;
    expect(rreshtNeLiber(pa)).toMatchObject({ autori: null, skedari: null, faqeGjithsej: null, mbaruar: null });
  });

  test('a position row maps both ways and clamps its percent', () => {
    const r: RreshtiPozicion = { liber_id: 'a', faqja: 3, cfi: null, perqind: 1.7, ndryshuar: 'k' };
    const p = rreshtNePozicion(r);
    expect(p).toEqual({ liberId: 'a', faqja: 3, cfi: null, perqind: 1, ndryshuar: 'k' });
    expect(pozicionNeRresht(p)).toEqual({ liber_id: 'a', faqja: 3, cfi: null, perqind: 1, ndryshuar: 'k' });
  });

  test('a stored position below 0 or NaN is clamped on the way out', () => {
    expect(pozicionNeRresht(pozicioni('a', 'k', -0.2)).perqind).toBe(0);
    expect(pozicionNeRresht(pozicioni('a', 'k', Number.NaN)).perqind).toBe(0);
  });
});

describe('renditLibrat', () => {
  const A: LiberNeRaft = { liber: liber('a', '2026-01-01'), pozicioni: pozicioni('a', '2026-03-01') };
  const B: LiberNeRaft = { liber: liber('b', '2026-02-01'), pozicioni: pozicioni('b', '2026-05-01') };
  const C: LiberNeRaft = { liber: liber('c', '2026-04-01'), pozicioni: null };
  const D: LiberNeRaft = { liber: liber('d', '2026-06-01'), pozicioni: null };
  const E: LiberNeRaft = { liber: liber('e', '2026-04-01'), pozicioni: null };

  const ids = (l: LiberNeRaft[]) => l.map((x) => x.liber.id);

  test('books with a position come first, newest reading first; never-opened books after, newest added first, ties by id', () => {
    expect(ids(renditLibrat([C, E, A, D, B]))).toEqual(['b', 'a', 'd', 'c', 'e']);
  });

  test('two books read at the same moment are ordered by id', () => {
    const X: LiberNeRaft = { liber: liber('x', '2026-01-01'), pozicioni: pozicioni('x', '2026-07-01') };
    const Y: LiberNeRaft = { liber: liber('y', '2026-01-01'), pozicioni: pozicioni('y', '2026-07-01') };
    expect(ids(renditLibrat([Y, X]))).toEqual(['x', 'y']);
  });

  test('does not change the list it was given', () => {
    const lista = [C, A, D];
    const para = ids(lista);
    renditLibrat(lista);
    expect(ids(lista)).toEqual(para);
  });

  test('an empty list gives an empty list', () => {
    expect(renditLibrat([])).toEqual([]);
  });

  test('the most recently read book is the first with a position (the opened-first order above)', () => {
    expect(ids(renditLibrat([C, E, A, D, B]))[0]).toBe('b');
  });

  test('a list with no book opened keeps the newest-added first', () => {
    expect(ids(renditLibrat([C, D, E]))).toEqual(['d', 'c', 'e']);
  });
});

describe('kufizoCilesimet and pareCilesimet', () => {
  test('the size bounds are 80..160 in steps of 10; the PDF zoom bounds are 100..250 in steps of 25', () => {
    expect(KUFIJTE_E_SHKRONJAVE).toEqual({ min: 80, max: 160, hap: 10 });
    expect(KUFIJTE_E_ZMADHIMIT).toEqual({ min: 100, max: 250, hap: 25 });
  });

  test('an unknown theme is rejected and the default theme is used', () => {
    expect(kufizoCilesimet({ tema: 'xyz' as never, madhesiaShkronjave: 120, zmadhimiPdf: 100 })).toEqual({ tema: 'krem', madhesiaShkronjave: 120, zmadhimiPdf: 100 });
  });

  test('a known theme is kept', () => {
    expect(kufizoCilesimet({ tema: 'sepia', madhesiaShkronjave: 120, zmadhimiPdf: 100 }).tema).toBe('sepia');
    for (const t of TEMAT) expect(kufizoCilesimet({ tema: t, madhesiaShkronjave: 100, zmadhimiPdf: 100 }).tema).toBe(t);
  });

  test('the size is clamped to 80..160 and snapped to steps of 10', () => {
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 50 }).madhesiaShkronjave).toBe(80);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 300 }).madhesiaShkronjave).toBe(160);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 120.4 }).madhesiaShkronjave).toBe(120);
  });

  test('a size that is not a finite number gives the default size', () => {
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: Number.NaN }).madhesiaShkronjave).toBe(100);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: '130' as unknown as number }).madhesiaShkronjave).toBe(100);
  });

  test('the PDF zoom is clamped to 100..250 and snapped to steps of 25', () => {
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 50 }).zmadhimiPdf).toBe(100);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 400 }).zmadhimiPdf).toBe(250);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 130 }).zmadhimiPdf).toBe(125);
  });

  test('a PDF zoom that is not a finite number gives 100', () => {
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: Number.NaN }).zmadhimiPdf).toBe(100);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: '150' as unknown as number }).zmadhimiPdf).toBe(100);
  });

  test('settings saved before the PDF zoom existed load with the zoom at 100', () => {
    expect(pareCilesimet('{"tema":"sepia","madhesiaShkronjave":120}')).toEqual({ tema: 'sepia', madhesiaShkronjave: 120, zmadhimiPdf: 100 });
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 120 } as never).zmadhimiPdf).toBe(100);
  });

  test('null or missing settings give the defaults', () => {
    expect(kufizoCilesimet(null)).toEqual(CILESIMET_BAZE);
    expect(kufizoCilesimet(undefined)).toEqual(CILESIMET_BAZE);
  });

  test('pareCilesimet: missing, empty or damaged text gives the defaults', () => {
    // nothing stored: the base, marked as nobody's choice, so the book's letters may follow the phone's text size
    for (const bosh of [null, undefined, '']) expect(pareCilesimet(bosh)).toEqual({ ...CILESIMET_BAZE, paZgjedhur: true });
    expect(pareCilesimet('{nuk-eshte-json')).toEqual(CILESIMET_BAZE);
    expect(pareCilesimet('null')).toEqual(CILESIMET_BAZE);
  });

  test('pareCilesimet returns a copy of the defaults, not the shared object', () => {
    expect(pareCilesimet(null)).not.toBe(CILESIMET_BAZE);
  });

  test('pareCilesimet reads good text and clamps it', () => {
    expect(pareCilesimet('{"tema":"erret","madhesiaShkronjave":140,"zmadhimiPdf":175}')).toEqual({ tema: 'erret', madhesiaShkronjave: 140, zmadhimiPdf: 175 });
    expect(pareCilesimet('{"tema":"xyz","madhesiaShkronjave":500,"zmadhimiPdf":400}')).toEqual({ tema: 'krem', madhesiaShkronjave: 160, zmadhimiPdf: 250 });
  });
});

describe('gabim wrapper', () => {
  test('a GabimDepoje passes through unchanged', () => {
    const g = new GabimDepoje('mesazh', 'detaj');
    expect(gabim('tjetër', g)).toBe(g);
  });

  test('an Error becomes a GabimDepoje with the Albanian text and its raw detail', () => {
    const out = gabim('Libri nuk u shtua.', new Error('disk full'));
    expect(out).toBeInstanceOf(GabimDepoje);
    expect(out.mesazhi).toBe('Libri nuk u shtua.');
    expect(out.detaji).toBe('Error: disk full');
  });

  test('a plain value becomes the detail as text', () => {
    expect(gabim('Libri nuk u shtua.', 'boom').detaji).toBe('boom');
  });
});

describe('titullUnik (two books with one file name stay apart on the shelf)', () => {
  const { titullUnik } = require('../src/te-dhenat/logjika') as typeof import('../src/te-dhenat/logjika');
  test('a free title stays as it is', () => {
    expect(titullUnik('Meditime', [])).toBe('Meditime');
    expect(titullUnik('Meditime', ['Stoikët'])).toBe('Meditime');
  });
  test('a taken title gets the first free number, from 2', () => {
    expect(titullUnik('shembull', ['shembull'])).toBe('shembull (2)');
    expect(titullUnik('shembull', ['shembull', 'shembull (2)'])).toBe('shembull (3)');
    expect(titullUnik('shembull', ['shembull', 'shembull (3)'])).toBe('shembull (2)');
  });
  test('case and surrounding spaces do not make a title different', () => {
    expect(titullUnik('Shembull', [' shembull '])).toBe('Shembull (2)');
  });
});
