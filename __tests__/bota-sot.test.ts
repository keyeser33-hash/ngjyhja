// The line under "Sot" in Rruga: how many caught ideas wait today (tekstiISotPret in src/ekranet/logjika.ts). The old "Hap Sot" button label
// (etiketaEButonitSot) went with the menu bar on 22 Dec 2026, so this file now tests the row that replaced it.
import { tekstiISotPret } from '../src/ekranet/logjika';

describe('tekstiISotPret: the line under "Sot" in Rruga', () => {
  test('nothing waiting, or a number that is not a count, gives no line at all', () => {
    expect(tekstiISotPret(0)).toBeNull();
    expect(tekstiISotPret(-3)).toBeNull();
    expect(tekstiISotPret(Number.NaN)).toBeNull();
  });

  test('one idea waiting uses the singular', () => {
    expect(tekstiISotPret(1)).toBe('1 ide të pret');
  });

  test('two or more ideas waiting use the plural', () => {
    expect(tekstiISotPret(2)).toBe('2 ide të presin');
    expect(tekstiISotPret(12)).toBe('12 ide të presin');
  });

  test('a long shelf of waiting ideas still gets one plain line', () => {
    expect(tekstiISotPret(1000)).toBe('1000 ide të presin');
  });
});
