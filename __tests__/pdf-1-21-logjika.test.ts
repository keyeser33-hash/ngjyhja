// The app's words and decisions for a PDF (src/lexuesi/pdf.ts) and the messages of the page's PDF half (src/lexuesi/logjika.ts).
import { mesazhiShko, parsoMesazhin, mesazhetPerHapje, ngaPozicioni, shenjatPdf, tekstetESeances, vendiPerShirit, vendiNgaTe } from '../src/lexuesi/logjika';
import { mesazhiPerNumrin } from '../src/lexuesi/permbajtja';
import { nisKercimin, pasVendit, tekstiIKthimit, type Kthimi } from '../src/lexuesi/kthimi';
import { etiketatNga, fletaPerNumrin, kufijteEFaqeve, numriIFaqes, vetemShifra } from '../src/lexuesi/pdf';

const E = ['i', 'ii', 'iii', 'iv', '1', '2', '3', '4', '5', '6', '7', ''];
const poz = (faqja: number, perqind: number, faqeGjithsej = 12) => ({ t: 'pozicioni' as const, lloji: 'pdf' as const, faqja, cfi: null, perqind, faqeGjithsej });
const ruajtur = (faqja: number, perqind: number) => ({ liberId: 'L', faqja, cfi: null, perqind, ndryshuar: '2026-12-27T09:00:00.000Z' });

describe('the numbers printed in the book', () => {
  test('the bar, the way back and the field speak the same numbers', () => {
    expect(vendiPerShirit(poz(7, 0.5), E)).toBe('3 (7 / 12)');
    expect(vendiPerShirit(poz(12, 1), E)).toBe('12 / 12'); // a sheet without a number of its own
    expect(vendiPerShirit(poz(7, 0.5))).toBe('7 / 12');
    expect(tekstiIKthimit({ faqja: 2, perqind: 0.1 }, null, E)).toBe('Kthehu te faqja ii');
    expect(tekstiIKthimit({ faqja: 2, perqind: 0.1 }, null)).toBe('Kthehu te faqja 2');
    expect(kufijteEFaqeve(E, 12)).toBe('i deri 7'); expect(kufijteEFaqeve(null, 12)).toBe('1 deri 12');
    expect(numriIFaqes(E, 5)).toBe('1'); expect(numriIFaqes(null, 5)).toBe('5');
    const karta = (e: string[] | null) => tekstetESeances({ sekonda: 90, lloji: 'pdf', udhetimi: { nga: 0, deri: 0.8, ngaFaqja: 2, deriFaqja: 9 }, ide: 0, etiketat: e }).rruga;
    expect([karta(E), karta(null)]).toEqual(['nga f. ii në f. 5', 'nga f. 2 në f. 9']); // and the closing card
  });
  test('a typed number is looked for among the printed ones first, then as a sheet', () => {
    const f = (t: string, e: string[] | null = E) => mesazhiPerNumrin(t, 'pdf', 12, e)?.faqja ?? null;
    expect([f('3'), f(' III '), f('11'), f('99'), f('x'), f('')]).toEqual([7, 3, 11, 12, null, null]);
    expect(f('3', null)).toBe(3); expect(mesazhiPerNumrin('3', 'epub', null, E)).toMatchObject({ perqind: 0.03 });
    expect(fletaPerNumrin(E, ' ')).toBeNull();
    expect(vetemShifra(E)).toBe(false); expect(vetemShifra(['', '1', '2'])).toBe(true); expect(vetemShifra(null)).toBe(true);
  });
  test('a list that does not fit the book is not believed', () => {
    expect(etiketatNga(['i', '1'], 2)).toEqual(['i', '1']);
    for (const v of [['i'], ['i', 1], ['i', 'x'.repeat(40)], 'i,1', null, ['', '']]) expect(etiketatNga(v, 2)).toBeNull();
    expect(parsoMesazhin({ t: 'gati', lloji: 'pdf', faqeGjithsej: 2, etiketat: ['i', '1'] })).toEqual({ t: 'gati', lloji: 'pdf', faqeGjithsej: 2, etiketat: ['i', '1'] });
    expect(parsoMesazhin({ t: 'gati', lloji: 'pdf', faqeGjithsej: 3, etiketat: ['i', '1'] })).toEqual({ t: 'gati', lloji: 'pdf', faqeGjithsej: 3 });
  });
});

test('the messages of the PDF page', () => {
  expect(parsoMesazhin({ t: 'skanuar' })).toEqual({ t: 'skanuar' });
  expect(parsoMesazhin({ t: 'fjalekalim', gabuar: true })).toEqual({ t: 'fjalekalim', gabuar: true });
  expect(parsoMesazhin({ t: 'fjalekalim' })).toEqual({ t: 'fjalekalim', gabuar: false });
  expect(parsoMesazhin({ t: 'zmadhimi', v: 230 })).toEqual({ t: 'zmadhimi', v: 225 });
  expect(parsoMesazhin({ t: 'zmadhimi', v: 9000 })).toEqual({ t: 'zmadhimi', v: 250 });
  expect(parsoMesazhin({ t: 'zmadhimi', v: 'x' })).toBeNull();
  expect(parsoMesazhin({ t: 'zgjedhja', teksti: 'JM VKL', faqja: 1, cfi: null, palexueshme: true })).toMatchObject({ palexueshme: true });
});
test('only a PDF is opened by an app that can ask for a password', () => {
  expect(mesazhetPerHapje('AAAA', 'pdf').at(-1)).toMatchObject({ t: 'hap', fjalekalim: true });
  expect('fjalekalim' in mesazhetPerHapje('AAAA', 'epub').at(-1)!).toBe(false);
});
test('the caught sentences of a PDF go to the page with their sheet and their words', () => {
  const i = { id: 'a', vendi: 'zemra' as const, faqja: 3, teksti: 'Era e parë.' };
  const l = shenjatPdf([i, { ...i, id: 'b', faqja: null }, { ...i, id: 'c', teksti: '' }]);
  expect(l).toEqual([{ id: 'a', faqja: 3, teksti: 'Era e parë.', ngjyra: expect.stringMatching(/^#/) }]);
  expect(vendiNgaTe({ faqja: 4 }, 'pdf')).toEqual({ faqja: 4, ide: true });
  expect(vendiNgaTe({ faqja: 4, ide: 'b' }, 'pdf')).toEqual({ faqja: 4, ide: 'b' }); expect(vendiNgaTe({ cfi: 'k', ide: 'b' }, 'epub')).toEqual({ cfi: 'k' });
});
test('one tall page: it opens where the reading stopped, and the closing card says how far it went', () => {
  expect(ngaPozicioni(ruajtur(1, 0.46), 'pdf')).toEqual({ faqja: 1, perqind: 0.46 });
  expect(ngaPozicioni(ruajtur(1, 1), 'pdf')).toEqual({ faqja: 1 }); expect(ngaPozicioni(ruajtur(7, 0.5), 'pdf')).toEqual({ faqja: 7 });
  const k = (nga: number, deri: number, f0: number, f1: number) => tekstetESeances({ sekonda: 90, lloji: 'pdf', udhetimi: { nga, deri, ngaFaqja: f0, deriFaqja: f1 }, ide: 0 }).rruga;
  expect(k(0.1, 0.46, 1, 1)).toBe('nga 10% në 46%'); expect(k(0, 0, 1, 1)).toBe('f. 1'); expect(k(0.1, 0.3, 12, 20)).toBe('nga f. 12 në f. 20');
});

describe('one tall page: a screen counts as a page (rules 21 and 117)', () => {
  const E1 = 0.1; // one screen is a tenth of the way
  /** Feeds the places one after another; returns what is left, and which of them counted as reading. */
  function ec(k0: Kthimi | null, para0: number | null, vendet: { sa: number; kercim?: 'shiko' | 'shko' | 'kthim'; fillestar?: true }[]) {
    let k = k0, para = para0 === null ? null : ruajtur(1, para0); const lexuar: number[] = [];
    for (const v of vendet) { const pz = ruajtur(1, v.sa), r = pasVendit(k, para, { pz, kercim: v.kercim, fillestar: v.fillestar, ekrani: E1 }); k = r.kthimi; if (r.lexim) { para = pz; lexuar.push(v.sa); } }
    return { k, ruajtur: para?.perqind ?? null, lexuar };
  }
  test('an idea or a note looked at from 60% leaves the place at 60%, with the way back', () => {
    const r = ec(null, 0.6, [{ sa: 0.02, kercim: 'shiko' }, { sa: 0.04 }, { sa: 0.07 }]);
    expect([r.ruajtur, r.k?.vendi?.perqind, r.k?.kthesa]).toEqual([0.6, 0.6, 0]);
    expect(ec(null, 0.49, [{ sa: 1, kercim: 'shiko' }])).toMatchObject({ ruajtur: 0.49, k: { vendi: { perqind: 0.49 } } }); // a note at the very end
  });
  test('three screens on from an idea it is reading, one from a chapter; what comes after is stored to the line', () => {
    expect(ec(null, 0.6, [{ sa: 0.02, kercim: 'shiko' }, { sa: 0.1 }, { sa: 0.18 }, { sa: 0.21 }])).toMatchObject({ ruajtur: 0.6, k: { kthesa: 2 } });
    expect(ec(null, 0.6, [{ sa: 0.02, kercim: 'shiko' }, { sa: 0.1 }, { sa: 0.18 }, { sa: 0.26 }, { sa: 0.27 }])).toMatchObject({ ruajtur: 0.27, k: null });
    expect(ec(null, 0.6, [{ sa: 0.02, kercim: 'shko' }, { sa: 0.1 }, { sa: 0.11 }])).toMatchObject({ lexuar: [0.1, 0.11], k: { kthesa: 1 } });
  });
  test('back at the place by hand, or by the button: nothing to go back to any more', () => {
    expect(ec(null, 0.6, [{ sa: 0.3, kercim: 'shiko' }, { sa: 0.58 }])).toMatchObject({ ruajtur: 0.58, k: null });
    expect(ec(null, 0.6, [{ sa: 0.3, kercim: 'shiko' }, { sa: 0.6, kercim: 'kthim' }])).toMatchObject({ ruajtur: 0.6, k: null });
    expect(ec(null, 0.6, [{ sa: 0.62, kercim: 'shiko' }])).toMatchObject({ k: null }); // an idea on the screen that was being read
    expect(mesazhiShko(ruajtur(1, 0.6), 'kthim')).toEqual({ t: 'shko', si: 'kthim', faqja: 1, perqind: 0.6 }); expect(mesazhiShko(ruajtur(9, 0.6), 'kthim')).toEqual({ t: 'shko', si: 'kthim', faqja: 9 });
    expect(tekstiIKthimit({ faqja: 1, perqind: 0.6 }, 0.02, null, true)).toBe('Kthehu ku ishe'); // there is no other number to go to
  });
  test('opened at an idea: the saved place stays until it is really read there', () => {
    const r = ec(nisKercimin(ruajtur(1, 0.6)), 0.6, [{ sa: 0.02, fillestar: true }, { sa: 0.035 }]);
    expect([r.ruajtur, r.lexuar, r.k?.vendi?.perqind]).toEqual([0.6, [], 0.6]);
  });
  test('ordinary reading is stored wherever it stops, and the message is read with care', () => {
    expect(ec(null, 0.6, [{ sa: 0.61 }, { sa: 0.9 }]).lexuar).toEqual([0.61, 0.9]);
    expect(parsoMesazhin({ ...poz(1, 0.5, 1), ekrani: 0.2 })).toMatchObject({ ekrani: 0.2 });
    for (const e of [0, -1, 'x', null, Infinity]) expect('ekrani' in parsoMesazhin({ ...poz(1, 0.5, 1), ekrani: e })!).toBe(false);
  });
});

test('«Gjithë fjalinë» over a pair of names broken at its own hyphen keeps the pair as it is written', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('../src/lexuesi/faqja/fjalia.js');
  const F = (globalThis as unknown as { ngjFjalia: { bashko: (rr: unknown[]) => { s: string; ku: unknown[] } } }).ngjFjalia;
  const rr = (l: string[]) => l.map((str, i) => ({ h: 10, pjeset: [{ str, i, h: 10 }] }));
  const b = F.bashko(rr(['Libri u botua në Tiranë-', 'Prishtinë dhe u shit në njerë-', 'zit e fshatit -', 'Askush']));
  expect(b.s).toBe('Libri u botua në Tiranë-Prishtinë dhe u shit në njerëzit e fshatit - Askush');
  expect(b.ku).toHaveLength(b.s.length);
});
