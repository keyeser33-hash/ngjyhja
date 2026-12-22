// What is new since the figure was last in sight (krahasoFiguren in src/kontrata/figura.ts, rules 48 and 104 to 107). The clock is Europe/Tirane.
import { PIKA_QE_BIEN, krahasoFiguren, type FiguraEPare, type GjurmetELeximit } from '../src/kontrata/figura';
import type { Vendi } from '../src/kontrata/mesazhet';

const TANI = new Date(2026, 11, 22, 12, 0);
const dite = (d: number, ora = 10) => new Date(2026, 11, d, ora, 0).toISOString();
const ide = (d: number, vendi: Vendi, ora = 10) => ({ kur: dite(d, ora), vendi });
const g = (o: Partial<GjurmetELeximit> = {}): GjurmetELeximit => ({ seancat: [dite(20), dite(21), dite(22)], idete: [], veprimet: [], ...o });
const pare = (o: Partial<FiguraEPare> = {}): FiguraEPare => ({ ide: 0, mbaruar: null, damare: 0, veprime: 0, ...o });

describe('krahasoFiguren', () => {
  test('nothing seen before: the present is taken as seen, the figure stands as it is now', () => {
    const k = krahasoFiguren(null, g({ idete: [ide(21, 'koka'), ide(22, 'zemra')], veprimet: [dite(22, 11)] }), dite(20), TANI);
    expect(k.ngjarja).toBeNull();
    expect(k.para).toEqual(k.pas);
    expect(k.pas).toEqual({ pikat: ['koka', 'zemra', 'duart'], baza: 'qetesi', damare: 0 });
    expect(k.tani).toEqual({ ide: 2, mbaruar: dite(20), damare: 0, veprime: 1 });
  });
  test('ideas and done actions are drops in the order they came', () => {
    const k = krahasoFiguren(null, g({ idete: [ide(20, 'barku'), ide(22, 'koka')], veprimet: [dite(21)] }), null, TANI);
    expect(k.pikat).toEqual(['barku', 'duart', 'koka']);
  });
  test('a new idea falls: until it is shown the figure stands without it', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), g({ idete: [ide(21, 'koka'), ide(22, 'zemra')] }), null, TANI);
    expect(k.ngjarja).toEqual({ castja: 'frymezim', bien: ['zemra'], frymezim: true, veprim: false, damarIRi: false });
    expect(k.para.pikat).toEqual(['koka']);
    expect(k.pas.pikat).toEqual(['koka', 'zemra']);
  });
  test('a done action falls to Duart without a moment of its own', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), g({ idete: [ide(21, 'koka')], veprimet: [dite(22)] }), null, TANI);
    expect(k.ngjarja).toEqual({ castja: null, bien: ['duart'], frymezim: false, veprim: true, damarIRi: false });
  });
  test('a finished book wins the moment; the idea caught with it still falls, in steam', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), g({ idete: [ide(21, 'koka'), ide(22, 'zemra')] }), dite(22, 11), TANI);
    expect(k.ngjarja).toMatchObject({ castja: 'kremtim', bien: ['zemra'], frymezim: true });
  });
  test('only the last few fall: the older ones are already in the body', () => {
    const idete = Array.from({ length: 9 }, (_, i) => ide(22, (['koka', 'zemra', 'barku', 'duart'] as const)[i % 4], 1 + i));
    const k = krahasoFiguren(pare({ ide: 2 }), g({ idete }), null, TANI);
    expect(PIKA_QE_BIEN).toBe(4);
    expect(k.ngjarja?.bien).toEqual(['zemra', 'barku', 'duart', 'koka']);
    expect(k.para.pikat).toHaveLength(5);
  });
  test('back after a pause with an idea: ice and the old gold until the drop falls', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), { seancat: [dite(10), dite(22)], idete: [ide(10, 'koka'), ide(22, 'barku')], veprimet: [] }, null, TANI);
    expect(k.para).toEqual({ pikat: ['koka'], baza: 'pritje', damare: 0 });
    expect(k.pas).toEqual({ pikat: ['koka', 'barku'], baza: 'qetesi', damare: 1 });
    expect(k.ngjarja).toMatchObject({ bien: ['barku'], damarIRi: true });
  });
  test('new gold without a drop that could lay it stands there from the start', () => {
    const k = krahasoFiguren(pare({ ide: 2 }), { seancat: [dite(10), dite(22)], idete: [ide(10, 'koka'), ide(22, 'barku')], veprimet: [] }, null, TANI);
    expect(k.ngjarja).toMatchObject({ bien: [], damarIRi: true, castja: null });
    expect(k.para).toEqual(k.pas);
  });
  test('ice with an idea caught before it (the figure was not looked at for days): it falls, and the figure waits again afterwards', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), { seancat: [dite(14), dite(15)], idete: [ide(14, 'koka'), ide(15, 'barku')], veprimet: [] }, null, TANI);
    expect([k.para.baza, k.pas.baza, k.para.damare, k.pas.damare]).toEqual(['pritje', 'pritje', 0, 0]);
    expect(k.ngjarja).toMatchObject({ bien: ['barku'], damarIRi: false });
  });
  test('what 1.5 remembered has no done actions: they count as seen, and nothing falls', () => {
    const k = krahasoFiguren({ ide: 1, mbaruar: null, damare: 0 }, g({ idete: [ide(21, 'koka')], veprimet: [dite(20), dite(21)] }), null, TANI);
    expect(k.ngjarja).toBeNull();
    expect(k.tani.veprime).toBe(2);
  });
  test('an idea removed is no event, and it is gone from the figure at once', () => {
    const k = krahasoFiguren(pare({ ide: 3 }), g({ idete: [ide(21, 'koka')] }), null, TANI);
    expect(k.ngjarja).toBeNull();
    expect(k.para.pikat).toEqual(['koka']);
  });
});
