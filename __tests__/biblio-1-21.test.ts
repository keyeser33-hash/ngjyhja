// Words and small rules of the shelf in 1.21.0: what is lost when a book goes, one file or many through the + button (rule 207), the number beside
// "Rafti", and when the book in hand may be called finished.
import { GabimDepoje } from '../src/kontrata/depo';
import { GABIM_JO_LIBER, GABIM_SHUME_I_MADH } from '../src/kontrata/ndihmese';
import { konfirmimiIHeqjes } from '../src/ekranet/logjika';
import { arsyejaE, asgjeNukHyri, eshteNeFund, etiketaEPaSkedar, fjaliaEDeshtimeve, fjaliaEShtimit, hapiIShtimit, sasiaETeTjereve, shtoNjeNgaNje } from '../src/ekranet/logjikaEBibliotekes';

const liber = (id: string, o: object = {}) => ({ id, titulli: id, autori: null, lloji: 'epub' as const, skedari: 's', faqeGjithsej: null, shtuar: '2026-12-01T10:00:00.000Z', mbaruar: null, ...o });
const poz = (perqind: number) => ({ liberId: 'x', faqja: null, cfi: null, perqind, ndryshuar: '2026-12-01T10:00:00.000Z' });
beforeEach(() => { jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { jest.restoreAllMocks(); });

describe('the question before a book goes', () => {
  const mbetet = 'Fjalitë e kapura mbeten te Thesari, me titullin e librit.';
  test('an own book that was started: the place is lost, the file is not', () => {
    expect(konfirmimiIHeqjes('X', { perqind: 0.7249, kaIde: true, skedari: 'imi' })).toBe(`Ta heq «X» nga rafti? Vendi ku e le (72%) nuk ruhet. ${mbetet} Skedari yt në telefon nuk preket.`);
  });
  test('a free book without ideas: it can be downloaded again, and nothing is said of a file or of sentences that do not exist', () => {
    const t = konfirmimiIHeqjes('Walden', { perqind: 0, kaIde: false, skedari: 'falas' });
    expect(t).toBe('Ta heq «Walden» nga rafti? Mund ta shkarkosh përsëri te «Libra falas».');
  });
  test('no file here, or a paper book: not a word about a file', () => {
    expect(konfirmimiIHeqjes('X', { kaIde: false, skedari: null })).toBe('Ta heq «X» nga rafti?');
  });
  test('ideas that could not be read are not denied; the place in the plan stays', () => {
    expect(konfirmimiIHeqjes('X', { skedari: null, kaVendNePlan: true })).toBe(`Ta heq «X» nga rafti? ${mbetet} Vendi i tij në plan mbetet.`);
  });
  test('a finished book: what is lost is its mark; a hair of reading is no "0%"', () => {
    expect(konfirmimiIHeqjes('X', { perqind: 1, mbaruar: true, kaIde: false })).toBe('Ta heq «X» nga rafti? Po ta shtosh përsëri, nis nga fillimi, si i palexuar.');
    expect(konfirmimiIHeqjes('X', { perqind: 0.004, kaIde: false })).toBe('Ta heq «X» nga rafti?');
  });
});

describe('the + button', () => {
  const s = (...emrat: string[]) => emrat.map((name) => ({ name }));
  test('new, waited for, already there; the same file twice in one choice is linked once', async () => {
    const hapat: number[] = [];
    const jep: Record<string, { liber: any; iRi: boolean }> = {
      'a.epub': { liber: liber('A'), iRi: true }, 'b.epub': { liber: liber('B'), iRi: false }, 'c.epub': { liber: liber('C'), iRi: false },
    };
    const r = await shtoNjeNgaNje(s('a.epub', 'b.epub', 'c.epub', 'b.epub'), new Set(['B']), { hapi: (i) => { hapat.push(i); }, prano: async (x) => jep[x.name] });
    expect(hapat).toEqual([1, 2, 3, 4]);
    expect(r).toMatchObject({ rinj: ['A'], lidhur: ['B'], ishin: ['C', 'B'], deshtuan: [] });
    expect(fjaliaEShtimit(r)).toBe('«A» u shtua në raft. Skedari u shtua te «B». 2 libra ishin tashmë në raft.');
  });
  test('one file: the three sentences', async () => {
    const nje = async (iRi: boolean, pret: string[]) => fjaliaEShtimit(await shtoNjeNgaNje(s('x'), new Set(pret), { hapi: () => undefined, prano: async () => ({ liber: liber('X'), iRi }) }));
    expect(await nje(true, [])).toBe('«X» u shtua në raft.');
    expect(await nje(false, ['X'])).toBe('Skedari u shtua te «X».');
    expect(await nje(false, [])).toBe('«X» është tashmë në raft.');
  });
  test('one that fails does not stop the rest; the closing line names it with the reason', async () => {
    const r = await shtoNjeNgaNje(s('a.epub', 'raport.docx', 'c.epub'), new Set(), { hapi: () => undefined, prano: async (x) => { if (x.name === 'raport.docx') throw new GabimDepoje(GABIM_JO_LIBER); return { liber: liber(x.name), iRi: true }; } });
    expect(fjaliaEShtimit(r)).toBe('2 libra u shtuan në raft. Nuk u shtua «raport.docx»: ky skedar nuk është PDF ose EPUB.');
    expect(asgjeNukHyri(r)).toBe(false);
  });
  test('failures: one reason together, another apart; many names are cut; without a known reason, try again', () => {
    const d = (emri: string, arsyeja: string | null) => ({ emri, arsyeja });
    expect(fjaliaEDeshtimeve([d('a', GABIM_JO_LIBER), d('b', GABIM_SHUME_I_MADH), d('c', GABIM_JO_LIBER)])).toBe('Nuk u shtuan «a» dhe «c»: nuk janë PDF ose EPUB. Nuk u shtua «b»: ky libër është shumë i madh për tani (kufiri është 40 MB).');
    expect(fjaliaEDeshtimeve('abcdefg'.split('').map((x) => d(x, GABIM_JO_LIBER)))).toBe('Nuk u shtuan «a», «b», «c», «d», «e» dhe 2 të tjerë: nuk janë PDF ose EPUB.');
    expect(fjaliaEDeshtimeve('abcdef'.split('').map((x) => d(x, null)))).toBe('Nuk u shtuan «a», «b», «c», «d», «e» dhe një tjetër. Provo përsëri.');
    expect(fjaliaEDeshtimeve([d('a', 'Libri nuk u shtua. Provo përsëri.')])).toBe('Nuk u shtua «a». Provo përsëri.');
    expect(fjaliaEDeshtimeve([d('a', 'S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.'), d('b', 'S’ka vend në telefon. Liro rreth 40 MB dhe provo përsëri.')])).toBe('Nuk u shtuan «a» dhe «b»: s’ka vend në telefon. Liro rreth 40 MB dhe provo përsëri.');
  });
  test('a full phone is said as such also when the file list itself could not copy (rule 142)', () => {
    expect(arsyejaE(new Error('java.io.IOException: write failed: ENOSPC (No space left on device)'))).toBe('S’ka vend në telefon. Liro rreth 30 MB dhe provo përsëri.');
    expect(arsyejaE(new Error('Failed to read the selected document.'))).toBeNull();
    expect(arsyejaE(new GabimDepoje('Ky libër është i kyçur.', 'x'))).toBe('Ky libër është i kyçur.');
  });
  test('the sign while files go in', () => {
    expect(hapiIShtimit(1, 1)).toBe('Po shtohet libri…');
    expect(hapiIShtimit(3, 20)).toBe('Po shtohet skedari 3 nga 20…');
  });
});

test('beside "Rafti", under the book in hand, the others are counted as others', () => {
  expect(sasiaETeTjereve(5)).toBe('5 të tjerë');
  expect(sasiaETeTjereve(1)).toBe('1 tjetër');
});
test('"E mbarova" stands on the card of the book in hand from 95%, and not on a finished book', () => {
  const x = (perqind: number, o: object = {}) => ({ liber: liber('X', o), pozicioni: poz(perqind) }) as any;
  expect([0.94, 0.95, 1].map((p) => eshteNeFund(x(p)))).toEqual([false, true, true]);
  expect(eshteNeFund(x(1, { mbaruar: '2026-12-20T10:00:00.000Z' }))).toBe(false);
});
test('a bottle without a file says what a touch does, not "veprimet" (in this app a "veprim" is a promise)', () => {
  expect(etiketaEPaSkedar('Hija')).toBe('«Hija», pa skedar. Prek për të shtuar skedarin.');
});
