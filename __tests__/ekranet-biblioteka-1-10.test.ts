// After a restore (rule 137): all the free books one after another, and a file that calls itself something else.
import { emriNdryshe } from '../src/ekranet/logjikaEEmritTeSkedarit';
import { fjaliaEPerfundimit, shkarkoNjeNgaNje } from '../src/ekranet/logjikaEShkarkimit';
import { GabimDepoje } from '../src/kontrata/depo';

const libri = (titulli: string) => ({ id: titulli, titulli }) as any;
beforeEach(() => { jest.spyOn(console, 'warn').mockImplementation(() => undefined); });
afterEach(() => { jest.restoreAllMocks(); });

describe('one after another', () => {
  const veprimet = (o: Partial<Parameters<typeof shkarkoNjeNgaNje>[1]> = {}) => ({ hapi: () => undefined, ende: async () => true, shkarko: async () => undefined, pas: async () => undefined, ...o });

  test('goes on past a book that fails and names it with the reason', async () => {
    const hapat: string[] = [];
    const r = await shkarkoNjeNgaNje([libri('A'), libri('B'), libri('C')], veprimet({
      hapi: (i, l) => hapat.push(`${i} ${l.titulli}`),
      shkarko: async (l) => { if (l.titulli === 'B') throw new GabimDepoje('Nuk u lidh dot.'); },
    }), new AbortController().signal);
    expect(hapat).toEqual(['1 A', '2 B', '3 C']);
    expect(fjaliaEPerfundimit(r)).toBe('2 libra u shkarkuan dhe janë gati. Nuk u shkarkua: «B». Nuk u lidh dot.');
  });
  test('a stop ends it; the book cut in the middle is not a failure', async () => {
    const ac = new AbortController();
    const marre: string[] = [];
    const r = await shkarkoNjeNgaNje([libri('A'), libri('B'), libri('C')], veprimet({
      shkarko: async (l) => { marre.push(l.titulli); if (l.titulli === 'B') { ac.abort(); throw new Error('abort'); } },
    }), ac.signal);
    expect(marre).toEqual(['A', 'B']);
    expect(r).toMatchObject({ erdhen: 1, deshtuan: [], ndalur: true });
    expect(fjaliaEPerfundimit(r)).toBe('Shkarkimi u ndal. 1 libër u shkarkua dhe është gati.');
  });
  test('a book that was removed meanwhile is not brought back', async () => {
    const marre: string[] = [];
    await shkarkoNjeNgaNje([libri('A'), libri('B')], veprimet({ ende: async (l) => l.titulli !== 'A', shkarko: async (l) => { marre.push(l.titulli); } }), new AbortController().signal);
    expect(marre).toEqual(['B']);
  });
  test('none came', async () => {
    const r = await shkarkoNjeNgaNje([libri('A'), libri('B')], veprimet({ ende: async () => { throw new Error('baza'); } }), new AbortController().signal);
    expect(fjaliaEPerfundimit(r)).toBe('Nuk u shkarkuan: «A», «B».');
  });
});

describe('what the file calls itself', () => {
  const l = (titulli: string, autori: string | null = null) => ({ titulli, autori });
  test('clearly another book is asked about', () => {
    expect(emriNdryshe(l('Meditime', 'Mark Aureli'), 'Krimi dhe ndëshkimi', 'x.epub')).toBe('Krimi dhe ndëshkimi');
    expect(emriNdryshe(l('Walden'), 'The Prince', 'x.epub')).toBe('The Prince');
  });
  test.each([
    ['capitals and accents', l('Bagëti e Bujqësija'), 'BAGETI E BUJQESIJA'],
    ['punctuation', l('Essays — First Series'), 'Essays: First Series'],
    ['the number the shelf adds', l('Walden (2)'), 'Walden'],
    ['a subtitle', l('Walden'), 'Walden: or, Life in the Woods'],
    ['a subtitle on the shelf', l('Albania: A Narrative of Recent Travel'), 'Albania'],
    ['the author in the title', l('Meditime', 'Mark Aureli'), 'Mark Aureli - Meditime'],
    ['another wording of the same words', l('Discourses (Selection) and Encheiridion'), 'The Discourses of Epictetus; with the Encheiridion'],
    ['an ending', l('Meditime'), 'Meditimet'],
    ['only the author', l('Meditime', 'Mark Aureli'), 'Mark Aureli'],
    ['nothing usable', l('Meditime'), '   '],
    ['no title', l('Meditime'), null],
  ])('the same or unsure says nothing: %s', (_n, liber, emri) => {
    expect(emriNdryshe(liber, emri, 'x.epub')).toBeNull();
  });
  test('a book named after its file is no comparison', () => {
    expect(emriNdryshe(l('nje_liber_krejt'), 'Walden', 'x.epub')).toBeNull();
    expect(emriNdryshe(l('skan 0042'), 'Walden', 'skan 0042.epub')).toBeNull();
  });
});
