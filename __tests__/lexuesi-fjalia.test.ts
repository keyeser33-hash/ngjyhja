// "Gjithë fjalinë" (rule 132) and "Prit anët" (rule 131): the reading page's own plain functions, run as the page runs them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GJATESIA_MAKS_IDES } from '../src/kontrata/depo';
import { cilesimetPasNdryshimit, krijoPamjen, parsoMesazhin, rregulloCilesimet } from '../src/lexuesi/logjika';

/* eslint-disable @typescript-eslint/no-explicit-any */
const ngarko = (emri: string) => { const kutia: any = {}; new Function('window', readFileSync(join(__dirname, '..', `src/lexuesi/faqja/${emri}.js`), 'utf8'))(kutia); return kutia; };
const F = ngarko('fjalia').ngjFjalia, A = ngarko('anet').ngjAnet;

const fjalite = (s: string) => F.fjalite(s).map((f: number[]) => s.slice(f[0], f[1]));

describe('ku mbaron një fjali', () => {
  test.each([
    ['Erdhi vonë. Pastaj iku! Pse? Kush e di… Askush.', 5],
    ['Sende të ndryshme, p.sh. Tirana dhe z. Agim, znj. Drita e dr. Hoxha.', 1],
    ['Libri i M. Kadaresë u botua më 1970. Ai e lexoi.', 2],
    ['Në shek. XV dhe në faqen 3.5 ishin 12. vetë, etj. e të tjera.', 1],
    ['Ai tha: „Po.“ Pastaj heshti.', 2],
    ['«Eja!» tha ai. Ajo erdhi.', 2],
    ['1. Hapi i parë.', 1],
    // words cut short, some of them only before a number
    ['Autori e thotë këtë në f. 23 dhe në kap. 3 të librit, më dt. 12 mars, shih fig. 4.', 1],
    ['I took her to wife, Sept. 1, 1730, and Rev. William Lee saw Capt. Smith, Messrs. Brown and No. 5, e.g. Gen. Lee.', 1],
    ['Shih kap. III të librit. Pastaj ik.', 2],
    ['See vols. IV and V, and ch. I of the book. He said no. I had to go.', 3],
    ['Mezi e kap. I hedh një sy. Shih kap. I, f. 12. Lexo kap. I dhe II, ose (kap. I).', 4],
    ['Kjo ishte art. Vëllai i tij u zemërua. Ai tha no. Lëre fare!', 4],
    ['Was it so? No. He left at once. He came in Dec. He left in May.', 5],
    ['Ajo ishte një vepër art. Ai ra në hon. Mori një gen. Pastaj iku, etj. Fund.', 5],
  ])('%s', (s, sa) => { expect(fjalite(s)).toHaveLength(sa); });
  test('a quotation mark stays with its sentence', () => { expect(fjalite('Ai tha: „Po.“ Pastaj heshti.')[0]).toBe('Ai tha: „Po.“'); });
  test('without Intl.Segmenter the same sentences are found', () => {
    const s = 'Sende, p.sh. këto. Erdhi z. Agim? Po… Mirë.', me = fjalite(s), I = (Intl as any).Segmenter;
    (Intl as any).Segmenter = undefined;
    try { expect(fjalite(s)).toEqual(me); } finally { (Intl as any).Segmenter = I; }
  });
  test('one sentence only; shorter when words of it are outside; the full stop alone does not count', () => {
    const s = 'Një dy tre. Katër pesë.';
    expect(F.fjalia(s, 4, 6)).toMatchObject({ nga: 0, te: 11, shkurter: true });
    expect(F.fjalia(s, 0, 10)).toMatchObject({ shkurter: false });
    expect(F.fjalia(s, 4, 17)).toBeNull();
    expect(F.fjalia(s, 3, 4)).toBeNull();
    expect(F.MAKS).toBe(GJATESIA_MAKS_IDES);
  });
});

/** A PDF page as pdf.js gives it: one item a line, 15 points apart; '>' indents. */
function faqe(rreshtat: string[], koka = 'Udhëtimi', numri = '7') {
  const it = (str: string, x: number, y: number, height = 11) => ({ str, transform: [height, 0, 0, height, x, y], width: str.length * 5, height, hasEOL: true });
  return [it(koka, 100, 800, 9), ...rreshtat.map((t, i) => it(t.replace(/^>/, ''), t.startsWith('>') ? 118 : 100, 740 - 15 * i)), it(numri, 250, 50, 9)];
}
const blloqe = (items: any[]) => F.blloqet(F.trupi(F.rreshtat(items), []));
function kerko(ketu: any[], fjala: string, para?: any[], pas?: any[]) {
  const i = ketu.findIndex((x) => x.str.includes(fjala)), o = ketu[i].str.indexOf(fjala);
  return F.fjaliaPdf(blloqe(ketu), (k: number) => (k === i ? [o, o + fjala.length] : null), para ? blloqe(para) : null, pas ? blloqe(pas) : null);
}

describe('fjalia te një PDF', () => {
  const nje = faqe(['Para pak kohe u nisëm nga qyteti ynë i vogël dhe i qetë.', 'Kur dielli perëndoi mbi kodra, era filloi të fry-', 'nte fort dhe ne vendosëm të qëndronim aty deri']);
  const dy = faqe(['në mëngjes, siç kishim bërë edhe herën tjetër më parë.', 'Të nesërmen u nisëm herët.'], 'Udhëtimi', '8');
  test('a word broken at the end of a line is joined; running head and page number stay out', () => {
    expect(kerko(nje, 'dielli')).toMatchObject({ teksti: 'Kur dielli perëndoi mbi kodra, era filloi të frynte fort dhe ne vendosëm të qëndronim aty deri', vazhdon: null, shkurter: true });
  });
  test('it goes on to the next page, and can have begun on the page before', () => {
    const e = 'Kur dielli perëndoi mbi kodra, era filloi të frynte fort dhe ne vendosëm të qëndronim aty deri në mëngjes, siç kishim bërë edhe herën tjetër më parë.';
    expect(kerko(nje, 'dielli', undefined, dy)).toMatchObject({ teksti: e, vazhdon: 'pas' });
    expect(kerko(dy, 'kishim', nje)).toMatchObject({ teksti: e, vazhdon: 'para' });
  });
  test('a new paragraph on the next page is not pulled in', () => {
    expect(kerko(nje, 'dielli', undefined, faqe(['>Kapitull tjetër nis këtu dhe vazhdon gjatë', 'në rreshtin e dytë.', 'Pastaj ka edhe.', 'Dhe tjetër.', 'Fund.']))!.vazhdon).toBeNull();
  });
  test('running on beyond the next page: no half sentence is offered', () => {
    expect(kerko(nje, 'dielli', undefined, faqe(['në mëngjes dhe më tej pa asnjë pikë']))).toBeNull();
  });
  test('a sentence longer than an idea may be is not offered', () => {
    expect(kerko(faqe([`fillim ${'shumë '.repeat(200)}fund.`]), 'fillim')).toBeNull();
  });
});

describe('prit anët', () => {
  function figura(w: number, h: number, kutite: number[][], fonu = 255) {
    const d = new Uint8ClampedArray(w * h * 4).fill(fonu);
    for (const [x0, y0, x1, y1] of kutite) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) d.fill(0, 4 * (y * w + x), 4 * (y * w + x) + 3);
    return d;
  }
  test('the box of what is printed; a speck does not count; an empty page has none', () => {
    expect(A.kutia(figura(100, 100, [[20, 10, 80, 90], [2, 2, 3, 3]]), 100, 100)).toEqual({ x0: 0.2, y0: 0.1, x1: 0.8, y1: 0.9 });
    expect(A.kutia(figura(10, 10, []), 10, 10)).toBeNull();
  });
  test('a scan with dark edges stays whole', () => {
    const k = A.kutia(figura(100, 100, [[0, 0, 4, 100], [96, 0, 100, 100], [30, 30, 60, 60]]), 100, 100);
    expect(A.eFaqes(k)).toBe(1);
  });
  test('one factor for the book, at most 2, less for a wider page, nothing cut', () => {
    const ngushte = { x0: 0.2, x1: 0.8 }, gjere = { x0: 0.05, x1: 0.95 };
    expect(A.eLibrit([ngushte, ngushte, gjere, null])).toBeCloseTo(1 / 0.63, 5);
    expect(A.eFaqes(gjere)).toBeCloseTo(1 / 0.93, 5);
    expect(A.eFaqes({ x0: 0.4, x1: 0.5 })).toBe(2);
    const gj = 344 * A.eFaqes(ngushte), nga = A.fillimi(ngushte, gj, 360);
    expect(nga).toBeLessThanOrEqual(0.2 * gj);
    expect(nga + 360).toBeGreaterThanOrEqual(0.8 * gj);
    expect(A.mostrat(1, 3)).toEqual([1, 2, 3]);
  });
  test('the setting survives being read and changed; off is absent', () => {
    const c = { tema: 'krem', madhesiaShkronjave: 100, zmadhimiPdf: 100, pritAnet: true } as const;
    expect(rregulloCilesimet(c).pritAnet).toBe(true);
    expect(cilesimetPasNdryshimit(c, { tema: 'erret' }).pritAnet).toBe(true);
    expect(cilesimetPasNdryshimit(c, { pritAnet: undefined })).not.toHaveProperty('pritAnet');
    expect(krijoPamjen(c, false).pritAnet).toBe(true);
  });
});

test('the page\'s new words are checked at the door', () => {
  const m = { t: 'zgjedhja', teksti: 'a', faqja: 1, cfi: null };
  expect(parsoMesazhin({ ...m, fjalia: true, vazhdon: 'pas' })).toMatchObject({ fjalia: true, vazhdon: 'pas' });
  expect(parsoMesazhin({ ...m, fjalia: 'po', vazhdon: 'diku' })).toEqual({ t: 'zgjedhja', teksti: 'a', faqja: 1, cfi: null });
});

test('the built page lets no stylesheet in from anywhere: the book\'s own are put in as text', () => {
  const html = readFileSync(join(__dirname, '..', 'assets/lexuesi/lexuesi.html'), 'utf8');
  expect(html).toContain("style-src 'unsafe-inline';");
  for (const s of ['fjalia', 'anet', 'stilet']) expect(html.includes(readFileSync(join(__dirname, '..', `src/lexuesi/faqja/${s}.js`), 'utf8').trim())).toBe(true);
});
