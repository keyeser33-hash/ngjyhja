import { GJERESIA_ANES, gjeometria, priten, type Drejtkendesh, type Drejtimi } from '../src/bota/gjeometria';
import { HAPESIRA, PREKJA_MIN } from '../src/kontrata/tema';

const MASAT: Array<[number, number]> = [
  [360, 740],
  [360, 640],
  [412, 915],
  [412, 820],
];

const DREJTIMET: Drejtimi[] = ['perpara', 'majtas', 'pas', 'djathtas'];

function brenda(a: Drejtkendesh, w: number, h: number): boolean {
  return a.x >= 0 && a.y >= 0 && a.x + a.w <= w && a.y + a.h <= h;
}

describe.each(MASAT)('home layout at %dx%d', (w, h) => {
  const g = gjeometria(w, h);

  test('no two side buttons overlap', () => {
    for (let i = 0; i < DREJTIMET.length; i++) {
      for (let j = i + 1; j < DREJTIMET.length; j++) {
        const a = g.butonat[DREJTIMET[i]];
        const b = g.butonat[DREJTIMET[j]];
        expect([DREJTIMET[i], DREJTIMET[j], priten(a, b)]).toEqual([DREJTIMET[i], DREJTIMET[j], false]);
      }
    }
  });

  test('no side button overlaps the bottom card', () => {
    for (const d of DREJTIMET) {
      expect([d, priten(g.butonat[d], g.karta)]).toEqual([d, false]);
    }
  });

  test('no side button covers the figure (head and torso, legs)', () => {
    for (const d of DREJTIMET) {
      for (const f of g.figura) {
        expect([d, priten(g.butonat[d], f)]).toEqual([d, false]);
      }
    }
  });

  test('every side button sits fully on the screen, away from its edges', () => {
    for (const d of DREJTIMET) {
      expect([d, brenda(g.butonat[d], w, h)]).toEqual([d, true]);
    }
    expect(brenda(g.karta, w, h)).toBe(true);
  });

  test('every side button is at least 48 px in both directions', () => {
    for (const d of DREJTIMET) {
      expect(g.butonat[d].w).toBeGreaterThanOrEqual(PREKJA_MIN);
      expect(g.butonat[d].h).toBeGreaterThanOrEqual(PREKJA_MIN);
    }
  });

  test('"Rruga" (behind) never touches the card: there is a gap above the card', () => {
    const rruga = g.butonat.pas;
    expect(rruga.y + rruga.h).toBeLessThan(g.karta.y);
  });

  test('Sot is in front, above Rruga; Thesari on the left, Biblioteka on the right', () => {
    const cx = w / 2;
    expect(g.butonat.majtas.x + g.butonat.majtas.w).toBeLessThan(cx);
    expect(g.butonat.djathtas.x).toBeGreaterThan(cx);
    expect(g.butonat.perpara.y + g.butonat.perpara.h).toBeLessThan(g.butonat.pas.y);
    expect(g.butonat.perpara.w).toBe(GJERESIA_ANES);
  });

  test('the card keeps the side margins of the spacing scale and sits at the bottom', () => {
    expect(g.karta.x).toBe(HAPESIRA.l);
    expect(g.karta.w).toBe(w - 2 * HAPESIRA.l);
    expect(g.karta.y + g.karta.h).toBe(h - HAPESIRA.m);
  });
});

describe('priten (rectangle overlap)', () => {
  const kuti = (x: number, y: number, w: number, h: number): Drejtkendesh => ({ x, y, w, h });

  test('overlapping rectangles overlap', () => {
    expect(priten(kuti(0, 0, 10, 10), kuti(5, 5, 10, 10))).toBe(true);
  });

  test('rectangles that only share an edge do not overlap', () => {
    expect(priten(kuti(0, 0, 10, 10), kuti(10, 0, 10, 10))).toBe(false);
    expect(priten(kuti(0, 0, 10, 10), kuti(0, 10, 10, 10))).toBe(false);
  });

  test('separate rectangles do not overlap', () => {
    expect(priten(kuti(0, 0, 10, 10), kuti(50, 50, 5, 5))).toBe(false);
  });
});

describe.each([
  [360, 740],
  [390, 844],
  [412, 915],
])('side buttons at %dx%d', (w, h) => {
  const g = gjeometria(w, h);

  test('Thesari (left) and Biblioteka (right) sit at the same height', () => {
    expect(g.butonat.majtas.y).toBe(g.butonat.djathtas.y);
    expect(g.butonat.majtas.h).toBe(g.butonat.djathtas.h);
  });

  test('the four side buttons do not overlap each other', () => {
    const lista = DREJTIMET.map((d) => [d, g.butonat[d]] as const);
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        expect([lista[i][0], lista[j][0], priten(lista[i][1], lista[j][1])]).toEqual([lista[i][0], lista[j][0], false]);
      }
    }
  });
});

// Sweep over the phone sizes the app meets: widths 320..412 (step 4), heights 480..915 (step 15), diagnostics line shut and open.
// `g.figura[0]` is the head and torso box: the module returns its boxes in the result (it exports no separate constants for them),
// so the sweep checks against what it returns. The legs box (`g.figura[1]`) is not checked: the module's own comment lets the back
// button cover the stone on short screens, and the rule in the task is head and torso only.
describe('home layout sweep, every size from 320x480 to 412x915', () => {
  const sizes: Array<[number, number]> = [];
  for (let w = 320; w <= 412; w += 4) for (let h = 480; h <= 915; h += 15) sizes.push([w, h]);

  const names = [...DREJTIMET, 'karta'] as const;

  function rectOf(g: ReturnType<typeof gjeometria>, name: (typeof names)[number]): Drejtkendesh {
    return name === 'karta' ? g.karta : g.butonat[name];
  }

  function problemsFor(w: number, h: number, diag: boolean): string[] {
    const g = gjeometria(w, h, diag);
    const problems: string[] = [];
    const tag = `${w}x${h} diag=${diag}`;
    for (let i = 0; i < names.length; i++) {
      const a = names[i];
      const ra = rectOf(g, a);
      if (!brenda(ra, w, h)) problems.push(`${tag}: ${a} leaves the screen ${JSON.stringify(ra)}`);
      for (let j = i + 1; j < names.length; j++) {
        const b = names[j];
        if (priten(ra, rectOf(g, b))) problems.push(`${tag}: ${a} overlaps ${b}`);
      }
      if (a !== 'karta') {
        if (priten(ra, g.figura[0])) problems.push(`${tag}: ${a} covers the head and torso box`);
      }
    }
    return problems;
  }

  test('no button overlaps another button or the card, nothing leaves the screen, and no button covers the head and torso (diagnostics shut)', () => {
    const problems = sizes.flatMap(([w, h]) => problemsFor(w, h, false));
    expect(problems).toEqual([]);
  });

  test('the same holds with the diagnostics line open', () => {
    const problems = sizes.flatMap(([w, h]) => problemsFor(w, h, true));
    expect(problems).toEqual([]);
  });
});
