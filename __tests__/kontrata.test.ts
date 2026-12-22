/// <reference types="jest" />
import { lexoNgaSkena } from '../src/kontrata/mesazhet';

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
    ['guri, që app-i e numëron vetë (rregulli 104)', { t: 'guri', emri: 'Ujë dhe safir.', pershkrimi: 'x' }],
    ['null', null],
    ['numer', 42],
    ['tekst qe del numer', '42'],
    ['vargje', []],
  ])('kthen null kur: %s', (_emri, raw) => {
    expect(lexoNgaSkena(raw)).toBeNull();
  });
});
