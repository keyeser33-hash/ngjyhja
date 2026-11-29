/// <reference types="jest" />
import { pastroBojen, lexoNgaSkena, BOJA_BOSH } from '../src/kontrata/mesazhet';

describe('pastroBojen', () => {
  it('kthen boje bosh kur nuk jepet asgje', () => {
    expect(pastroBojen({})).toEqual(BOJA_BOSH);
  });

  it('e mban brenda 0..1', () => {
    expect(pastroBojen({ koka: -0.5, zemra: 1.7, barku: 0.25, duart: 1 })).toEqual({
      koka: 0,
      zemra: 1,
      barku: 0.25,
      duart: 1,
    });
  });

  it('e kthen NaN, Infinity dhe vlerat jo-numerike ne 0', () => {
    expect(
      pastroBojen({
        koka: NaN,
        zemra: Infinity,
        barku: -Infinity,
        duart: '0.5' as unknown as number,
      }),
    ).toEqual({ koka: 0, zemra: 0, barku: 0, duart: 0 });
  });

  it('vendos 0 per celesat qe mungojne', () => {
    expect(pastroBojen({ zemra: 0.6 })).toEqual({ koka: 0, zemra: 0.6, barku: 0, duart: 0 });
  });
});

describe('lexoNgaSkena', () => {
  const rastet = [
    { t: 'gati', varianti: 'plote' },
    { t: 'gati', varianti: 'lehte' },
    { t: 'gati', varianti: 'pa3d' },
    { t: 'diag', msKuader: 16.6, varianti: 'plote' },
    { t: 'prekje', vendi: 'koka' },
    { t: 'prekje', vendi: 'zemra' },
    { t: 'prekje', vendi: 'barku' },
    { t: 'prekje', vendi: 'duart' },
    { t: 'prekje', vendi: null },
    { t: 'gabim', mesazhi: 'skena nuk u ngarkua' },
  ];

  it.each(rastet)('pranon mesazhin si objekt: %o', (m) => {
    expect(lexoNgaSkena(m)).toEqual(m);
  });

  it.each(rastet)('pranon mesazhin si tekst JSON: %o', (m) => {
    expect(lexoNgaSkena(JSON.stringify(m))).toEqual(m);
  });

  it.each([
    ['tekst jo-JSON', 'nuk-eshte-json{'],
    ['tekst bosh', ''],
    ['t i panjohur', { t: 'xyz' }],
    ['varianti i gabuar te gati', { t: 'gati', varianti: 'xyz' }],
    ['varianti i gabuar te diag', { t: 'diag', msKuader: 1, varianti: 'xyz' }],
    ['msKuader jo numer', { t: 'diag', msKuader: '1', varianti: 'plote' }],
    ['vendi i gabuar', { t: 'prekje', vendi: 'kembe' }],
    ['vendi mungon', { t: 'prekje' }],
    ['mesazhi jo tekst', { t: 'gabim', mesazhi: 42 }],
    ['null', null],
    ['numer', 42],
    ['tekst qe del numer', '42'],
    ['vargje', []],
  ])('kthen null kur: %s', (_emri, raw) => {
    expect(lexoNgaSkena(raw)).toBeNull();
  });
});
