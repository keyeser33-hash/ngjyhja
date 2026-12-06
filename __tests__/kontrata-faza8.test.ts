// Phase 8 contract: src/kontrata/figura.ts and the `guri` message. The clock is Europe/Tirane (jest.config.js sets TZ).
import {
  DAMARET_MAKS, DITE_PER_PRITJE, diteNdermjet, figuraNgaLeximi, libriIRadhes, ngjarjetEFigures,
  type FiguraEPare, type FiguraTani,
} from '../src/kontrata/figura';
import { GJATESIA_MAKS_E_GURIT, lexoNgaSkena } from '../src/kontrata/mesazhet';
import type { Liber, Pozicioni } from '../src/kontrata/modeli';
import type { Vazo, VazoNeFushe } from '../src/kontrata/plani';

describe('diteNdermjet', () => {
  test('counts calendar days', () => {
    expect(diteNdermjet('2026-12-06', '2026-12-06')).toBe(0);
    expect(diteNdermjet('2026-12-03', '2026-12-06')).toBe(3);
    expect(diteNdermjet('2026-12-06', '2026-12-03')).toBe(-3);
    expect(diteNdermjet('2026-11-30', '2026-12-01')).toBe(1);
    expect(diteNdermjet('2025-12-31', '2026-01-01')).toBe(1);
    expect(diteNdermjet('2024-02-28', '2024-03-01')).toBe(2);
  });
  test('the Europe/Tirane clock changes do not shift the count (23 and 25 hour days)', () => {
    expect(diteNdermjet('2026-03-28', '2026-03-30')).toBe(2); // spring forward on 2026-03-29
    expect(diteNdermjet('2026-03-29', '2026-03-30')).toBe(1);
    expect(diteNdermjet('2026-10-24', '2026-10-26')).toBe(2); // fall back on 2026-10-25
    expect(diteNdermjet('2026-10-25', '2026-10-26')).toBe(1);
    expect(diteNdermjet('2026-03-01', '2026-04-01')).toBe(31);
    expect(diteNdermjet('2026-10-01', '2026-11-01')).toBe(31);
  });
});

describe('figuraNgaLeximi', () => {
  const tani = new Date(2026, 11, 6, 12, 0); // local noon, 6 December
  const lok = (v: number, h: number, d: number, o = 10) => new Date(v, h - 1, d, o, 0).toISOString();
  const g = (seancat: string[], idete: string[]) => figuraNgaLeximi({ seancat, idete }, tani);

  test('the zone of the test is the one of the app', () => { expect(process.env.TZ).toBe('Europe/Tirane'); });
  test('no activity: calm, no seams, null days', () => {
    expect(g([], [])).toEqual({ baza: 'qetesi', damare: 0, ditePaLexuar: null });
  });
  test('last activity 2 days ago is calm, 3 days ago is away', () => {
    expect(DITE_PER_PRITJE).toBe(3);
    expect(g([lok(2026, 12, 4)], [])).toEqual({ baza: 'qetesi', damare: 0, ditePaLexuar: 2 });
    expect(g([lok(2026, 12, 3)], [])).toEqual({ baza: 'pritje', damare: 0, ditePaLexuar: 3 });
    expect(g([], [lok(2026, 12, 3)]).baza).toBe('pritje');
    expect(g([lok(2026, 12, 6)], [])).toEqual({ baza: 'qetesi', damare: 0, ditePaLexuar: 0 });
  });
  test('the last of sessions and ideas counts', () => {
    expect(g([lok(2026, 11, 20)], [lok(2026, 12, 5)])).toMatchObject({ baza: 'qetesi', ditePaLexuar: 1 });
  });
  test('a return with an idea leaves a seam; a return with a session only does not', () => {
    expect(g([lok(2026, 11, 20)], [lok(2026, 12, 5)]).damare).toBe(1); // idea on the day of the return
    expect(g([lok(2026, 11, 20), lok(2026, 12, 5)], []).damare).toBe(0);
    expect(g([lok(2026, 11, 20), lok(2026, 12, 5)], [lok(2026, 11, 20)]).damare).toBe(0); // idea was before the pause
    expect(g([lok(2026, 11, 20), lok(2026, 12, 5)], [lok(2026, 12, 5, 20)]).damare).toBe(1); // session and idea the same day
  });
  test('a pause of only 2 days is not a return', () => {
    expect(g([lok(2026, 12, 2)], [lok(2026, 12, 4)]).damare).toBe(0);
    expect(g([lok(2026, 12, 2)], [lok(2026, 12, 5)]).damare).toBe(1);
  });
  test('several returns are counted, and capped at four', () => {
    const idete = [lok(2026, 10, 1), lok(2026, 10, 10), lok(2026, 10, 20), lok(2026, 11, 1)];
    expect(g([], idete).damare).toBe(3);
    const shume = [...idete, lok(2026, 11, 10), lok(2026, 11, 20), lok(2026, 12, 1)];
    expect(g([], shume).damare).toBe(DAMARET_MAKS);
    expect(DAMARET_MAKS).toBe(4);
  });
  test('ideas and sessions on the same day make one day', () => {
    expect(g([lok(2026, 12, 5, 8)], [lok(2026, 12, 5, 9), lok(2026, 12, 5, 23)])).toEqual({ baza: 'qetesi', damare: 0, ditePaLexuar: 1 });
  });
  test('the day is the local one: 23:30 local on the 5th is the 5th, not the UTC day', () => {
    expect(g([new Date(2026, 11, 5, 23, 30).toISOString()], []).ditePaLexuar).toBe(1);
    expect(g([new Date(2026, 11, 6, 0, 30).toISOString()], []).ditePaLexuar).toBe(0);
  });
  test('across a clock change a pause is counted in calendar days', () => {
    const t = new Date(2026, 2, 31, 12, 0); // 31 March, two days after the spring change
    expect(figuraNgaLeximi({ seancat: [new Date(2026, 2, 28, 23, 30).toISOString()], idete: [] }, t).ditePaLexuar).toBe(3);
    expect(figuraNgaLeximi({ seancat: [new Date(2026, 2, 28, 23, 30).toISOString()], idete: [] }, t).baza).toBe('pritje');
  });
  test('unreadable times are ignored', () => {
    expect(g(['dje', '', 'nuk'], ['2026-13-45'])).toEqual({ baza: 'qetesi', damare: 0, ditePaLexuar: null });
    expect(g(['dje', lok(2026, 12, 4)], [])).toEqual({ baza: 'qetesi', damare: 0, ditePaLexuar: 2 });
  });
  test('activity dated after today counts as today (never a negative count, never away)', () => {
    expect(g([lok(2026, 12, 20)], [])).toEqual({ baza: 'qetesi', damare: 0, ditePaLexuar: 0 });
    expect(g([lok(2026, 11, 1)], [lok(2027, 1, 1)])).toEqual({ baza: 'qetesi', damare: 1, ditePaLexuar: 0 });
  });
  test('the order of the input does not matter', () => {
    const a = [lok(2026, 12, 5), lok(2026, 11, 20), lok(2026, 10, 1)];
    expect(g([], a)).toEqual(g([], [...a].reverse()));
  });
});

describe('ngjarjetEFigures', () => {
  const pare: FiguraEPare = { ide: 3, mbaruar: '2026-12-01T10:00:00.000Z', damare: 1 };
  const tani = (p: Partial<FiguraTani> = {}): FiguraTani => ({ ide: 3, mbaruar: '2026-12-01T10:00:00.000Z', damare: 1, ...p });
  const asgje = { kremtim: false, frymezim: false, damarIRi: false };

  test('nothing seen before: nothing plays, whatever is true now', () => {
    expect(ngjarjetEFigures(null, tani({ ide: 50, damare: 4, mbaruar: '2026-12-06T00:00:00.000Z' }))).toEqual(asgje);
  });
  test('nothing changed: nothing plays', () => { expect(ngjarjetEFigures(pare, tani())).toEqual(asgje); });
  test('a newer read mark is Kremtim; the same one is not', () => {
    expect(ngjarjetEFigures(pare, tani({ mbaruar: '2026-12-05T10:00:00.000Z' })).kremtim).toBe(true);
    expect(ngjarjetEFigures(pare, tani({ mbaruar: '2026-12-01T10:00:00.000Z' })).kremtim).toBe(false);
    expect(ngjarjetEFigures(pare, tani({ mbaruar: '2026-11-01T10:00:00.000Z' })).kremtim).toBe(false);
  });
  test('the first read mark ever (none seen before) is Kremtim; none now is not', () => {
    expect(ngjarjetEFigures({ ...pare, mbaruar: null }, tani({ mbaruar: '2026-12-05T10:00:00.000Z' })).kremtim).toBe(true);
    expect(ngjarjetEFigures({ ...pare, mbaruar: null }, tani({ mbaruar: null })).kremtim).toBe(false);
    expect(ngjarjetEFigures(pare, tani({ mbaruar: null })).kremtim).toBe(false);
  });
  test('more ideas is Frymëzim; fewer ideas is no event', () => {
    expect(ngjarjetEFigures(pare, tani({ ide: 4 })).frymezim).toBe(true);
    expect(ngjarjetEFigures(pare, tani({ ide: 3 })).frymezim).toBe(false);
    expect(ngjarjetEFigures(pare, tani({ ide: 1 }))).toEqual(asgje);
  });
  test('both can be true at once (the caller lets Kremtim win)', () => {
    expect(ngjarjetEFigures(pare, tani({ ide: 5, mbaruar: '2026-12-05T10:00:00.000Z' }))).toMatchObject({ kremtim: true, frymezim: true });
  });
  test('a new seam is damarIRi; the same number or fewer is not', () => {
    expect(ngjarjetEFigures(pare, tani({ damare: 2 })).damarIRi).toBe(true);
    expect(ngjarjetEFigures(pare, tani({ damare: 1 })).damarIRi).toBe(false);
    expect(ngjarjetEFigures(pare, tani({ damare: 0 })).damarIRi).toBe(false);
  });
});

describe('libriIRadhes', () => {
  const liber = (id: string, p: Partial<Liber> = {}): Liber => ({
    id, titulli: `Libri ${id}`, autori: null, lloji: 'epub', skedari: `file:///${id}.epub`, faqeGjithsej: null, shtuar: '2026-11-01T00:00:00.000Z', mbaruar: null, burimi: null, ...p,
  });
  const poz = (id: string): Pozicioni => ({ liberId: id, faqja: null, cfi: 'epubcfi(/6/4)', perqind: 0.3, ndryshuar: '2026-12-01T00:00:00.000Z' });
  const r = (id: string, o: { p?: boolean; l?: Partial<Liber> } = {}) => ({ liber: liber(id, o.l), pozicioni: o.p ? poz(id) : null });
  const vazo = (id: string, fusha: Vazo['fusha'], liberId: string | null, shtuar: string): VazoNeFushe => ({
    vazo: { id, fusha, nendarja: 'qetesia', liberId, titulli: `V ${id}`, autori: null, celesiFalas: null, shtuar, mbaruar: null }, liberId,
  });

  test('the oldest other pot of the same field wins, whatever the shelf order', () => {
    const raft = [r('c', { p: true }), r('b'), r('a'), r('d')];
    const vazot = [
      vazo('v-a', 'mendja', 'a', '2026-10-01T00:00:00.000Z'),
      vazo('v-d', 'mendja', 'd', '2026-10-03T00:00:00.000Z'),
      vazo('v-b', 'mendja', 'b', '2026-10-02T00:00:00.000Z'),
    ];
    expect(libriIRadhes('a', raft, vazot)).toEqual({ liberId: 'b', titulli: 'Libri b' });
  });
  test('a pot of another field is not used for the first rule', () => {
    const raft = [r('c', { p: true }), r('a'), r('b')];
    const vazot = [vazo('v-a', 'mendja', 'a', '2026-10-01T00:00:00.000Z'), vazo('v-b', 'trupi', 'b', '2026-10-02T00:00:00.000Z')];
    expect(libriIRadhes('a', raft, vazot)).toEqual({ liberId: 'c', titulli: 'Libri c' });
  });
  test('skips read books, books without a file, the finished book and pots whose book is not on the shelf', () => {
    const raft = [r('a'), r('lexuar', { l: { mbaruar: '2026-11-15T00:00:00.000Z' } }), r('pa-skedar', { l: { skedari: null } }), r('e-fundit')];
    const vazot = [
      vazo('v-a', 'mendja', 'a', '2026-10-01T00:00:00.000Z'),
      vazo('v-a2', 'mendja', 'a', '2026-10-01T12:00:00.000Z'), // the finished book's own second pot
      vazo('v-lexuar', 'mendja', 'lexuar', '2026-10-02T00:00:00.000Z'),
      vazo('v-pa', 'mendja', 'pa-skedar', '2026-10-03T00:00:00.000Z'),
      vazo('v-jashte', 'mendja', 'nuk-ka', '2026-10-04T00:00:00.000Z'),
      vazo('v-rradhe', 'mendja', null, '2026-10-05T00:00:00.000Z'),
      vazo('v-fundit', 'mendja', 'e-fundit', '2026-10-06T00:00:00.000Z'),
    ];
    expect(libriIRadhes('a', raft, vazot)).toEqual({ liberId: 'e-fundit', titulli: 'Libri e-fundit' });
  });
  test('a paper book (no file needed) qualifies', () => {
    const raft = [r('a'), r('letra', { l: { lloji: 'leter', skedari: null } })];
    expect(libriIRadhes('a', raft, [vazo('v-a', 'mendja', 'a', '1'), vazo('v-l', 'mendja', 'letra', '2')])).toEqual({ liberId: 'letra', titulli: 'Libri letra' });
  });
  test('falls back to the most recently read unfinished book with a position (the shelf is newest reading first)', () => {
    const raft = [r('a', { p: true }), r('x'), r('lexuar-i-fundit', { p: true, l: { mbaruar: '2026-11-15T00:00:00.000Z' } }), r('i-pari', { p: true }), r('i-dyti', { p: true })];
    expect(libriIRadhes('a', raft, [])).toEqual({ liberId: 'i-pari', titulli: 'Libri i-pari' });
  });
  test('falls back when the finished book has no pot, or its field has no other usable pot', () => {
    const raft = [r('a', { p: true }), r('b', { p: true }), r('c')];
    expect(libriIRadhes('a', raft, [vazo('v-c', 'mendja', 'c', '1')])).toEqual({ liberId: 'b', titulli: 'Libri b' });
    expect(libriIRadhes('a', raft, [vazo('v-a', 'mendja', 'a', '1')])).toEqual({ liberId: 'b', titulli: 'Libri b' });
  });
  test('a book without a position is not offered by the fallback', () => {
    expect(libriIRadhes('a', [r('a', { p: true }), r('b')], [])).toBeNull();
  });
  test('null when there is none', () => {
    expect(libriIRadhes('a', [], [])).toBeNull();
    expect(libriIRadhes('a', [r('a', { p: true })], [])).toBeNull();
    expect(libriIRadhes('a', [r('a'), r('b', { l: { mbaruar: '2026-11-15T00:00:00.000Z' }, p: true })], [vazo('v-a', 'mendja', 'a', '1'), vazo('v-b', 'mendja', 'b', '2')])).toBeNull();
  });
});

describe('lexoNgaSkena: guri', () => {
  const lexo = (o: unknown) => lexoNgaSkena(JSON.stringify(o));
  test('a good message passes', () => {
    expect(lexo({ t: 'guri', emri: 'Ujë dhe safir.', pershkrimi: 'Një gur që rritet.' })).toEqual({ t: 'guri', emri: 'Ujë dhe safir.', pershkrimi: 'Një gur që rritet.' });
  });
  test('whitespace is collapsed and trimmed', () => {
    expect(lexo({ t: 'guri', emri: '  Ujë \n\t dhe   safir. ', pershkrimi: ' një\n\ngur  ' })).toEqual({ t: 'guri', emri: 'Ujë dhe safir.', pershkrimi: 'një gur' });
  });
  test('both texts are cut to GJATESIA_MAKS_E_GURIT', () => {
    const m = lexo({ t: 'guri', emri: 'a'.repeat(GJATESIA_MAKS_E_GURIT + 50), pershkrimi: 'b'.repeat(2000) }) as { emri: string; pershkrimi: string };
    expect(m.emri).toHaveLength(GJATESIA_MAKS_E_GURIT);
    expect(m.pershkrimi).toHaveLength(GJATESIA_MAKS_E_GURIT);
  });
  test('an empty name is refused (also one of spaces only); an empty description is allowed', () => {
    expect(lexo({ t: 'guri', emri: '', pershkrimi: 'x' })).toBeNull();
    expect(lexo({ t: 'guri', emri: ' \n ', pershkrimi: 'x' })).toBeNull();
    expect(lexo({ t: 'guri', emri: 'Gur', pershkrimi: '' })).toEqual({ t: 'guri', emri: 'Gur', pershkrimi: '' });
  });
  test('wrong types are refused', () => {
    expect(lexo({ t: 'guri', emri: 5, pershkrimi: 'x' })).toBeNull();
    expect(lexo({ t: 'guri', emri: 'Gur', pershkrimi: null })).toBeNull();
    expect(lexo({ t: 'guri', emri: 'Gur' })).toBeNull();
    expect(lexo({ t: 'guri', pershkrimi: 'x' })).toBeNull();
    expect(lexo({ t: 'guri', emri: ['Gur'], pershkrimi: 'x' })).toBeNull();
  });
  test('text stays text: tags are not interpreted, only kept as characters', () => {
    expect(lexo({ t: 'guri', emri: '<b>Gur</b>', pershkrimi: 'x' })).toEqual({ t: 'guri', emri: '<b>Gur</b>', pershkrimi: 'x' });
  });
});
