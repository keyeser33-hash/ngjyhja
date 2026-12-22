import {
  BAZA_URL,
  CELESAT,
  IDETE_MAKS_SKENA,
  IDE_PER_VEND_MAKS,
  LENDET,
  MARKA_URES,
  bojaNeIdete,
  emriVariantit,
  idetePerBoje,
  jsonSigurt,
  kufizoIdete,
  lexoNgaUra,
  ndertoSkriptinURes,
  oraNeTeme,
  skriptPerNativ,
  urdhriPerSkenen,
  zarfPerUeb,
} from '../src/bota/ura';
import type { MesazhPerSkenen } from '../src/kontrata/mesazhet';

const TE_GJITHA = { koka: 1, zemra: 1, barku: 1, duart: 1 };

describe('bojaNeIdete', () => {
  test('zero ink gives zero ideas everywhere', () => {
    expect(bojaNeIdete({ koka: 0, zemra: 0, barku: 0, duart: 0 })).toEqual({ K: 0, Z: 0, B: 0, D: 0 });
  });

  test('full ink (1) gives the per-place maximum', () => {
    expect(bojaNeIdete(TE_GJITHA)).toEqual({ K: IDE_PER_VEND_MAKS, Z: IDE_PER_VEND_MAKS, B: IDE_PER_VEND_MAKS, D: IDE_PER_VEND_MAKS });
  });

  test('half ink (0.5) gives half the maximum', () => {
    expect(bojaNeIdete({ koka: 0.5 })).toEqual({ K: 6, Z: 0, B: 0, D: 0 });
  });

  test('values above 1 are clamped to the maximum', () => {
    expect(bojaNeIdete({ zemra: 2 }).Z).toBe(IDE_PER_VEND_MAKS);
  });

  test('values below 0 are clamped to zero', () => {
    expect(bojaNeIdete({ barku: -1 }).B).toBe(0);
  });

  test('NaN and Infinity count as zero', () => {
    expect(bojaNeIdete({ koka: NaN, zemra: Infinity })).toEqual({ K: 0, Z: 0, B: 0, D: 0 });
  });

  test('missing places count as zero', () => {
    expect(bojaNeIdete({})).toEqual({ K: 0, Z: 0, B: 0, D: 0 });
  });

  test('rounds to the nearest whole idea', () => {
    // 0.04 * 12 = 0.48 -> 0 ; 0.05 * 12 = 0.6 -> 1 ; 0.125 * 12 = 1.5 -> 2
    expect(bojaNeIdete({ koka: 0.04 }).K).toBe(0);
    expect(bojaNeIdete({ koka: 0.05 }).K).toBe(1);
    expect(bojaNeIdete({ koka: 0.125 }).K).toBe(2);
  });

  test('four full places stay under the scene cap of 60', () => {
    const n = bojaNeIdete(TE_GJITHA);
    expect(n.K + n.Z + n.B + n.D).toBeLessThanOrEqual(60);
  });
});

describe('idetePerBoje', () => {
  test('own ideas per place become ink 0..1 per place', () => {
    expect(idetePerBoje({ K: 12, Z: 0, B: 6, D: 0 })).toEqual({ koka: 1, zemra: 0, barku: 0.5, duart: 0 });
  });

  test('missing places, NaN and non-numbers count as zero ink', () => {
    expect(idetePerBoje({})).toEqual({ koka: 0, zemra: 0, barku: 0, duart: 0 });
    expect(idetePerBoje({ K: NaN, Z: Infinity, B: '6' as unknown as number })).toEqual({ koka: 0, zemra: 0, barku: 0, duart: 0 });
  });

  test('more than the maximum is clamped to full ink, negative to zero', () => {
    expect(idetePerBoje({ K: 40, Z: -3 })).toEqual({ koka: 1, zemra: 0, barku: 0, duart: 0 });
  });

  test('is the inverse of bojaNeIdete for whole counts', () => {
    const n = { K: 3, Z: 12, B: 0, D: 7 };
    expect(bojaNeIdete(idetePerBoje(n))).toEqual(n);
  });
});

describe('kufizoIdete', () => {
  const ZERO = { K: 0, Z: 0, B: 0, D: 0 };
  const PLOTE = { K: 12, Z: 12, B: 12, D: 12 };
  const total = (c: { K: number; Z: number; B: number; D: number }) => c.K + c.Z + c.B + c.D;

  test('the total never exceeds the cap minus the user\'s own entries', () => {
    const MUND = { K: 30, Z: 30, B: 30, D: 30 }; // wants more than the cap, so the room is what limits it
    expect(total(kufizoIdete(MUND, 10))).toBe(IDETE_MAKS_SKENA - 10);
    expect(total(kufizoIdete(MUND, 0))).toBe(IDETE_MAKS_SKENA);
    expect(total(kufizoIdete(PLOTE, 10))).toBe(total(PLOTE)); // wants 48, room 50: all wanted ideas fit
  });

  test('the total is under the cap even when the user has many entries', () => {
    expect(total(kufizoIdete(PLOTE, 55))).toBe(5);
  });

  test('wanted counts below the room are kept as they are', () => {
    expect(kufizoIdete({ K: 2, Z: 0, B: 1, D: 0 }, 0)).toEqual({ K: 2, Z: 0, B: 1, D: 0 });
  });

  test('round-robin: a small room is shared, so no place starves', () => {
    expect(kufizoIdete(PLOTE, IDETE_MAKS_SKENA - 4)).toEqual({ K: 1, Z: 1, B: 1, D: 1 });
    expect(kufizoIdete({ K: 12, Z: 1, B: 0, D: 0 }, IDETE_MAKS_SKENA - 4)).toEqual({ K: 3, Z: 1, B: 0, D: 0 });
  });

  test('zero room gives all zeros, and a user count at or over the cap also gives all zeros', () => {
    expect(kufizoIdete(PLOTE, IDETE_MAKS_SKENA)).toEqual(ZERO);
    expect(kufizoIdete(PLOTE, IDETE_MAKS_SKENA + 9)).toEqual(ZERO);
  });

  test('never negative, even when the wanted counts are negative', () => {
    const c = kufizoIdete({ K: -3, Z: 5, B: -1, D: 0 }, 0);
    expect(c).toEqual({ K: 0, Z: 5, B: 0, D: 0 });
    for (const v of Object.values(c)) expect(v).toBeGreaterThanOrEqual(0);
  });

  test('a custom cap is respected', () => {
    expect(total(kufizoIdete(PLOTE, 0, 3))).toBe(3);
  });
});

describe('oraNeTeme', () => {
  test('null and non-finite hours follow the real clock (sun)', () => {
    expect(oraNeTeme(null)).toBe('sun');
    expect(oraNeTeme(NaN)).toBe('sun');
    expect(oraNeTeme(Infinity)).toBe('sun');
  });

  test('night hours before 4 and at midnight', () => {
    expect(oraNeTeme(0)).toBe('nate');
    expect(oraNeTeme(3.9)).toBe('nate');
  });

  test('early morning band boundaries', () => {
    expect(oraNeTeme(4)).toBe('ag');
    expect(oraNeTeme(5.5)).toBe('agim');
    expect(oraNeTeme(6.5)).toBe('artm');
    expect(oraNeTeme(8)).toBe('dite');
  });

  test('day and evening band boundaries', () => {
    expect(oraNeTeme(12)).toBe('dite');
    expect(oraNeTeme(17)).toBe('artb');
    expect(oraNeTeme(18.5)).toBe('muzg');
    expect(oraNeTeme(19.5)).toBe('nate');
  });

  test('24 wraps to midnight and negative hours wrap backwards', () => {
    expect(oraNeTeme(24)).toBe('nate');
    expect(oraNeTeme(-1)).toBe('nate');
    expect(oraNeTeme(-20)).toBe('ag'); // -20 wraps to 4
  });
});

describe('urdhriPerSkenen', () => {
  test('boja becomes a boja order with mapped ideas', () => {
    const u = urdhriPerSkenen({ t: 'boja', boja: { koka: 1, zemra: 0, barku: 0.5, duart: 0 } });
    expect(u).toEqual({ k: 'boja', n: { K: 12, Z: 0, B: 6, D: 0 } });
  });

  test('ora null becomes the sun theme', () => {
    expect(urdhriPerSkenen({ t: 'ora', ore: null })).toEqual({ k: 'tema', v: 'sun' });
  });

  test('ora 12 becomes the day theme', () => {
    expect(urdhriPerSkenen({ t: 'ora', ore: 12 })).toEqual({ k: 'tema', v: 'dite' });
  });

  test('ora NaN is not valid', () => {
    expect(urdhriPerSkenen({ t: 'ora', ore: NaN })).toBeNull();
  });

  test('lenda null becomes automatic', () => {
    expect(urdhriPerSkenen({ t: 'lenda', lenda: null })).toEqual({ k: 'lenda', v: 'auto' });
  });

  test('a single known material key is passed through', () => {
    expect(urdhriPerSkenen({ t: 'lenda', lenda: LENDET[0] })).toEqual({ k: 'lenda', v: LENDET[0] });
  });

  test('an unknown or multi-character material key is rejected', () => {
    expect(urdhriPerSkenen({ t: 'lenda', lenda: 'z' })).toBeNull();
    expect(urdhriPerSkenen({ t: 'lenda', lenda: 'qw' })).toBeNull();
    expect(urdhriPerSkenen({ t: 'lenda', lenda: '' })).toBeNull();
  });

  test('cilesia lehte and plote map to the lite flag', () => {
    expect(urdhriPerSkenen({ t: 'cilesia', varianti: 'lehte' })).toEqual({ k: 'lite', v: true });
    expect(urdhriPerSkenen({ t: 'cilesia', varianti: 'plote' })).toEqual({ k: 'lite', v: false });
  });

  test('cilesia with an unknown variant is rejected', () => {
    expect(urdhriPerSkenen({ t: 'cilesia', varianti: 'pa3d' } as unknown as MesazhPerSkenen)).toBeNull();
  });

  test('diag is true only when aktiv is exactly true', () => {
    expect(urdhriPerSkenen({ t: 'diag', aktiv: true })).toEqual({ k: 'diag', v: true });
    expect(urdhriPerSkenen({ t: 'diag', aktiv: false })).toEqual({ k: 'diag', v: false });
    expect(urdhriPerSkenen({ t: 'diag', aktiv: 'po' } as unknown as MesazhPerSkenen)).toEqual({ k: 'diag', v: false });
  });

  test('an unknown message type is rejected', () => {
    expect(urdhriPerSkenen({ t: 'panjohur' } as unknown as MesazhPerSkenen)).toBeNull();
  });

  test('boja without its boja field returns null instead of throwing', () => {
    expect(urdhriPerSkenen({ t: 'boja' } as unknown as MesazhPerSkenen)).toBeNull();
  });
});

describe('jsonSigurt', () => {
  test('round-trips ordinary values through JSON.parse', () => {
    const v = { a: 1, b: 'x', c: [true, null] };
    expect(JSON.parse(jsonSigurt(v))).toEqual(v);
  });

  test('escapes < and the two JavaScript line separators', () => {
    const s = jsonSigurt({ t: '</script>  ' });
    expect(s).not.toContain('<');
    expect(s).not.toContain(' ');
    expect(s).not.toContain(' ');
    expect(JSON.parse(s)).toEqual({ t: '</script>  ' });
  });

  test('the escaped text is valid as a JavaScript expression', () => {
    const v = { t: 'a b<c' };
    expect(new Function(`return ${jsonSigurt(v)};`)()).toEqual(v);
  });
});

describe('skriptPerNativ', () => {
  test('returns a non-empty script that ends with true;', () => {
    const s = skriptPerNativ({ k: 'tema', v: 'dite' });
    expect(s.length).toBeGreaterThan(0);
    expect(s.endsWith('true;')).toBe(true);
  });

  test('embeds the order and parses as JavaScript', () => {
    const s = skriptPerNativ({ k: 'lite', v: true });
    expect(s).toContain('__ngjyhjaUra');
    expect(s).toContain('"k":"lite"');
    expect(() => new Function(s)).not.toThrow();
  });

  test('no template leftovers', () => {
    const s = skriptPerNativ({ k: 'lenda', v: 'auto' });
    expect(s).not.toContain('${');
    expect(s).not.toContain('undefined');
  });
});

describe('zarfPerUeb', () => {
  test('wraps the order under the ngjyhjaUra key', () => {
    const u = { k: 'diag' as const, v: true };
    expect(zarfPerUeb(u)).toEqual({ ngjyhjaUra: u });
  });
});

describe('lexoNgaUra', () => {
  test('reads the restart request as a JSON string', () => {
    expect(lexoNgaUra('{"t":"rinis"}')).toEqual({ lloji: 'rinis' });
  });

  test('reads the restart request as an object', () => {
    expect(lexoNgaUra({ t: 'rinis' })).toEqual({ lloji: 'rinis' });
  });

  test('reads the notice that a restart is on its way, sent before the restart itself', () => {
    expect(lexoNgaUra('{"t":"rinis-pret"}')).toEqual({ lloji: 'rinis-pret' });
  });

  test('reads a typed scene message as a mesazh', () => {
    expect(lexoNgaUra('{"t":"gati","varianti":"plote"}')).toEqual({ lloji: 'mesazh', m: { t: 'gati', varianti: 'plote' } });
  });

  test('rejects malformed JSON, unknown shapes and null', () => {
    expect(lexoNgaUra('{nuk-eshte-json')).toBeNull();
    expect(lexoNgaUra('{"t":"gati","varianti":"xx"}')).toBeNull();
    expect(lexoNgaUra({ t: 'panjohur' })).toBeNull();
    expect(lexoNgaUra(null)).toBeNull();
    expect(lexoNgaUra(42)).toBeNull();
  });
});

describe('lexoNgaUra, numri message', () => {
  test('a valid numri becomes the bridge counts as ink', () => {
    expect(lexoNgaUra({ t: 'numri', n: { K: 12, Z: 0, B: 6, D: 0 } })).toEqual({
      lloji: 'numri',
      boja: { koka: 1, zemra: 0, barku: 0.5, duart: 0 },
    });
  });

  test('a numri sent as a JSON string is read the same way', () => {
    expect(lexoNgaUra('{"t":"numri","n":{"K":3,"Z":3,"B":3,"D":3}}')).toEqual({
      lloji: 'numri',
      boja: { koka: 0.25, zemra: 0.25, barku: 0.25, duart: 0.25 },
    });
  });

  test('a malformed numri JSON string is rejected', () => {
    expect(lexoNgaUra('{"t":"numri","n":{"K":3')).toBeNull();
  });

  test('a numri without its counts is rejected', () => {
    expect(lexoNgaUra({ t: 'numri' })).toBeNull();
    expect(lexoNgaUra({ t: 'numri', n: null })).toBeNull();
    expect(lexoNgaUra({ t: 'numri', n: 'dymbëdhjetë' })).toBeNull();
  });

  test('a numri with missing places counts them as zero', () => {
    expect(lexoNgaUra({ t: 'numri', n: {} })).toEqual({
      lloji: 'numri',
      boja: { koka: 0, zemra: 0, barku: 0, duart: 0 },
    });
  });
});

describe('emriVariantit', () => {
  test('gives the Albanian name of each variant', () => {
    expect(emriVariantit('plote')).toBe('e plotë');
    expect(emriVariantit('lehte')).toBe('e lehtë');
    expect(emriVariantit('pa3d')).toBe('pa 3D');
  });
});

describe('ndertoSkriptinURes', () => {
  const script = ndertoSkriptinURes();

  test('is a non-empty string ending with true;', () => {
    expect(typeof script).toBe('string');
    expect(script.length).toBeGreaterThan(0);
    expect(script.trimEnd().endsWith('true;')).toBe(true);
  });

  test('has no template leftovers', () => {
    expect(script).not.toContain('${');
    expect(script).not.toContain('undefined');
    expect(script).not.toContain('__CELESAT__');
    expect(script).not.toContain('__MARKA__');
    expect(script).not.toContain('__MAKS__');
  });

  test('fills the marker and the cap in as values', () => {
    expect(script).toContain(jsonSigurt(MARKA_URES));
    expect(script).toContain(`MAKS = ${IDETE_MAKS_SKENA}`);
  });

  test('the code never uses the #b-clear button (full-line comments are not code)', () => {
    const kodi = script.split('\n').filter((rreshti) => !rreshti.trim().startsWith('//')).join('\n');
    expect(kodi).not.toContain('b-clear');
  });

  test('parses as JavaScript without throwing', () => {
    expect(() => new Function(script)).not.toThrow();
  });

  test('embeds the scene storage keys', () => {
    expect(script).toContain(CELESAT.idete);
    expect(script).toContain(CELESAT.tema);
  });

  test('the base URL is a fake https origin', () => {
    expect(BAZA_URL.startsWith('https://')).toBe(true);
  });
});
