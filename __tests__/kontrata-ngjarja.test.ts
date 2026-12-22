// What is new since the figure was last in sight (krahasoFiguren in src/kontrata/figura.ts, rules 48 and 104 to 107). The clock is Europe/Tirane.
import { PIKA_QE_BIEN, krahasoFiguren, shenimiIPare, type FiguraEPare, type GjurmetELeximit } from '../src/kontrata/figura';
import { bojaESkenes, guriNgaPikat } from '../src/kontrata/boja';
import type { Vendi } from '../src/kontrata/mesazhet';
import { pastroFiguren } from '../src/te-dhenat/logjika';

const TANI = new Date(2026, 11, 22, 12, 0);
const dite = (d: number, ora = 10) => new Date(2026, 11, d, ora, 0).toISOString();
const ide = (d: number, vendi: Vendi, ora = 10) => ({ kur: dite(d, ora), vendi });
const g = (o: Partial<GjurmetELeximit> = {}): GjurmetELeximit => ({ seancat: [dite(20), dite(21), dite(22)], idete: [], veprimet: [], mbaruar: [], ...o });
/** As 1.6.0 wrote it at first and older versions do: counts, no moment. */
const pare = (o: Partial<FiguraEPare> = {}): FiguraEPare => ({ ide: 0, mbaruar: null, damare: 0, veprime: 0, ...o });
/** Seen at a moment, calm unless said otherwise. */
const paKur = (kur: string, o: Partial<FiguraEPare> = {}): FiguraEPare => pare({ kur, baza: 'qetesi', ...o });
const mbet = (...v: Vendi[]) => v.map((vendi) => ({ vendi, mbetet: true }));

describe('krahasoFiguren', () => {
  test('nothing seen before: the present is taken as seen, the figure stands as it is now', () => {
    const k = krahasoFiguren(null, g({ idete: [ide(21, 'koka'), ide(22, 'zemra')], veprimet: [dite(22, 11)], mbaruar: [dite(20)] }), TANI);
    expect(k.ngjarja).toBeNull();
    expect(k.para).toEqual(k.pas);
    expect(k.pas).toEqual({ pikat: ['koka', 'zemra', 'duart'], baza: 'qetesi', damare: 0, unaza: 1 });
    expect(k.tani).toEqual({ ide: 2, mbaruar: dite(20), damare: 0, veprime: 1, kur: TANI.toISOString(), baza: 'qetesi', parakohe: [] });
  });
  test('ideas and done actions are drops in the order they came', () => {
    const k = krahasoFiguren(null, g({ idete: [ide(20, 'barku'), ide(22, 'koka')], veprimet: [dite(21)] }), TANI);
    expect(k.pikat).toEqual(['barku', 'duart', 'koka']);
  });
  test('a new idea falls: until it is shown the figure stands without it', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), g({ idete: [ide(21, 'koka'), ide(22, 'zemra')] }), TANI);
    expect(k.ngjarja).toEqual({ castja: 'frymezim', bien: mbet('zemra'), frymezim: true, veprim: false, damarIRi: false });
    expect(k.para.pikat).toEqual(['koka']);
    expect(k.pas.pikat).toEqual(['koka', 'zemra']);
  });
  test('a done action falls to Duart without a moment of its own', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), g({ idete: [ide(21, 'koka')], veprimet: [dite(22)] }), TANI);
    expect(k.ngjarja).toEqual({ castja: null, bien: mbet('duart'), frymezim: false, veprim: true, damarIRi: false });
  });
  test('a finished book wins the moment; the idea caught with it still falls, in steam', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), g({ idete: [ide(21, 'koka'), ide(22, 'zemra')], mbaruar: [dite(22, 11)] }), TANI);
    expect(k.ngjarja).toMatchObject({ castja: 'kremtim', bien: mbet('zemra'), frymezim: true });
  });
  test('only the last few fall: the older ones are already in the body', () => {
    const idete = Array.from({ length: 9 }, (_, i) => ide(22, (['koka', 'zemra', 'barku', 'duart'] as const)[i % 4], 1 + i));
    const k = krahasoFiguren(pare({ ide: 2 }), g({ idete }), TANI);
    expect(PIKA_QE_BIEN).toBe(4);
    expect(k.ngjarja?.bien).toEqual(mbet('zemra', 'barku', 'duart', 'koka'));
    expect(k.para.pikat).toHaveLength(5);
  });
  test('back after a pause with an idea: ice and the old gold until the drop falls', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), { seancat: [dite(10), dite(22)], idete: [ide(10, 'koka'), ide(22, 'barku')], veprimet: [], mbaruar: [] }, TANI);
    expect(k.para).toEqual({ pikat: ['koka'], baza: 'pritje', damare: 0, unaza: 0 });
    expect(k.pas).toEqual({ pikat: ['koka', 'barku'], baza: 'qetesi', damare: 1, unaza: 0 });
    expect(k.ngjarja).toMatchObject({ bien: mbet('barku'), damarIRi: true });
  });
  test('new gold without a drop that could lay it stands there from the start', () => {
    const k = krahasoFiguren(pare({ ide: 2 }), { seancat: [dite(10), dite(22)], idete: [ide(10, 'koka'), ide(22, 'barku')], veprimet: [], mbaruar: [] }, TANI);
    expect(k.ngjarja).toMatchObject({ bien: [], damarIRi: true, castja: null });
    expect(k.para).toEqual(k.pas);
  });
  test('ice with an idea caught before it (the figure was not looked at for days): it falls, and the figure waits again afterwards', () => {
    const k = krahasoFiguren(pare({ ide: 1 }), { seancat: [dite(14), dite(15)], idete: [ide(14, 'koka'), ide(15, 'barku')], veprimet: [], mbaruar: [] }, TANI);
    expect([k.para.baza, k.pas.baza, k.para.damare, k.pas.damare]).toEqual(['pritje', 'pritje', 0, 0]);
    expect(k.ngjarja).toMatchObject({ bien: mbet('barku'), damarIRi: false });
  });
  test('what 1.5 remembered has no done actions: they count as seen, and nothing falls', () => {
    const k = krahasoFiguren({ ide: 1, mbaruar: null, damare: 0 }, g({ idete: [ide(21, 'koka')], veprimet: [dite(20), dite(21)] }), TANI);
    expect(k.ngjarja).toBeNull();
    expect(k.tani.veprime).toBe(2);
  });
  test('an idea removed is no event, and it is gone from the figure at once', () => {
    const k = krahasoFiguren(pare({ ide: 3 }), g({ idete: [ide(21, 'koka')] }), TANI);
    expect(k.ngjarja).toBeNull();
    expect(k.para.pikat).toEqual(['koka']);
  });

  test('a read mark is a Kremtim only when it is newer than the one seen; the first one ever is one too', () => {
    const k = (seen: string | null, tani: string | null) => krahasoFiguren(pare({ mbaruar: seen }), g({ mbaruar: tani ? [tani] : [] }), TANI).ngjarja?.castja ?? null;
    expect([k(dite(20), dite(21)), k(dite(20), dite(20)), k(dite(20), dite(19)), k(null, dite(21)), k(null, null), k(dite(20), null)]).toEqual(['kremtim', null, null, 'kremtim', null, null]);
  });

  test('every finished book is a ring on the water; the new ones come with the Kremtim', () => {
    const k = krahasoFiguren(pare({ mbaruar: dite(20) }), g({ mbaruar: [dite(21), dite(19), dite(20), dite(22)] }), TANI);
    expect([k.para.unaza, k.pas.unaza, k.ngjarja?.castja, k.tani.mbaruar]).toEqual([2, 4, 'kremtim', dite(22)]);
    expect(krahasoFiguren(pare({ mbaruar: dite(20) }), g({ mbaruar: [dite(19), dite(20)] }), TANI).pas.unaza).toBe(2);
    expect(krahasoFiguren(pare({ mbaruar: dite(20) }), g({ mbaruar: [dite(19)] }), TANI).pas.unaza).toBe(1); // the mark was taken back
    expect(krahasoFiguren(null, g({ mbaruar: Array.from({ length: 60 }, () => dite(20)) }), TANI).pas.unaza).toBe(40);
  });
  test('a book marked read with the clock ahead has its ring, and does not stand in the way of the next one', () => {
    const neTeArdhmen = new Date(2027, 5, 1).toISOString();
    const k = krahasoFiguren(pare({ mbaruar: dite(20) }), g({ mbaruar: [neTeArdhmen, dite(20), dite(22)] }), TANI);
    expect([k.para.unaza, k.pas.unaza, k.ngjarja?.castja]).toEqual([2, 3, 'kremtim']);
  });
  test('after the update a book that only the plan remembers has its ring and plays nothing', () => {
    const gj = g({ mbaruar: [dite(10), dite(18)], ngaPlani: [dite(18)] }); // the one from the 18th was read, celebrated and taken off the shelf before 1.7.0
    for (const p of [pare({ mbaruar: dite(10) }), pare({ mbaruar: null, veprime: undefined }), paKur(dite(21), { mbaruar: dite(10) })]) {
      const k = krahasoFiguren(p, { ...gj, mbaruar: p.mbaruar ? gj.mbaruar : [dite(18)] }, TANI);
      expect([k.ngjarja, k.para.unaza === k.pas.unaza, k.tani.mbaruar]).toEqual([null, true, dite(18)]);
    }
    expect(krahasoFiguren(pare({ mbaruar: dite(10) }), g({ mbaruar: [...gj.mbaruar, dite(22)], ngaPlani: gj.ngaPlani }), TANI)).toMatchObject({ ngjarja: { castja: 'kremtim' }, para: { unaza: 2 }, pas: { unaza: 3 } });
  });
  test('the clock that was ahead, or falls behind, never takes a ring off the water and never plays the same book again', () => {
    const shiko = (p: FiguraEPare | null, mbaruar: string[], koha: Date) => {
      const k = krahasoFiguren(p, g({ mbaruar }), koha), ruaj = k.ngjarja ? k.tani : shenimiIPare(p, k.tani, true) ?? p;
      return { p: pastroFiguren(JSON.parse(JSON.stringify(ruaj))) as FiguraEPare, castja: k.ngjarja?.castja ?? null, unaza: [k.para.unaza, k.pas.unaza] };
    };
    // One day ahead: the book is celebrated, the clock is put right, and its day comes.
    const dy = [dite(1), dite(23, 9)];
    let r = shiko(pare({ mbaruar: dite(1) }), dy, new Date(2026, 11, 23, 10, 0));
    expect([r.castja, r.unaza]).toEqual(['kremtim', [1, 2]]);
    r = shiko(r.p, dy, new Date(2026, 11, 22, 10, 5));
    expect([r.castja, r.unaza]).toEqual([null, [2, 2]]);
    const tre = [...dy, dite(22, 11)]; // a book finished in between is not held back by it
    r = shiko(r.p, tre, new Date(2026, 11, 22, 11, 5));
    expect([r.castja, r.unaza]).toEqual(['kremtim', [2, 3]]);
    r = shiko(r.p, tre, new Date(2026, 11, 23, 12, 0));
    expect([r.castja, r.unaza]).toEqual([null, [3, 3]]);
    // A phone that starts without a network, a year behind, and is right again.
    r = shiko(r.p, tre, new Date(2026, 0, 1, 0, 5));
    expect([r.castja, r.unaza]).toEqual([null, [3, 3]]);
    r = shiko(r.p, tre, new Date(2026, 11, 24, 12, 0));
    expect([r.castja, r.unaza, r.p.mbaruar, r.p.parakohe]).toEqual([null, [3, 3], dite(23, 9), []]);
  });

  describe('gathered in the last reading', () => {
    const pas = (min: number, o: Partial<GjurmetELeximit> = {}) => krahasoFiguren(pare(o.idete ? { ide: 0 } : {}), g({ seancat: [dite(20), new Date(TANI.getTime() - min * 60_000).toISOString()], ...o }), TANI);
    test('for twenty minutes after a reading, and it says how long is left', () => {
      expect([0, 5, 19.9].map((m) => pas(m).pas.baza)).toEqual(['perqendrim', 'perqendrim', 'perqendrim']);
      expect([pas(5).perqendrimMs, pas(20).perqendrimMs]).toEqual([15 * 60_000, 0]);
      expect([pas(20).pas.baza, pas(-3).pas.baza]).toEqual(['qetesi', 'qetesi']); // over; or dated in the future
    });
    test('an idea of that reading rises from the bowed head and goes back to it', () => {
      const k = pas(2, { idete: [ide(22, 'zemra', 11)] });
      expect([k.para.baza, k.ngjarja?.castja, k.pas.baza]).toEqual(['perqendrim', 'frymezim', 'perqendrim']);
    });
    test('back after a pause with an idea: the ice stands there first', () => {
      const k = pas(2, { seancat: [dite(10), new Date(TANI.getTime() - 120_000).toISOString()], idete: [ide(22, 'zemra', 11)] });
      expect([k.para.baza, k.pas.baza, k.pas.damare]).toEqual(['pritje', 'perqendrim', 1]);
    });
  });

  test('new is what came after the figure was last in sight, whatever was removed meanwhile', () => {
    const k = krahasoFiguren(paKur(dite(22, 9), { ide: 2 }), g({ idete: [ide(20, 'koka'), ide(22, 'barku')] }), TANI);
    expect(k.ngjarja?.bien).toEqual(mbet('barku')); // one of the two old ones was deleted: the count alone says that nothing is new
    const v = krahasoFiguren(paKur(dite(22, 9), { veprime: 1 }), g({ veprimet: [dite(21), dite(22)] }), TANI);
    expect([v.ngjarja?.bien, v.veprimeTeReja]).toEqual([mbet('duart'), 1]);
  });
  test('an idea dated in the future is in the body at once, and never falls in place of a new one', () => {
    const idete = [ide(21, 'koka'), ide(22, 'barku'), { kur: new Date(2027, 5, 1).toISOString(), vendi: 'zemra' as const }];
    expect(krahasoFiguren(paKur(dite(22, 11), { ide: 3 }), g({ idete }), TANI).ngjarja).toBeNull();
    expect(krahasoFiguren(paKur(dite(22, 9), { ide: 2 }), g({ idete }), TANI).ngjarja?.bien).toEqual(mbet('barku'));
    expect(krahasoFiguren(pare({ ide: 2 }), g({ idete }), TANI).ngjarja?.bien).toEqual(mbet('barku')); // also by count
  });
  test('the phone\'s clock went back since: the counts say what is new', () => {
    const k = krahasoFiguren(paKur(new Date(2027, 5, 1).toISOString(), { ide: 1 }), g({ idete: [ide(21, 'koka'), ide(22, 'zemra')] }), TANI);
    expect(k.ngjarja?.bien).toEqual(mbet('zemra'));
  });
  test('looked at while the clock was behind, then the clock is right again: nothing that was seen falls a second time', () => {
    const mbajtur = paKur(dite(22, 11), { ide: 2 }), gj = g({ idete: [ide(21, 'koka'), ide(22, 'zemra')] });
    const prapa = krahasoFiguren(mbajtur, gj, new Date(2026, 0, 1, 1, 0));
    expect([prapa.ngjarja, prapa.tani.kur]).toEqual([null, dite(22, 11)]);
    expect(krahasoFiguren(shenimiIPare(mbajtur, prapa.tani, true) ?? mbajtur, gj, TANI).ngjarja).toBeNull();
  });
  test.each([['the very first look', null], ['the first look after an update', pare({ ide: 2 })]])('%s, with the clock behind: nothing falls again when it is right', (_, p) => {
    const gj = g({ idete: [ide(21, 'koka'), ide(22, 'zemra')] }), prapa = krahasoFiguren(p, gj, new Date(2026, 0, 1, 1, 0));
    const mbajtur = shenimiIPare(p, prapa.tani, true) as FiguraEPare;
    expect(krahasoFiguren(mbajtur, gj, TANI).ngjarja).toBeNull();
    expect(krahasoFiguren(mbajtur, { ...gj, idete: [...gj.idete, ide(22, 'barku', 11)] }, TANI).ngjarja?.bien).toEqual(mbet('barku'));
  });
  test('looked at while the clock was an hour ahead: an idea caught before that hour still falls after it', () => {
    const k = krahasoFiguren(paKur(dite(22, 11), { ide: 1 }), g({ idete: [ide(21, 'koka'), ide(22, 'barku', 10)] }), TANI);
    expect(k.ngjarja?.bien).toEqual(mbet('barku'));
  });

  describe('ice before the drop', () => {
    const kthim = (o: Partial<GjurmetELeximit> = {}): GjurmetELeximit => ({ seancat: [dite(10), dite(22, 8)], idete: [ide(10, 'koka'), ide(22, 'barku', 11)], veprimet: [], mbaruar: [], ...o });
    test('the ice was seen: it stands there until the drop falls', () => {
      expect(krahasoFiguren(paKur(dite(20), { ide: 1, baza: 'pritje' }), kthim(), TANI).para).toEqual({ pikat: ['koka'], baza: 'pritje', damare: 0, unaza: 0 });
    });
    test('melted by reading and seen so this morning: it does not freeze again, and the gold still grows with the idea', () => {
      const k = krahasoFiguren(paKur(dite(22, 9), { ide: 1 }), kthim(), TANI);
      expect(k.para).toEqual({ pikat: ['koka'], baza: 'qetesi', damare: 0, unaza: 0 });
      expect([k.pas.damare, k.ngjarja?.damarIRi]).toEqual([1, true]);
    });
    test('last seen calm before the pause: the ice it had meanwhile is there', () => {
      expect(krahasoFiguren(paKur(dite(10, 11), { ide: 1 }), kthim(), TANI).para.baza).toBe('pritje');
    });
    test('with every seam laid already the ice still waits for the drop', () => {
      const seancat = [1, 5, 9, 13, 17, 22].map((d) => dite(d, 8)), idete = [1, 5, 9, 13, 17].map((d) => ide(d, 'koka'));
      const k = krahasoFiguren(paKur(dite(21), { ide: 5, damare: 4, baza: 'pritje' }), { seancat, idete: [...idete, ide(22, 'zemra', 11)], veprimet: [], mbaruar: [] }, TANI);
      expect([k.para.baza, k.pas.baza, k.para.damare, k.pas.damare, k.ngjarja?.damarIRi]).toEqual(['pritje', 'qetesi', 4, 4, false]);
    });
  });

  test('an action done before four later ideas is in the body already: its drop does not fall, and nothing says so', () => {
    const k = krahasoFiguren(paKur(dite(22, 1)), g({ veprimet: [dite(22, 2)], idete: [3, 4, 5, 6].map((o) => ide(22, 'koka', o)) }), TANI);
    expect([k.ngjarja?.bien, k.ngjarja?.veprim, k.veprimeTeReja]).toEqual([mbet('koka', 'koka', 'koka', 'koka'), false, 1]);
    expect(k.para.pikat).toEqual(['duart']);
  });
});

describe('what falls is what stays', () => {
  // Thousands of readers, each with their own leaning, long after the last stone: the figure the scene holds after the event must be `pas`.
  const V: Vendi[] = ['koka', 'zemra', 'barku', 'duart'];
  const nr = (p: readonly Vendi[]) => V.map((v) => p.filter((x) => x === v).length).join('|');
  test('either the drops bring the figure to what it is now, with the same stone, or they fall as light only', () => {
    let x = 11;
    const r = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    let mbeten = 0, drite = 0;
    for (let k = 0; k < 600; k++) {
      const w = V.map(() => 0.05 + r() ** 2), n = 1 + Math.floor(r() * 260), reja = 1 + Math.floor(r() * 5);
      const idete = Array.from({ length: n + reja }, (_, i) => { let q = r() * w.reduce((a, b) => a + b); return { kur: new Date(2026, 5, 1, 0, i).toISOString(), vendi: V.find((__, j) => (q -= w[j]) <= 0) ?? 'duart' }; });
      const c = krahasoFiguren(paKur(idete[n - 1].kur, { ide: n }), g({ idete }), TANI);
      const teMbetura = c.ngjarja!.bien.filter((p) => p.mbetet).map((p) => p.vendi), neSkene = [...c.para.pikat, ...teMbetura];
      expect(guriNgaPikat(c.pas.pikat)).toEqual(guriNgaPikat(c.pikat));
      if (teMbetura.length > 0) { mbeten++; expect(nr(neSkene)).toBe(nr(c.pas.pikat)); expect(guriNgaPikat(neSkene)).toEqual(guriNgaPikat(c.pas.pikat)); } else drite++;
      expect(neSkene.length).toBeLessThanOrEqual(60); // the scene throws its first drop away beyond its room
    }
    expect(mbeten).toBeGreaterThan(50); expect(drite).toBeGreaterThan(50); // both ways came up
  });
  test('gold that no staying drop could lay stands there from the start', () => {
    // 60 drops: no room. Seen calm, a pause, and an idea on the return.
    const idete = [...Array.from({ length: 900 }, (_, i) => ({ kur: new Date(2026, 10, 1, 0, i).toISOString(), vendi: V[i % 4] })), ide(22, 'koka', 11)];
    const k = krahasoFiguren(paKur(dite(1, 20), { ide: 900 }), { seancat: [dite(22, 10)], idete, veprimet: [], mbaruar: [] }, TANI);
    expect(bojaESkenes(k.pikat).mbetet.at(-1)).toBe(false);
    expect([k.ngjarja?.bien, k.ngjarja?.damarIRi, k.para.damare, k.pas.damare]).toEqual([[{ vendi: 'koka', mbetet: false }], true, 1, 1]);
  });
});

describe('shenimiIPare: what to keep as seen when nothing is new', () => {
  const tani = krahasoFiguren(null, g({ idete: [ide(21, 'koka')] }), TANI).tani;
  test('the first time everything is kept; the same day and state again, nothing is written', () => {
    expect(shenimiIPare(null, tani, false)).toEqual(tani);
    expect(shenimiIPare({ ...tani, kur: dite(22, 9) }, tani, true)).toBeNull();
  });
  test('another day or another state in front of the reader is kept; behind a place it is not seen', () => {
    expect(shenimiIPare({ ...tani, kur: dite(21) }, tani, true)).toEqual(tani);
    expect(shenimiIPare({ ...tani, baza: 'pritje' }, tani, true)).toEqual(tani);
    expect(shenimiIPare({ ...tani, kur: dite(21), baza: 'pritje' }, tani, false)).toBeNull();
  });
  test('something removed is kept, also from a place, without saying that the figure was looked at', () => {
    expect(shenimiIPare({ ...tani, ide: 4, kur: dite(20), baza: 'pritje' }, tani, false)).toEqual({ ...tani, kur: dite(20), baza: 'pritje' });
  });
  test('what an older version kept gets its moment only in front of the reader', () => {
    expect(shenimiIPare(pare({ ide: 1 }), tani, true)).toEqual(tani);
    expect(shenimiIPare(pare({ ide: 1, parakohe: [] }), tani, false)).toBeNull();
    expect(shenimiIPare(pare({ ide: 4 }), tani, false)).toEqual({ ide: 1, mbaruar: null, damare: 0, veprime: 0, parakohe: [] });
  });
});
