import {
  BAZA_URL,
  CELESAT,
  HAPI_I_PIKAVE_MS,
  LENDET,
  MARKA_URES,
  PAS_PIKAVE_MS,
  emriVariantit,
  jsonSigurt,
  lexoNgaUra,
  ndertoSkriptinURes,
  oraNeTeme,
  pikatNeKode,
  skriptPerNativ,
  urdhriPerSkenen,
  zarfPerUeb,
} from '../src/bota/ura';
import { PIKAT_MAKS } from '../src/kontrata/boja';
import type { MesazhPerSkenen, Vendi } from '../src/kontrata/mesazhet';

describe('pikatNeKode', () => {
  test('one letter for each drop, in order', () => {
    expect(pikatNeKode(['koka', 'zemra', 'barku', 'duart', 'koka'])).toBe('KZBDK');
    expect(pikatNeKode([])).toBe('');
  });
  test('what is not a place is left out, and there are never more than the scene keeps', () => {
    expect(pikatNeKode(['koka', 'x' as never, null as never, 'duart'])).toBe('KD');
    expect(pikatNeKode(null as never)).toBe('');
    expect(pikatNeKode(Array(80).fill('zemra'))).toHaveLength(PIKAT_MAKS);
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
  test('boja becomes the drops in order', () => {
    expect(urdhriPerSkenen({ t: 'boja', pikat: ['zemra', 'koka'] })).toEqual({ k: 'boja', p: 'ZK' });
  });

  test('ngjarja carries the drops, the moment and the figure afterwards in the scene\'s own names', () => {
    const pas = { pikat: ['koka', 'zemra'] as Vendi[], baza: 'qetesi' as const, damare: 2, unaza: 0 };
    expect(urdhriPerSkenen({ t: 'ngjarja', bien: [{ vendi: 'zemra', mbetet: true }], avull: true, ari: true, castja: 'frymezim', pas })).toEqual({ k: 'ngjarja', bien: 'Z', avull: true, ari: true, v: 'idea', p: 'KZ', baza: 'today', damare: 2, unaza: 0 });
    expect(urdhriPerSkenen({ t: 'ngjarja', bien: [], avull: false, ari: false, castja: 'kremtim', pas: { ...pas, baza: 'pritje', damare: 9 } })).toMatchObject({ bien: '', v: 'done', baza: 'away', damare: 4 });
    expect(urdhriPerSkenen({ t: 'ngjarja', bien: [{ vendi: 'duart', mbetet: true }], avull: false, ari: false, castja: null, pas })).toMatchObject({ bien: 'D', v: '' });
  });

  test('ngjarja without the figure afterwards, or with an unknown moment, is rejected', () => {
    expect(urdhriPerSkenen({ t: 'ngjarja', bien: [], avull: false, ari: false, castja: null } as never)).toBeNull();
    expect(urdhriPerSkenen({ t: 'ngjarja', bien: [], avull: false, ari: false, castja: 'tjeter', pas: { pikat: [], baza: 'qetesi', damare: 0, unaza: 0 } } as never)).toBeNull();
  });

  test('ngjarja says with the letter whether a drop stays, and takes at most the four that fall', () => {
    const pas = { pikat: ['koka'] as const, baza: 'qetesi' as const, damare: 0, unaza: 0 };
    const bie = (bien: unknown) => (urdhriPerSkenen({ t: 'ngjarja', bien, avull: true, ari: false, castja: null, pas } as never) as { bien: string }).bien;
    expect(bie([{ vendi: 'koka', mbetet: false }, { vendi: 'duart', mbetet: true }])).toBe('kD');
    expect(bie([{ vendi: 'gjetiu', mbetet: true }, null, 'x'])).toBe('');
    expect(bie(Array(9).fill({ vendi: 'barku', mbetet: true }))).toBe('BBBB');
    expect(bie('K')).toBe('');
  });

  test('dita keeps its part between 0 and 1, its day a day and its words plain', () => {
    expect(urdhriPerSkenen({ t: 'dita', pjesa: 1.4, sot: '2026-12-22', etiketa: '  Sot 28\nnga 20 ' })).toEqual({ k: 'dita', pjesa: 1, sot: '2026-12-22', etiketa: 'Sot 28 nga 20' });
    expect(urdhriPerSkenen({ t: 'dita', pjesa: NaN, sot: 'sot|1', etiketa: '' })).toEqual({ k: 'dita', pjesa: 0, sot: '', etiketa: '' });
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

  test('boja without its drops returns null instead of throwing', () => {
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
    expect(script).not.toMatch(/__[A-Z]+__/);
  });

  test('fills the marker and the cap in as values', () => {
    expect(script).toContain(jsonSigurt(MARKA_URES));
    expect(script).toContain(`MAKS = ${PIKAT_MAKS}`);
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
