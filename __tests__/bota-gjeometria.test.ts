// How far the figure is lifted so its head stands just under the phone's clock, for the phone sizes the app meets (ngritjaEFigures in gjeometria.ts).
// The old side-button layout (gjeometria, priten, GJERESIA_ANES) was removed with the bar (22 Dec 2026): its tests went with it.
import { ngritjaEFigures } from '../src/bota/gjeometria';

describe('ngritjaEFigures: the figure is lifted under the clock', () => {
  // Measured with no clock line (siper 0). The head's share of the frame is an estimate [S]: check the numbers on a phone.
  test.each([
    [320, 568, -145],
    [360, 640, -164],
    [412, 860, -243],
    [430, 932, -271],
  ])('at %dx%d with no clock line the figure is moved by %d points', (w, h, ngritje) => {
    expect(ngritjaEFigures(w, h, 0)).toBe(ngritje);
  });

  test('a notch of 47 points moves the figure down by exactly 47 (the clock line is what it clears)', () => {
    expect(ngritjaEFigures(430, 932, 47)).toBe(-271 + 47);
    expect(ngritjaEFigures(430, 932, 47) - ngritjaEFigures(430, 932, 0)).toBe(47);
  });

  test('the figure never moves down: a very tall clock line gives no lift and no positive number', () => {
    expect(ngritjaEFigures(360, 640, 900)).toBe(0);
    expect(ngritjaEFigures(320, 568, 10000)).toBe(0);
  });

  test('the answer is always a whole number of points, never above zero, on every size from 320x480 to 430x932', () => {
    const bad: string[] = [];
    for (let w = 320; w <= 430; w += 10) {
      for (let h = 480; h <= 932; h += 20) {
        for (const siper of [0, 20, 47, 59]) {
          const n = ngritjaEFigures(w, h, siper);
          if (!Number.isInteger(n) || n > 0) bad.push(`${w}x${h} siper ${siper} gives ${n}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  test.each([
    ['a zero width', 0, 640],
    ['a zero height', 360, 0],
    ['a NaN width', Number.NaN, 640],
    ['a NaN height', 360, Number.NaN],
    ['a negative width', -360, 640],
  ])('%s gives no lift (0), so nothing is moved on a screen that is not measured yet', (_name, w, h) => {
    expect(ngritjaEFigures(w, h, 47)).toBe(0);
  });
});
