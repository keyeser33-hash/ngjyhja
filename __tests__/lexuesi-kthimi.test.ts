// The way back after a jump, the list of chapters (rule 117) and what the page may say about them: the pure half.
import type { Pozicioni } from '../src/kontrata/modeli';
import { KTHESA_ME_BUTON, KTHESA_PER_LEXIM, nisKercimin, pasVendit, tekstiIKthimit, type Kthimi } from '../src/lexuesi/kthimi';
import { cilaMbyllet, mesazhiShko, parsoMesazhin, vendiIKeshilles, type Kapitulli, type LlojiIKercimit } from '../src/lexuesi/logjika';
import { RRESHTA_MAKS, mesazhiPerNumrin, rreshtatEPermbajtjes } from '../src/lexuesi/permbajtja';

const pdf = (faqja: number): Pozicioni => ({ liberId: 'L', faqja, cfi: null, perqind: faqja / 100, ndryshuar: '2026-12-23T10:00:00.000Z' }) as Pozicioni;
const epub = (cfi: string, perqind = 0.1): Pozicioni => ({ liberId: 'L', faqja: null, cfi, perqind, ndryshuar: '2026-12-23T10:00:00.000Z' }) as Pozicioni;

/** Plays reports one after another, as the screen does: what is saved at the end, and the way back that stands. */
function luaj(para: Pozicioni | null, ngjarjet: { pz: Pozicioni; kercim?: LlojiIKercimit; fillestar?: boolean }[], k0: Kthimi | null = null) {
  let k = k0, vend = para;
  const gjurma: [string | number | null, boolean][] = []; // [the saved place, is the button there]
  for (const n of ngjarjet) {
    const r = pasVendit(k, vend, n);
    k = r.kthimi;
    if (r.lexim) vend = n.pz;
    gjurma.push([vend ? (vend.faqja ?? vend.cfi) : null, !!k?.vendi]);
  }
  return { k, vend, gjurma };
}

describe('kthimi te vendi pas një kërcimi', () => {
  test('reading on is reading: no jump, no button, every place is the place', () => {
    expect(luaj(pdf(7), [{ pz: pdf(8) }, { pz: pdf(9) }]).gjurma).toEqual([[8, false], [9, false]]);
  });
  test('a note: the old place stays saved while the reader looks, also over a page or two of notes', () => {
    expect(luaj(pdf(7), [{ pz: pdf(90), kercim: 'shiko' }, { pz: pdf(91) }, { pz: pdf(92) }]).gjurma).toEqual([[7, true], [7, true], [7, true]]);
  });
  test('three pages turned after a look: they are reading there, and the button leaves', () => {
    expect(KTHESA_PER_LEXIM.shiko).toBe(3);
    expect(luaj(pdf(7), [{ pz: pdf(90), kercim: 'shiko' }, { pz: pdf(91) }, { pz: pdf(92) }, { pz: pdf(93) }, { pz: pdf(94) }]).gjurma.slice(-2)).toEqual([[93, false], [94, false]]);
  });
  test('a chapter: the first page turned there is the place; the way back stays a little longer', () => {
    const r = luaj(pdf(7), [{ pz: pdf(50), kercim: 'shko' }, { pz: pdf(51) }, { pz: pdf(52) }, { pz: pdf(53) }]);
    expect(r.gjurma).toEqual([[7, true], [51, true], [52, true], [53, false]]);
    expect(KTHESA_ME_BUTON).toBe(3);
  });
  test('the way back: the old place, and nothing more to go back to', () => {
    expect(luaj(pdf(7), [{ pz: pdf(90), kercim: 'shiko' }, { pz: pdf(7), kercim: 'kthim' }]).gjurma).toEqual([[7, true], [7, false]]);
  });
  test('a note leads back by its own link: the same end as the button', () => {
    expect(luaj(epub('K1'), [{ pz: epub('K9'), kercim: 'shiko' }, { pz: epub('K1'), kercim: 'shiko' }]).gjurma).toEqual([['K1', true], ['K1', false]]);
    expect(luaj(epub('K1'), [{ pz: epub('K9'), kercim: 'shiko' }, { pz: epub('K1') }]).gjurma).toEqual([['K1', true], ['K1', false]]); // paged back by hand
  });
  test('a jump from a jump: the place is still the first one; from a place already read, it is that one', () => {
    expect(luaj(pdf(7), [{ pz: pdf(90), kercim: 'shiko' }, { pz: pdf(40), kercim: 'shko' }]).k?.vendi?.faqja).toBe(7);
    expect(luaj(pdf(7), [{ pz: pdf(50), kercim: 'shko' }, { pz: pdf(51) }, { pz: pdf(90), kercim: 'shiko' }]).k?.vendi?.faqja).toBe(51);
  });
  test('the exact percent of the same page, arriving later, is no page turn', () => {
    const r = luaj(epub('K1'), [{ pz: epub('K9', 0.8), kercim: 'shko' }, { pz: epub('K9', 0.83) }]);
    expect(r.gjurma).toEqual([['K1', true], ['K1', true]]);
    expect(r.k?.kthesa).toBe(0);
  });
  test('opened at an idea: a jump from the saved place; without one there is no button, and nothing is saved until they read on', () => {
    expect(luaj(null, [{ pz: pdf(30), fillestar: true }, { pz: pdf(31) }, { pz: pdf(12), kercim: 'kthim' }], nisKercimin(pdf(12))).gjurma).toEqual([[null, true], [null, true], [12, false]]);
    expect(luaj(null, [{ pz: pdf(30), fillestar: true }, { pz: pdf(31) }, { pz: pdf(32) }, { pz: pdf(33) }], nisKercimin(null)).gjurma).toEqual([[null, false], [null, false], [null, false], [33, false]]);
  });
  test('opened at an idea that is on the saved page: no button that leads to where they are', () => {
    expect(pasVendit(nisKercimin(pdf(12)), null, { pz: pdf(12), fillestar: true }).kthimi).toBeNull();
  });
  test('the words of the button', () => {
    expect(tekstiIKthimit({ faqja: 42, perqind: 0.4 }, 0.4)).toBe('Kthehu te faqja 42');
    expect(tekstiIKthimit({ faqja: null, perqind: 0.07 }, 0.9)).toBe('Kthehu te 7%');
    expect(tekstiIKthimit({ faqja: null, perqind: 0.07 }, 0.072)).toBe('Kthehu ku ishe');
    expect(tekstiIKthimit({ faqja: null, perqind: 0.07 }, null)).toBe('Kthehu te 7%');
  });
});

describe('përmbajtja', () => {
  const k = (titulli: string, niveli = 0, faqja: number | null = null): Kapitulli => ({ titulli, niveli, faqja });
  test('the rows keep the page\'s own numbers, and the chapter on the screen is marked', () => {
    expect(rreshtatEPermbajtjes([k('Një', 0, 1), k('Dy', 1, 9)], 1)).toEqual([{ nr: 0, titulli: 'Një', niveli: 0, faqja: 1, tani: false }, { nr: 1, titulli: 'Dy', niveli: 1, faqja: 9, tani: true }]);
    expect(rreshtatEPermbajtjes([k('Një')], null)[0].tani).toBe(false);
    expect(rreshtatEPermbajtjes([], null)).toEqual([]);
  });
  test('too many rows: the outer levels alone, and the mark on the chapter that holds the place', () => {
    const lista = Array.from({ length: 30 }, (_, i) => [k(`K${i}`), ...Array.from({ length: 20 }, (__, j) => k(`${i}.${j}`, 1))]).flat();
    const r = rreshtatEPermbajtjes(lista, 2 * 21 + 5);
    expect(lista.length).toBeGreaterThan(RRESHTA_MAKS);
    expect(r).toHaveLength(30);
    expect(r.filter((x) => x.tani).map((x) => [x.titulli, x.nr])).toEqual([['K2', 42]]);
  });
  test('a typed number: a page or a percent; past the end is the end; anything else leads nowhere', () => {
    expect(mesazhiPerNumrin('42', 'pdf', 300)).toEqual({ t: 'shko', si: 'shko', faqja: 42 });
    expect(mesazhiPerNumrin('999', 'pdf', 300)).toEqual({ t: 'shko', si: 'shko', faqja: 300 });
    expect(mesazhiPerNumrin(' 7% ', 'epub', null)).toEqual({ t: 'shko', si: 'shko', perqind: 0.07 });
    expect(mesazhiPerNumrin('140', 'epub', null)).toEqual({ t: 'shko', si: 'shko', perqind: 1 });
    expect(mesazhiPerNumrin('0', 'epub', null)).toEqual({ t: 'shko', si: 'shko', perqind: 0 });
    for (const x of ['', ' ', '0', '-3', 'pesë', '4 5']) expect(mesazhiPerNumrin(x, 'pdf', 300)).toBeNull();
  });
});

describe('këshilla për vendet (rregulli 119)', () => {
  const p = { lartesia: 600, pilula: { top: 180 }, lartesiaPilules: 72, lartesiaKeshilles: 100 };
  test('at the bottom; at the top when the sentence or the pill is low; nowhere when both ends are taken', () => {
    expect(vendiIKeshilles({ ...p, kuti: { x: 0, y: 100, w: 90, h: 50 } })).toBe(600 - 8 - 100);
    expect(vendiIKeshilles({ ...p, pilula: { top: 400 }, kuti: { x: 0, y: 500, w: 90, h: 50 } })).toBe(8);
    expect(vendiIKeshilles({ ...p, pilula: { top: 510 }, kuti: null })).toBe(8); // the pill waits at the bottom
    expect(vendiIKeshilles({ ...p, lartesia: 300, kuti: { x: 0, y: 20, w: 90, h: 130 } })).toBeNull();
    expect(vendiIKeshilles({ ...p, kuti: { x: 0, y: 20, w: 90, h: 500 }, pilula: { top: 500 } })).toBeNull();
  });
});

describe('mesazhet e reja të faqes', () => {
  test('the list comes in whole; a broken one is an empty one, so the sheet never waits for it', () => {
    expect(parsoMesazhin('{"t":"permbajtja","lista":[{"t":"Një","n":0,"f":3},{"t":"Dy","n":1,"f":null}],"tani":1}'))
      .toEqual({ t: 'permbajtja', lista: [{ titulli: 'Një', niveli: 0, faqja: 3 }, { titulli: 'Dy', niveli: 1, faqja: null }], tani: 1 });
    expect(parsoMesazhin('{"t":"permbajtja","lista":[],"tani":-1}')).toEqual({ t: 'permbajtja', lista: [], tani: null });
    for (const x of ['{"t":"permbajtja"}', '{"t":"permbajtja","lista":[{"n":0}],"tani":0}']) expect(parsoMesazhin(x)).toEqual({ t: 'permbajtja', lista: [], tani: null });
  });
  test('a place says whether it comes from a jump; an unknown word is no jump', () => {
    const m = (kercim: unknown) => parsoMesazhin(JSON.stringify({ t: 'pozicioni', lloji: 'pdf', faqja: 3, cfi: null, perqind: 0.1, faqeGjithsej: 9, kercim }));
    expect(m('shiko')).toMatchObject({ kercim: 'shiko' });
    expect(m('kthim')).toMatchObject({ kercim: 'kthim' });
    expect(m('tjeter')).not.toHaveProperty('kercim');
    expect(parsoMesazhin('{"t":"prekje"}')).toEqual({ t: 'prekje' });
  });
  test('a jump says why; the contents sheet closes before what lies under it', () => {
    expect(mesazhiShko({ faqja: 7, cfi: null })).toEqual({ t: 'shko', si: 'shiko', faqja: 7 });
    expect(mesazhiShko({ faqja: null, cfi: 'c' }, 'kthim')).toEqual({ t: 'shko', si: 'kthim', cfi: 'c' });
    expect(cilaMbyllet({ shenimi: false, idete: false, permbajtja: true, shiriti: true, paneli: true })).toBe('permbajtja');
  });
});
