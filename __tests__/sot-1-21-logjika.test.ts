// 1.21.0, the pure part of Sot and Historia: one number for one week, reading over midnight, what an answer did, how large a sentence stands.
import { GabimDepoje, type IdePerRikujtim, type RikujtimetESotme } from '../src/kontrata/depo';
import type { Vendi } from '../src/kontrata/mesazhet';
import type { Seanca } from '../src/kontrata/modeli';
import { bashkoPerZe } from '../src/kontrata/ndihmese';
import { diteRresht, minutatEJaves, minutatESotme, pasRikujtimitLista, shtyllatEJaves, tekstiILeximit, tekstiQellimit } from '../src/ekranet/logjika';
import { rreshtiIGurit } from '../src/ekranet/logjikaEGurit';
import { MUAJT_SE_PARI, javetEHistorise, muajtEHistorise, muajtSePari, numratEHistorise, rreshtiILibrit, rreshtiIMbaruar } from '../src/ekranet/logjikaEHistorise';
import {
  E_MESOVE, E_MESOVE_SHKURT, GABIM_ZHBERJA, MADHESITE_E_FJALISE, PRITJA_PAS_NDRYSHIMIT_MS, arsyejaOse, eshteHeret, madhesiaEFjalise, njoftimiIDites, rreshtiITitullit,
  tekstiIKthimit,
} from '../src/ekranet/logjikaESotit';

let n = 0;
const se = (filloi: Date, mbaroi: Date, sekonda = (mbaroi.getTime() - filloi.getTime()) / 1000, liberId = 'l1'): Seanca =>
  ({ id: `s${n++}`, liberId, filloi: filloi.toISOString(), mbaroi: mbaroi.toISOString(), sekonda, ngaPerqind: 0, deriPerqind: 0.1, ide: 0 });
const dhj = (d: number, ore: number, min = 0) => new Date(2026, 11, d, ore, min);
const numrat = (s: Seanca[], tani: Date) => numratEHistorise(s, [], 0, 0, tani);

describe('one week, one number', () => {
  test('three days of 10 min 50 s are 32 minutes on Sot and in Historia', () => {
    const s = [14, 15, 16].map((d) => se(dhj(d, 9), dhj(d, 9, 11), 650));
    const tani = dhj(16, 20);
    const java = shtyllatEJaves(s, tani);
    expect(java.slice(0, 3).map((x) => x.minuta)).toEqual([10, 10, 10]);
    expect(minutatEJaves(java)).toBe(32);
    expect(numrat(s, tani).keteJave).toBe(32);
    expect(javetEHistorise(s, tani)[11].minuta).toBe(32);
  });

  test('an evening that ends after midnight counts for both days, and the streak holds', () => {
    // Monday 23:40 to 00:20, Tuesday 23:00 to 23:30, Wednesday 23:40 to 00:20
    const s = [se(dhj(14, 23, 40), dhj(15, 0, 20)), se(dhj(15, 23), dhj(15, 23, 30)), se(dhj(16, 23, 40), dhj(17, 0, 20))];
    const tani = dhj(17, 9);
    expect(shtyllatEJaves(s, tani).slice(0, 4).map((x) => x.minuta)).toEqual([20, 50, 20, 20]);
    expect(diteRresht(s, tani)).toBe(4);
    expect(minutatESotme(s, tani)).toBe(20);
  });

  test('over the edge of a week and of a month the time is divided in Historia too, and nothing is lost', () => {
    const s = [se(new Date(2026, 10, 29, 23, 30), new Date(2026, 10, 30, 0, 30)), se(new Date(2026, 10, 30, 23, 50), dhj(1, 0, 10))]; // Sunday to Monday; November to December
    const tani = dhj(1, 12);
    const java = javetEHistorise(s, tani);
    expect([java[10].minuta, java[11].minuta]).toEqual([30, 50]);
    expect(numrat(s, tani)).toMatchObject({ keteJave: 50, keteMuaj: 10 });
    expect(minutatEJaves(shtyllatEJaves(s, tani))).toBe(50);
    const muajt = muajtEHistorise(s, [], []);
    expect(muajt.map((m) => [m.celesi, m.sekonda])).toEqual([['2026-12', 600], ['2026-11', 4200]]);
  });

  test('five hundred days in a row are five hundred, on a Sunday and on the Monday after it', () => {
    const s = Array.from({ length: 501 }, (_, k) => { const d = new Date(2025, 7, 4 + k, 10); return se(d, new Date(d.getTime() + 6e5)); });
    const fundi = new Date(s[499].mbaroi), pas = new Date(s[500].mbaroi);
    expect(diteRresht(s.slice(0, 500), fundi)).toBe(500);
    expect(diteRresht(s, pas)).toBe(501);
  });
});

test('the goal: below it "nga", from it on never thirty-five out of twenty', () => {
  expect(tekstiILeximit(12, 20)).toBe('12 nga 20 min');
  expect([tekstiQellimit(20, 20), tekstiQellimit(35, 20)]).toEqual(['20 min', '35 min']);
  expect(tekstiILeximit(35, 20)).toBe('35 min · qëllimi u arrit');
  expect(bashkoPerZe(`Sot ${tekstiILeximit(35, 20)}`)).toBe('Sot 35 min, qëllimi u arrit');
});

describe('what an answer did', () => {
  const tani = dhj(27, 21, 30);
  test('tomorrow, a day, or learnt', () => {
    expect(tekstiIKthimit(dhj(28, 21, 30).toISOString(), tani)).toBe('Kthehet nesër.');
    expect(tekstiIKthimit(new Date(2027, 0, 3, 21, 30).toISOString(), tani)).toBe('Kthehet më 3 jan.');
    expect(tekstiIKthimit(null, tani)).toBe(E_MESOVE);
  });
  test('the first two minutes of a day still count from the day it is', () => {
    expect(tekstiIKthimit(new Date(2026, 11, 29, 0, 1).toISOString(), dhj(28, 0, 1))).toBe('Kthehet nesër.');
    expect(tekstiIKthimit(new Date(2026, 11, 30, 0, 1).toISOString(), dhj(28, 0, 1))).toBe('Kthehet më 30 dhj.');
  });
  test('the next day of all may be the one just given', () => {
    const r: RikujtimetESotme = { sot: [], tjetra: '2027-01-10T10:00:00.000Z', kaIde: true };
    expect(pasRikujtimitLista(r, 'x', '2026-12-28T10:00:00.000Z').tjetra).toBe('2026-12-28T10:00:00.000Z');
    expect(pasRikujtimitLista(r, 'x', '2027-02-28T10:00:00.000Z').tjetra).toBe(r.tjetra);
    expect(pasRikujtimitLista(r, 'x', null).tjetra).toBe(r.tjetra);
    expect(pasRikujtimitLista({ ...r, tjetra: null }, 'x', '2026-12-28T10:00:00.000Z').tjetra).toBe('2026-12-28T10:00:00.000Z');
  });
  test('the announcement of the next sentence says its note, and no full stop twice', () => {
    const ide = { ide: { id: 'a', liberId: 'l', vendi: 'koka', teksti: 'Rruga matet me hapa.', shenimi: 'Gjyshi e thoshte.', faqja: null, cfi: null, kapur: '2026-12-01T10:00:00.000Z' }, titulliLibrit: 'L', rikujtim: { ideId: 'a', hapi: 0, radhaTjeter: null } } as unknown as IdePerRikujtim;
    expect(njoftimiIDites({ sot: [ide], tjetra: null, kaIde: true }, null, tani)).toBe('Ideja tjetër. Rruga matet me hapa. Shënimi yt: Gjyshi e thoshte.');
  });
});

test('a failed write says the reason the store gives, and otherwise our own sentence', () => {
  expect(arsyejaOse(new GabimDepoje('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.'), GABIM_ZHBERJA)).toBe('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.');
  expect(arsyejaOse(new GabimDepoje('Rikujtimi nuk u ruajt. Provo përsëri.'), GABIM_ZHBERJA)).toBe(GABIM_ZHBERJA);
  expect(arsyejaOse(new Error('disku'), GABIM_ZHBERJA)).toBe('Nuk u zhbë. Provo përsëri.');
});

test('the wait after a change ends, also when the clock was set back meanwhile', () => {
  expect(eshteHeret(1000, 1000)).toBe(true);
  expect(eshteHeret(1000, 1000 + PRITJA_PAS_NDRYSHIMIT_MS - 1)).toBe(true);
  expect(eshteHeret(1000, 1000 + PRITJA_PAS_NDRYSHIMIT_MS)).toBe(false);
  expect(eshteHeret(1000, 500)).toBe(false);
});

test('a longer sentence stands smaller, so that it takes about the room of a short one; the same with larger text and on a narrower phone', () => {
  const gjeresia = 390 - 68;
  expect(madhesiaEFjalise(60, gjeresia, 1)).toBe('madhe');
  expect(madhesiaEFjalise(130, gjeresia, 1)).toBe('mesme');
  expect(madhesiaEFjalise(300, gjeresia, 1)).toBe('leximi');
  expect(madhesiaEFjalise(89, 390 - 68, 1)).toBe('madhe');
  expect(madhesiaEFjalise(89, 320 - 68, 1)).toBe('mesme');
  expect(madhesiaEFjalise(60, gjeresia, 2)).toBe('leximi');
  expect(MADHESITE_E_FJALISE.leximi.fontSize).toBeLessThan(MADHESITE_E_FJALISE.madhe.fontSize);
});

describe('the room of the title row, known before the first answer', () => {
  const ne = (w: number, k: number) => rreshtiITitullit(w - 32, k);
  test('beside the title where it fits, and under it with larger text', () => {
    expect(ne(390, 1)).toEqual({ poshte: false, lartesia: 48, eMesove: E_MESOVE });
    expect(ne(360, 1)).toEqual({ poshte: false, lartesia: 48, eMesove: E_MESOVE });
    expect(ne(320, 1)).toEqual({ poshte: false, lartesia: 60, eMesove: E_MESOVE }); // three lines beside the button
    expect([ne(320, 1.15), ne(360, 1.3), ne(390, 1.4), ne(390, 1.6), ne(390, 2)].map((x) => x.poshte)).toEqual([true, true, true, true, true]);
    expect(ne(360, 1.3)).toEqual({ poshte: true, lartesia: 84, eMesove: E_MESOVE });
    expect(ne(320, 2)).toEqual({ poshte: true, lartesia: 128, eMesove: E_MESOVE_SHKURT });
  });
  test('it holds the title with its count and never more than the title with two small lines', () => {
    for (const w of [320, 360, 390, 412, 672]) for (let k = 1; k <= 2.01; k += 0.05) {
      const { lartesia } = ne(w, k);
      expect(lartesia).toBeGreaterThanOrEqual(Math.max(48, 44 * k));
      expect(lartesia).toBeLessThanOrEqual(Math.ceil(24 * k + Math.max(48, 40 * k)));
    }
  });
});

describe('"Guri yt" promises no drop that brings nothing (rule 140)', () => {
  const jo = (k: number, v: Vendi): Vendi[] => Array.from({ length: k }, () => v);
  test('43 drops in one place, and a colour that needs a leading place', () => {
    const t = rreshtiIGurit(jo(43, 'koka'))!.pershkrimi;
    expect(t).toBe('Koka kryeson. Diamanti kërkon të paktën 44 pika, afërsisht njësoj te katër vendet. Ke 43. Më pak bojë ka te Zemra.');
    const barabar = [...jo(6, 'koka'), ...jo(6, 'zemra'), ...jo(6, 'barku'), ...jo(5, 'duart')];
    expect(rreshtiIGurit(barabar)!.pershkrimi).toBe('Erdhi me pikën e 17-të. Guri merr ngjyrë pas 24 pikash, kur një vend kryeson. Ke 23.');
  });
  test('under 44 drops only the crystal comes with a countdown', () => {
    for (let k = 1; k < 44; k++) for (const p of [jo(k, 'zemra'), [...jo(Math.ceil(k / 2), 'koka'), ...jo(Math.floor(k / 2), 'duart')]]) {
      const t = rreshtiIGurit(p)!.pershkrimi;
      expect(/edhe \d/.test(t)).toBe(k < 17);
    }
    expect(rreshtiIGurit(jo(16, 'koka'))!.pershkrimi).toContain('17-të: duhet edhe 1 pikë.');
    expect(rreshtiIGurit(jo(7, 'koka'))!.pershkrimi).toContain('17-të: duhen edhe 10 pika.');
  });
});

test('Historia: the rows are heard without middle dots, and only the last year is drawn at once', () => {
  expect(bashkoPerZe(rreshtiILibrit({ liberId: 'a', titulli: 'Meditime', eHequr: false, sekonda: 3900, ide: 2 }))).toBe('Meditime, 1 orë 5 min, 2 ide');
  expect(bashkoPerZe(rreshtiIMbaruar({ liberId: 'a', titulli: 'Meditime', data: '4 dhj' }))).toBe('Meditime, E mbarove më 4 dhj');
  const muajt = Array.from({ length: 36 }, (_, k) => k);
  expect(muajtSePari(muajt)).toEqual(muajt.slice(0, MUAJT_SE_PARI));
  const pak = muajt.slice(0, 5);
  expect(muajtSePari(pak)).toBe(pak); // the same list: nothing to draw a second time
});
