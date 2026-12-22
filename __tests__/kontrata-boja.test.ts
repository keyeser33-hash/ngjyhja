// The ink and the stone (src/kontrata/boja.ts, rule 104). The scene's own rule is taken out of its page and run on the same lists, so the day it
// changes this test says that the app's twin of it must change too.
/// <reference types="node" />
import { readFileSync } from 'fs';
import { join } from 'path';
import { PIKAT_MAKS, PIKA_PER_DIAMANTIN, PIKA_PER_KRISTALIN, PIKA_PER_NGJYREN, bojaESkenes, guriNgaPikat, pikatESkenes, type Guri } from '../src/kontrata/boja';
import { KODI_VENDIT } from '../src/bota/ura';
import type { Vendi } from '../src/kontrata/mesazhet';

const V: Vendi[] = ['koka', 'zemra', 'barku', 'duart'];
const SKENA = readFileSync(join(__dirname, '..', 'assets', 'skena', 'ngjyhja-bota.html'), 'utf8');

/** The scene's own count of ideas up to its first book, worked out as the scene does it: the number its rule uses, not the one its sentence says. */
const FIRSTBOOK = (() => {
  const idete = SKENA.match(/^const IDEAS = \[[\s\S]*?^\];/m)![0], rregulli = SKENA.match(/FIRSTBOOK = (IDEAS\.reduce\(.*?, 0\))/)![1];
  return new Function(`${idete}; return ${rregulli};`)() as number;
})();

/** The scene's `earned()`, as it stands in its page, told only what it asks for: the drops in order (no sample ones: `count` is 0). */
function guriISkenes(pikat: Vendi[]): string {
  const kodi = SKENA.match(/function earned\(\) \{[\s\S]*?\n\}/)![0];
  const libriPare = FIRSTBOOK;
  const f = new Function('mine', 'count', 'FIRSTBOOK', 'dropped', 'GEMOF', 'REG', `${kodi}; return earned();`);
  const mine = pikat.map((v) => ({ reg: KODI_VENDIT[v] }));
  return (f(mine, 0, libriPare, () => mine, { K: 'f', Z: 'r', B: 't', D: 's' }, { K: { miss: '' }, Z: { miss: '' }, B: { miss: '' }, D: { miss: '' } }) as { m: string }).m;
}
const siSkena = (g: Guri): string => (g.lloji === 'pa' ? 'q' : g.lloji === 'kristal' ? 'k' : g.lloji === 'diamant' ? 'd' : { koka: 'f', zemra: 'r', barku: 't', duart: 's' }[g.vendi]);

/** Repeatable lists: a small generator with a seed, and a weight for each place so that some lists lean to one side. */
function lista(fara: number, n: number): Vendi[] {
  let x = fara * 7919 + 17;
  const r = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const peshat = V.map(() => 0.05 + r() ** 2), shuma = peshat.reduce((a, b) => a + b);
  return Array.from({ length: n }, () => { let k = r() * shuma; return V.find((_, i) => (k -= peshat[i]) <= 0) ?? 'duart'; });
}

describe('guriNgaPikat is the scene\'s own rule', () => {
  test('the scene still gives the same letters to the same stones, and says seventeen', () => {
    expect(SKENA).toContain("GEMOF = { K: 'f', Z: 'r', B: 't', D: 's' }");
    expect(FIRSTBOOK).toBe(PIKA_PER_KRISTALIN);
    expect(SKENA).toContain(`Kristal pas ${PIKA_PER_KRISTALIN} ideve`);
    expect(SKENA).toContain(`n >= ${PIKA_PER_NGJYREN} && by[top] / n >= .34`);
    expect(SKENA).toContain(`n >= ${PIKA_PER_DIAMANTIN} && by[low] / n >= .18`);
    expect(SKENA).toContain(`mine.length > ${PIKAT_MAKS}`);
  });
  test('on three hundred lists of every length the two agree', () => {
    const pare = new Set<string>();
    for (let k = 0; k < 300; k++) {
      const p = lista(k, k % (PIKAT_MAKS + 1)), s = siSkena(guriNgaPikat(p));
      expect([k, s]).toEqual([k, guriISkenes(p)]);
      pare.add(s);
    }
    for (let n = 0; n <= PIKAT_MAKS; n++) { const p = V.flatMap((_, i) => (i ? [] : Array.from({ length: n }, (__, j) => V[j % 4]))); expect(siSkena(guriNgaPikat(p))).toBe(guriISkenes(p)); pare.add(siSkena(guriNgaPikat(p))); }
    expect([...pare].sort()).toEqual(['d', 'f', 'k', 'q', 'r', 's', 't']); // every stone came up
  });
});

describe('pikatESkenes', () => {
  test('one idea is one drop, in order, up to the last stone: the crystal comes with the seventeenth, also in one place alone', () => {
    const p = lista(3, PIKA_PER_DIAMANTIN);
    expect(pikatESkenes(p)).toEqual(p);
    for (const v of V) {
      expect(guriNgaPikat(pikatESkenes(Array(16).fill(v)))).toEqual({ lloji: 'pa' });
      expect(guriNgaPikat(pikatESkenes(Array(17).fill(v)))).toEqual({ lloji: 'kristal' });
    }
  });
  test('the scene always shows the stone the reader has earned, and has room for every drop and every place', () => {
    for (let k = 0; k < 300; k++) {
      const p = k % 3 === 0 ? [...lista(k, 44 + (k % 20)), ...lista(k + 1000, 700)] : lista(k, 45 + ((k * 13) % 500)); // some readers change after the last stone
      const d = pikatESkenes(p);
      expect([k, guriNgaPikat(d)]).toEqual([k, guriNgaPikat(p)]);
      expect([k, guriISkenes(d)]).toEqual([k, siSkena(guriNgaPikat(p))]);
      expect(d.length).toBeLessThanOrEqual(PIKAT_MAKS);
      for (const v of V) if (p.includes(v)) expect(d).toContain(v);
    }
  });
  test('new ink never takes away ink that was seen, but for a stone or a first drop the body could not show otherwise', () => {
    let nderrime = 0;
    for (let k = 0; k < 20; k++) {
      const p = lista(k, 700);
      let para = pikatESkenes([]), kepaku = 0;
      for (let n = 1; n <= p.length; n += n < 80 ? 1 : 37) {
        const tani = pikatESkenes(p.slice(0, n));
        expect(tani.length).toBeGreaterThanOrEqual(kepaku); // the body never gets less
        if (tani.slice(0, para.length).join() !== para.join()) { nderrime++; expect(n).toBeGreaterThan(PIKA_PER_DIAMANTIN); }
        para = tani; kepaku = tani.length;
      }
      expect(para.length).toBeGreaterThanOrEqual(PIKAT_MAKS - 2); // years of reading fill the body
    }
    expect(nderrime).toBeLessThanOrEqual(30); // about once in seven hundred drops for each of twenty readers
  });
  test('a body drawn again has the reader\'s own proportions', () => {
    const d = pikatESkenes([...Array<Vendi>(44).fill('koka'), ...Array<Vendi>(300).fill('barku')]); // Barku overtook Koka at the 89th
    expect(guriNgaPikat(d)).toEqual({ lloji: 'ngjyre', vendi: 'barku' });
    expect(d.filter((v) => v === 'barku').length).toBeGreaterThan(d.filter((v) => v === 'koka').length);
    const b = pikatESkenes([...Array<Vendi>(32).fill('koka'), ...(['zemra', 'barku', 'duart'] as const).flatMap((v) => Array<Vendi>(4).fill(v)), ...Array.from({ length: 4000 }, (_, i) => V[i % 4])]);
    expect(guriNgaPikat(b)).toEqual({ lloji: 'diamant' });
    for (const v of V) expect(b.filter((x) => x === v).length).toBeGreaterThanOrEqual(8);
  });
  test('a drop says whether it is in the body as itself', () => {
    const p = lista(5, 44);
    expect(bojaESkenes(p).mbetet.every(Boolean)).toBe(true);
    const { pikat, mbetet } = bojaESkenes([...Array<Vendi>(45).fill('koka'), 'duart']); // no room yet after the 44th, but a place's first drop always gets in
    expect([mbetet.at(-2), mbetet.at(-1), pikat.length]).toEqual([false, true, 45]);
  });
});
