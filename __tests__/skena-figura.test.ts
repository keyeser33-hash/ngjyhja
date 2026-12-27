// What the app counts on inside the scene's own file since its edits with the owner's yes (22 to 27 Dec 2026, rules 3, 110 to 115, 143 and 146 to 174): the
// rings of the books, the posture of each state, ink that only grows, and that the names and the light follow a bowed head. The scene itself is looked at in a browser.
import { createHash } from 'crypto';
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
  // The shader's own two turns, with the numbers it has: a drawn point -> the point of the body at rest. The head turns whole, chin and all.
  const [, a, b, my, mz] = nje(/float headK\(vec3 o\)\{ return smoothstep\(([.\d]+),([.\d]+),o\.y\+([.\d]+)\*\(o\.z\+([.\d]+)\)\); \}/).map(Number);
  const beli = nje(/o=turn\(o,vec2\(([-.\d]+),([-.\d]+)\),uNod\*([.\d]+)\*smoothstep\(([.\d]+),([.\d]+),o\.y\)\);/).slice(1, 6).map(Number);
  const koka = nje(/o=turn\(o,vec2\(([-.\d]+),([-.\d]+)\),uNod\*headK\(o\)\);/).slice(1, 3).map(Number);
  const hap = (nga: number, deri: number, v: number) => { const t = Math.max(0, Math.min(1, (v - nga) / (deri - nga))); return t * t * (3 - 2 * t); };
  const rest = (nod: number, p: number[]) => {
    let [, y, z] = p;
    const kthe = (cy: number, cz: number, g: number) => { const c = Math.cos(g), s = Math.sin(g), ky = y - cy, kz = z - cz; y = cy + c * ky + s * kz; z = cz + c * kz - s * ky; };
    kthe(beli[0], beli[1], nod * beli[2] * hap(beli[3], beli[4], y));
    kthe(koka[0], koka[1], nod * hap(a, b, y + my * (z + mz)));
    return [p[0], y, z];
  };
  for (const nod of [-0.34, -0.2, 0.3, 0.44]) for (const p of [[0, 1.03, 0], [0, 1, 0.01], [0, 0.965, 0], [0, 0.9, 0.12], [0.04, 0.59, -0.02], [0, 0.33, -0.02], [0.405, 0.146, 0.27]]) {
    const q = rest(nod, bowed(nod, p));
    for (let i = 0; i < 3; i++) expect(Math.abs(q[i] - p[i])).toBeLessThan(0.004); // under a pixel on a phone
  }
  expect(bowed(0.44, [0, 1, 0])[2]).toBeGreaterThan(0.1); // toward the viewer
  expect(bowed(-0.34, [0, 1, 0])[2]).toBeLessThan(0);
});

test('the skin is lit from where the bowed body really faces: its direction turns back by the same angles as `rest`', () => {
  const trup = nje(/vec3 rest\(vec3 o\)\{[\s\S]*?\n\}/)[0], drejt = nje(/vec3 nrmR\(vec3 q\)\{[\s\S]*?\n\}/)[0];
  expect(trup).toContain('uNod*.3*smoothstep(.3,.62,o.y)');
  expect(trup).toContain('uNod*headK(o)');
  expect(drejt).toContain('(.3*smoothstep(.3,.62,q.y)+headK(q))');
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
  expect(SKENA).not.toMatch(/if\(ice>\.01\) S\+=/); // rule 112: no cloud is added over the ice, so it hides no ink
});

test('without motion a state is there at once, not eased into', () => {
  expect(SKENA).toContain('km = RM ? 1 : Math.min(1, dt * 1.3);');
  expect(SKENA).toContain('if (!RM && Math.abs(lT - lift) > 2e-3)');
  expect(SKENA).toContain('envStep(RM ? 9 : dt)');
});

test('no direction of the skin is ever "not a number": one such pixel is spread by the bloom into a blot', () => {
  expect(SKENA).toContain('o=vec4(l>1e-12 ? g/sqrt(l)*.5+.5 : vec3(.5,1.,.5),'); // the real body
  expect(SKENA).toContain('o=vec4(l>1e-18 ? g/sqrt(l)*.5+.5 : vec3(.5,1.,.5),1.)'); // the computed one, when it must stand in
  expect(SKENA).not.toMatch(/normalize\(e\.xyy\*figure/);
});

describe('the real body (rules 146 to 150)', () => {
  type Trupi = { grid: number[]; cols: number; far: number[]; fcols: number; like: number[][]; near: string; faro: string };
  const TRUPI = JSON.parse(nje(/const BODY = \/\*TRUPI\*\/(\{.*\});\n/)[1]) as Trupi;
  const bajtat = (u: string) => { expect(u.startsWith('data:image/webp;base64,')).toBe(true); return Buffer.from(u.slice(23), 'base64'); };
  // The size of a WebP picture without loss stands in its first bytes.
  const madhesia = (b: Buffer) => { expect(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16)).toBe('RIFFWEBPVP8L'); const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; };
  const fleta = (g: number[], cols: number) => [g[0] * cols, g[1] * Math.ceil(g[2] / cols)];

  test('its two pictures are whole, and hold as many slices as the page will ask of them', () => {
    const afer = bajtat(TRUPI.near), larg = bajtat(TRUPI.faro);
    expect(madhesia(afer)).toEqual(fleta(TRUPI.grid, TRUPI.cols));
    expect(madhesia(larg)).toEqual(fleta(TRUPI.far, TRUPI.fcols));
    expect(nje(/sha256 of the near picture: ([0-9a-f]{64})/)[1]).toBe(createHash('sha256').update(afer).digest('hex'));
    expect(nje(/SDFN = \[([\d, ]+)\]/)[1].split(',').map(Number)).toEqual(TRUPI.grid);
    expect(afer.length + larg.length).toBeLessThan(215_000); // about 276 KB in the page; more is a decision, not an accident
  });

  test('where it comes from and under which licence is written beside it', () => {
    expect(SKENA).toMatch(/THE BODY\. Source: the Python package anny [\d.]+ \(NAVER Corp\., code Apache 2\.0\)[^\n]*CC0/);
  });

  test('when it cannot be read the computed figure stands in, and nothing is drawn before one of the two is there', () => {
    const f = nje(/function loadBody\(\) \{[\s\S]*?\n\}/)[0];
    expect(f).toMatch(/\.catch\(\(\) => \{[^}]*P\.bake\)[^}]*P\.bakeN\)[^}]*placeBody\(false\)/);
    expect(f).toMatch(/setTimeout\(no, \d{4}\)/);
    expect(SKENA).toContain('if (ok && pending && bodyDone && sceneReady())');
  });

  test('the wind asks the same volume as the glass: the same narrowing toward the head, the same layers, the same bands', () => {
    const glsl = nje(/const GL_VOL = `([\s\S]*?)`;/)[1], js = nje(/function bodyD\(x, y, z\) \{[\s\S]*?\n\}/)[0];
    const n = (r: RegExp, t: string) => { const m = r.exec(t); if (!m) throw new Error(String(r)); return m.slice(1).map(Number); };
    const [x0, x1] = n(/\(u\.x\*2\.-1\.\)\*mix\(([.\d]+),([.\d]+),t\)/, glsl), [a0, a1, b0, b1] = n(/mix\(mix\((-[.\d]+),(-[.\d]+),t\),mix\(([.\d]+),([.\d]+),t\),u\.z\)/, glsl);
    const [w0, dw] = n(/w = ([.\d]+) - ([.\d]+) \* t/, js), [z0, dz, e0, de] = n(/a = (-[.\d]+) \+ ([.\d]+) \* t, b = ([.\d]+) - ([.\d]+) \* t/, js);
    expect([w0, w0 - dw, z0, z0 + dz, e0, e0 - de].map((v) => +v.toFixed(4))).toEqual([x0, x1, a0, a1, b0, b1]);
    const lart = (r: RegExp, t: string) => { const m = r.exec(t); if (!m) throw new Error(String(r)); return m[1].replace(/\s/g, ''); };
    const hyrja = lart(/float volV\(float y\)\{ return ([^;]+);/, glsl), dalja = lart(/float volY\(float v\)\{ return ([^;]+);/, glsl);
    expect(lart(/uy = (y < [^,]+), uz/, js)).toBe(hyrja);
    // One is the other turned round, so a point of the body is asked for where it was written.
    // eslint-disable-next-line no-new-func
    const V = new Function('y', `return ${hyrja}`) as (y: number) => number, Y = new Function('v', `return ${dalja}`) as (v: number) => number;
    for (let y = -0.03; y <= 1.06; y += 0.01) expect(Y(V(y))).toBeCloseTo(y, 9);
    expect([V(-0.03), V(1.06)].map((v) => +v.toFixed(9))).toEqual([0, 1]);
    const [ba, bb] = n(/\.replace\(\/BA\/g, '([.\d]+)'\)\.replace\(\/BB\/g, '([.\d]+)'\)/, SKENA);
    expect(n(/B = y < \.75 \? ([.\d]+) : ([.\d]+)/, js)).toEqual([ba, bb]);
  });

  test('a browser that hands back noise instead of the picture gets the computed figure', () => {
    const f = nje(/function loadBody\(\) \{[\s\S]*?\n\}/)[0];
    expect(f).toMatch(/if \(!like\(n, BODY\.like\[0\]\) \|\| !like\(f, BODY\.like\[1\]\)\) throw/);
    expect(TRUPI.like).toHaveLength(2);
  });

  test('clear water: the waves behind the body are the waves beside it, and nothing of it is asked of the light scene', () => {
    const m = nje(/#ifndef LITE\nvec3 seaBehind\(vec3 ro, vec3 rd\)\{[\s\S]*?\n\}\n#endif/)[0];
    expect(m).toContain('seaG(');
    expect(SKENA).toMatch(/#ifndef LITE\n\s+if\(wtr>\.5 && WETK>\.5[^\n]*seaBehind\(/);
  });
});

describe('the weak points put right (rules 151 to 155)', () => {
  type Gishtat = { grid: number[]; cols: number; band: number; min: number[][]; size: number[][]; like: number[]; sdf: string };
  const GISHTAT = JSON.parse(nje(/const FINE = \/\*GISHTAT\*\/(\{.*\});\n/)[1]) as Gishtat;
  const foto = () => Buffer.from(GISHTAT.sdf.replace(/^data:image\/webp;base64,/, ''), 'base64');
  const vek = (r: RegExp) => [...nje(r)[1].matchAll(/vec3\(([^)]*)\)/g)].map((m) => m[1].split(',').map(Number));

  test('the fingers and the toes: one whole picture, four boxes one over the other, and the shader asks the boxes that were measured', () => {
    const b = foto(), v = b.readUInt32LE(21), [nx, ny, nz] = GISHTAT.grid;
    expect(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16)).toBe('RIFFWEBPVP8L');
    expect([(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]).toEqual([nx * GISHTAT.cols, ny * Math.ceil(nz / GISHTAT.cols)]);
    expect(nz % 4).toBe(0);
    expect(nje(/sha256 of the picture: ([0-9a-f]{64})/)[1]).toBe(createHash('sha256').update(b).digest('hex'));
    expect(b.length).toBeLessThan(75_000);
    expect(vek(/const vec3 FGM\[4\]=vec3\[4\]\(([^;]*?)\), FGS/)).toEqual(GISHTAT.min);
    expect(vek(/, FGS\[4\]=vec3\[4\]\(([^;]*)\);/)).toEqual(GISHTAT.size);
  });

  test('a box is chosen by where the point stands: left hand, right hand, and the two feet in the order they lie', () => {
    const [i] = [nje(/int i=(abs\(q\.x\)[^;]+);/)[1].replace(/abs\(q\.x\)/g, 'Math.abs(x)').replace(/q\.x/g, 'x')];
    // eslint-disable-next-line no-new-func
    const kutia = new Function('x', `return ${i}`) as (x: number) => number;
    GISHTAT.min.forEach((m, k) => { for (const t of [0.02, 0.5, 0.98]) expect(kutia(m[0] + GISHTAT.size[k][0] * t)).toBe(k); });
  });

  test('without the picture of the fingers the body is still the real one', () => {
    const f = nje(/function loadBody\(\) \{[\s\S]*?\n\}/)[0];
    expect(f).toMatch(/Promise\.race\(\[pic\(FINE\.sdf\)[^\n]*\.catch\(\(\) => null\)/);
    expect(f).toContain('catch (e) { fineT = null; }');
    expect(f).toMatch(/if \(g && like\(g, FINE\.like\)\)/);
    expect(SKENA).toContain("F('uFineOn', bodyIn && fineT ? 1 : 0)");
  });
});

describe('the ice, the mist and the moon (rules 156 to 159)', () => {
  test('a glint of ice is a crystal that turns with the body, dims as it widens and goes out when it outgrows its cell', () => {
    const m = nje(/#ifndef LITE\n\s+\{ float px=max\(length\(p-uCam\)\*PIX[\s\S]*?#endif/)[0];
    expect(m).toContain('toWorld(rn.yzx-.5)');
    expect(m).toContain('min(k*k*1.5,1.)');
    expect(m).toContain('smoothstep(.55,.3,w*cs)');
  });

  test('the mist is read deeper in the full scene, and is as dense in both', () => {
    expect(SKENA).toMatch(/#ifdef LITE\n {2}const int NM=4;\n#else\n {2}const int NM=9;\n#endif/);
    expect(SKENA).toContain('acc*4./float(NM)');
  });

  test('the moon path is broken far off, where it is not yet made of glints', () => {
    expect(SKENA).toMatch(/uSea\.w\*\.02\)\)\.g\),\(1\.-uLd\.w\)\*\(1\.-av\)\);/);
  });

  test('the haze over the far water is spread sideways, so no upright line stands where a hill ends', () => {
    expect(SKENA).toMatch(/vec3 HZ\(vec3 d\)\{ vec3 e=vec3\(-d\.z,0\.,d\.x\)\*\.035;/);
    expect(SKENA).not.toContain('#define HZ skyT');
  });

  test('the light scene keeps its foam where the rock is seen, and its rock goes down into the depth', () => {
    expect(SKENA).toMatch(/gP-=\.05;[^\n]*\n#ifdef LITE\n\s+rr-=\.04;[^\n]*\n#else\n\s+if\(rr<\.3\) rr=sdStone\(pw\);\n#endif/);
  });
});

describe('the photographed skies (rules 160 to 164)', () => {
  const Q = JSON.parse(nje(/const QIEJT = \/\*QIEJT\*\/(\{[^\n]*\});\n/)[1]) as Record<string, { Z: number[]; H: number[]; im: string }>;

  test('five skies, all inside the page, none for the night, and light enough', () => {
    expect(Object.keys(Q).sort()).toEqual(['agim', 'dite', 'mbr', 'men', 'muzg']);
    for (const q of Object.values(Q)) {
      expect(q.im.startsWith('data:image/webp;base64,')).toBe(true);
      expect([...q.Z, ...q.H]).toHaveLength(6);
      for (const v of [...q.Z, ...q.H]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(1.5); }
    }
    expect(Object.values(Q).reduce((s, q) => s + q.im.length, 0)).toBeLessThan(260000);
  });

  test('each sky is named with its author and licence next to the data', () => {
    const k = nje(/\/\/ THE SKIES\.[^\n]*/)[0];
    expect(k).toContain('CC0');
    for (const n of ['kloofendal_48d_partly_cloudy_puresky', 'kloppenheim_06_puresky', 'belfast_sunset_puresky', 'qwantani_dusk_2_puresky', 'qwantani_dawn_puresky', 'Greg Zaal', 'Dimitrios Savva', 'Jarod Guest']) expect(k).toContain(n);
  });

  const zgjedh = (el: number, ha: number, tema = 'sun', lite = false) => {
    const kodi = nje(/const QANK = [^\n]*\n/)[0] + nje(/const qLum = [^\n]*\n/)[0] + nje(/function qiejt\(\) \{[\s\S]*?\n\}/)[0];
    const skyk = nje(/const SKYK = \[[\s\S]*?\]\];/)[0];
    // eslint-disable-next-line no-new-func
    return new Function('SKY', 'themePick', 'P', `const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t; ${skyk} ${kodi} return qiejt();`)({ el, ha }, tema, { scene: { lite } }) as null | { a: string; b: string; t: number; w: number; ga: number; gb: number; low: number };
  };

  test('the height of the sun chooses the sky, and the deep night, the fog and the light scene have none', () => {
    const njeri = (el: number, ha: number) => { const q = zgjedh(el, ha)!; return q.t <= 0 ? q.a : q.t >= 1 ? q.b : 'mes'; };
    expect([njeri(48, -15), njeri(3, -90), njeri(3, 90), njeri(-5, 100), njeri(-3, -100)]).toEqual(['dite', 'men', 'mbr', 'muzg', 'agim']);
    expect(zgjedh(-30, 180)).toBeNull();
    expect(zgjedh(30, -20, 'mjegull')).toBeNull();
    expect(zgjedh(48, -15, 'dite', true)).toBeNull();
  });

  test('from hour to hour nothing jumps', () => {
    for (const ana of [-1, 1]) {
      let para: Record<string, number> | null = null;
      for (let el = -14; el <= 60; el += 0.1) {
        const q = zgjedh(el, ana * 90), p: Record<string, number> = {};
        if (q) { p[q.a] = (p[q.a] || 0) + q.w * (1 - q.t); p[q.b] = (p[q.b] || 0) + q.w * q.t; }
        if (para) for (const k of new Set([...Object.keys(p), ...Object.keys(para)])) expect(Math.abs((p[k] || 0) - (para[k] || 0))).toBeLessThan(0.08);
        para = p;
      }
    }
  });

  test('until a sky is in memory the computed one stays, with its own light', () => {
    expect(SKENA).toMatch(/const qiejtTani = \(\) => \{ const q = qiejt\(\); return q && \(q\.t >= 1 \|\| foT\[q\.a\]\) && \(q\.t <= 0 \|\| foT\[q\.b\]\) \? q : null; \};/);
    expect(SKENA).toContain('const fq = qiejtTani();');
  });
});

describe('the scanned rock (rules 165 to 168)', () => {
  const G = JSON.parse(nje(/const SCAN = \/\*SCAN\*\/(\{[^\n]*\});\n/)[1]) as { grid: number[]; atlas: number[]; min: number[]; size: number[]; mean: number[]; outline: number[]; sdf: string; colour: string };

  test('its volume and its photographs are inside the page, whole and light enough', () => {
    for (const d of [G.sdf, G.colour]) expect(d.startsWith('data:image/webp;base64,')).toBe(true);
    expect(G.sdf.length + G.colour.length).toBeLessThan(260000);
    expect(G.atlas[0] * G.atlas[1]).toBeGreaterThanOrEqual(G.grid[1]);
    for (const m of G.mean) expect(m).toBeGreaterThan(0.2);
  });

  test('the volume holds the seat, the waterline and the foot', () => {
    expect(G.min[1]).toBeLessThanOrEqual(-0.24);
    expect(G.min[1] + G.size[1]).toBeGreaterThan(0.02);
    expect(nje(/#define STOP ([.\d]+)\n#define SEAT\(g\) ([.\d]+)/).slice(1).map(Number)).toEqual([0.03, 0.41]);
  });

  test('no corner leaves the picture and no side slips under the seat', () => {
    expect(G.outline).toHaveLength(32);
    expect(Math.max(...G.outline)).toBeLessThanOrEqual(0.8);
    expect(Math.min(...G.outline)).toBeGreaterThan(0.5);
  });

  test('its name, authors and licence stand next to the data', () => {
    const k = nje(/\/\/ THE STONE\.[^\n]*/)[0];
    for (const n of ['namaqualand_boulder_03', 'CC0', 'Jenelle van Heerden', 'Dario Barresi']) expect(k).toContain(n);
  });

  test('the side of the rock is told by height too, and the computed rock is still there for the light scene', () => {
    expect(SKENA).toMatch(/#ifdef SCAN\n {2}topn\*=step\(/);
    expect(SKENA).toContain('if(topn>.5){');
    expect(SKENA).toContain("!LITE && scanT ? '#define SCAN\\n' : ''");
    expect(SKENA).toContain('#define SEAT(g) (g*.76)');
  });
});

describe('the sea of thousands of waves (rules 169 to 174)', () => {
  // the scene's own arithmetic, run with a graphics card that only keeps what it is handed
  const prov = (v: { seaA?: number; RM?: boolean; time?: number; temp?: number }) => {
    const kodi = `${nje(/const SEAN = 128[^\n]*\n/)[0]}${nje(/function seaMake\(\) \{[\s\S]*?\n\}\n/)[0]}${nje(/function fft1\([\s\S]*?\n\}\n/)[0]}${nje(/function fft2\([\s\S]*?\n\}\n/)[0]}${nje(/function seaStep\(\) \{[\s\S]*?\n\}\n/)[0]}`;
    const ngarkuar: Float32Array[] = []; let heret = 0;
    const gl = new Proxy({}, { get: (_, k) => (k === 'getExtension' ? () => null : k === 'texSubImage3D' ? (...a: unknown[]) => { ngarkuar[a[4] as number] = Float32Array.from(a[10] as Float32Array); heret++; } : () => ({})) });
    const bota = Function('gl', 'clamp', 'v', `let seaA = v.seaA, RM = v.RM, time = v.time, unit = 0; const md = { temp: v.temp }; ${kodi}
      return { hap: t => { time = t; seaStep(); }, SM: () => SM, L: SEAL, N: SEAN, RI: SEARI };`)(gl, (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), { seaA: 0.03, RM: false, time: 0, temp: 0, ...v });
    return { bota, ngarkuar, heret: () => heret };
  };

  test('the transform gives the plain sum of the waves, and thousands of them', () => {
    const { bota } = prov({}); bota.hap(3.7);
    const SM = bota.SM(), z = 0.03 / 0.065;
    expect(SM[0].n + SM[1].n).toBeGreaterThan(5000);
    const hs = 0.03 * (0.33 - 0.19 * 0.5 * z), p = [hs * hs * (1 - z), hs * hs * z, (bota.RI * z ** 0.35 * (1 - 0.62 * z)) ** 2];
    for (const c of [0, 1]) for (const [X, Y] of [[3, 5], [60, 100], [127, 1]]) {
      const g = SM[c]; let s = 0;
      for (let i = 0; i < g.n; i++) s += 2 * Math.sqrt(g.a[0][i] ** 2 * p[0] + g.a[1][i] ** 2 * p[1] + g.a[2][i] ** 2 * p[2]) * Math.cos((g.kx[i] * X + g.kz[i] * Y) * bota.L[c] / bota.N + g.ph[i] - g.w[i] * 3.7);
      expect((c ? SM.im : SM.re)[Y * bota.N + X]).toBeCloseTo(s, 5);
    }
  });

  test('every wave runs as deep water lets it, short ones as ripples', () => {
    const { bota } = prov({}); bota.hap(1);
    for (const g of bota.SM()) for (let i = 0; i < g.n; i += 97) expect(Math.abs(g.w[i])).toBeCloseTo(Math.sqrt(9.8 * g.k[i] + 7.4e-5 * g.k[i] ** 3), 3);
  });

  test('worked out at most thirty times a second, and once only when motion is reduced', () => {
    const a = prov({}); for (let i = 1; i <= 60; i++) a.bota.hap(i / 60);
    expect(a.heret() / 2).toBeLessThanOrEqual(31);
    expect(a.heret() / 2).toBeGreaterThan(20);
    const b = prov({ RM: true }); for (let i = 1; i <= 60; i++) b.bota.hap(i / 60);
    expect(b.heret() / 2).toBe(1);
  });

  test('every number handed to the card is a number, in a calm and in a storm', () => {
    for (const seaA of [0.0025, 0.012, 0.065, 0.2]) { const { bota, ngarkuar } = prov({ seaA }); bota.hap(9); for (const u of ngarkuar) expect(u.every(Number.isFinite)).toBe(true); }
  });

  test('only the full scene has it, and only while there is a sea to see', () => {
    expect(SKENA).toContain('if (!SM || envNow.gk < .5 || envNow.gT < 1) seaStep();');
    expect(SKENA).toMatch(/#else\n\/\/ THE SEA\./);
    expect(SKENA).toContain('on ? q.low : 0, RM ? 0 : .34 * Math.sin(time * .0075)');   // the clouds stand still when motion is reduced
  });

  test('the ink lights the rock only in the dark', () => {
    expect(SKENA).toMatch(/if\(uDark>\.01 && r<\.62 && ed9>0\.\)\{ vec3 gi=/);
    expect(SKENA).toContain('fg+=gi*uGlow*uDark*');
  });
});

describe('gold, the water of the body and the ink (1.19.0)', () => {
  test('the gold keeps its own places, and the light form its flat line', () => {
    expect(SKENA).toContain('vec3 gSl; float gRim;');
    const i = SKENA.indexOf('float stoneGold(vec3 o, out float tip){');
    expect(SKENA.slice(i - 20, i)).toContain('#ifdef LITE');
    expect(SKENA.slice(i, SKENA.indexOf('#else', i))).toContain('float line=1.-smoothstep(.004,.008,abs(f)');
    expect(SKENA.split('float reach=r*(.6+.16/GSR[i])')).toHaveLength(3);   // how far a vein has grown still comes from the figure's seam
  });

  test('through the water you see the scanned stone, not a grey slab', () => {
    const lite = SKENA.slice(SKENA.indexOf('vec3 stoneLite(vec3 p, vec3 n){'), SKENA.indexOf('vec3 see(vec3 ro, vec3 rd)'));
    expect(lite).toContain('#ifdef SCAN');
    expect(lite).toContain('scanCol(toObj(p),toObj(n),0.)');
  });

  test('the threads of ink are slow, gentler in the head, and stay out of the ice', () => {
    const boja = SKENA.slice(SKENA.indexOf('if(wtr>.5) fl+='), SKENA.indexOf('float m=dot(s,vec3(.3333));', SKENA.indexOf('if(wtr>.5) fl+=')));
    expect(boja).toContain('*(1.-ice)*(1.-.6*smoothstep(.70,.80,oq.y))');
    const hapat = [...boja.matchAll(/uFlow\*(\.\d+)/g)].slice(0, 2).map((m) => Number(m[1]));
    expect(hapat).toHaveLength(2);
    for (const h of hapat) expect(h).toBeLessThan(0.005);
  });
});

describe('the head of water and the water before the rock (1.20.0)', () => {
  test('the gleam on the face is only for water, and only in the full scene', () => {
    const i = SKENA.indexOf('if(hd*liq>.01){');
    expect(i).toBeGreaterThan(0);
    expect(SKENA.slice(i - 20, i)).toContain('#ifndef LITE');
    expect(SKENA.slice(i, i + 900)).toContain('mix(1.,.75,uDark)');
  });

  test('the sea is seen behind the face as well', () => {
    expect(SKENA).toContain('WETK>.5 && uTemp>-.99 && o0.y<1.1');
  });

  test('the stronger ripples stay near the eye', () => {
    expect(SKENA).toContain('nd>.01 ? rip(');
    expect(SKENA).toContain('*nd*(1.-.35*uDark)); F=mix(min(f9,1.),1.-exp(-f9),nd);');
  });
});

describe('night water, the shore of the stone, the ink in the head and the arcs of gold (1.22.0)', () => {
  test('the light scene keeps its own foam and gold', () => {
    const i = SKENA.indexOf('if(rr<.24 && frz<.9){');
    expect(i).toBeGreaterThan(0);
    expect(SKENA.slice(i - 40, i)).toContain('#ifndef LITE');
    expect(SKENA).toContain('#define GN9 0.');
  });

  test('foam draws back to a thread when the sun is low', () => {
    expect(SKENA).toContain('smoothstep(.08,.3,LD.y)*(1.-uDark)');
  });

  test('a vein on the rock is never a ring: it is the cut of a plane, not a level line of noise (since 1.24.0)', () => {
    const v = SKENA.slice(SKENA.lastIndexOf('float stoneGold('), SKENA.indexOf('vec3 stoneFull('));
    expect(v).toContain('dot(oc,N)+wb');
    expect(v).not.toContain('length(gr)');
  });

  test('the wisps in the head are slow and only in water', () => {
    const i = SKENA.indexOf('if(wtr>.5 && oq.y>.74) wis=');
    const v = SKENA.slice(i, SKENA.indexOf('\n', i));
    expect(v).toContain('*(1.-ice);');
    for (const m of v.matchAll(/uFlow\*(\.\d+)/g)) expect(Number(m[1])).toBeLessThan(0.01);
  });
});

describe('a body of clear water, calm ink and breaks mended with gold (1.24.0)', () => {
  test('the light scene keeps its own milk, ink and head', () => {
    const lite = SKENA.slice(SKENA.indexOf('#define KW0 .24') - 20, SKENA.indexOf('#define KW0 .07'));
    for (const v of ['#ifdef LITE', 'KW1 .34', 'KN0 .17', 'KN1 .22', 'INKN 1.15', 'INKH 1.', 'INKD 1.45', 'KHD .68', 'KHN .60', '#else']) expect(lite).toContain(v);
  });

  test('the ink never burns brighter at night than the scene lets it', () => {
    const full = SKENA.slice(SKENA.indexOf('#define KW0 .07'), SKENA.indexOf('vec3 veil('));
    for (const n of ['INKN', 'INKH']) expect(Number(full.match(new RegExp(`#define ${n} (\\.\\d+)`))?.[1])).toBeLessThan(0.7);
  });

  test('each break of the rock faces its own way, level, with a branch on one side only', () => {
    const n = SKENA.match(/const vec3 GSN\[4\]=vec3\[4\]\((.*?)\);/)?.[1] ?? '';
    const v = [...n.matchAll(/vec3\(([^)]*)\)/g)].map((m) => m[1].split(',').map(Number));
    expect(v).toHaveLength(4);
    for (const [x, y, z] of v) { expect(y).toBe(0); expect(Math.hypot(x, z)).toBeCloseTo(1, 1); }
    expect(SKENA).toContain('side=smoothstep(-.002,.004,d0*sg)');
  });

  test('no return yet: no gold on the rock and no samples spent', () => {
    expect(SKENA.split('if(uSeamC[0].w<=0.) return 0.;')).toHaveLength(3);
  });
});

describe('a face that bends the light, gold as metal, foam at the lip of the rock (1.25.0)', () => {
  test('the head bends what stands behind it only as water, never as ice', () => {
    expect(SKENA).toContain('env(normalize(rd-lt*HLN)),.85*(1.-ice))');
    expect(SKENA).toContain('smoothstep(.76,.8,o.y)*(1.-ice))');
  });

  test('gold tells sky from sea, on the rock, on the body and on the far side', () => {
    expect(SKENA).toContain('mix(.35,1.5,smoothstep(-.25,.75,ry))');
    expect(SKENA).toContain('mix(.75,.24,WETK)+1.36*smoothstep(-.12,.22,ry)');
    expect(SKENA).toContain('float tipB, gB=seam(oe,tipB);');
  });

  test('the light scene keeps its flat far seam', () => {
    const i = SKENA.indexOf('float tipB; outc=mix(outc,vec3(.62,.46,.19)');
    expect(SKENA.slice(SKENA.lastIndexOf('#if', i), i)).toMatch(/^#ifdef LITE\n\s*$/);
  });

  test('foam on the rock stays at the lip of the water, and never where it is frozen', () => {
    const cl = SKENA.match(/cl=\((\.\d+)\+(\.\d+)\*/);
    expect(Number(cl?.[1]) + Number(cl?.[2])).toBeLessThan(0.03);
    expect(SKENA).toContain('clg=WETK*(1.-cold)*');
  });

  test('the sea lights the shaded side of the rock only where it is liquid', () => {
    const i = SKENA.indexOf('up+=WETK*sd*(');
    expect(i).toBeGreaterThan(0);
    expect(SKENA.slice(i, SKENA.indexOf('\n', i))).toContain('*(1.-clamp(-uTemp,0.,1.))');
  });

  test('the light of the ink on the rock fades before its edge', () => {
    expect(SKENA).toContain('tint=mix(vec3(1.),tint,ed9)');
    expect(SKENA).toContain('fg+=gi*uGlow*uDark*.42*ed9');
  });
});

describe('ripples in two sizes and light gathered on the stone (1.26.0)', () => {
  test('two trains of ripples, the fine one fading with distance', () => {
    expect(SKENA.match(/rip\([^;]*?,(\d+)\.,7\)/g)?.length).toBe(2);
    expect(SKENA).toContain('exp(-pow(tw*PIX*170.,2.))');
  });

  test('every place that mirrors the sky keeps the plain ray for the light scene', () => {
    const at = [...SKENA.matchAll(/skd=gRF;/g)].map((m) => m.index);
    expect(at).toHaveLength(3);
    for (const i of at) expect(SKENA.slice(i - 140, i)).toMatch(/skd=rd;\n#else/);
  });

  test('the ripple code is compiled only for the full scene', () => {
    const i = SKENA.indexOf('vec2 rip(vec2 p');
    expect(SKENA.slice(SKENA.lastIndexOf('\n#', i), i)).toMatch(/^\n#ifndef LITE/);
  });

  test('the light a body gathers needs liquid water and ends before the edge of the rock', () => {
    expect(SKENA).toContain('float wtr0(){ return clamp(WETK,0.,1.)*(1.-clamp(-uTemp,0.,1.)); }');
    expect(SKENA).toContain('ca*=ed9*ed9;');
  });
});

describe('the body, the gold and the horizon (1.27.0)', () => {
  test('both forms of the scene have their own lens and their own distance of the sea', () => {
    expect(SKENA.match(/#define HLN /g)).toHaveLength(2);
    expect(SKENA.match(/#define FARK /g)).toHaveLength(2);
    expect(SKENA.match(/#define FARP /g)).toHaveLength(2);
  });

  test('the gold folds along the break only in the full scene', () => {
    const i = SKENA.indexOf('float ta=dot(o,normalize(');
    expect(SKENA.slice(SKENA.lastIndexOf('\n#', i), i)).toMatch(/^\n#ifndef LITE/);
  });

  test('the gold keeps its light over land', () => {
    expect(SKENA).toContain('mix(.75,.24,WETK)+1.36*smoothstep(-.12,.22,ry)');
  });

  test('no row beside the seam of a packed sky is read', () => {
    expect(SKENA).toContain('clamp(e*.63662*256.,.5,253.5)');
    expect(SKENA).toContain('clamp(m*416.,2.5,415.5)');
  });

  test('sky and sea end in the same haze, over water only', () => {
    expect(SKENA).toContain('float w9=WETK*exp(-h/.016);');
    expect(SKENA.match(/vec3 HZ\(vec3 d\);/g)).toHaveLength(1);
  });

  test('the sun path stays whole under a photographed sky', () => {
    expect(SKENA).toContain('mix(14.,5.,uLd.w*(1.-FOTOG))');
  });
});
