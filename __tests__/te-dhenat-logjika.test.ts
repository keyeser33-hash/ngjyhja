import {
  MESAZHI_MADHESIA,
  TEMAT,
  TITULLI_BOSH,
  SHKRONJAT_MAKS,
  SHKRONJAT_MIN,
  bajtatENjeBase64,
  gabim,
  krijoId,
  kontrolloMadhesine,
  kufizoCilesimet,
  kufizoPerqindjen,
  libriIFunditNgaLista,
  liberNeRresht,
  librinERi,
  madhesiaBase64,
  pareCilesimet,
  pastroTitullin,
  pozicionNeRresht,
  renditLibrat,
  rreshtNeLiber,
  rreshtNePozicion,
  zbuloLlojin,
  type RreshtiLiber,
  type RreshtiPozicion,
} from '../src/te-dhenat/logjika';
import { CILESIMET_BAZE, GabimDepoje, MADHESIA_MAKS_LIBRIT, type LiberNeRaft } from '../src/kontrata/depo';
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

describe('zbuloLlojin and bajtatENjeBase64', () => {
  test('"%PDF" is a PDF', () => {
    expect(zbuloLlojin([0x25, 0x50, 0x44, 0x46, 0x2d])).toBe('pdf');
  });

  test('the zip local header "PK\\x03\\x04" is an EPUB', () => {
    expect(zbuloLlojin(new Uint8Array([0x50, 0x4b, 0x03, 0x04]))).toBe('epub');
  });

  test('fewer than 4 bytes, or other bytes, are neither', () => {
    expect(zbuloLlojin([0x25, 0x50, 0x44])).toBeNull();
    expect(zbuloLlojin([])).toBeNull();
    expect(zbuloLlojin([0x89, 0x50, 0x4e, 0x47])).toBeNull();
  });

  test('decodes the first 4 bytes of base64 "%PDF" and of a zip header', () => {
    expect(bajtatENjeBase64('JVBERi0', 4)).toEqual([0x25, 0x50, 0x44, 0x46]);
    expect(zbuloLlojin(bajtatENjeBase64('JVBERi0', 4))).toBe('pdf');
    expect(zbuloLlojin(bajtatENjeBase64('UEsDBA', 4))).toBe('epub');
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
      expect((e as GabimDepoje).mesazhi).toBe(MESAZHI_MADHESIA);
      expect((e as GabimDepoje).detaji).toBe(`madhesia=${MADHESIA_MAKS_LIBRIT + 1}`);
    }
  });

  test('a size that is unknown, NaN or null is not refused here', () => {
    expect(() => kontrolloMadhesine(null)).not.toThrow();
    expect(() => kontrolloMadhesine(undefined)).not.toThrow();
    expect(() => kontrolloMadhesine(Number.NaN)).not.toThrow();
  });
});

describe('kufizoPerqindjen', () => {
  test('keeps a fraction inside 0..1', () => {
    expect(kufizoPerqindjen(0.25)).toBe(0.25);
  });

  test('NaN and non-numbers become 0', () => {
    expect(kufizoPerqindjen(Number.NaN)).toBe(0);
    expect(kufizoPerqindjen('0.5' as unknown as number)).toBe(0);
    expect(kufizoPerqindjen(undefined as unknown as number)).toBe(0);
  });

  test('negative values become 0', () => {
    expect(kufizoPerqindjen(-0.3)).toBe(0);
  });

  test('values above 1 become 1', () => {
    expect(kufizoPerqindjen(1.4)).toBe(1);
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
      faqeGjithsej: null, shtuar: '2026-11-01T08:00:00.000Z', mbaruar: null,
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
      faqeGjithsej: 120, shtuar: '2026-01-01T00:00:00.000Z', mbaruar: null,
    });
  });

  test('a model becomes a row and back to the same model', () => {
    const l = rreshtNeLiber(rresht);
    expect(rreshtNeLiber(liberNeRresht(l))).toEqual(l);
    expect(liberNeRresht(l)).toEqual(rresht);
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

describe('renditLibrat and libriIFunditNgaLista', () => {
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

  test('the most recently read book is the first with a position', () => {
    expect(libriIFunditNgaLista([C, E, A, D, B])?.liber.id).toBe('b');
  });

  test('no book opened gives null', () => {
    expect(libriIFunditNgaLista([C, D, E])).toBeNull();
    expect(libriIFunditNgaLista([])).toBeNull();
  });
});

describe('kufizoCilesimet and pareCilesimet', () => {
  test('the bounds are 80 and 160', () => {
    expect([SHKRONJAT_MIN, SHKRONJAT_MAKS]).toEqual([80, 160]);
  });

  test('an unknown theme is rejected and the default theme is used', () => {
    expect(kufizoCilesimet({ tema: 'xyz' as never, madhesiaShkronjave: 120 })).toEqual({ tema: 'krem', madhesiaShkronjave: 120 });
  });

  test('a known theme is kept', () => {
    expect(kufizoCilesimet({ tema: 'sepia', madhesiaShkronjave: 120 }).tema).toBe('sepia');
    for (const t of TEMAT) expect(kufizoCilesimet({ tema: t, madhesiaShkronjave: 100 }).tema).toBe(t);
  });

  test('the size is clamped to 80..160', () => {
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 50 }).madhesiaShkronjave).toBe(80);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 300 }).madhesiaShkronjave).toBe(160);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: 120.4 }).madhesiaShkronjave).toBe(120);
  });

  test('a size that is not a finite number gives the default size', () => {
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: Number.NaN }).madhesiaShkronjave).toBe(100);
    expect(kufizoCilesimet({ tema: 'krem', madhesiaShkronjave: '130' as unknown as number }).madhesiaShkronjave).toBe(100);
  });

  test('null or missing settings give the defaults', () => {
    expect(kufizoCilesimet(null)).toEqual(CILESIMET_BAZE);
    expect(kufizoCilesimet(undefined)).toEqual(CILESIMET_BAZE);
  });

  test('pareCilesimet: missing, empty or damaged text gives the defaults', () => {
    expect(pareCilesimet(null)).toEqual(CILESIMET_BAZE);
    expect(pareCilesimet(undefined)).toEqual(CILESIMET_BAZE);
    expect(pareCilesimet('')).toEqual(CILESIMET_BAZE);
    expect(pareCilesimet('{nuk-eshte-json')).toEqual(CILESIMET_BAZE);
    expect(pareCilesimet('null')).toEqual(CILESIMET_BAZE);
  });

  test('pareCilesimet returns a copy of the defaults, not the shared object', () => {
    expect(pareCilesimet(null)).not.toBe(CILESIMET_BAZE);
  });

  test('pareCilesimet reads good text and clamps it', () => {
    expect(pareCilesimet('{"tema":"erret","madhesiaShkronjave":140}')).toEqual({ tema: 'erret', madhesiaShkronjave: 140 });
    expect(pareCilesimet('{"tema":"xyz","madhesiaShkronjave":500}')).toEqual({ tema: 'krem', madhesiaShkronjave: 160 });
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
