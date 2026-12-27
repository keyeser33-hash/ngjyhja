// The polish pass (22 Dec 2026): what the shelf, the history and the error parts say.
import type { LiberNeRaft } from '../src/kontrata/depo';
import type { Pozicioni } from '../src/kontrata/modeli';
import { VENDET, paProvoPerseri } from '../src/kontrata/ndihmese';
import { etiketaNeRaft, fjaliaEBojes, gjendjaNeRaft, libriNeDore, sasiaELibrave } from '../src/ekranet/logjikaEBibliotekes';
import { rreshtiILibrit, vleraELibrit } from '../src/ekranet/logjikaEHistorise';
import { emriIVendit } from '../src/ekranet/logjikaEVendeve';

const poz = (perqind: number): Pozicioni => ({ liberId: 'a', faqja: 1, cfi: null, perqind, ndryshuar: '2026-12-20T10:00:00.000Z' });
const lib = (titulli: string, pozicioni: Pozicioni | null, tjeter: Record<string, unknown> = {}): LiberNeRaft =>
  ({ liber: { id: titulli, titulli, lloji: 'epub', skedari: 'file:///libri', mbaruar: null, burimi: null, ...tjeter }, pozicioni }) as unknown as LiberNeRaft;
const FUNDI = '2026-12-01T10:00:00.000Z';

describe('the shelf', () => {
  test('the book in hand: started, not finished, and it can be opened', () => {
    expect(libriNeDore([])).toBeNull();
    expect(libriNeDore([lib('a', null), lib('b', poz(0.2)), lib('c', poz(0.5))])).toBe(1);
    expect(libriNeDore([lib('a', poz(1), { mbaruar: FUNDI }), lib('b', null)])).toBeNull();
  });
  test('the book in hand is the one read last, not the first of the shelf (a book added today stands first)', () => {
    const me = (perqind: number, ndryshuar: string) => ({ ...poz(perqind), ndryshuar }), tani = Date.parse('2026-12-27T10:00:00.000Z');
    const sotShtuar = lib('shtuar sot, lexuar para dy muajsh', me(0.3, '2026-10-20T10:00:00.000Z')), dje = lib('dje', me(0.5, '2026-12-26T20:00:00.000Z'));
    expect(libriNeDore([sotShtuar, dje], tani)).toBe(1);
    expect(libriNeDore([sotShtuar, lib('dje', dje.pozicioni, { skedari: null })], tani)).toBe(0); // it cannot be opened
    const oraGabim = lib('ora gabim', me(0.1, '2028-01-01T10:00:00.000Z'));
    expect(libriNeDore([oraGabim, dje], tani)).toBe(1); // a clock that was wrong
    expect(libriNeDore([oraGabim], tani)).toBe(0); // but alone it is still the one in hand
  });
  test('the line under a bottle', () => {
    expect(gjendjaNeRaft(lib('a', null))).toEqual({ tekst: 'Pa nisur', lexuar: false });
    expect(gjendjaNeRaft(lib('a', poz(0.38)))).toEqual({ tekst: '38%', lexuar: false });
    expect(gjendjaNeRaft(lib('a', poz(0.99), { mbaruar: FUNDI }))).toEqual({ tekst: 'I lexuar', lexuar: true });
    expect(gjendjaNeRaft(lib('a', poz(0.4), { skedari: null }))).toEqual({ tekst: 'Pa skedar', lexuar: false });
    expect(etiketaNeRaft(lib('Hija', null, { autori: null }))).toBe('Hap «Hija», pa nisur');
    expect(etiketaNeRaft(lib('Hija', poz(0.38), { autori: ' Musine Kokalari ' }))).toBe('Hap «Hija», Musine Kokalari, 38%');
  });
  test('the ink is said in words: its place, that there is none yet, or nothing when the ideas could not be read', () => {
    const l = lib('Hija', poz(0.38), { autori: 'Musine Kokalari' });
    expect(etiketaNeRaft(l, 'zemra')).toBe('Hap «Hija», Musine Kokalari, 38%, ngjyra: Zemra');
    expect(etiketaNeRaft(l, null)).toBe('Hap «Hija», Musine Kokalari, 38%, ende pa ide');
    expect(etiketaNeRaft(l, undefined)).toBe('Hap «Hija», Musine Kokalari, 38%');
    const pa = lib('Hija', poz(0.38), { skedari: null });
    expect(etiketaNeRaft(pa, 'duart')).toBe('«Hija», pa skedar, ngjyra: Duart. Prek për të shtuar skedarin.');
    expect(etiketaNeRaft(pa)).toBe('«Hija», pa skedar. Prek për të shtuar skedarin.');
    expect(fjaliaEBojes('barku')).toBe('Ngjyra: Barku, nga idetë e këtij libri.');
    expect(fjaliaEBojes(null)).toBe('Ende pa ide nga ky libër.');
    expect(fjaliaEBojes(undefined)).toBeNull();
  });
  test('how many books', () => {
    expect(sasiaELibrave(1)).toBe('1 libër');
    expect(sasiaELibrave(4)).toBe('4 libra');
  });
});

test('every place has its name beside its colour', () => {
  expect(VENDET.map((v) => emriIVendit(v.vendi))).toEqual(['Koka', 'Zemra', 'Barku', 'Duart']);
});

test('a book of a month: the value on the right is the end of the spoken row', () => {
  const l = { liberId: 'a', titulli: 'Hija', sekonda: 7800, ide: 5, eHequr: false };
  expect(vleraELibrit(l)).toBe('2 orë 10 min · 5 ide');
  expect(vleraELibrit({ ...l, ide: 0 })).toBe('2 orë 10 min');
  expect(rreshtiILibrit(l)).toBe('Hija · 2 orë 10 min · 5 ide');
});

test('an error above "Provo përsëri" does not say it twice', () => {
  expect(paProvoPerseri('Rruga nuk u hap. Provo përsëri.')).toBe('Rruga nuk u hap.');
  expect(paProvoPerseri('Provo përsëri më vonë.')).toBe('Provo përsëri më vonë.');
  expect(paProvoPerseri('Libri nuk u hap. Provo përsëri ose zgjidh një skedar tjetër.')).toBe('Libri nuk u hap. Provo përsëri ose zgjidh një skedar tjetër.');
});
