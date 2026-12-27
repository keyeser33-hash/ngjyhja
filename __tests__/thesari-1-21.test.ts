// 1.21.0, Thesari: what a search finds, what is sent, what is asked before a sentence goes, and what is said about one.
import type { IdeNeThesar } from '../src/kontrata/depo';
import { dataMeVit, gjurmaEKerkimit, kerkoIdete, konfirmimiIIdes, tekstiIThesaritBosh, tekstiPerDergim } from '../src/ekranet/logjika';
import { etiketaEFjalise, fillimiIFjalise, matRreshtin, pseIku, vendetERreshtave, vleresuesi, type MatjetERreshtave } from '../src/ekranet/logjikaEThesarit';
import { BOSH_RRUGA_E_RE, BOSH_RRUGA_PA_FJALI, BOSH_THESARI, vazhdoLibrin } from '../src/ekranet/kopjaBosh';
import { trupiIFigures } from '../src/bota/logjikaEMendimeve';
import { NGJYRA } from '../src/kontrata/tema';

const TANI = new Date(2026, 11, 27, 12);
function ide(teksti: string, o: Partial<IdeNeThesar['ide']> = {}, titulli: string | null = 'Meditime', autori: string | null = 'Mark Aureli'): IdeNeThesar {
  return { titulliLibrit: titulli, autoriLibrit: autori, ide: { id: 'i1', liberId: 'l1', vendi: 'koka', teksti, shenimi: null, faqja: null, cfi: null, kapur: new Date(2026, 11, 25, 12).toISOString(), ...o } };
}
const RRUGA = 'Ajo që qëndron në rrugë, bëhet rruga.';

describe('search: the signs around a word (idete-22)', () => {
  const l = [ide(RRUGA), ide('Vetë-mbështetja s’ka çmim.', {}, 'Ese', 'Emerson')];
  const g = (p: string) => kerkoIdete(l, l.map(gjurmaEKerkimit), p).map((i) => l.indexOf(i));
  test('a full stop, a comma, quotation marks and a lone dash do not hide the sentence', () => {
    for (const p of ['rrugë. ', 'rruga!', '"rruga"', '«rruga»', '“rruga”', 'rrugë,', '(rrugë)', 'Aureli - Meditime', 'Aureli – Meditime', '…rruga…']) expect([p, g(p)]).toEqual([p, [0]]);
  });
  test('the signs inside a word stay, and so does the apostrophe', () => {
    expect(g('vetë-mbështetja')).toEqual([1]);
    expect(g('vetë-tjetra')).toEqual([]);
    expect(g("s'ka.")).toEqual([1]);
    expect(g('rrugë. mungon.')).toEqual([]);
  });
  test('an emoji of a note and the signs of a name are words like any other', () => {
    const e = [ide('Një.', { shenimi: 'E bukur 🌿' }), ide('Dy.', { shenimi: 'për kursin e C++' }), ide('Tre, kopshti.'), ide('Katër: C dhe asgjë tjetër.')];
    const g2 = (p: string) => kerkoIdete(e, e.map(gjurmaEKerkimit), p).map((i) => e.indexOf(i));
    expect(g2('🌿')).toEqual([0]); expect(g2('bukur 🌿.')).toEqual([0]); expect(g2('🌻')).toEqual([]);
    expect(g2('c++')).toEqual([1]); expect(g2('(C++)')).toEqual([1]);
  });
  test('only signs is nothing written', () => { for (const p of ['-', '.', ' « ', '...']) expect(g(p)).toEqual([0, 1]); });
});

test('"Dërgoje": one pair of marks around, the book\'s own inside (idete-26)', () => {
  expect(tekstiPerDergim(ide('«Kush je ti?» e pyeti plaku.'))).toBe('“«Kush je ti?» e pyeti plaku.”\nMark Aureli, Meditime');
  expect(tekstiPerDergim(ide('Tha: “po”.'))).toBe('«Tha: “po”.»\nMark Aureli, Meditime');
});

test('before a sentence goes: what goes with it, and that nothing comes back (tekstet-20)', () => {
  expect(konfirmimiIIdes(false)).toBe('Ta heq këtë fjali nga Thesari? Nuk kthehet më.');
  expect(konfirmimiIIdes(true)).toBe('Ta heq këtë fjali bashkë me shënimin tënd? Nuk kthehen më.');
});

describe('the words of the empty places (hapat-24, tekstet-2, tekstet-14, tekstet-19)', () => {
  test('one instruction for the first catch, the one the reader teaches', () => {
    for (const t of [BOSH_THESARI.teksti, tekstiIThesaritBosh('te-gjitha')]) { expect(t).toContain('mbaj shtypur një fjalë, prek «Gjithë fjalinë» dhe zgjidh ku jeton'); expect(t).not.toMatch(/shtypur një fjali/); }
  });
  test('an empty place of the body says the same as the figure', () => {
    const trupi = trupiIFigures([], []);
    for (const v of ['koka', 'zemra', 'barku', 'duart'] as const) expect(tekstiIThesaritBosh(v)).toBe(trupi.vendet[v].poshte);
  });
  test('Rruga without a single sentence leads to a book, not to an empty Thesari', () => {
    expect(BOSH_RRUGA_PA_FJALI.veprimi).toBe('Hap Bibliotekën');
    expect(BOSH_RRUGA_PA_FJALI.titulli).toBe(BOSH_RRUGA_E_RE.titulli);
    expect(BOSH_RRUGA_PA_FJALI.teksti).toBe('Kap një fjali gjatë leximit dhe ktheje në veprim. Çdo veprim i kryer shton bojë te Duart.');
    expect(vazhdoLibrin(' Meditime ')).toBe('Vazhdo «Meditime»');
    expect(vazhdoLibrin(' ')).toBe('Vazhdo «Pa titull»');
  });
});

describe('what is said about one sentence', () => {
  test('its first words, cut between words, tell the buttons apart (tekstet-15, pamja-15)', () => {
    expect(fillimiIFjalise(' Ajo që qëndron\nnë rrugë bëhet rruga. ')).toBe('Ajo që qëndron në rrugë bëhet rruga.');
    expect(fillimiIFjalise('Një zakon i vogël, i bërë çdo ditë, është më i fortë se një vendim.')).toBe('Një zakon i vogël, i bërë çdo ditë…');
    expect(fillimiIFjalise('«Kush je ti?» e pyeti plaku.')).toBe('Kush je ti? e pyeti plaku.');
    const gjate = fillimiIFjalise('FjalëShumëEGjatëPaAsnjëHapësirëQëNukThyhetKurrë dhe një tjetër');
    expect(gjate).toBe('FjalëShumëEGjatëPaAsnjëHapësirëQëNukThyh…');
    expect(fillimiIFjalise(`${'a'.repeat(39)}😀${'b'.repeat(9)}`)).toBe(`${'a'.repeat(39)}…`); // never half of a two-part character
  });
  test('no doubled full stop and no middle dot in what is spoken (tekstet-18)', () => {
    expect(etiketaEFjalise(ide('Ajo që qëndron në rrugë bëhet rruga.'), TANI)).toBe('Ajo që qëndron në rrugë bëhet rruga. Koka. Meditime, 25 dhj');
    expect(etiketaEFjalise(ide('dit’ e natë!', { vendi: 'zemra', shenimi: 'Gjyshi e thoshte.', faqja: 4 }), TANI)).toBe('dit’ e natë! Zemra. Meditime, f. 4, 25 dhj. Shënimi: Gjyshi e thoshte.');
    for (const t of ['Pse?', '«Po.»', 'Dhe…', 'Pa pikë']) expect(etiketaEFjalise(ide(t), TANI)).not.toMatch(/\.\.|[!?…]\.|·/);
  });
});

describe('after a correction (idete-5)', () => {
  test('it left for another place, for another word, or for both; otherwise nothing is said', () => {
    expect(pseIku(ide(RRUGA, { vendi: 'duart' }), 'zemra', '')).toBe('U ruajt. Tani është te Duart.');
    expect(pseIku(ide('Tjetër fjalë krejt.'), 'te-gjitha', 'rruge')).toBe('U ruajt. Nuk ka më fjalën që kërkove.');
    expect(pseIku(ide('Tjetër.', { vendi: 'duart' }), 'zemra', 'rruge')).toBe('U ruajt. Tani është te Duart dhe nuk ka më fjalën që kërkove.');
    expect(pseIku(ide(RRUGA), 'koka', 'rruge')).toBeNull();
    expect(pseIku(ide(RRUGA, { vendi: 'duart' }), 'te-gjitha', '  ')).toBeNull();
  });
});

describe('back from a book: where each row stands (rule 205)', () => {
  const m = (): MatjetERreshtave => ({ per: '', nr: 0, kreu: 0, rreshtat: new Map() });
  const l = [ide('Një.', { id: 'a' }), ide('Dy.', { id: 'b' }), ide('Tre.', { id: 'c' }), ide('Katër.', { id: 'd' })];
  const vendet = (lista: typeof l, x: MatjetERreshtave, per: string, meKreu: boolean, vija: number) => vendetERreshtave(lista, x, per, meKreu, vija, vleresuesi(l, x, per));
  test('from the heights as they were drawn, with the line between rows and what stands over them', () => {
    const x = m(); [100, 150, 120, 90].forEach((h, k) => matRreshtin(x, '390 1', l[k].ide.id, h)); matRreshtin(x, '390 1', null, 80);
    expect(vendet(l, x, '390 1', false, 1).map((v) => [v.offset, v.length])).toEqual([[0, 101], [101, 151], [252, 121], [373, 90]]);
    expect(vendet(l, x, '390 1', true, 1)[2]).toEqual({ index: 2, offset: 332, length: 121 });
    expect(vendet([l[1], l[3]], x, '390 1', false, 1).map((v) => v.offset)).toEqual([0, 151]); // another filter: the same rows, counted again
  });
  test('a corrected row keeps its last height until it is drawn again; another width or text size starts from nothing', () => {
    const x = m(); matRreshtin(x, '390 1', 'a', 100); matRreshtin(x, '390 1', 'b', 200); matRreshtin(x, '390 1', 'c', 120);
    expect(vendet([l[0], l[1], ide('Tre, e gjatë.', { id: 'c' })], x, '390 1', false, 0).map((v) => v.length)).toEqual([100, 200, 120]);
    expect(new Set(vendet(l, x, '390 1.5', true, 0).map((v) => v.length)).size).toBe(1);
    expect(vendet(l, x, '390 1.5', true, 0)[0].offset).toBe(0);
    matRreshtin(x, '390 1.5', 'a', 180); expect([...x.rreshtat.keys()]).toEqual(['a']);
  });
  test('a row that was never drawn is as tall as its words make it, by the rows that were', () => {
    // a phone 390 wide: about 38 letters to a line of 28, and 74 for everything else
    const rresht = (id: string, n: number, shenimi: string | null = null) => ide('a'.repeat(n), { id, shenimi }), lartesia = (n: number) => 74 + 28 * Math.ceil(n / 38);
    const matur = Array.from({ length: 40 }, (_, k) => rresht(`m${k}`, 20 + ((k * 53) % 300))), x = m();
    for (const i of matur) matRreshtin(x, '390 1', i.ide.id, lartesia(i.ide.teksti.length));
    const v = vleresuesi(matur, x, '390 1');
    for (const n of [15, 120, 300, 500, 900]) expect([n, Math.abs(v(rresht('e re', n)) - lartesia(n)) < 28]).toEqual([n, true]);
    expect(v(rresht('e re', 100, 'b'.repeat(200)))).toBe(v(rresht('e re', 300))); // its note takes room too
  });
  test('few rows, or rows all alike: the height of the others, never less than the lowest', () => {
    const x = m(), v0 = vleresuesi(l, x, '390 1');
    expect(v0(l[0])).toBe(140);
    matRreshtin(x, '390 1', 'b', 100); expect(vleresuesi(l, x, '390 1')(ide('a'.repeat(400), { id: 'z' }))).toBe(100);
    matRreshtin(x, '390 1', 'a', 300); // the longer words stand in the lower row: length says nothing here
    expect(vleresuesi([l[0], ide('Dy, më e gjatë.', { id: 'b' })], x, '390 1')(ide('a'.repeat(400), { id: 'z' }))).toBe(200);
    expect(v0(l[0])).toBe(140); // once made, the answer does not change: the list has left that much room
  });
  test('says whether there was anything new', () => {
    const x = m();
    expect(matRreshtin(x, '390 1', 'a', 100)).toBe(true); const nr = x.nr;
    expect(matRreshtin(x, '390 1', 'a', 100)).toBe(false); expect(x.nr).toBe(nr);
    expect(matRreshtin(x, '390 1', 'a', 101)).toBe(true); expect(x.nr).toBeGreaterThan(nr);
    expect(matRreshtin(x, '390 1', null, 80)).toBe(true); expect(matRreshtin(x, '390 1', null, 80)).toBe(false);
    expect(vendet([], x, '390 1', true, 1)).toEqual([]);
  });
});

test('a date of another year says its year (tekstet-3)', () => {
  expect(dataMeVit(new Date(2025, 11, 20, 12).toISOString(), TANI)).toBe('20 dhj 2025');
  expect(dataMeVit(new Date(2026, 11, 20, 12).toISOString(), TANI)).toBe('20 dhj');
});

test('the edge of the search field is seen: 3:1 against both grounds (pamja-16)', () => {
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b, a] = NGJYRA.vijeFushe.match(/[\d.]+/g)!.map(Number);
  const drita = (k: number[]) => { const [x, y, z] = k.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * x + 0.7152 * y + 0.0722 * z; };
  for (const sfondi of [NGJYRA.nate, NGJYRA.nateLart]) {
    const s = hex(sfondi), vija = [r, g, b].map((v, i) => v * a + s[i] * (1 - a)), l = [drita(vija), drita(s)];
    expect((Math.max(...l) + 0.05) / (Math.min(...l) + 0.05)).toBeGreaterThan(3);
  }
});
