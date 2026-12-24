// What the app counts on inside the scene's own file since its edits with the owner's yes (22 and 24 Dec 2026, rules 3, 110 to 115 and 143): the
// rings of the books, the posture of each state, ink that only grows, and that the names and the light follow a bowed head. The scene itself is looked at in a browser.
import { readFileSync } from 'fs';
import { join } from 'path';
import { CELESAT } from '../src/bota/ura';
import { PIKAT_MAKS } from '../src/kontrata/boja';
import { PIKA_QE_BIEN, UNAZAT_MAKS } from '../src/kontrata/figura';

const SKENA = readFileSync(join(__dirname, '..', 'assets', 'skena', 'ngjyhja-bota.html'), 'utf8');
const nje = (r: RegExp): RegExpExecArray => { const m = r.exec(SKENA); if (!m) throw new Error(`not in the scene: ${r}`); return m; };

test('the number of finished books: a control of the page, kept under the key the bridge writes, as many as the app sends', () => {
  expect(SKENA.match(/<input type="hidden" id="books"/g)).toHaveLength(1);
  expect(SKENA).toContain(`localStorage.getItem('${CELESAT.unaza}')`);
  expect(SKENA).toContain(`localStorage.setItem('${CELESAT.unaza}'`);
  expect(Number(nje(/bookN = clamp\(Math\.floor\(Number\(n\)\) \|\| 0, 0, (\d+)\)/)[1])).toBe(UNAZAT_MAKS);
  expect(Number(nje(/ki=clamp\(floor\(k\+\.5\),0\.,(\d+)\.\)/)[1])).toBe(UNAZAT_MAKS - 1);
});

test('each state holds the body its own way, and only an idea brings steam', () => {
  const qendrimi = Function(`return ${nje(/const WNOD = (\{[^}]*\})/)[1]}`)() as Record<string, number>;
  const temp = Function(`return ${nje(/const WTEMP = (\{[^}]*\})/)[1]}`)() as Record<string, number>;
  expect(qendrimi.away).toBeGreaterThan(qendrimi.reading);
  expect(qendrimi.reading).toBeGreaterThan(qendrimi.today);
  expect(qendrimi.idea).toBeLessThan(qendrimi.today);
  expect(temp).toEqual({ today: 0, reading: 0, idea: 1, away: -1, done: 0 });
});

test('the page finds a point of the bowed body where the glass draws it: `bowed` is the way back of `rest`', () => {
  const trupi = nje(/function bowed\(p\) \{[\s\S]*?\n\}/)[0];
  const bowed = (nod: number, p: number[]) => Function('md', 'clamp', 'p', `${trupi}; return bowed(p);`)({ nod }, (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), p) as number[];
  // The shader's own two turns, with the numbers it has: a drawn point -> the point of the body at rest.
  const kthesat = [...SKENA.matchAll(/o=turn\(o,vec2\(([-.\d]+),([-.\d]+)\),uNod(?:\*([.\d]+))?\*smoothstep\(([.\d]+),([.\d]+),o\.y\)\);/g)].map((m) => [m[1], m[2], m[3] ?? '1', m[4], m[5]].map(Number));
  expect(kthesat).toHaveLength(2);
  const rest = (nod: number, p: number[]) => {
    let [, y, z] = p;
    for (const [cy, cz, k, a, b] of kthesat) {
      const t = Math.max(0, Math.min(1, (y - a) / (b - a))), g = nod * k * t * t * (3 - 2 * t), c = Math.cos(g), s = Math.sin(g), ky = y - cy, kz = z - cz;
      y = cy + c * ky + s * kz; z = cz + c * kz - s * ky;
    }
    return [p[0], y, z];
  };
  for (const nod of [-0.34, -0.2, 0.36, 0.64]) for (const p of [[0, 1.03, 0], [0, 1, 0], [0, 0.925, 0], [0.04, 0.59, -0.02], [0, 0.33, -0.02], [0.34, 0.178, 0.3]]) {
    const q = rest(nod, bowed(nod, p));
    for (let i = 0; i < 3; i++) expect(Math.abs(q[i] - p[i])).toBeLessThan(0.004); // under a pixel on a phone
  }
  expect(bowed(0.64, [0, 1, 0])[2]).toBeGreaterThan(0.1); // toward the viewer
  expect(bowed(-0.34, [0, 1, 0])[2]).toBeLessThan(0);
});

test('the skin is lit from where the bowed body really faces: its direction turns back by the same angles as `rest`', () => {
  const trup = nje(/vec3 rest\(vec3 o\)\{[\s\S]*?\n\}/)[0], drejt = nje(/vec3 nrmR\(vec3 q\)\{[\s\S]*?\n\}/)[0];
  const kendi = (t: string, y: string) => [...t.matchAll(new RegExp(`(?:([.\\d]+)\\*)?smoothstep\\(([.\\d]+),([.\\d]+),${y}\\.y\\)`, 'g'))].map((m) => [m[1] ?? '1', m[2], m[3]]);
  expect(kendi(drejt, 'q')).toEqual(kendi(trup, 'o').slice(0, 2));
  expect(drejt).toContain('turn(n,vec2(0.),-uNod*');
});

test('a moment that turns the figure by itself brings it back to face the reader', () => {
  const rreshtat = nje(/ {2}if \(!RM && !drag && md\.orbit > \.002\) \{[\s\S]*?\n {2}\}\n/)[0];
  const kthimi = (orbit: number, sekonda: number, dt: number, gishti = 0) => {
    const cam = { yaw: -0.38, orb: 0 }, md = { orbit: 0 }, MOODS = { castja: { orbit }, today: { orbit: 0 } };
    const hap = Function('cam', 'md', 'MOODS', 'moodNow', 'dt', `const RM = false, drag = null, playing = false, filming = null; let dirty; ${rreshtat}`);
    const kthe = Function('cam', 'd', `${nje(/function turnBy\(d\) \{[\s\S]*?\n\}/)[0]} turnBy(d);`);
    for (let t = 0, u = false; t < sekonda + 14; t += dt) {
      if (gishti && !u && t > sekonda + 0.5) { u = true; for (let i = 0; i < 20; i++) kthe(cam, gishti * -cam.orb / 20 || 0); } // the finger brings the figure back by this share of its own turn
      const moodNow = t < sekonda ? 'castja' : 'today';
      md.orbit += (MOODS[moodNow].orbit - md.orbit) * Math.min(1, dt * 1.3);
      hap(cam, md, MOODS, moodNow, dt);
    }
    return cam.yaw + 0.38;
  };
  for (const dt of [1 / 60, 1 / 15]) {
    expect(kthimi(0.11, 10, dt)).toBeCloseTo(0, 1); // Frymëzim: the sixth of a turn is given back
    expect(kthimi(0.62, 9, dt)).toBeCloseTo(2 * Math.PI, 1); // Kremtim: the turn is made whole
    expect(Math.abs(kthimi(0.11, 10, dt, 1))).toBeLessThan(0.2); // the reader turned it back by hand: it is not turned a second time
    expect(Math.abs(kthimi(0.11, 10, dt, 0.5))).toBeLessThan(0.2);
    expect(kthimi(0.11, 10, dt, -0.5)).toBeGreaterThan(0.3); // turned further by hand: that part stays where the finger left it
  }
});

test('every turn by a finger goes through `turnBy`', () => {
  expect(SKENA).not.toMatch(/cam\.yaw \+= (?:dx|dyaw|cam\.vy)/);
  expect(SKENA.match(/turnBy\(/g)).toHaveLength(4); // itself, the figure, the whole screen, and what is left of the swing
});

describe('the ink only grows (rule 143)', () => {
  type Pika = { x: number; col: number[] };
  const regjioni = (pts: number[][]) => ({ pts, j: [0, 0, 0], rad: 0.05, an: [1, 1, 1], a: [1, 0.5, 0.2], tau: 2 });
  const { spec, specs } = Function('REG', 'rng', `${nje(/function spec\(reg, seed, side\) \{[\s\S]*?\n\}/)[0]}\n${nje(/const specs = .*;/)[0]}\nreturn { spec, specs };`)(
    { K: regjioni([[0, 1, 0]]), D: regjioni([[-0.34, 0.18, 0.3], [0.34, 0.18, 0.3]]) }, () => () => 0.5) as { spec: (r: string, s: number, ana?: number) => Pika; specs: (r: string, s: number) => Pika[] };
  test('a drop keeps the strength it came with: the first are the strongest, and nothing that comes later enters into it', () => {
    const forca = Array.from({ length: 60 }, (_, i) => spec('K', 1000 + i).col[0]);
    expect(forca[0]).toBeCloseTo(5); // two and a half times a plain drop
    for (let i = 1; i < 60; i++) expect(forca[i]).toBeLessThan(forca[i - 1]);
    expect(forca[59]).toBeCloseTo(2, 3);
    expect(SKENA).not.toMatch(/inkGoal|uInk1/); // one strength for all the ink is what paled the older ideas
  });
  test('a drop of the hands colours both of them, any other place gets one', () => {
    expect(specs('D', 1003).map((p) => Math.sign(p.x))).toEqual([-1, 1]);
    expect(specs('K', 1003)).toHaveLength(1);
  });
  test('sixty drops and the ones that still fall fit in the scene, also when all of them belong to the hands', () => {
    expect(Number(nje(/MAXD = (\d+)/)[1])).toBeGreaterThanOrEqual(2 * (PIKAT_MAKS + PIKA_QE_BIEN));
  });
});

test('the scene still reads as one program: a name used twice would leave the reader without a figure', () => {
  const kodi = [...SKENA.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  expect(kodi).toHaveLength(1);
  expect(() => new Function(kodi[0])).not.toThrow();
});

test('every piece is connected: a rebuild of the scene that loses one of them fails here, not on the phone', () => {
  expect(nje(/function project\(p\) \{[\s\S]*?\n\}/)[0]).toContain('p = bowed(p);'); // names, thoughts and the light over the head
  expect(SKENA).toMatch(/\$\('#books'\)\.addEventListener\('change', e => setBooks\(e\.target\.value\)\)/);
  expect(nje(/function setMood\(m, seconds\) \{[\s\S]*?\n\}/)[0]).toMatch(/m === 'done'[\s\S]*ringT = 0/);
  for (const u of ["F('uNod', md.nod)", "F('uRings', ringY[0], ringY[1], ringY[2])", "F('uBooks', bookE"]) expect(SKENA).toContain(u);
  const glsl = nje(/float goldR\(vec3 p[\s\S]*?<\/script>/)[0];
  expect(glsl.match(/goldR\(/g)).toHaveLength(3); // itself, the open water, and the snow that covers it
  expect(nje(/vec3 rest\(vec3 o\)\{[\s\S]*?\n\}/)[0]).toContain('uNod');
  expect(SKENA).toMatch(/if\(ice>\.01\) S\+=[^;]*\(1\.-\.92\*smoothstep\(\.01,\.18,m\)\)/); // rule 112: the ice is clear where there is ink
});

test('without motion a state is there at once, not eased into', () => {
  expect(SKENA).toContain('km = RM ? 1 : Math.min(1, dt * 1.3);');
  expect(SKENA).toContain('if (!RM && Math.abs(lT - lift) > 2e-3)');
  expect(SKENA).toContain('envStep(RM ? 9 : dt)');
});

test('no direction of the skin is ever "not a number": one such pixel is spread by the bloom into a blot', () => {
  expect(SKENA).toContain('o=vec4(l>1e-18 ? g/sqrt(l) : vec3(0.,1.,0.),1.)');
  expect(SKENA).not.toMatch(/normalize\(e\.xyy\*figure/);
});
