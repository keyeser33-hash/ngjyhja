import { celesiIBojes, mesazhiIBojes } from '../src/bota/logjika';
import { IDE_PER_VEND_MAKS } from '../src/bota/ura';
import { IDE_NE_BOJE_PLOTE } from '../src/kontrata/ndihmese';

describe('boja sent to the scene', () => {
  test('nothing before ready', () => {
    expect(mesazhiIBojes(false, true, { koka: 1, zemra: 0, barku: 0, duart: 0 })).toBeNull();
  });
  test('nothing while the figure is hidden: the new ink drops in when the user comes back', () => {
    expect(mesazhiIBojes(true, false, { koka: 1 })).toBeNull();
  });
  test('nothing before the real counts are known (never an empty figure first)', () => {
    expect(mesazhiIBojes(true, true, null)).toBeNull();
  });
  test('ready: always all four places', () => {
    expect(mesazhiIBojes(true, true, { zemra: 0.5 })).toEqual({ t: 'boja', boja: { koka: 0, zemra: 0.5, barku: 0, duart: 0 } });
  });
  test('bad values are cleaned', () => {
    const m = mesazhiIBojes(true, true, { koka: NaN, zemra: 9, barku: -1, duart: 0.2 });
    expect(m).toEqual({ t: 'boja', boja: { koka: 0, zemra: 1, barku: 0, duart: 0.2 } });
  });
  test('the key is the same for equal values', () => {
    expect(celesiIBojes({ koka: 0.1, zemra: 0, barku: 0, duart: 0 })).toBe(celesiIBojes({ duart: 0, barku: 0, zemra: 0, koka: 0.1 }));
    expect(celesiIBojes({ koka: 0.1 })).not.toBe(celesiIBojes({ koka: 0.2 }));
  });
  test('the bridge and the contract share one number', () => {
    expect(IDE_PER_VEND_MAKS).toBe(IDE_NE_BOJE_PLOTE);
    expect(IDE_PER_VEND_MAKS).toBe(12);
  });
});
