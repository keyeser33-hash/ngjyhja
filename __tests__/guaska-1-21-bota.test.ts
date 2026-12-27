// 1.23.0, the figure in words: a store that did not open, what ended after its place was closed (rule 204), the stone's sentences, and the chosen name
// while sentences pass over it.
import { ariIFigures, lajmiIShkarkimit, qielliIFigures, rreshtiILajmeve, rreshtiMeZe } from '../src/bota/logjikaEMendimeve';
import type { LajmiIFigures, TeDhenatEFigures } from '../src/bota/logjikaEMendimeve';
import { ndertoSkriptinURes } from '../src/bota/ura';
import { GJATESIA_MAKS_NE_QIELL } from '../src/kontrata/mesazhet';
import type { Vendi } from '../src/kontrata/mesazhet';
import type { Liber } from '../src/kontrata/modeli';

const BOSH: TeDhenatEFigures = { vazhdo: null, libra: null, sot: null, ideja: null, baza: 'qetesi', pasKremtimit: null };
const liber = (titulli: string) => ({ id: titulli, titulli } as unknown as Liber);
const gati = (titulli: string, o: object = {}) => ({ lloji: 'gati' as const, celesi: titulli, liber: liber(titulli), vendosur: true, ...o });

describe('a store that did not open (rule 138)', () => {
  test('the sky says it, over everything the store would have said, and a touch goes where it can be tried again', () => {
    const q = qielliIFigures({ ...BOSH, raftiNukUHap: true }, null)!;
    expect(q.fjalia).toMatchObject({ teksti: 'Rafti nuk u hap.', poshte: 'Provo përsëri' });
    expect(q.veprimi).toEqual({ lloji: 'vend', vendi: { ku: 'biblioteka' } });
  });
  test('while it opens, or once it has opened, not a word', () => {
    expect(qielliIFigures(BOSH, null)).toBeNull();
    expect(qielliIFigures({ ...BOSH, raftiNukUHap: false, libra: 2, vazhdo: { liber: { id: 'a', titulli: 'A' }, pozicioni: null } }, null)).toBeNull();
  });
});

describe('what ended after its place was closed', () => {
  test('each end in one sentence; one stopped by the reader is not news', () => {
    expect(lajmiIShkarkimit(gati('Bisedat'))).toEqual({ teksti: '«Bisedat» u shtua në raft.', gabim: false, liber: true });
    expect(lajmiIShkarkimit(gati('Bisedat', { vendi: { fusha: 'x', nendarja: 'y' }, vendosur: false }))).toEqual({ teksti: '«Bisedat» u shtua në raft, por nuk u vendos në plan.', gabim: true });
    expect(lajmiIShkarkimit({ lloji: 'gabim', celesi: 'a', titulli: 'Etika', mesazhi: 'Nuk ka internet.' })).toEqual({ teksti: '«Etika» nuk u shkarkua. Nuk ka internet.', gabim: true });
    expect(lajmiIShkarkimit({ lloji: 'ndalur', celesi: 'a' })).toBeNull();
  });

  const L = (t: string, o: Partial<LajmiIFigures> = {}): LajmiIFigures => ({ teksti: t, gabim: false, ...o });
  test('one after another; several books that came down are one number', () => {
    const a = L('«A» u shtua në raft.', { liber: true }), b = L('«B» nuk u shkarkua. Nuk ka internet.', { gabim: true }), c = L('«C» u shtua në raft.', { liber: true });
    expect(rreshtiILajmeve([])).toBeNull();
    expect(rreshtiILajmeve([a, b, c])).toEqual({ rreshti: { teksti: '2 libra u shtuan në raft.', poshte: '', vendi: null }, marre: [a, c] });
    expect(rreshtiILajmeve([b, a, c])!.marre).toEqual([b]);
    expect(rreshtiILajmeve([a])!.rreshti.teksti).toBe('«A» u shtua në raft.');
  });
  test('a long one: the first sentence large, the rest under it; a dot inside a title does not cut the title', () => {
    const r = rreshtiILajmeve([L('«Etika e Nikomakut» nuk u shkarkua. Nuk ka internet. Provo përsëri kur të jesh në linjë.', { gabim: true })])!.rreshti;
    expect(r).toEqual({ teksti: '«Etika e Nikomakut» nuk u shkarkua.', poshte: 'Nuk ka internet. Provo përsëri kur të jesh në linjë.', vendi: null });
    expect(rreshtiMeZe(r)).toBe('«Etika e Nikomakut» nuk u shkarkua. Nuk ka internet. Provo përsëri kur të jesh në linjë.');
    expect(rreshtiILajmeve([L('«Rreth punës. Një libër i vogël» nuk u shkarkua. Nuk ka internet tani.', { gabim: true })])!.rreshti.teksti).toBe('«Rreth punës. Një libër i vogël» nuk u shkarkua.');
  });
  test('a long title gets shorter, never what happened to the book, for the eye and for the ear', () => {
    const GJATE = 'On the Origin of Species By Means of Natural Selection: Or, the Preservation of Favoured Races in the Struggle for Life'; // 119 characters
    const SHKURT = '«On the Origin of Species By Means of…»';
    const thuhet = (l: LajmiIFigures) => { const r = rreshtiILajmeve([l])!.rreshti; expect(r.teksti.length).toBeLessThanOrEqual(GJATESIA_MAKS_NE_QIELL); return [r.teksti, rreshtiMeZe(r)]; };
    const njesoj = (t: string) => [t, t];
    expect(thuhet(lajmiIShkarkimit(gati(GJATE))!)).toEqual(njesoj(`${SHKURT} u shtua në raft.`));
    expect(thuhet(lajmiIShkarkimit(gati(GJATE, { vendi: { fusha: 'x', nendarja: 'y' }, vendosur: false }))!)).toEqual(njesoj(`${SHKURT} u shtua në raft, por nuk u vendos në plan.`));
    expect(thuhet(lajmiIShkarkimit({ lloji: 'gabim', celesi: 'a', titulli: GJATE, mesazhi: 'Nuk ka internet.' })!)).toEqual([`${SHKURT} nuk u shkarkua.`, `${SHKURT} nuk u shkarkua. Nuk ka internet.`]);
    // a title with quotes of its own, and the lines that come whole from other screens
    expect(thuhet(lajmiIShkarkimit(gati(`Rreth «Kanunit» ${'dhe zakonit '.repeat(12)}`))!)[0]).toMatch(/ u shtua në raft\.$/);
    for (const fundi of ['u shtua në raft.', 'është tashmë në raft.', 'është në raft, por nuk u vendos në plan.']) expect(thuhet(L(`«${GJATE}» ${fundi}`))).toEqual(njesoj(`${SHKURT} ${fundi}`));
    expect(thuhet(L(`Nuk u shtua «${'emër i gjatë '.repeat(12)}.pdf»: skedari është i dëmtuar.`, { gabim: true }))[1]).toMatch(/^Nuk u shtua «emër .*…»: skedari është i dëmtuar\.$/);
  });
});

describe('the stone says a condition as a condition', () => {
  const pika = (n: number, v: Vendi = 'zemra') => Array<Vendi>(n).fill(v);
  const teksti = (p: Vendi[]) => ariIFigures({ pikat: p, unaza: 0, damare: 0 })!.guri.teksti;
  test('one drop short and several', () => {
    expect(teksti(pika(16))).toBe('Ende ujë. Kristali vjen me pikën e 17-të: duhet edhe 1 pikë.');
    expect(teksti(pika(15))).toBe('Ende ujë. Kristali vjen me pikën e 17-të: duhen edhe 2 pika.');
  });
  test('no number of drops alone is promised to bring the diamond', () => {
    expect(teksti(pika(30))).toBe('Rubin. Diamanti kërkon të paktën 44 pika, afërsisht njësoj te katër vendet. Ke 30.');
    expect(teksti(pika(60))).toMatch(/^Rubin\. Diamanti vjen kur të katër vendet të jenë në ekuilibër\. Më pak bojë ka te \S+\.$/);
  });
});

test('the chosen name steps back while sentences circle, with no movement of its own when movement is reduced', () => {
  const ura = ndertoSkriptinURes();
  expect(/\.stage\.reading \.tag\[aria-pressed=\\*"true\\*"\] span\.w\{opacity:\.22\}/.test(ura)).toBe(true);
  expect(/prefers-reduced-motion:reduce\)\{[^}]*\.tag b,\.tag span\.w\{transition:none\}/.test(ura)).toBe(true);
});
